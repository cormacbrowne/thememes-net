// ==========================================
// T-042: keep files before they leave the site (SI 2026/268 reg. 8 for child-safety cases, the
// appeals archive for ordinary removals).
//
// Rule: a public or quarantined original is deleted ONLY after its copy has been read back and its
// size and SHA-256 match. If that fails, the original's bytes are never destroyed: it is hidden (moved
// to a private fallback or, at worst, an unguessable key) or left alone, and the owner is alerted.
//
// Never log or alert file names, keys, hashes, user ids or content: case/meme ids and codes only.
// Pure Web-standard JS (Deno + node --test).
// ==========================================
import {
  createObjectStore,
  publicKeyFromUrl,
  purgeEdgeCache,
  r2Configured,
  removePublicEverywhere,
  DEFAULT_R2_PUBLIC_BASE_URL,
  DEFAULT_SUPABASE_BUCKET
} from './objectStore.js';
import { heldPathsForMeme, publicObjectFromUrl, removedArchivePath } from './moderationQueue.js';
import { sha256Hex } from './publishCore.js';

export const EVIDENCE_BUCKET = 'evidence';
export const QUARANTINE = 'quarantine';
/** Public-store prefix of last resort. Block img.thememes.net/withheld/ in Cloudflare WAF. */
export const WITHHELD_PREFIX = 'withheld';
/** Kept for a case: nothing more to do before the original may go. */
const SAFE_STATUSES = new Set(['stored', 'withheld']);

const baseName = (key) => String(key).split('/').pop().replace(/[^A-Za-z0-9._-]/g, '_').slice(-120) || 'file';

export function evidencePath(caseId, sha256, key) {
  return `${caseId || 'unassigned'}/${sha256}-${baseName(key)}`;
}

/** Read one private/public Supabase object. `absent` only when the folder listing proves it. */
export async function readBucketObject(admin, bucket, key) {
  try {
    const { data, error } = await admin.storage.from(bucket).download(key);
    if (data && !error) {
      const bytes = data instanceof Uint8Array ? data : new Uint8Array(await data.arrayBuffer());
      return { state: 'found', bytes, contentType: data.type || 'application/octet-stream' };
    }
    const slash = key.lastIndexOf('/');
    const name = key.slice(slash + 1);
    const listed = await admin.storage.from(bucket).list(key.slice(0, Math.max(0, slash)), { search: name, limit: 100 });
    if (listed?.error || !Array.isArray(listed?.data)) return { state: 'error' };
    return { state: listed.data.some((o) => o.name === name) ? 'error' : 'absent' };
  } catch {
    return { state: 'error' };
  }
}

async function readR2Object({ env, fetchImpl }, key) {
  try {
    const res = await createObjectStore({ env, fetchImpl, backend: 'r2' }).download(key);
    if (res.data) return { state: 'found', bytes: res.data, contentType: res.contentType || 'application/octet-stream' };
    return { state: res.error ? 'error' : 'absent' };
  } catch {
    return { state: 'error' };
  }
}

/** Write a private copy and read it back. Content-addressed callers may repeat this safely. */
export async function archiveVerified({ admin, bucket, path, bytes, contentType, sha256 = null, upsert = false }) {
  const hash = sha256 ?? (await sha256Hex(bytes));
  let code = 'archive_upload_failed';
  // Second try overwrites: only reached when the stored object is absent or does not match.
  for (const overwrite of [upsert, true]) {
    try {
      const { error } = await admin.storage
        .from(bucket)
        .upload(path, bytes, { contentType: contentType || 'application/octet-stream', upsert: overwrite });
      if (!error) code = 'archive_unverified';
    } catch {
      // the read-back below decides
    }
    const back = await readBucketObject(admin, bucket, path);
    if (back.state === 'found' && back.bytes.length === bytes.length && (await sha256Hex(back.bytes)) === hash) {
      return { ok: true, bucket, path, sha256: hash, size: bytes.length };
    }
  }
  return { ok: false, code, sha256: hash, size: bytes.length };
}

