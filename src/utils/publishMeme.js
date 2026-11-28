// ==========================================
// SINGLE PUBLISH PATH — Phase 33 task 33.2: thin client for the `publish-meme` Edge Function.
// The browser can no longer write to Storage or insert into `memes`. It asks the function for
// signed upload URLs into the PRIVATE `quarantine` bucket, uploads there, then asks the
// function to check, re-encode, moderate and publish. See supabase/functions/publish-meme.
// ==========================================
import { guessContentType } from './mediaPipeline.js';
import { sanitizeUserText, sanitizeOverlayPayload } from './securityGuard.js';
import { PUBLIC_UPLOADS_ENABLED, UPLOADS_PAUSED_ERROR } from '../config/featureFlags.js';
import { precheckTexts, TEXT_REJECTION_MESSAGES } from './serverWrites.js';
import { checkUploadGate } from './ageGate.js';
import { getTurnstileToken } from './turnstile.js';
import { BOT_ERROR_MESSAGES, formatRateLimitMessage } from '../../supabase/functions/_shared/rateLimitAndBot.js';

/** T-014: posted videos are re-recorded at ~1.8 Mbps (forgeEngine), so 30 s lands near 7 MB. 12 MB is the ceiling. */
export const VIDEO_UPLOAD_MAX_BYTES = 12 * 1024 * 1024;

export const PUBLISH_FUNCTION = 'publish-meme';

/** Where "House Rules" links point (page arrives in task 33.11). */
export const RULES_PATH = '/rules';

/** Uploader-facing states while and after the server checks a meme (task 33.3). */
export const CHECKING_MESSAGE = '🕵️ Checking your meme… usually a few seconds';
export const LIVE_MESSAGE = '✅ Live! Your meme is on the feed.';
export const PENDING_REVIEW_MESSAGE =
  '⏳ Our robots want a second look. Only you can see it until a moderator approves it.';
/** 36.V Stage 1: every video waits for a moderator. */
export const VIDEO_PENDING_MESSAGE =
  '🎬 Your video is with the moderators — usually live within a few hours. Only you can see it until then.';
export const VIDEO_PREPARING_MESSAGE = '🎬 Getting your video ready… it plays through once, keep this open.';

/** Friendly copy for every error code publishMeme can throw (err.message is the code). */
export const PUBLISH_ERROR_MESSAGES = {
  sign_in_required: '🔑 Sign in to post memes to the live feed (you can still download yours).',
  account_required: '🔑 Make a free account (or sign in) to post pictures and videos. You can still vote and comment.',
  age_required: '🎂 Please confirm your age before your first post.',
  age_locked: '🎂 Posting is not available on this device right now.',
  suspended: '🚫 Your account is currently suspended from posting memes.',
  rate_limited: '⏳ Cool your jets, speed racer. Try again in a moment.',
  ...BOT_ERROR_MESSAGES,
  video_paused: '🎬 Video memes are coming back soon — post a still or a GIF for now.',
  video_unsupported: '🎬 This browser cannot prepare videos. Try Safari or Chrome, or post a GIF.',
  video_too_large: '⚠️ That video is too heavy after preparing (max 12MB) — try a shorter clip.',
  video_too_long: '⚠️ Videos can be up to 30 seconds long.',
  video_tracks: '⚠️ That video has extra data tracks we cannot post. Try exporting it again as a normal MP4.',
  video_metadata: '⚠️ That video carries hidden metadata we cannot remove. Try exporting it again as MP4.',
  too_large: '⚠️ That file is too big — keep it under 15MB.',
  gif_too_large: '⚠️ GIFs must be 8MB or smaller.',
  gif_too_long: '⚠️ GIFs must be 10 seconds or shorter (max 300 frames).',
  unsupported_type: '⚠️ Only PNG, JPG, WebP or GIF files can be posted.',
  undecodable: '⚠️ We could not read that image. Try saving it as PNG or JPG.',
  too_many_pixels: '⚠️ That image is enormous — try a smaller one.',
  rejected: '🚫 That one breaks the House Rules, so it was not posted.',
  rejected_links: TEXT_REJECTION_MESSAGES.links,
  rejected_personal_info: TEXT_REJECTION_MESSAGES.personal_info,
  rejected_impersonation: TEXT_REJECTION_MESSAGES.impersonation,
  rejected_text: TEXT_REJECTION_MESSAGES.default,
  upload_not_found: '⚠️ Upload went missing on the way. Please try again.',
  bad_request: '⚠️ Upload failed. Please try again.',
  bad_path: '⚠️ Upload failed. Please try again.',
  server_error: '⚠️ The meme server hiccuped. Please try again in a moment.',
  network: '📡 Could not reach the meme server. Check your connection and try again.'
};

export function publishErrorMessage(err) {
  return err?.friendlyMessage || PUBLISH_ERROR_MESSAGES[err?.message] || null;
}

function publishError(code, friendlyMessage = null) {
  const err = new Error(code);
  err.code = code;
  if (friendlyMessage) err.friendlyMessage = friendlyMessage;
  return err;
}

