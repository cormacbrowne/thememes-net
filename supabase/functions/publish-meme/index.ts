// ==========================================
// Supabase Edge Function: publish-meme  (Phase 33 task 33.2)
//
// The ONLY way a meme reaches the public feed. The browser can no longer insert into
// `memes` or write to any storage bucket (see migration 20261115000002).
//
//   1. POST { action: 'sign-upload', count: 1|2 }
//        → { uploads: [{ path, token }] }  signed upload URLs into the PRIVATE `quarantine`
//          bucket, at server-chosen paths `<auth uid>/<uuid>`.
//   2. Browser uploads the file(s) with storage.from('quarantine').uploadToSignedUrl(...)
//      Publishing first moves them to server-only keys (inflight/<uuid>/…): the uploader's own paths
//      are never read, deleted or reused after that. A retry always uploads again.
//   3. POST { action: 'publish', path, basePath?, title, category, overlay, parentId?, rootId? }
//        → downloads from quarantine, checks size + magic bytes (PNG/JPEG/WebP/GIF only),
//          decodes and RE-ENCODES (strips EXIF/GPS, kills polyglots, caps at 1600 px),
//          SHA-256 + perceptual hash, image + text moderation (fail closed), then copies the
//          clean file to the public `memes` bucket under a server-chosen name and inserts the
//          row with user_id, status, hashes and moderation JSON. Quarantine files are deleted
//          afterwards, except zero-tolerance refusals: those are moved to the private evidence
//          bucket and never deleted here (T-042, SI 2026/268 reg. 8).
//
// Env (set automatically by Supabase): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
// Optional: PUBLISH_ALLOWED_ORIGINS (comma-separated) to override the CORS allow-list.
// Moderation (33.3 images, 33.4 text; see _shared/moderation.js): OPENAI_API_KEY secret.
//   Optional overrides: IMAGE_MODERATION_PROVIDER, TEXT_MODERATION_PROVIDER, SIGHTENGINE_*.
//   No key = everything pending (fail closed).
// Deploy: supabase functions deploy publish-meme
// ==========================================
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import * as Magick from 'npm:@imagemagick/magick-wasm@0.0.44';
import { memeUrl, submitIndexNow } from '../_shared/indexNow.js';
import {
  PUBLISH_LIMITS,
  PUBLISH_ERRORS,
  QUARANTINE_BUCKET,
  PUBLIC_BUCKET,
  buildQuarantinePath,
  cleanText,
  parsePublishRequest,
  sniffImageType,
  isVideoBytes,
  inspectGif,
  sha256Hex,
  decideStatus
} from '../_shared/publishCore.js';
import { transcodeImage } from '../_shared/imageCodec.js';
import { moderateImage, moderateText } from '../_shared/moderation.js';
import { IMAGE_MODERATION } from '../_shared/moderationConfig.js';
import { authorNameFor, isProfileSuspended } from '../_shared/identity.js';
import { verifyTurnstile, extractClientIp, ipHashFor, BOT_ERROR_MESSAGES } from '../_shared/rateLimitAndBot.js';
import { inspectAndCleanVideo, VIDEO_LIMITS, VIDEO_ERRORS } from '../_shared/videoInspect.js';
import { heldVideoPaths } from '../_shared/moderationQueue.js';
import { createObjectStore } from '../_shared/objectStore.js';
import { claimUploads, finishCase, preserveRefusedUpload, recordUnassigned } from '../_shared/evidence.js';

// The package's main entry is dist/index.js; the 32-bit WASM build sits at dist/x86/magick.wasm.
const wasmBytes = await Deno.readFile(
  new URL('x86/magick.wasm', import.meta.resolve('npm:@imagemagick/magick-wasm@0.0.44'))
);
await Magick.initializeImageMagick(wasmBytes);

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});
const publicStore = createObjectStore({ admin, supabaseBucket: PUBLIC_BUCKET });

const DEFAULT_ORIGINS = [
  'https://thememes.net',
  'https://www.thememes.net',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173'
];
const ALLOWED_ORIGINS = (Deno.env.get('PUBLISH_ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const ORIGINS = ALLOWED_ORIGINS.length ? ALLOWED_ORIGINS : DEFAULT_ORIGINS;

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Expose-Headers': 'Retry-After',
    Vary: 'Origin'
  };
}