/** Add a file record (never throws). Returns false when the record could not be written. */
async function record(admin, row) {
  try {
    const { error } = await admin
      .from('preservation_files')
      .insert({ ...row, updated_at: new Date().toISOString() });
    return !error;
  } catch {
    return false;
  }
}

async function updateRecord(admin, id, patch) {
  try {
    const { error } = await admin
      .from('preservation_files')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

/** Owner alert (Discord webhook in Vault). Ids and counts only. Also logged, so it never vanishes. */
export async function alertPreservation(admin, { event, caseId = null, memeId = null, count = 1 }) {
  console.error(JSON.stringify({ event, caseId, memeId, count }));
  const where = caseId ? `case ${caseId}` : memeId ? `meme ${memeId}` : 'an upload';
  try {
    await admin.rpc('moderation_instant_alert', {
      p_text:
        `⚠️ **File preservation needs the owner** (${event}) for ${where}: ${count} file(s). ` +
        'Nothing was deleted without a verified copy, so a direct file link may still work: block it in Cloudflare. ' +
        'Follow the CSAM procedure; do not open or share the file.'
    });
  } catch {
    // already logged
  }
}

// Every copy of a public `memes` key, in every store that may hold one.
async function readPublicCopies({ admin, env, fetchImpl }, key, origin) {
  const out = [
    { backend: 'supabase', bucket: DEFAULT_SUPABASE_BUCKET, ...(await readBucketObject(admin, DEFAULT_SUPABASE_BUCKET, key)) }
  ];
  if (r2Configured(env)) out.push({ backend: 'r2', bucket: 'r2', ...(await readR2Object({ env, fetchImpl }, key)) });
  // The row points at R2 but we have no R2 access: we cannot say the file is gone.
  else if (origin === 'r2') out.push({ backend: 'r2', bucket: 'r2', state: 'error' });
  return out;
}

// The normal archive failed: try the other private bucket, then an unguessable key in a public store.
async function withhold({ admin, env, fetchImpl }, copy, { caseId, memeId, key, sha256 }) {
  const path = `evidence-pending/${caseId || memeId || 'unassigned'}/${sha256}-${baseName(key)}`;
  const priv = await archiveVerified({
    admin, bucket: QUARANTINE, path, bytes: copy.bytes, contentType: copy.contentType, sha256
  });
  if (priv.ok) return { bucket: QUARANTINE, path, backend: 'supabase' };
  const backends = r2Configured(env) ? ['r2', 'supabase'] : ['supabase'];
  for (const backend of backends) {
    try {
      const store = createObjectStore({ admin, env, fetchImpl, backend });
      const wkey = `${WITHHELD_PREFIX}/${crypto.randomUUID()}${crypto.randomUUID()}`;
      const put = await store.put(wkey, copy.bytes, copy.contentType, { cacheControl: '0', upsert: false });
      if (!put.ok) continue;
      const back = await store.download(wkey);
      if (back.data && (await sha256Hex(back.data)) === sha256) {
        return { bucket: backend === 'r2' ? 'r2' : DEFAULT_SUPABASE_BUCKET, path: wkey, backend };
      }
    } catch {
      // try the next store
    }
  }
  return null;
}

/**
 * Archive every copy of a public file, then (remove = true) delete it everywhere.
 * → { status: 'removed' | 'copied' | 'missing' | 'withheld' | 'failed' | 'delete_failed', purged, kept }
 * `child` = child-safety case: evidence bucket + a preservation_files row for every copy.
 */
export async function takeDownPublicFile({
  admin, env = undefined, fetchImpl = globalThis.fetch, key, origin = null, memeId = null, caseId = null,
  child = false, role = 'content', remove = true
}) {
  const ctx = { admin, env, fetchImpl };
  const base = { case_id: caseId, meme_id: memeId, role, source_bucket: DEFAULT_SUPABASE_BUCKET, source_key: key };
  const copies = await readPublicCopies(ctx, key, origin);
  const found = copies.filter((c) => c.state === 'found');
  const unreadable = copies.some((c) => c.state === 'error');

  const kept = new Map();
  let withheld = false;
  let failed = unreadable;
  let code = unreadable ? 'source_unreadable' : null;
  for (const c of found) {
    const sha256 = await sha256Hex(c.bytes);
    if (kept.has(sha256)) continue;
    const bucket = child ? EVIDENCE_BUCKET : QUARANTINE;
    // Two stores holding different bytes under one key both survive (second one gets its hash in the name).
    const path = child
      ? evidencePath(caseId ?? (memeId ? `unassigned/${memeId}` : null), sha256, key)
      : removedArchivePath(memeId, kept.size ? `${sha256}-${baseName(key)}` : key);
    const a = await archiveVerified({
      admin, bucket, path, bytes: c.bytes, contentType: c.contentType, sha256, upsert: !child
    });
    let place = a.ok ? { bucket, path, backend: 'supabase' } : null;
    if (!place) {
      code = a.code;
      if (remove) place = await withhold(ctx, c, { caseId, memeId, key, sha256 });
      if (place) withheld = true;
    }
    if (!place) {
      failed = true;
      continue;
    }
    const row = {
      ...base, status: a.ok ? 'stored' : 'withheld', ...place, sha256, size_bytes: c.bytes.length,
      content_type: c.contentType, error_code: a.ok ? null : a.code
    };
    // Without a record the copy could be lost, so for a case (or a withheld file) it counts as a failure.
    if ((child || !a.ok) && !(await record(admin, row))) {
      failed = true;
      code = 'record_failed';
    }
    kept.set(sha256, place);
  }

  const result = { purged: null, kept: [...kept.values()] };
  if (failed) {
    // Keep the original. Drop edge copies so at least the cache stops serving it.
    if (remove && r2Configured(env)) {
      await purgeEdgeCache([createObjectStore({ admin, env, fetchImpl, backend: 'r2' }).publicUrl(key)], { env, fetchImpl });
    }
    await record(admin, { ...base, status: 'failed', error_code: code });
    await alertPreservation(admin, { event: child ? 'evidence_failed' : 'archive_failed', caseId, memeId });
    return { ...result, status: 'failed' };
  }
  if (!found.length) {
    if (child) await record(admin, { ...base, status: 'missing', error_code: 'not_in_any_store' });
    // Confirmed absent in every store: this only drops a cached edge copy.
    if (remove) result.purged = (await removePublicEverywhere([key], { admin, env, fetchImpl })).purged;
    return { ...result, status: 'missing' };
  }
  if (!remove) return { ...result, status: 'copied' };
  const del = await removePublicEverywhere([key], { admin, env, fetchImpl });
  result.purged = del.purged;
  if (!del.ok) {
    await record(admin, { ...base, status: 'delete_failed', error_code: 'public_delete_failed' });
    await alertPreservation(admin, { event: 'public_delete_failed', caseId, memeId });
    return { ...result, status: 'delete_failed' };
  }
  if (withheld) await alertPreservation(admin, { event: 'archived_to_fallback', caseId, memeId });
  return { ...result, status: withheld ? 'withheld' : 'removed' };
}

/**
 * Same rule for a file in one Supabase bucket (quarantine, or a legacy public bucket).
 * Destination: the evidence bucket (child) or the appeals archive.
 */
export async function takeDownBucketFile({
  admin, bucket, key, memeId = null, caseId = null, child = false, role = 'content', remove = true
}) {
  const base = { case_id: caseId, meme_id: memeId, role, source_bucket: bucket, source_key: key };
  const src = await readBucketObject(admin, bucket, key);
  if (src.state === 'absent') return { status: 'missing' };
  const fail = async (code) => {
    await record(admin, { ...base, status: 'failed', error_code: code });
    await alertPreservation(admin, { event: child ? 'evidence_failed' : 'archive_failed', caseId, memeId });
    return { status: 'failed' };
  };
  if (src.state !== 'found') return fail('source_unreadable');
  const sha256 = await sha256Hex(src.bytes);
  const toBucket = child ? EVIDENCE_BUCKET : QUARANTINE;
  const path = child
    ? evidencePath(caseId ?? (memeId ? `unassigned/${memeId}` : null), sha256, key)
    : removedArchivePath(memeId, key);
  const a = await archiveVerified({
    admin, bucket: toBucket, path, bytes: src.bytes, contentType: src.contentType, sha256, upsert: !child
  });
  if (!a.ok) return fail(a.code);
  if (child) {
    const ok = await record(admin, {
      ...base, status: 'stored', bucket: toBucket, path, backend: 'supabase', sha256,
      size_bytes: src.bytes.length, content_type: src.contentType
    });
    if (!ok) return fail('record_failed');
  }
  if (!remove) return { status: 'copied' };
  try {
    const { error } = await admin.storage.from(bucket).remove([key]);
    if (error) throw error;
  } catch {
    await record(admin, { ...base, status: 'delete_failed', error_code: 'source_delete_failed' });
    await alertPreservation(admin, { event: 'source_delete_failed', caseId, memeId });
    return { status: 'delete_failed' };
  }
  return { status: 'removed' };
}

/** Every entry of a storage folder, or null when it could not be listed. */
async function listFolder(admin, bucket, prefix) {
  const names = [];
  try {
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 100, offset });
      if (error || !Array.isArray(data)) return null;
      names.push(...data.filter((o) => o.id !== null).map((o) => `${prefix}/${o.name}`));
      if (data.length < 100) return names;
    }
  } catch {
    return null;
  }
}

