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
//   * reports for "Involves a child" (T-042, SI 2026/268 reg. 8): moved to the PRIVATE evidence
//     bucket, which moderators cannot read or preview.
// Nothing is deleted before its copy is read back and verified (_shared/evidence.js).
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (automatic).
// ==========================================
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { memeUrl, submitIndexNow } from '../_shared/indexNow.js';
import {
  parseDecisionRequest,
  heldPathsForMeme,
  isUuid
} from '../_shared/moderationQueue.js';
import { createObjectStore, publicKeyFromUrl } from '../_shared/objectStore.js';
import { alertPreservation, preserveUserFiles, takeDownMeme } from '../_shared/evidence.js';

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

// deno-lint-ignore no-explicit-any
function inBackground(task: Promise<any>) {
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(task);
}

/** T-042: the child-safety case of a target, if any. `error` = we could not tell. */
async function caseFor(column: 'meme_id' | 'comment_id' | 'battle_entry_id' | 'subject_user_id', id: string) {
  const { data, error } = await admin
    .from('csea_cases')
    .select('id, status')
    .eq(column, id)
    .neq('status', 'closed_no_report')
    .order('created_at', { ascending: false })
    .limit(1);
  return { caseId: (data?.[0]?.id as string | undefined) ?? null, error: Boolean(error) };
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
    // T-042: no preview of anything in a child-safety case (fails closed).
    const existing = await caseFor('meme_id', memeId);
    if (existing.error || existing.caseId) return json(req, 404, { ok: false, error: 'not_found' });
    if (!held) return json(req, 404, { ok: false, error: 'not_found' });
    const [{ data: v }, { data: p }] = await Promise.all([
      admin.storage.from(QUARANTINE_BUCKET).createSignedUrl(held.heldVideo, 600),
      admin.storage.from(QUARANTINE_BUCKET).createSignedUrl(held.heldPoster, 600)
    ]);
    return json(req, 200, { ok: true, video: v?.signedUrl ?? null, poster: p?.signedUrl ?? null });
  }

  const parsed = parseDecisionRequest(body);
  if (!parsed.ok) return json(req, 400, { ok: false, error: parsed.error });

  // T-042: content in a child-safety case stays down until the owner closes the case.
  const targetColumn = parsed.memeId ? 'meme_id' : parsed.commentId ? 'comment_id' : parsed.battleEntryId ? 'battle_entry_id' : null;
  const targetId = parsed.memeId ?? parsed.commentId ?? parsed.battleEntryId ?? '';
  const before = targetColumn ? await caseFor(targetColumn, targetId) : { caseId: null, error: false };
  if (parsed.decision === 'approve') {
    if (before.error) return json(req, 500, { ok: false, error: 'server_error' });
    if (before.caseId) return json(req, 409, { ok: false, error: 'case_open' });
  }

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

  const files = { moved: [] as string[], deleted: [] as string[], purge_failed: [] as string[], archive_failed: [] as string[] };
  // IndexNow: an approved meme page is now public; a removed one now returns 410. Both need a recrawl.
  if (parsed.memeId) {
    inBackground(submitIndexNow([memeUrl(parsed.memeId)]));
  }
  // T-030 G7: held videos live in the private quarantine bucket until a moderator decides.
  if (parsed.memeId && parsed.decision === 'approve') {
    const { data: meme } = await admin
      .from('memes')
      .select('id, media_type, image_url')
      .eq('id', parsed.memeId)
      .maybeSingle();
    const held = heldPathsForMeme(meme);
    if (held) {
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
    }
  }
  if (parsed.decision !== 'approve') {
    // `before.error`: we could not tell, so use the strict path.
    const child = Boolean(result.child || before.caseId || before.error);
    let caseId: string | null = null;
    if (child) {
      const found = targetColumn
        ? await caseFor(targetColumn, targetId)
        : result.owner
          ? await caseFor('subject_user_id', result.owner)
          : { caseId: null, error: false };
      caseId = found.caseId;
      if (!caseId) await alertPreservation(admin, { event: 'case_not_found', memeId: parsed.memeId });
    }
    if (parsed.memeId) {
      const { data: row } = await admin.from('memes').select('media_type').eq('id', parsed.memeId).maybeSingle();
      const meme = {
        id: parsed.memeId,
        media_type: row?.media_type ?? (/\.(mp4|webm)(?:$|\?)/i.test(String(result.image_url ?? '')) ? 'video' : null),
        image_url: result.image_url,
        poster_url: result.poster_url,
        base_image_url: result.base_image_url
      };
      try {
        const done = await takeDownMeme({ admin, meme, caseId, child, supabaseUrl: SUPABASE_URL });
        files.moved.push(...done.archived);
        files.archive_failed.push(...done.failed);
        if (child && !done.archived.length && !done.failed.length) {
          await alertPreservation(admin, { event: 'no_file_found_to_preserve', caseId, memeId: parsed.memeId, count: 0 });
        }
        // Legal (T-039): the file is gone but may still be cached at the Cloudflare edge for up to
        // a day: log it and tell the moderator to purge it by hand.
        for (const key of done.purgeFailed) {
          console.error(JSON.stringify({ event: 'cache_purge_failed', memeId: parsed.memeId }));
          files.purge_failed.push(`https://img.thememes.net/${key}`);
        }
      } catch {
        // The decision itself is saved (the post is hidden) and nothing unverified was deleted.
        files.archive_failed.push('unknown');
        await alertPreservation(admin, { event: child ? 'evidence_failed' : 'archive_failed', caseId, memeId: parsed.memeId });
      }
    }
    // Reg. 8(2)(a): copy the account's other recent files without keeping the moderator waiting.
    if (caseId) inBackground(preserveUserFiles({ admin, caseId, supabaseUrl: SUPABASE_URL }));
  }

  return json(req, 200, { ok: true, decision: parsed.decision, suspended_until: result.suspended_until, files });
});