function json(req: Request, status: number, body: unknown, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json', ...extraHeaders }
  });
}

// IndexNow: tell Bing & co. a new public meme page exists, without delaying the response.
function pingIndexNow(id: string) {
  const task = submitIndexNow([memeUrl(id)]);
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(task);
}

function fail(req: Request, status: number, error: string): Response {
  return json(req, status, { ok: false, error });
}

function publicUrl(path: string): string {
  return publicStore.publicUrl(path);
}

async function readQuarantine(path: string) {
  const { data, error } = await admin.storage.from(QUARANTINE_BUCKET).download(path);
  if (error || !data) return { error: PUBLISH_ERRORS.NOT_FOUND };
  if (data.size > PUBLISH_LIMITS.MAX_UPLOAD_BYTES) return { error: PUBLISH_ERRORS.TOO_LARGE };
  const bytes = new Uint8Array(await data.arrayBuffer());
  if (isVideoBytes(bytes)) return { error: PUBLISH_ERRORS.VIDEO_PAUSED };
  const type = sniffImageType(bytes);
  if (!type) return { error: PUBLISH_ERRORS.UNSUPPORTED };
  if (type === 'gif') {
    if (bytes.length > PUBLISH_LIMITS.MAX_GIF_BYTES) return { error: PUBLISH_ERRORS.GIF_TOO_LARGE };
    const gifInfo = inspectGif(bytes);
    if (!gifInfo.valid) return { error: PUBLISH_ERRORS.UNDECODABLE };
    if (gifInfo.frames > PUBLISH_LIMITS.MAX_GIF_FRAMES || gifInfo.durationSec > PUBLISH_LIMITS.MAX_GIF_SEC) {
      return { error: PUBLISH_ERRORS.GIF_TOO_LONG };
    }
  }
  return { bytes, type };
}

async function putPublic(path: string, data: Uint8Array, contentType: string) {
  const { error, url } = await publicStore.put(path, data, contentType, {
    cacheControl: '31536000',
    upsert: false
  });
  if (error || !url) throw new Error(PUBLISH_ERRORS.SERVER);
  return url;
}

async function putHeld(path: string, data: Uint8Array, contentType: string) {
  const { error } = await admin.storage
    .from(QUARANTINE_BUCKET)
    .upload(path, data, { contentType, upsert: false });
  if (error) throw new Error(PUBLISH_ERRORS.SERVER);
}

// 33.5: count refused uploads for the moderators' daily digest (never blocks the reply).
async function logRejection(userId: string, kind: string, detail: string | null) {
  try {
    await admin.from('upload_rejections').insert({ user_id: userId, kind, detail });
  } catch {
    // logging only
  }
}

// T-042: a zero-tolerance hit. The files are kept (private evidence bucket), never published. If
// anything fails they stay untouched in the private quarantine bucket (inflight/…) and the owner is
// alerted. Returns true only when a case is open.
async function keepRefusedUpload(args: {
  userId: string;
  paths: string[];
  sha256: string;
  phash: string | null;
  provider: string | null;
  categories: unknown;
  content: unknown;
}) {
  try {
    const { caseId } = await preserveRefusedUpload({ admin, ...args });
    if (!caseId) return false;
    const task = finishCase({ admin, caseId, supabaseUrl: SUPABASE_URL });
    // deno-lint-ignore no-explicit-any
    const rt = (globalThis as any).EdgeRuntime;
    if (rt?.waitUntil) rt.waitUntil(task);
    else await task;
    return true;
  } catch {
    await recordUnassigned(admin, { event: 'evidence_failed', userId: args.userId, keys: args.paths, sha256: args.sha256 });
    return false;
  }
}

/** Is this refused image part of a live child-safety case? `null` = could not tell. */
async function matchesCase(sha256: string, phash: string | null): Promise<boolean | null> {
  const { data, error } = await admin.rpc('csea_hash_match', {
    p_sha256: sha256,
    p_phash: phash,
    p_max_distance: IMAGE_MODERATION.bannedPhashMaxDistance
  });
  return error ? null : data === true;
}