/** All places a meme's files can be: quarantine (held / removed archive) and public URLs. */
export function memeFileRefs(meme, { env = undefined, supabaseUrl = '' } = {}) {
  const held = heldPathsForMeme(meme);
  const pub = [];
  const legacy = [];
  for (const [role, url] of [['content', meme?.image_url], ['poster', meme?.poster_url], ['base', meme?.base_image_url]]) {
    const ref = publicKeyFromUrl(url ?? '', env);
    if (ref) {
      if (!pub.some((p) => p.key === ref.key)) pub.push({ role, key: ref.key, origin: ref.origin });
      continue;
    }
    const obj = publicObjectFromUrl(url ?? '', supabaseUrl);
    if (obj && !legacy.some((l) => l.path === obj.path)) legacy.push({ role, bucket: obj.bucket, path: obj.path });
  }
  return { held: held ? [held.heldVideo, held.heldPoster] : [], pub, legacy };
}

/**
 * Copy (never delete) the account's other files from the 2 weeks before the upload, and anything
 * of theirs still in quarantine. Finishes by setting csea_cases.user_files_status.
 */
export async function preserveUserFiles({ admin, env = undefined, fetchImpl = globalThis.fetch, caseId, supabaseUrl = '' }) {
  let complete = true;
  try {
    const { data: c, error } = await admin
      .from('csea_cases')
      .select('id, subject_user_id, meme_id, uploaded_at')
      .eq('id', caseId)
      .maybeSingle();
    if (error || !c) return { status: 'partial' };
    if (c.subject_user_id) {
      const to = new Date(c.uploaded_at);
      const from = new Date(to.getTime() - 14 * 86400000);
      const { data: memes, error: mErr } = await admin
        .from('memes')
        .select('id, media_type, image_url, poster_url, base_image_url')
        .eq('user_id', c.subject_user_id)
        .gte('created_at', from.toISOString())
        .lte('created_at', to.toISOString())
        .limit(1000);
      const { data: doneRows, error: dErr } = await admin
        .from('preservation_files')
        .select('source_bucket, source_key, status')
        .eq('case_id', caseId);
      if (mErr || dErr) complete = false;
      const done = new Set(
        (doneRows ?? []).filter((r) => SAFE_STATUSES.has(r.status)).map((r) => `${r.source_bucket}|${r.source_key}`)
      );
      const copyBucket = async (bucket, key, memeId) => {
        if (done.has(`${bucket}|${key}`)) return 'copied';
        return (await takeDownBucketFile({ admin, bucket, key, memeId, caseId, child: true, role: 'user_file', remove: false })).status;
      };
      const folder = async (prefix, memeId) => {
        const keys = await listFolder(admin, QUARANTINE, prefix);
        if (!keys) {
          complete = false;
          return;
        }
        for (const k of keys) if ((await copyBucket(QUARANTINE, k, memeId)) === 'failed') complete = false;
      };
      for (const m of memes ?? []) {
        if (m.id === c.meme_id) continue;
        const refs = memeFileRefs(m, { env, supabaseUrl });
        for (const k of refs.held) if ((await copyBucket(QUARANTINE, k, m.id)) === 'failed') complete = false;
        for (const l of refs.legacy) if ((await copyBucket(l.bucket, l.path, m.id)) === 'failed') complete = false;
        for (const p of refs.pub) {
          if (done.has(`${DEFAULT_SUPABASE_BUCKET}|${p.key}`)) continue;
          const r = await takeDownPublicFile({
            admin, env, fetchImpl, key: p.key, origin: p.origin, memeId: m.id, caseId, child: true, role: 'user_file', remove: false
          });
          if (r.status === 'failed') complete = false;
        }
        await folder(`removed/${m.id}`, m.id);
      }
      await folder(c.subject_user_id, null);
    }
  } catch {
    complete = false;
  }
  const status = complete ? 'complete' : 'partial';
  try {
    const { error } = await admin.from('csea_cases').update({ user_files_status: status }).eq('id', caseId);
    if (error) return { status: 'partial' };
  } catch {
    return { status: 'partial' };
  }
  return { status };
}