/**
 * T-030 (D-010 D1(a) + D2): uploads need a signed-in (non-anonymous) account and a 16+ age
 * answer on this device. Never creates an anonymous session. The server checks both again.
 */
export async function uploadGateReason(client) {
  if (!client?.auth) return null; // offline drafts never leave this tab
  const { data } = (await client.auth.getSession()) || {};
  const gate = checkUploadGate(data?.session || null);
  return gate.ok ? null : gate.reason;
}

/** Where people appeal a removal or suspension (takedown form, option "appeal"). */
export const APPEAL_PATH = '/takedown';

export async function assertUploadAllowed(client) {
  const { data } = (await client?.auth?.getSession?.()) || {};
  const gate = checkUploadGate(data?.session || null);
  if (!gate.ok) throw publishError(gate.reason);
  return data.session;
}

function blobToDataUrl(blob) {
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => resolve('');
    r.readAsDataURL(blob);
  });
}

async function invokePublishFunction(client, body) {
  const { data, error } = await client.functions.invoke(PUBLISH_FUNCTION, { body });
  if (!error) return data;
  let code = 'network';
  let friendlyMessage = null;
  try {
    const payload = await error.context?.json?.();
    if (payload?.error) code = payload.error;
    if (payload?.error === 'rate_limited') {
      friendlyMessage = payload.message || formatRateLimitMessage(payload.retry_after_seconds);
    } else if (payload?.error?.startsWith?.('bot_check_') && payload?.message) {
      friendlyMessage = payload.message;
    }
    if (payload?.error === 'rejected' && payload.detail && payload.detail !== 'image') {
      code = rejectionCode(payload.detail);
    }
  } catch {
    // keep 'network'
  }
  throw publishError(code, friendlyMessage);
}

/** Map a text-moderation `detail` (33.4) to a publish error code. */
function rejectionCode(detail) {
  return ['links', 'personal_info', 'impersonation'].includes(detail) ? `rejected_${detail}` : 'rejected_text';
}

async function fetchAsBlob(url) {
  const res = await fetch(url, { credentials: 'omit' });
  if (!res.ok) throw publishError('upload_not_found');
  return res.blob();
}

/**
 * publishMeme({ media, overlay, meta, client })
 *  media: { kind:'image', blob, baseBlob?, width, height }
 *       | { kind:'gif', file?, url?, width, height }
 *  meta:  { title, category, parentId, rootId, generation, isSpoiler }
 *         (author is ignored by the server — it uses the signed-in account)
 * Returns { meme, savedToDb, status }. Throws Error(code) — see PUBLISH_ERROR_MESSAGES.
 *
 * Without a Supabase client (offline) a still image becomes a local draft that only exists in
 * this browser tab; it is never sent anywhere and never appears in anyone else's feed.
 */
/**
 * 36.V Stage 1 video path: re-record in the browser (strips metadata, burns captions in, max 30 s
 * 720p), upload the clip + moderation stills to quarantine, ask the server to check it. Every
 * video comes back `pending` until a moderator approves it.
 */
async function publishVideo({ media, overlay, meta, client }) {
  if (!client) throw new Error('OFFLINE_VIDEO');
  const safeOverlay = sanitizeOverlayPayload(overlay);
  const title = sanitizeUserText(meta.title || 'Untitled Meme', 140);
  const category = sanitizeUserText(meta.category || 'dank', 32);
  const textProblem = precheckTexts([title, ...(safeOverlay?.layers || []).map((l) => l?.text || '')]);
  if (textProblem) throw publishError(rejectionCode(textProblem));
  await assertUploadAllowed(client);

  const source = media.file || media.url;
  if (!source) throw publishError('bad_request');
  const report = typeof media.onProgress === 'function' ? media.onProgress : () => {};
  report(0, 'preparing');
  let prepared;
  try {
    const { prepareVideoForUpload } = await import('../components/forge/forgeEngine.js');
    prepared = await prepareVideoForUpload(source, safeOverlay?.burned ? [] : safeOverlay?.layers || [], {
      onProgress: (p) => report(p, 'preparing')
    });
  } catch {
    prepared = null;
  }
  if (!prepared?.blob || !prepared.frames?.length) throw publishError('video_unsupported');
  if (prepared.blob.size > VIDEO_UPLOAD_MAX_BYTES) throw publishError('video_too_large');

  report(1, 'uploading');
  const turnstileToken = await getTurnstileToken('upload');
  const signed = await invokePublishFunction(client, {
    action: 'sign-upload',
    ageConfirmed16: true,
    kind: 'video',
    frames: prepared.frames.length,
    mimeType: prepared.mime,
    ...(turnstileToken ? { turnstileToken } : {})
  });
  const uploads = signed?.uploads || [];
  if (uploads.length < 1 + prepared.frames.length) throw publishError('server_error');
  const put = async (slot, blob, contentType) => {
    const { error } = await client.storage
      .from('quarantine')
      .uploadToSignedUrl(slot.path, slot.token, blob, { contentType });
    if (error) throw publishError(/size|large/i.test(error.message || '') ? 'video_too_large' : 'network');
  };
  await put(uploads[0], prepared.blob, prepared.mime);
  const frameSlots = uploads.slice(1, 1 + prepared.frames.length);
  await Promise.all(frameSlots.map((slot, i) => put(slot, prepared.frames[i], prepared.frames[i].type || 'image/webp')));

  report(1, 'checking');
  // Captions are now part of the picture, so the overlay is stored as burned (never redrawn).
  const storedOverlay = safeOverlay?.layers?.length ? { ...safeOverlay, burned: true } : null;
  const result = await invokePublishFunction(client, {
    action: 'publish',
    kind: 'video',
    path: uploads[0].path,
    framePaths: frameSlots.map((s) => s.path),
    durationSec: Math.round(prepared.duration * 10) / 10,
    width: prepared.width,
    height: prepared.height,
    title,
    category,
    overlay: storedOverlay
  });
  if (!result?.meme) throw publishError(result?.error || 'server_error');
  return {
    savedToDb: true,
    status: result.status,
    meme: { ...result.meme, is_spoiler: Boolean(meta.isSpoiler), root_meme_id: result.meme.id, comments: [] }
  };
}

