// ==========================================
// Supabase Edge Function: moderate  (Phase 33 task 33.5)
//
// Moderator decisions from /admin/moderation. The caller must be signed in and have
// profiles.role = 'moderator' | 'admin' (checked here AND again inside the
// service-role-only SQL function public.mod_apply_decision, which also writes the
// moderation_actions log, resolves the reports, bans hashes and suspends accounts).
//
// POST { memeId | commentId, decision: approve | remove | remove_ban_hash | remove_suspend, note? }
//   → { ok: true, decision, files: { moved, deleted } }
//
// For a removed meme the public files leave the public bucket:
//   * normal removals: moved to the PRIVATE quarantine bucket under removed/<memeId>/ (appeals)
//   * reports for "Involves a child": deleted, never copied (owner's legal procedure applies;
//     the hashes stay in banned_hashes / moderation_incidents).
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (automatic).
// ==========================================
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { memeUrl, submitIndexNow } from '../_shared/indexNow.js';
import {
  parseDecisionRequest,
  publicObjectFromUrl,
  removedArchivePath,
  heldPathsForMeme,
  isUuid
} from '../_shared/moderationQueue.js';
import { createObjectStore, publicKeyFromUrl, removePublicEverywhere } from '../_shared/objectStore.js';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const admin = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
  auth: { persistSession: false, autoRefreshToken: false }
});
const QUARANTINE_BUCKET = 'quarantine';

const DEFAULT_ORIGINS = [
  'https://thememes.net',
  'https://www.thememes.net',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173'
];
const ENV_ORIGINS = (Deno.env.get('PUBLISH_ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const ORIGINS = ENV_ORIGINS.length ? ENV_ORIGINS : DEFAULT_ORIGINS;

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin'
  };
}

function json(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } });
}