/**
 * Re-run everything that is not safely stored for a case (owner, csea-evidence function).
 * Returns counts only.
 */
export async function retryCase({ admin, env = undefined, fetchImpl = globalThis.fetch, caseId, supabaseUrl = '' }) {
  const out = { ok: true, stored: 0, failed: 0, snapshot: 'kept', user_files: 'partial' };
  const { data: c, error } = await admin
    .from('csea_cases')
    .select('id, subject_user_id, meme_id, snapshot_status, purged_at')
    .eq('id', caseId)
    .maybeSingle();
  if (error || !c || c.purged_at) return { ok: false, error: 'not_found' };

  if (c.snapshot_status === 'failed' || c.snapshot_status === 'pending') {
    const { data, error: sErr } = await admin.rpc('csea_capture_snapshot', { p_case: caseId });
    out.snapshot = sErr ? 'failed' : data;
  }

  const { data: rows, error: rErr } = await admin
    .from('preservation_files')
    .select('id, meme_id, role, source_bucket, source_key, status')
    .eq('case_id', caseId)
    .in('status', ['failed', 'delete_failed']);
  if (rErr) return { ok: false, error: 'server_error' };
  // publish-meme cases: the refused upload is still in quarantine. (The meme's own files and the
  // account's other files are re-done as a whole below.)
  for (const r of rows ?? []) {
    if (r.role === 'user_file' || (c.meme_id && r.meme_id === c.meme_id)) continue;
    const res = await takeDownBucketFile({
      admin, bucket: r.source_bucket, key: r.source_key, memeId: r.meme_id, caseId, child: true, role: r.role
    });
    out[['failed', 'delete_failed'].includes(res.status) ? 'failed' : 'stored'] += 1;
  }
  // Cases opened without a "child" report land here too: their files have not been moved yet.
  if (c.meme_id) {
    const { data: meme, error: mErr } = await admin
      .from('memes')
      .select('id, media_type, image_url, poster_url, base_image_url')
      .eq('id', c.meme_id)
      .maybeSingle();
    if (mErr) return { ok: false, error: 'server_error' };
    if (meme) {
      const res = await takeDownMeme({ admin, env, fetchImpl, meme, caseId, child: true, supabaseUrl });
      out.stored += res.archived.length;
      out.failed += res.failed.length;
    }
  }
  out.user_files = (await preserveUserFiles({ admin, env, fetchImpl, caseId, supabaseUrl })).status;
  // Old failures are closed only now: anything that failed again wrote its own new row.
  for (const r of rows ?? []) await updateRecord(admin, r.id, { status: 'resolved' });
  return out;
}