async function ensureCallerProfile(userId: string) {
  await admin.from('profiles').upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true });
  const { data } = await admin
    .from('profiles')
    .select('id, username, role, strikes, suspended_until, age_16_plus')
    .eq('id', userId)
    .maybeSingle();
  return data ?? null;
}

async function handleSignUpload(req: Request, userId: string, body: Record<string, unknown>) {
  const isVideo = body?.kind === 'video';
  if (!isVideo && typeof body?.mimeType === 'string' && body.mimeType.toLowerCase().startsWith('video/')) {
    return fail(req, 415, PUBLISH_ERRORS.VIDEO_PAUSED);
  }
  const bot = await verifyTurnstile({
    token: typeof body?.turnstileToken === 'string' ? body.turnstileToken : '',
    remoteIp: extractClientIp(req.headers),
    env: Deno.env
  });
  if (!bot.ok) {
    return json(req, bot.error === 'bot_check_unavailable' ? 503 : 403, {
      ok: false,
      error: bot.error,
      message: BOT_ERROR_MESSAGES[bot.error] || BOT_ERROR_MESSAGES.bot_check_failed
    });
  }

  const ipHash = await ipHashFor(req.headers);
  const { data: uploadQuota, error: uqErr } = await admin.rpc('check_and_record_rate_limit', {
    p_user_id: userId,
    p_action: 'upload',
    p_ip_hash: ipHash,
    p_record: false
  });
  if (uqErr) return fail(req, 500, PUBLISH_ERRORS.SERVER);
  if (!uploadQuota?.ok) {
    return json(req, 429, uploadQuota, {
      'Retry-After': String(uploadQuota?.retry_after_seconds || 60)
    });
  }

  const { data: signRl, error: signRlErr } = await admin.rpc('check_and_record_rate_limit', {
    p_user_id: userId,
    p_action: 'upload_sign',
    p_ip_hash: ipHash,
    p_record: true
  });
  if (signRlErr) return fail(req, 500, PUBLISH_ERRORS.SERVER);
  if (!signRl?.ok) {
    return json(req, 429, signRl, {
      'Retry-After': String(signRl?.retry_after_seconds || 60)
    });
  }

  // 36.V: a video takes 1 slot for the clip + 1 per moderation frame (first frame = poster).
  const frameCount = Math.min(VIDEO_LIMITS.MAX_FRAMES, Math.max(1, Math.floor(Number(body.frames) || 1)));
  const count = isVideo ? 1 + frameCount : body.count === 2 ? 2 : 1;
  const uploads = [];
  for (let i = 0; i < count; i += 1) {
    const path = buildQuarantinePath(userId, crypto.randomUUID());
    const { data, error } = await admin.storage.from(QUARANTINE_BUCKET).createSignedUploadUrl(path);
    if (error || !data) return fail(req, 500, PUBLISH_ERRORS.SERVER);
    uploads.push({ path, token: data.token });
  }
  return json(req, 200, {
    ok: true,
    uploads,
    maxBytes: isVideo ? VIDEO_LIMITS.MAX_BYTES : PUBLISH_LIMITS.MAX_UPLOAD_BYTES
  });
}

// ==========================================
// 36.V Stage 1: video memes. The clip is never decoded here (2 s CPU budget): it is checked and
// cleaned at the container level (videoInspect.js), the browser-made frames are re-encoded and
// moderated like images, and the meme is ALWAYS held `pending` for a moderator because those
// frames come from the browser and cannot be trusted on their own.
// ==========================================
async function readQuarantineVideo(path: string) {
  const { data, error } = await admin.storage.from(QUARANTINE_BUCKET).download(path);
  if (error || !data) return { error: PUBLISH_ERRORS.NOT_FOUND };
  if (data.size > VIDEO_LIMITS.MAX_BYTES) return { error: VIDEO_ERRORS.TOO_LARGE };
  const bytes = new Uint8Array(await data.arrayBuffer());
  const res = inspectAndCleanVideo(bytes);
  if (!res.ok) return { error: res.error };
  return { bytes, res };
}