export async function publishMeme({ media, overlay = null, meta = {}, client = null }) {
  // Kill switch (src/config/featureFlags.js).
  if (!PUBLIC_UPLOADS_ENABLED) {
    throw new Error(UPLOADS_PAUSED_ERROR);
  }
  const kind = media?.kind || 'image';
  if (kind === 'video') return publishVideo({ media, overlay, meta, client });
  const isGif = kind === 'gif';
  const safeOverlay = sanitizeOverlayPayload(overlay);
  const title = sanitizeUserText(meta.title || 'Untitled Meme', 140);
  const category = sanitizeUserText(meta.category || 'dank', 32);

  if (!client) {
    if (isGif || !media?.blob) throw new Error('OFFLINE_VIDEO');
    return {
      savedToDb: false,
      status: 'local',
      meme: {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title,
        category,
        image_url: await blobToDataUrl(media.blob),
        author_name: sanitizeUserText(meta.author || 'AnonMemer', 48),
        score: 0,
        reactions: { '🔥': 0, '💀': 0, '😂': 0, '🗿': 0 },
        media_type: 'image',
        overlay: safeOverlay,
        width: media.width || null,
        height: media.height || null,
        generation: meta.generation || 0,
        is_spoiler: Boolean(meta.isSpoiler),
        status: 'local',
        comments: [],
        created_at: new Date().toISOString()
      }
    };
  }

  // 33.4: instant feedback on the title and caption text (the server checks again).
  const textProblem = precheckTexts([title, ...(safeOverlay?.layers || []).map((l) => l?.text || '')]);
  if (textProblem) throw publishError(rejectionCode(textProblem));

  // D1(a): picture and video uploads need a real account (anonymous sessions can vote/comment).
  await assertUploadAllowed(client);

  // Main file: the composed still, or the GIF (fetched from its URL when remixing).
  let mainBlob = isGif ? media.file || null : media.blob || null;
  if (!mainBlob && isGif && media.url) mainBlob = await fetchAsBlob(media.url);
  if (!mainBlob) throw publishError('bad_request');
  if (isGif && mainBlob.size > 8 * 1024 * 1024) throw publishError('gif_too_large');
  const baseBlob = !isGif && media.baseBlob ? media.baseBlob : null;

  const turnstileToken = await getTurnstileToken('upload');
  const signed = await invokePublishFunction(client, {
    action: 'sign-upload',
    ageConfirmed16: true,
    count: baseBlob ? 2 : 1,
    mimeType: mainBlob.type || (isGif ? 'image/gif' : 'image/webp'),
    ...(turnstileToken ? { turnstileToken } : {})
  });
  const uploads = signed?.uploads || [];
  if (!uploads[0]) throw publishError('server_error');

  const put = async (slot, blob, contentType) => {
    const { error } = await client.storage
      .from('quarantine')
      .uploadToSignedUrl(slot.path, slot.token, blob, { contentType });
    if (error) throw publishError(/size|large/i.test(error.message || '') ? 'too_large' : 'network');
  };
  await put(uploads[0], mainBlob, isGif ? 'image/gif' : guessContentType(mainBlob, kind));
  let basePath = null;
  if (baseBlob && uploads[1]) {
    try {
      await put(uploads[1], baseBlob, baseBlob.type || 'image/webp');
      basePath = uploads[1].path;
    } catch {
      basePath = null; // the base image is optional (used by Remix)
    }
  }

  const result = await invokePublishFunction(client, {
    action: 'publish',
    path: uploads[0].path,
    basePath,
    title,
    category,
    overlay: safeOverlay,
    parentId: meta.parentId || null,
    rootId: meta.rootId || null,
    isBounty: Boolean(meta.isBounty),
    bountyId: meta.bountyId || null,
    templateId: meta.templateId || null
  });
  if (!result?.meme) throw publishError(result?.error || 'server_error');

  return {
    savedToDb: true,
    status: result.status,
    meme: {
      ...result.meme,
      is_spoiler: Boolean(meta.isSpoiler),
      root_meme_id: result.meme.root_meme_id || result.meme.id,
      comments: []
    }
  };
}