/** URLs of this meme's files that another live meme also uses, or null when that cannot be checked. */
export async function findSharedUrls({ admin, env = undefined, meme, supabaseUrl = '' }) {
  const urls = [meme?.image_url, meme?.poster_url, meme?.base_image_url].filter(Boolean);
  if (!urls.length) return [];
  // T-039: the same file can be reached by its Supabase URL and its R2 URL.
  const variants = [...urls];
  for (const u of urls) {
    const key = publicKeyFromUrl(u, env)?.key;
    if (!key) continue;
    variants.push(`${String(supabaseUrl).replace(/\/+$/, '')}/storage/v1/object/public/${DEFAULT_SUPABASE_BUCKET}/${key}`);
    variants.push(`${DEFAULT_R2_PUBLIC_BASE_URL}/${key}`);
  }
  const others = [];
  for (const col of ['image_url', 'base_image_url', 'poster_url']) {
    const { data, error } = await admin.from('memes').select(col).neq('id', meme.id).neq('status', 'removed').in(col, variants);
    if (error) return null;
    for (const r of data ?? []) others.push(r[col]);
  }
  return others;
}

/**
 * Take one meme's files off the site. Ordinary removals never touch a shared file. In a child-safety case every file is archived, and the
 * picture and poster also go even when shared; a shared Remix base is only copied (it may be a
 * harmless template) and the owner is alerted.
 */