async function handlePublishVideo(
  req: Request,
  user: { id: string; is_anonymous?: boolean; email?: string; user_metadata?: Record<string, unknown> },
  // deno-lint-ignore no-explicit-any
  input: any,
  profile: { id?: string; username?: string | null; role?: string; suspended_until?: string | null; age_16_plus?: boolean | null } | null
) {
  const claimed: string[] = []; // only what THIS request took; nothing else is ever deleted here
  // T-042: set before anything else once a file may be evidence; `finally` must then leave it alone.
  let evidence = false;
  try {
    const ipHash = await ipHashFor(req.headers);
    const { data: pubRl, error: pubRlErr } = await admin.rpc('check_and_record_rate_limit', {
      p_user_id: user.id,
      p_action: 'upload',
      p_ip_hash: ipHash,
      p_record: true
    });
    if (pubRlErr) return fail(req, 500, PUBLISH_ERRORS.SERVER);
    if (!pubRl?.ok) {
      return json(req, 429, pubRl, { 'Retry-After': String(pubRl?.retry_after_seconds || 60) });
    }

    if (!(await claimUploads(admin, [input.path, ...input.framePaths], claimed))) {
      return fail(req, 415, PUBLISH_ERRORS.NOT_FOUND);
    }
    const [clipKey, ...frameKeys] = claimed;
    const clip = await readQuarantineVideo(clipKey);
    if (clip.error) return fail(req, clip.error === VIDEO_ERRORS.TOO_LARGE ? 413 : 415, clip.error);
    const durationSec = clip.res.durationSec ?? input.durationSec;
    if (durationSec != null && durationSec > VIDEO_LIMITS.MAX_SEC + 0.75) {
      return fail(req, 415, VIDEO_ERRORS.TOO_LONG);
    }

    // Moderation frames: decoded + re-encoded like any still (also proves they are real images).
    const frames = [];
    for (const fp of frameKeys) {
      const f = await readQuarantine(fp);
      if (f.error || f.type === 'gif') return fail(req, 415, PUBLISH_ERRORS.UNDECODABLE);
      try {
        frames.push(transcodeImage(Magick, f.bytes, f.type));
      } catch {
        return fail(req, 415, PUBLISH_ERRORS.UNDECODABLE);
      }
    }
    const poster = frames[0];
    const sha256 = await sha256Hex(clip.bytes);

    const banCheck = await admin.rpc('is_banned_image', {
      p_sha256: sha256,
      p_phash: poster.phash,
      p_max_distance: IMAGE_MODERATION.bannedPhashMaxDistance
    });
    if (banCheck.data === true) {
      evidence = true; // until we know it is not
      const match = await matchesCase(sha256, poster.phash);
      if (match === false) evidence = false;
      if (match) {
        await keepRefusedUpload({
          userId: user.id,
          paths: claimed,
          sha256,
          phash: poster.phash,
          provider: 'hash_match',
          categories: null,
          content: { title: input.title, category: input.category, overlay: input.overlay, texts: input.texts, uploaded: new Date().toISOString() }
        });
      } else if (match === null) {
        await recordUnassigned(admin, { event: 'hash_check_failed', userId: user.id, keys: claimed, sha256 });
      }
      await logRejection(user.id, 'banned_hash', null);
      return json(req, 422, { ok: false, error: PUBLISH_ERRORS.REJECTED, status: 'rejected' });
    }

    const { data: modCfg } = await admin
      .from('moderation_settings')
      .select('extra_blocked_terms')
      .eq('id', 1)
      .maybeSingle();
    const extraTerms = Array.isArray(modCfg?.extra_blocked_terms) ? modCfg.extra_blocked_terms : [];

    const samples = frames.flatMap((f) => f.samples ?? []);
    const [imageVerdict, textVerdict] = await Promise.all([
      moderateImage({ samples, env: Deno.env }),
      moderateText({ texts: input.texts, env: Deno.env, extraTerms })
    ]);
    const autoStatus = decideStatus(imageVerdict, textVerdict);
    const moderation = {
      image: imageVerdict,
      text: textVerdict,
      video: { container: clip.res.container, durationSec, stripped: clip.res.stripped, frames: frames.length, auto: autoStatus },
      checked_at: new Date().toISOString()
    };

    if (autoStatus === 'rejected') {
      if (imageVerdict.zeroTolerance) evidence = true;
      if (imageVerdict.decision === 'reject') {
        // Evidence first. No case = no ban, so a resubmission is judged (and kept) again.
        let caseOpen = true;
        if (imageVerdict.zeroTolerance) {
          caseOpen = await keepRefusedUpload({
            userId: user.id,
            paths: claimed,
            sha256,
            phash: poster.phash,
            provider: imageVerdict.provider ?? null,
            categories: imageVerdict.categories ?? null,
            content: { title: input.title, category: input.category, overlay: input.overlay, texts: input.texts, uploaded: new Date().toISOString(), moderation }
          });
        }
        if (caseOpen) {
          await admin
            .from('banned_hashes')
            .upsert(
              { sha256, phash: poster.phash, reason: `auto_reject:${(imageVerdict.flagged ?? []).join(',')}`, source: 'publish-meme' },
              { onConflict: 'sha256', ignoreDuplicates: true }
            );
        }
      }
      const detail = textVerdict.decision === 'reject' ? textVerdict.category ?? 'rules' : 'image';
      await logRejection(user.id, detail === 'image' ? 'video' : 'text', detail);
      return json(req, 422, { ok: false, error: PUBLISH_ERRORS.REJECTED, status: 'rejected', detail });
    }
    // Stage 1: browser-made frames are never enough to auto-approve a video.
    const status = 'pending';

    let category = input.category;
    if (input.requestedCategory && input.requestedCategory !== category) {
      const { data: cat } = await admin
        .from('meme_categories')
        .select('id')
        .eq('id', input.requestedCategory)
        .eq('active', true)
        .maybeSingle();
      if (cat?.id) category = cat.id;
    }

    const id = crypto.randomUUID();
    const ext = clip.res.container === 'webm' ? 'webm' : 'mp4';
    // T-030 G7: a held video is NOT public before review. The clip and poster wait in the private
    // quarantine bucket (held/…); the `moderate` function moves them to the public URLs below
    // only when a moderator approves. The row already carries those final public URLs.
    const held = heldVideoPaths(id, ext);
    const videoType = ext === 'webm' ? 'video/webm' : 'video/mp4';
    await putHeld(held.heldVideo, clip.res.cleaned, videoType);
    await putHeld(held.heldPoster, poster.data, 'image/webp');
    const videoUrl = publicUrl(held.publicVideo);
    const posterUrl = publicUrl(held.publicPoster);
    const w = Math.round(input.width || poster.width || 0) || null;
    const h = Math.round(input.height || poster.height || 0) || null;

    const row = {
      id,
      title: input.title,
      category,
      image_url: videoUrl,
      author_name: authorNameFor(user, profile),
      user_id: user.id,
      score: 0, // real counts only: DB trigger also forces 0 on insert (plan 1.1)
      generation: 0,
      media_type: 'video',
      poster_url: posterUrl,
      width: w,
      height: h,
      duration_sec: durationSec != null ? Math.round(durationSec * 10) / 10 : null,
      overlay: input.overlay,
      base_image_url: null,
      status,
      sha256,
      phash: poster.phash,
      moderation
    };
    const { data: inserted, error } = await admin.from('memes').insert(row).select().single();
    if (error || !inserted) {
      await admin.storage.from(QUARANTINE_BUCKET).remove([held.heldVideo, held.heldPoster]);
      return fail(req, 500, PUBLISH_ERRORS.SERVER);
    }
    // Only the uploader gets short-lived links so they can see their own held video.
    const [{ data: sv }, { data: sp }] = await Promise.all([
      admin.storage.from(QUARANTINE_BUCKET).createSignedUrl(held.heldVideo, 3600),
      admin.storage.from(QUARANTINE_BUCKET).createSignedUrl(held.heldPoster, 3600)
    ]);
    const ownView = { ...inserted, image_url: sv?.signedUrl ?? inserted.image_url, poster_url: sp?.signedUrl ?? inserted.poster_url };
    return json(req, 200, { ok: true, status, meme: ownView });
  } catch {
    return fail(req, 500, PUBLISH_ERRORS.SERVER);
  } finally {
    if (!evidence && claimed.length) await admin.storage.from(QUARANTINE_BUCKET).remove(claimed).catch(() => {});
  }
}