async function takeDownFile(
  url: string | null,
  memeId: string,
  keepCopy: boolean,
  others: string[],
  purgeFailed: string[]
) {
  // Never touch a file another live meme still points at (e.g. a shared base image).
  if (others.includes(url ?? '')) return null;
  // T-039: the same file can be reached by its Supabase URL and its R2 URL, so compare keys too.
  const ownKey = publicKeyFromUrl(url ?? '')?.key;
  if (ownKey && others.some((o) => publicKeyFromUrl(o)?.key === ownKey)) return null;
  // T-039: `memes` files may sit on Supabase or on R2 (img.thememes.net). Archive from wherever
  // the URL points, then delete from both stores and purge the Cloudflare edge cache.
  const ref = publicKeyFromUrl(url ?? '');
  if (ref) {
    if (keepCopy) {
      const src = createObjectStore({ admin, supabaseBucket: 'memes', backend: ref.origin });
      const { data, contentType } = await src.download(ref.key);
      if (data) {
        await admin.storage
          .from(QUARANTINE_BUCKET)
          .upload(removedArchivePath(memeId, ref.key), data, {
            contentType: contentType || 'application/octet-stream',
            upsert: true
          })
          .catch(() => {});
      }
    }
    const { ok, purged } = await removePublicEverywhere([ref.key], { admin });
    if (purged === false) {
      // Legal (T-039): never fail silently. The file is deleted but may still be cached at the
      // Cloudflare edge for up to a day: log it and tell the moderator to purge it by hand.
      console.error(JSON.stringify({ event: 'cache_purge_failed', memeId, key: ref.key }));
      purgeFailed.push(url ?? ref.key);
    }
    return ok ? ref.key : null;
  }
  // Legacy public buckets other than `memes` (e.g. meme-images) stay on Supabase only.
  const obj = publicObjectFromUrl(url ?? '', SUPABASE_URL);
  if (!obj) return null;
  if (keepCopy) {
    const { data } = await admin.storage.from(obj.bucket).download(obj.path);
    if (data) {
      await admin.storage
        .from(QUARANTINE_BUCKET)
        .upload(removedArchivePath(memeId, obj.path), data, {
          contentType: data.type || 'application/octet-stream',
          upsert: true
        })
        .catch(() => {});
    }
  }
  const { error } = await admin.storage.from(obj.bucket).remove([obj.path]);
  return error ? null : obj.path;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  if (req.method !== 'POST') return json(req, 405, { ok: false, error: 'bad_request' });

  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: auth } = jwt ? await admin.auth.getUser(jwt) : { data: { user: null } };
  const user = auth?.user;
  if (!user) return json(req, 401, { ok: false, error: 'sign_in_required' });

  const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!profile || !['moderator', 'admin'].includes(profile.role)) {
    return json(req, 403, { ok: false, error: 'not_moderator' });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(req, 400, { ok: false, error: 'bad_request' });
  }
  // T-030 G7: moderators preview a held video through short-lived signed links (it is not public).
  // deno-lint-ignore no-explicit-any
  if ((body as any)?.action === 'held-preview') {
    // deno-lint-ignore no-explicit-any
    const memeId = String((body as any)?.memeId ?? '');
    if (!isUuid(memeId)) return json(req, 400, { ok: false, error: 'bad_request' });
    const { data: meme } = await admin.from('memes').select('id, media_type, image_url').eq('id', memeId).maybeSingle();
    const held = heldPathsForMeme(meme);
    if (!held) return json(req, 404, { ok: false, error: 'not_found' });
    const [{ data: v }, { data: p }] = await Promise.all([
      admin.storage.from(QUARANTINE_BUCKET).createSignedUrl(held.heldVideo, 600),
      admin.storage.from(QUARANTINE_BUCKET).createSignedUrl(held.heldPoster, 600)
    ]);
    return json(req, 200, { ok: true, video: v?.signedUrl ?? null, poster: p?.signedUrl ?? null });
  }

  const parsed = parseDecisionRequest(body);
  if (!parsed.ok) return json(req, 400, { ok: false, error: parsed.error });

  const { data: result, error } = await admin.rpc('mod_apply_decision_v2', {
    p_moderator: user.id,
    p_meme_id: parsed.memeId,
    p_comment_id: parsed.commentId,
    p_battle_entry_id: parsed.battleEntryId ?? null,
    p_reported_handle: parsed.reportedHandle ?? null,
    p_decision: parsed.decision,
    p_note: parsed.note
  });
  if (error || !result) return json(req, 500, { ok: false, error: 'server_error' });
  if (!result.ok) return json(req, result.error === 'not_found' ? 404 : 400, result);

  const files = { moved: [] as string[], deleted: [] as string[], purge_failed: [] as string[] };
  // IndexNow: an approved meme page is now public; a removed one now returns 410. Both need a recrawl.
  if (parsed.memeId) {
    const task = submitIndexNow([memeUrl(parsed.memeId)]);
    // deno-lint-ignore no-explicit-any
    const rt = (globalThis as any).EdgeRuntime;
    if (rt?.waitUntil) rt.waitUntil(task);
  }
  // T-030 G7: held videos live in the private quarantine bucket until a moderator decides.
  if (parsed.memeId) {
    const { data: meme } = await admin
      .from('memes')
      .select('id, media_type, image_url')
      .eq('id', parsed.memeId)
      .maybeSingle();
    const held = heldPathsForMeme(meme);
    if (held) {
      if (parsed.decision === 'approve') {
        for (const [from, to, type] of [
          [held.heldVideo, held.publicVideo, held.heldVideo.endsWith('.webm') ? 'video/webm' : 'video/mp4'],
          [held.heldPoster, held.publicPoster, 'image/webp']
        ]) {
          const { data: file } = await admin.storage.from(QUARANTINE_BUCKET).download(from);
          if (!file) continue;
          // Put the file where the meme row's URL already points, even if STORAGE_BACKEND
          // was switched while the video was held.
          const store = createObjectStore({
            admin,
            supabaseBucket: 'memes',
            backend: publicKeyFromUrl(meme?.image_url ?? '')?.origin
          });
          const { error: upErr } = await store.put(to, file, type, { cacheControl: '31536000', upsert: true });
          if (!upErr) {
            await admin.storage.from(QUARANTINE_BUCKET).remove([from]);
            files.moved.push(to);
          }
        }
      } else if (result.child) {
        await admin.storage.from(QUARANTINE_BUCKET).remove([held.heldVideo, held.heldPoster]);
        files.deleted.push(held.heldVideo, held.heldPoster);
      } else {
        // Keep a private copy for appeals, same place as other removed files.
        for (const from of [held.heldVideo, held.heldPoster]) {
          const { error: mvErr } = await admin.storage
            .from(QUARANTINE_BUCKET)
            .move(from, removedArchivePath(parsed.memeId, from));
          if (!mvErr) files.moved.push(from);
        }
      }
    }
  }
  if (parsed.memeId && parsed.decision !== 'approve') {
    const urls = [result.image_url, result.poster_url, result.base_image_url].filter(Boolean) as string[];
    // T-039: also look for other memes pointing at the same file through the other origin.
    const urlVariants = [...urls];
    for (const u of urls) {
      const key = publicKeyFromUrl(u)?.key;
      if (!key) continue;
      urlVariants.push(`${SUPABASE_URL.replace(/\/+$/, '')}/storage/v1/object/public/memes/${key}`);
      urlVariants.push(`https://img.thememes.net/${key}`);
    }
    const others: string[] = [];
    for (const col of ['image_url', 'base_image_url', 'poster_url']) {
      const { data: sharing } = await admin
        .from('memes')
        .select(col)
        .neq('id', parsed.memeId)
        .neq('status', 'removed')
        .in(col, urlVariants);
      for (const r of (sharing ?? []) as Record<string, string>[]) others.push(r[col]);
    }
    const keepCopy = !result.child;
    for (const url of new Set(urls)) {
      const done = await takeDownFile(url, parsed.memeId, keepCopy, others, files.purge_failed);
      if (done) (keepCopy ? files.moved : files.deleted).push(done);
    }
  }

  return json(req, 200, { ok: true, decision: parsed.decision, suspended_until: result.suspended_until, files });
});