export async function takeDownMeme({
  admin, env = undefined, fetchImpl = globalThis.fetch, meme, caseId = null, child = false, supabaseUrl = ''
}) {
  const out = { archived: [], failed: [], purgeFailed: [] };
  const sharedUrls = await findSharedUrls({ admin, env, meme, supabaseUrl });
  if (sharedUrls === null && !child) {
    // Cannot tell whether another post needs the file: keep it and say so.
    out.failed.push('unknown');
    await alertPreservation(admin, { event: 'shared_check_failed', memeId: meme.id });
    return out;
  }
  const others = sharedUrls ?? [meme.base_image_url].filter(Boolean);
  const refs = memeFileRefs(meme, { env, supabaseUrl });
  const otherKeys = new Set(others.map((o) => publicKeyFromUrl(o, env)?.key ?? publicObjectFromUrl(o, supabaseUrl)?.path).filter(Boolean));
  const note = (key, res) => {
    if (res.status === 'missing') return;
    (res.status === 'failed' || res.status === 'delete_failed' ? out.failed : out.archived).push(key);
    if (res.purged === false) out.purgeFailed.push(key);
  };
  const common = { admin, memeId: meme.id, caseId, child };
  for (const key of refs.held) note(key, await takeDownBucketFile({ ...common, bucket: QUARANTINE, key }));
  if (child) {
    // Already removed once (appeals archive): move that copy into evidence too.
    const keys = await listFolder(admin, QUARANTINE, `removed/${meme.id}`);
    if (keys === null) {
      out.failed.push('removed');
      await record(admin, {
        case_id: caseId, meme_id: meme.id, role: 'content', source_bucket: QUARANTINE, source_key: `removed/${meme.id}`,
        status: 'failed', error_code: 'list_failed'
      });
      await alertPreservation(admin, { event: 'evidence_failed', caseId, memeId: meme.id });
    }
    for (const key of keys ?? []) note(key, await takeDownBucketFile({ ...common, bucket: QUARANTINE, key }));
  }
  for (const { role, key, origin } of refs.pub) {
    const shared = otherKeys.has(key);
    if (shared && !child) continue;
    if (shared) await alertPreservation(admin, { event: 'file_shared_with_other_posts', caseId, memeId: meme.id });
    note(key, await takeDownPublicFile({ ...common, env, fetchImpl, key, origin, role, remove: !(shared && role === 'base') }));
  }
  for (const { role, bucket, path } of refs.legacy) {
    const shared = otherKeys.has(path);
    if (shared && !child) continue;
    note(path, await takeDownBucketFile({ ...common, bucket, key: path, role, remove: !(shared && role === 'base') }));
  }
  return out;
}