async function handlePublish(
  req: Request,
  user: { id: string; is_anonymous?: boolean; email?: string; user_metadata?: Record<string, unknown> },
  body: Record<string, unknown>,
  profile: { id?: string; username?: string | null; role?: string; suspended_until?: string | null; age_16_plus?: boolean | null } | null
) {
  const parsed = parsePublishRequest(body, user.id);
  if (!parsed.ok) return fail(req, 400, parsed.error);
  const input = parsed.value;
  if (input.kind === 'video') return handlePublishVideo(req, user, input, profile);
  const claimed: string[] = []; // only what THIS request took; nothing else is ever deleted here

  // T-042: set before anything else once a file may be evidence; `finally` must then leave it alone.
  let evidence = false;
  try {
    const ipHash = await ipHashFor(req.headers);
    const { data: pubRl, error: pubRlErr } = await admin.rpc('check_and_record_rate_limit', {
      p_user_id: user.id,
      p_action: 'upload',
      p_ip_hash: ipHash,
      p_record: true
    });
    if (pubRlErr) return fail(req, 500, PUBLISH_ERRORS.SERVER);
    if (!pubRl?.ok) {
      return json(req, 429, pubRl, {
        'Retry-After': String(pubRl?.retry_after_seconds || 60)
      });
    }

    if (!(await claimUploads(admin, [input.path, input.basePath].filter(Boolean) as string[], claimed))) {
      return fail(req, 415, PUBLISH_ERRORS.NOT_FOUND);
    }
    const [mainKey, baseKey] = claimed;
    const main = await readQuarantine(mainKey);
    if (main.error) {
      const tooLarge = main.error === PUBLISH_ERRORS.TOO_LARGE || main.error === PUBLISH_ERRORS.GIF_TOO_LARGE;
      return fail(req, tooLarge ? 413 : 415, main.error);
    }

    let clean;
    try {
      clean = transcodeImage(Magick, main.bytes, main.type);
    } catch (err) {
      const code = (err as { code?: string }).code ?? PUBLISH_ERRORS.UNDECODABLE;
      return fail(req, code === PUBLISH_ERRORS.GIF_TOO_LARGE ? 413 : 415, code);
    }
    const sha256 = await sha256Hex(main.bytes);

    // Optional clean "base" (image without captions) used by Remix. Never fatal.
    let base = null;
    if (baseKey) {
      const b = await readQuarantine(baseKey);
      if (!b.error && b.type !== 'gif') {
        try {
          base = transcodeImage(Magick, b.bytes, b.type);
        } catch {
          base = null;
        }
      }
    }

    // 33.3: known-bad images (exact SHA-256 or near-identical dHash) are refused instantly,
    // without calling the moderation API. A failed lookup can never lead to approval.
    const banCheck = await admin.rpc('is_banned_image', {
      p_sha256: sha256,
      p_phash: clean.phash,
      p_max_distance: IMAGE_MODERATION.bannedPhashMaxDistance
    });
    if (banCheck.data === true) {
      evidence = true; // until we know it is not
      const match = await matchesCase(sha256, clean.phash);
      if (match === false) evidence = false;
      if (match) {
        await keepRefusedUpload({
          userId: user.id,
          paths: claimed,
          sha256,
          phash: clean.phash,
          provider: 'hash_match',
          categories: null,
          content: { title: input.title, category: input.category, overlay: input.overlay, texts: input.texts, uploaded: new Date().toISOString() }
        });
      } else if (match === null) {
        await recordUnassigned(admin, { event: 'hash_check_failed', userId: user.id, keys: claimed, sha256 });
      }
      await logRejection(user.id, 'banned_hash', null);
      return json(req, 422, { ok: false, error: PUBLISH_ERRORS.REJECTED, status: 'rejected' });
    }

    const { data: modCfg } = await admin
      .from('moderation_settings')
      .select('extra_blocked_terms')
      .eq('id', 1)
      .maybeSingle();
    const extraTerms = Array.isArray(modCfg?.extra_blocked_terms) ? modCfg.extra_blocked_terms : [];

    // The published file AND the optional Remix base are both public, so both are moderated.
    const samples = [...(clean.samples ?? []), ...(base?.samples ?? [])];
    const [rawImageVerdict, textVerdict] = await Promise.all([
      moderateImage({ samples, env: Deno.env }),
      moderateText({ texts: input.texts, env: Deno.env, extraTerms })
    ]);
    const imageVerdict =
      banCheck.error && rawImageVerdict.decision === 'approve'
        ? { ...rawImageVerdict, decision: 'review', reason: 'ban_check_failed' }
        : rawImageVerdict;
    const status = decideStatus(imageVerdict, textVerdict);
    const moderation = { image: imageVerdict, text: textVerdict, checked_at: new Date().toISOString() };

    if (status === 'rejected') {
      if (imageVerdict.zeroTolerance) evidence = true;
      if (imageVerdict.decision === 'reject') {
        // Remember the image so re-uploads are refused instantly. No image bytes are kept.
        // Evidence first. No case = no ban, so a resubmission is judged (and kept) again.
        let caseOpen = true;
        if (imageVerdict.zeroTolerance) {
          // Suspected sexual content involving a minor: never published; moved to the private
          // evidence bucket and logged for the owner's legal reporting procedure.
          caseOpen = await keepRefusedUpload({
            userId: user.id,
            paths: claimed,
            sha256,
            phash: clean.phash,
            provider: imageVerdict.provider ?? null,
            categories: imageVerdict.categories ?? null,
            content: { title: input.title, category: input.category, overlay: input.overlay, texts: input.texts, uploaded: new Date().toISOString(), moderation }
          });
        }
        if (caseOpen) {
          await admin
            .from('banned_hashes')
            .upsert(
              { sha256, phash: clean.phash, reason: `auto_reject:${(imageVerdict.flagged ?? []).join(',')}`, source: 'publish-meme' },
              { onConflict: 'sha256', ignoreDuplicates: true }
            );
        }
      }
      // detail tells the uploader what to fix: links | personal_info | impersonation | hate |
      // threat | sexual | spam | rules (OpenAI) | image
      const detail = textVerdict.decision === 'reject' ? textVerdict.category ?? 'rules' : 'image';
      await logRejection(user.id, detail === 'image' ? 'image' : 'text', detail);
      return json(req, 422, { ok: false, error: PUBLISH_ERRORS.REJECTED, status, detail });
    }

    // Lineage: generation and root come from the (approved) parent row, not the request.
    let parentId = null;
    let rootId = null;
    let generation = 0;
    if (input.parentId) {
      const { data: parent } = await admin
        .from('memes')
        .select('id, generation, root_meme_id, status')
        .eq('id', input.parentId)
        .maybeSingle();
      if (parent && parent.status === 'approved') {
        parentId = parent.id;
        rootId = parent.root_meme_id || parent.id;
        generation = (parent.generation || 0) + 1;
      }
    }

    // Owner-added categories live in public.meme_categories (managed from /admin).
    let category = input.category;
    if (input.requestedCategory && input.requestedCategory !== category) {
      const { data: cat } = await admin
        .from('meme_categories')
        .select('id')
        .eq('id', input.requestedCategory)
        .eq('active', true)
        .maybeSingle();
      if (cat?.id) category = cat.id;
    }

    const id = crypto.randomUUID();
    const imageUrl = await putPublic(`u/${id}.${clean.ext}`, clean.data, clean.contentType);
    const posterUrl = clean.poster
      ? await putPublic(`posters/${id}.${clean.poster.ext}`, clean.poster.data, clean.poster.contentType)
      : null;
    const baseImageUrl = base ? await putPublic(`bases/${id}.${base.ext}`, base.data, base.contentType) : null;

    const row = {
      id,
      title: input.title,
      category,
      image_url: imageUrl,
      author_name: authorNameFor(user, profile),
      user_id: user.id,
      score: 0, // real counts only: DB trigger also forces 0 on insert (plan 1.1)
      parent_meme_id: parentId,
      root_meme_id: rootId,
      generation,
      media_type: clean.kind,
      poster_url: posterUrl,
      width: clean.width,
      height: clean.height,
      overlay: input.overlay,
      base_image_url: baseImageUrl ?? (clean.kind === 'gif' ? imageUrl : null),
      is_bounty: Boolean(input.isBounty),
      bounty_id: input.bountyId,
      status,
      sha256,
      phash: clean.phash,
      moderation
    };
    const { data: inserted, error } = await admin.from('memes').insert(row).select().single();
    if (error || !inserted) {
      await publicStore.remove([`u/${id}.${clean.ext}`, `posters/${id}.webp`, `bases/${id}.webp`]);
      return fail(req, 500, PUBLISH_ERRORS.SERVER);
    }

    if (input.isBounty && input.bountyId && input.bountyId.startsWith('battle-')) {
      const battleDate = input.bountyId.slice('battle-'.length);
      const layerTexts = (input.overlay?.layers || [])
        .map((l: Record<string, unknown>) => String(l?.text || '').trim())
        .filter(Boolean);
      const topText = layerTexts[0] || input.title;
      const bottomText = layerTexts.length > 1 ? layerTexts.slice(1).join(' / ') : '';
      await admin.from('caption_battle_entries').insert({
        battle_date: battleDate,
        template_id: cleanText(body.templateId || 'tpl-drake-compare', 64) || 'tpl-drake-compare',
        user_id: user.id,
        author_name: inserted.author_name,
        top_text: topText.slice(0, 140),
        bottom_text: bottomText.slice(0, 140),
        meme_id: inserted.id,
        status: inserted.status,
        moderation
      });
    }
    if (inserted.status === 'approved') pingIndexNow(inserted.id);
    return json(req, 200, { ok: true, status, meme: inserted });
  } catch {
    return fail(req, 500, PUBLISH_ERRORS.SERVER);
  } finally {
    if (!evidence && claimed.length) await admin.storage.from(QUARANTINE_BUCKET).remove(claimed).catch(() => {});
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return fail(req, 405, PUBLISH_ERRORS.BAD_REQUEST);

  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: auth } = jwt ? await admin.auth.getUser(jwt) : { data: { user: null } };
  const user = auth?.user;
  if (!user) return fail(req, 401, PUBLISH_ERRORS.SIGN_IN_REQUIRED);

  const profile = await ensureCallerProfile(user.id);
  if (isProfileSuspended(profile)) {
    return json(req, 403, {
      ok: false,
      error: 'suspended',
      suspended_until: profile?.suspended_until ?? null
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(req, 400, PUBLISH_ERRORS.BAD_REQUEST);
  }

  // T-030 (D-010 D1(a)): picture and video uploads need a real account. Anonymous sessions can
  // still vote and comment (other functions/RPCs), but never upload.
  if (user.is_anonymous) return fail(req, 403, PUBLISH_ERRORS.ACCOUNT_REQUIRED);

  // D-010 D2: self-declared 16+ before the first upload. Only a yes/no flag and its time are
  // stored (profiles.age_16_plus / age_16_declared_at), never a date of birth.
  if (profile?.age_16_plus !== true) {
    if (body?.action !== 'sign-upload' || body?.ageConfirmed16 !== true) {
      return fail(req, 403, PUBLISH_ERRORS.AGE_REQUIRED);
    }
    const { error: ageErr } = await admin
      .from('profiles')
      .update({ age_16_plus: true, age_16_declared_at: new Date().toISOString() })
      .eq('id', user.id);
    if (ageErr) return fail(req, 500, PUBLISH_ERRORS.SERVER);
  }

  if (body?.action === 'sign-upload') return handleSignUpload(req, user.id, body);
  if (body?.action === 'publish') return handlePublish(req, user, body, profile);
  return fail(req, 400, PUBLISH_ERRORS.BAD_REQUEST);
});