/**
 * publish-meme zero-tolerance refusal: open the case, then move the quarantined upload into evidence.
 * Never throws. → { caseId, kept } ; the caller must NOT delete the originals itself.
 */
export async function preserveRefusedUpload({
  admin, userId, paths, sha256, phash, provider, categories, content
}) {
  let caseId = null;
  try {
    const { data, error } = await admin.rpc('csea_open_publish_case', {
      p_user: userId, p_sha256: sha256, p_phash: phash, p_provider: provider, p_categories: categories ?? null, p_content: content ?? null
    });
    if (!error && data) caseId = data;
  } catch {
    // handled below
  }
  if (!caseId) {
    // The upload stays where it is in the private quarantine bucket, untouched. Fall back to the plain
    // incident row so moderators still get the normal alert (its trigger opens the case).
    try {
      const { data } = await admin
        .from('moderation_incidents')
        .insert({ kind: 'suspected_csam', user_id: userId, sha256, phash, provider, categories: categories ?? null })
        .select('id')
        .single();
      if (data?.id) {
        const { data: row } = await admin.from('csea_cases').select('id').eq('incident_id', data.id).maybeSingle();
        caseId = row?.id ?? null;
      }
    } catch {
      // alert below
    }
  }
  if (!caseId) {
    await alertPreservation(admin, { event: 'case_not_opened', count: paths.length });
    return { caseId: null, kept: [] };
  }
  const kept = [];
  for (const key of paths) {
    const r = await takeDownBucketFile({ admin, bucket: QUARANTINE, key, caseId, child: true });
    if (r.status === 'removed') kept.push(key);
  }
  return { caseId, kept };
}

/**
 * Expiry job (DISABLED unless CSEA_EXPIRY_ENABLED=true here AND csea_settings.expiry_enabled in the
 * database). Deletes stored files of due cases, confirms they are gone, then clears the rows.
 */
export async function runExpiry({ admin, env = undefined, fetchImpl = globalThis.fetch }) {
  const source = env ?? globalThis.Deno?.env;
  const flag = typeof source?.get === 'function' ? source.get('CSEA_EXPIRY_ENABLED') : source?.CSEA_EXPIRY_ENABLED;
  if (flag !== 'true') return { ok: true, enabled: false, purged: 0, failed: 0, references: 0 };
  const { data: due, error } = await admin.rpc('csea_expired_cases');
  if (error) return { ok: false, error: 'server_error' };
  const out = { ok: true, enabled: true, purged: 0, failed: 0, references: 0 };
  for (const caseId of due ?? []) {
    const { data: rows, error: rErr } = await admin
      .from('preservation_files')
      .select('id, bucket, path, backend')
      .eq('case_id', caseId)
      .in('status', ['stored', 'withheld']);
    let ok = !rErr;
    for (const f of rows ?? []) {
      let gone;
      try {
        if (f.backend === 'r2') {
          const del = await createObjectStore({ admin, env, fetchImpl, backend: 'r2' }).remove([f.path]);
          gone = del.ok && (await readR2Object({ env, fetchImpl }, f.path)).state === 'absent';
        } else {
          await admin.storage.from(f.bucket).remove([f.path]);
          gone = (await readBucketObject(admin, f.bucket, f.path)).state === 'absent';
        }
      } catch {
        gone = false;
      }
      if (!gone || !(await updateRecord(admin, f.id, { status: 'purged' }))) ok = false;
    }
    if (ok) {
      const { data: done, error: fErr } = await admin.rpc('csea_finish_purge', { p_case: caseId });
      ok = !fErr && done === true;
    }
    out[ok ? 'purged' : 'failed'] += 1;
  }
  const { data: refs } = await admin.rpc('csea_purge_references');
  out.references = Number(refs) || 0;
  return out;
}
