// ==========================================
// Shared object-storage abstraction (`supabase` | `r2`).
// Pure Web-standard JS so Supabase Edge Functions (Deno), Node scripts, and
// `npm run test:unit` (node --test) share one implementation.
//
// Env:
//   STORAGE_BACKEND     'supabase' (default when unset/empty) | 'r2'
//   SUPABASE_URL
//   R2_ACCOUNT_ID
//   R2_ACCESS_KEY_ID
//   R2_SECRET_ACCESS_KEY
//   R2_BUCKET_MEMES
//   R2_PUBLIC_BASE_URL  custom domain (e.g. https://img.thememes.net); never *.r2.dev
//   CF_ZONE_ID, CF_PURGE_TOKEN  optional; when set, R2 deletes also purge the Cloudflare edge cache
// ==========================================

// Short browser cache + 1-day edge cache so a taken-down image cannot linger for a year
// (Cloudflare does not purge its cache when an R2 object is deleted). Deletes also purge
// the edge cache when CF_ZONE_ID + CF_PURGE_TOKEN are set.
export const R2_CACHE_CONTROL = 'public, max-age=3600, s-maxage=86400';
export const DEFAULT_R2_PUBLIC_BASE_URL = 'https://img.thememes.net';
export const DEFAULT_SUPABASE_BUCKET = 'memes';

const AWS4FETCH_SPECIFIER = 'npm:aws4fetch@1.0.20';
const BACKENDS = new Set(['supabase', 'r2']);
const textEncoder = new TextEncoder();
const awsClientCache = new Map();

function readEnv(env, name) {
  const source = env ?? globalThis.Deno?.env;
  if (!source) return '';
  const raw = typeof source.get === 'function' ? source.get(name) : source[name];
  return typeof raw === 'string' ? raw.trim() : raw == null ? '' : String(raw).trim();
}

export function getStorageBackend(env) {
  const raw = readEnv(env, 'STORAGE_BACKEND').toLowerCase();
  if (!raw) return 'supabase';
  if (!BACKENDS.has(raw)) {
    throw new Error(`Invalid STORAGE_BACKEND "${raw}" (expected "supabase" or "r2")`);
  }
  return raw;
}

export function normalizePublicBaseUrl(raw) {
  const cleaned = String(raw ?? '').trim().replace(/\/+$/, '');
  if (!cleaned) {
    throw new Error('R2_PUBLIC_BASE_URL is required in r2 mode');
  }
  let u;
  try {
    u = new URL(cleaned);
  } catch {
    throw new Error(`Invalid R2_PUBLIC_BASE_URL: "${cleaned}"`);
  }
  if (u.protocol !== 'https:') {
    throw new Error(`R2_PUBLIC_BASE_URL must use https:// (got "${cleaned}")`);
  }
  const host = u.hostname.toLowerCase();
  if (host === 'r2.dev' || host.endsWith('.r2.dev')) {
    throw new Error('R2_PUBLIC_BASE_URL must not use an r2.dev URL');
  }
  return `${u.origin}${u.pathname === '/' ? '' : u.pathname}`.replace(/\/+$/, '');
}

export function allowedPublicPrefixes(env, supabaseBucket = DEFAULT_SUPABASE_BUCKET) {
  const prefixes = [];
  const supabaseUrl = readEnv(env, 'SUPABASE_URL').replace(/\/+$/, '');
  if (supabaseUrl) {
    try {
      const u = new URL(supabaseUrl);
      if (u.protocol === 'https:' || u.protocol === 'http:') {
        prefixes.push(`${u.origin}${u.pathname.replace(/\/+$/, '')}/storage/v1/object/public/${supabaseBucket}/`);
      }
    } catch {
      // ignore invalid SUPABASE_URL
    }
  }
  const r2BaseRaw = readEnv(env, 'R2_PUBLIC_BASE_URL');
  if (r2BaseRaw) {
    try {
      prefixes.push(`${normalizePublicBaseUrl(r2BaseRaw)}/`);
    } catch {
      // A malformed R2_PUBLIC_BASE_URL must not break callers (e.g. share-card in supabase mode).
    }
  }
  return prefixes;
}

function normalizeObjectKey(key) {
  const raw = String(key ?? '').trim().replace(/^\/+/, '');
  if (!raw) throw new Error('Object key must not be empty');
  if (raw.includes('..') || raw.includes('\\')) {
    throw new Error(`Invalid object key: "${raw}"`);
  }
  return raw;
}

function normalizeKeyPrefix(prefix) {
  const raw = String(prefix ?? '').trim().replace(/^\/+/, '').replace(/\/+$/, '');
  if (!raw) return '';
  if (raw.includes('..') || raw.includes('\\')) {
    throw new Error(`Invalid key prefix: "${raw}"`);
  }
  return `${raw}/`;
}

function encodeRfc3986(str) {
  return encodeURIComponent(str).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function encodeS3Key(key) {
  return key.split('/').map(encodeRfc3986).join('/');
}

async function toUint8Array(body) {
  if (body == null) return new Uint8Array(0);
  if (body instanceof Uint8Array) return body;
  if (body instanceof ArrayBuffer) return new Uint8Array(body);
  if (ArrayBuffer.isView(body)) {
    return new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
  }
  if (typeof body === 'string') return textEncoder.encode(body);
  if (typeof body.arrayBuffer === 'function') {
    return new Uint8Array(await body.arrayBuffer());
  }
  throw new Error('Unsupported object body type');
}

function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(bytes) {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return toHex(new Uint8Array(digest));
}

async function hmacSha256(keyBytes, message) {
  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await globalThis.crypto.subtle.sign('HMAC', cryptoKey, textEncoder.encode(message));
  return new Uint8Array(sig);
}

function formatAmzDate(now) {
  const iso = now.toISOString();
  // YYYYMMDDTHHMMSSZ
  return iso.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Pure Web-Crypto AWS Signature V4 request signer (used in Node/tests and as fallback).
 */
export async function signS3Request({
  method,
  url,
  headers = {},
  body,
  accessKeyId,
  secretAccessKey,
  region = 'auto',
  service = 's3',
  now = new Date()
}) {
  if (!accessKeyId || !secretAccessKey) {
    throw new Error('R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY are required for signed R2 requests');
  }
  const u = new URL(url);
  const upperMethod = String(method || 'GET').toUpperCase();
  const amzDate = formatAmzDate(now);
  const dateStamp = amzDate.slice(0, 8);
  const payloadBytes = upperMethod === 'GET' || upperMethod === 'HEAD' || upperMethod === 'DELETE'
    ? new Uint8Array(0)
    : await toUint8Array(body);
  const payloadHash = await sha256Hex(payloadBytes);

  const outHeaders = new Headers(headers);
  outHeaders.set('x-amz-date', amzDate);
  outHeaders.set('x-amz-content-sha256', payloadHash);

  const canonicalHeaderMap = new Map();
  canonicalHeaderMap.set('host', u.host);
  for (const [k, v] of outHeaders.entries()) {
    canonicalHeaderMap.set(k.toLowerCase(), v.trim().replace(/\s+/g, ' '));
  }

  const sortedHeaderNames = [...canonicalHeaderMap.keys()].sort();
  const canonicalHeaders = sortedHeaderNames.map((k) => `${k}:${canonicalHeaderMap.get(k)}\n`).join('');
  const signedHeaders = sortedHeaderNames.join(';');

  const sortedParams = [...u.searchParams.entries()].sort(([aKey, aVal], [bKey, bVal]) =>
    aKey === bKey ? (aVal < bVal ? -1 : aVal > bVal ? 1 : 0) : aKey < bKey ? -1 : 1
  );
  const canonicalQuery = sortedParams
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join('&');

  const canonicalUri = u.pathname || '/';
  const canonicalRequest = [
    upperMethod,
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const canonicalRequestHash = await sha256Hex(textEncoder.encode(canonicalRequest));
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, canonicalRequestHash].join('\n');

  const kDate = await hmacSha256(textEncoder.encode(`AWS4${secretAccessKey}`), dateStamp);
  const kRegion = await hmacSha256(kDate, region);
  const kService = await hmacSha256(kRegion, service);
  const kSigning = await hmacSha256(kService, 'aws4_request');
  const signature = toHex(await hmacSha256(kSigning, stringToSign));

  outHeaders.set(
    'Authorization',
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
  );

  return new Request(u.toString(), {
    method: upperMethod,
    headers: outHeaders,
    body: upperMethod === 'GET' || upperMethod === 'HEAD' || upperMethod === 'DELETE' ? undefined : payloadBytes
  });
}

async function getDenoAwsClient(accessKeyId, secretAccessKey) {
  const cacheKey = `${accessKeyId}:${secretAccessKey}`;
  if (awsClientCache.has(cacheKey)) return awsClientCache.get(cacheKey);
  const { AwsClient } = await import(AWS4FETCH_SPECIFIER);
  const client = new AwsClient({
    accessKeyId,
    secretAccessKey,
    region: 'auto',
    service: 's3'
  });
  awsClientCache.set(cacheKey, client);
  return client;
}

function readR2Config(env) {
  const accountId = readEnv(env, 'R2_ACCOUNT_ID');
  const bucket = readEnv(env, 'R2_BUCKET_MEMES');
  const publicBaseUrl = normalizePublicBaseUrl(readEnv(env, 'R2_PUBLIC_BASE_URL'));
  if (!accountId || !/^[a-zA-Z0-9_-]+$/.test(accountId)) {
    throw new Error('R2_ACCOUNT_ID is missing or invalid in r2 mode');
  }
  if (!bucket || bucket.includes('/')) {
    throw new Error('R2_BUCKET_MEMES is missing or invalid in r2 mode');
  }
  return {
    accountId,
    bucket,
    publicBaseUrl,
    accessKeyId: readEnv(env, 'R2_ACCESS_KEY_ID'),
    secretAccessKey: readEnv(env, 'R2_SECRET_ACCESS_KEY')
  };
}

function buildObjectStore({
  admin = null,
  env = undefined,
  fetchImpl = globalThis.fetch,
  awsClient = null,
  supabaseBucket = DEFAULT_SUPABASE_BUCKET,
  r2KeyPrefix = '',
  backend: forcedBackend = null
} = {}) {
  const backend = forcedBackend ?? getStorageBackend(env);
  // Legal (T-039): R2 may only be the live backend once takedowns can purge the edge cache.
  if (!forcedBackend && backend === 'r2' && !(readEnv(env, 'CF_ZONE_ID') && readEnv(env, 'CF_PURGE_TOKEN'))) {
    throw new Error('STORAGE_BACKEND=r2 requires CF_ZONE_ID and CF_PURGE_TOKEN (edge-cache purge on takedown)');
  }

  if (backend === 'supabase') {
    const supabaseUrl = readEnv(env, 'SUPABASE_URL').replace(/\/+$/, '');

    const publicUrl = (key) => {
      const cleanKey = normalizeObjectKey(key);
      if (admin?.storage?.from) {
        return admin.storage.from(supabaseBucket).getPublicUrl(cleanKey).data.publicUrl;
      }
      if (!supabaseUrl) {
        throw new Error('SUPABASE_URL or admin client is required in supabase mode');
      }
      return `${supabaseUrl}/storage/v1/object/public/${supabaseBucket}/${cleanKey}`;
    };

    const put = async (key, body, contentType, options = {}) => {
      if (!admin?.storage?.from) {
        throw new Error('admin storage client is required for put in supabase mode');
      }
      const cleanKey = normalizeObjectKey(key);
      const uploadOptions = {
        contentType,
        cacheControl: options.cacheControl ?? '31536000'
      };
      if (options.upsert !== undefined) {
        uploadOptions.upsert = options.upsert;
      }
      const { error } = await admin.storage
        .from(supabaseBucket)
        .upload(cleanKey, body, uploadOptions);
      if (error) {
        return { ok: false, url: null, key: cleanKey, error };
      }
      return { ok: true, url: publicUrl(cleanKey), key: cleanKey, error: null };
    };

    const remove = async (keys) => {
      if (!admin?.storage?.from) {
        throw new Error('admin storage client is required for remove in supabase mode');
      }
      const list = (Array.isArray(keys) ? keys : [keys]).filter(Boolean).map(normalizeObjectKey);
      if (!list.length) return { ok: true, error: null };
      const { error } = await admin.storage.from(supabaseBucket).remove(list);
      return { ok: !error, error: error ?? null };
    };

    const download = async (key) => {
      if (!admin?.storage?.from) {
        throw new Error('admin storage client is required for download in supabase mode');
      }
      const cleanKey = normalizeObjectKey(key);
      const { data, error } = await admin.storage.from(supabaseBucket).download(cleanKey);
      if (error || !data) {
        return { data: null, contentType: null, error: error ?? null };
      }
      const bytes = data instanceof Uint8Array ? data : new Uint8Array(await data.arrayBuffer());
      return { data: bytes, contentType: data.type || null, error: null };
    };

    const head = async () => {
      throw new Error('head() is only supported in r2 mode');
    };

    return { backend, put, remove, download, head, publicUrl };
  }

  // R2 mode
  const cfg = readR2Config(env);
  const prefix = normalizeKeyPrefix(r2KeyPrefix);
  const endpointOrigin = `https://${cfg.accountId}.r2.cloudflarestorage.com`;

  const fullKeyFor = (key) => `${prefix}${normalizeObjectKey(key)}`;

  const s3UrlFor = (fullKey) =>
    `${endpointOrigin}/${encodeRfc3986(cfg.bucket)}/${encodeS3Key(fullKey)}`;

  const signAndFetch = async (method, fullKey, { headers = {}, body } = {}) => {
    const url = s3UrlFor(fullKey);
    if (!cfg.accessKeyId || !cfg.secretAccessKey) {
      throw new Error('R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY are required in r2 mode');
    }
    let signedRequest;
    if (awsClient) {
      signedRequest = await awsClient.sign(url, { method, headers, body });
    } else if (typeof globalThis.Deno !== 'undefined') {
      const client = await getDenoAwsClient(cfg.accessKeyId, cfg.secretAccessKey);
      signedRequest = await client.sign(url, { method, headers, body });
    } else {
      signedRequest = await signS3Request({
        method,
        url,
        headers,
        body,
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey
      });
    }
    return fetchImpl(signedRequest);
  };

  const publicUrl = (key) => `${cfg.publicBaseUrl}/${fullKeyFor(key)}`;

  const put = async (key, body, contentType, options = {}) => {
    const fullKey = fullKeyFor(key);
    const payload = await toUint8Array(body);
    const headers = {
      'Content-Type': contentType || 'application/octet-stream',
      'Cache-Control': R2_CACHE_CONTROL
    };
    // Match Supabase `upsert: false`: refuse to overwrite an existing object.
    if (options.upsert === false) headers['If-None-Match'] = '*';
    try {
      const res = await signAndFetch('PUT', fullKey, { headers, body: payload });
      if (!res.ok) {
        return {
          ok: false,
          url: null,
          key: fullKey,
          error: new Error(`r2_put_failed_${res.status}`)
        };
      }
      return { ok: true, url: `${cfg.publicBaseUrl}/${fullKey}`, key: fullKey, error: null };
    } catch (error) {
      return { ok: false, url: null, key: fullKey, error };
    }
  };

  const remove = async (keys) => {
    const list = (Array.isArray(keys) ? keys : [keys]).filter(Boolean).map(fullKeyFor);
    if (!list.length) return { ok: true, error: null };
    try {
      for (const fullKey of list) {
        const res = await signAndFetch('DELETE', fullKey);
        if (!res.ok && res.status !== 404) {
          return { ok: false, error: new Error(`r2_delete_failed_${res.status}`) };
        }
      }
      const purged = await purgeEdgeCache(
        list.map((k) => `${cfg.publicBaseUrl}/${k}`),
        { env, fetchImpl }
      );
      return { ok: true, error: null, purged };
    } catch (error) {
      return { ok: false, error };
    }
  };

  const download = async (key) => {
    const fullKey = fullKeyFor(key);
    try {
      const res = await signAndFetch('GET', fullKey);
      if (res.status === 404) {
        return { data: null, contentType: null, error: null };
      }
      if (!res.ok) {
        return { data: null, contentType: null, error: new Error(`r2_download_failed_${res.status}`) };
      }
      const bytes = new Uint8Array(await res.arrayBuffer());
      return { data: bytes, contentType: res.headers.get('content-type') || null, error: null };
    } catch (error) {
      return { data: null, contentType: null, error };
    }
  };

  const head = async (key) => {
    const fullKey = fullKeyFor(key);
    const res = await signAndFetch('HEAD', fullKey);
    if (res.status === 404) {
      return { exists: false, status: 404, contentLength: null };
    }
    if (!res.ok) {
      throw new Error(`r2_head_failed_${res.status}`);
    }
    const lenHeader = res.headers.get('content-length');
    return {
      exists: true,
      status: res.status,
      contentLength: lenHeader !== null && lenHeader !== '' ? Number(lenHeader) : null
    };
  };

  return { backend, put, remove, download, head, publicUrl };
}

/**
 * Purge public URLs from the Cloudflare edge cache (best effort, 30 URLs per call).
 * Returns false when CF_ZONE_ID / CF_PURGE_TOKEN are not configured or a call fails.
 */
export async function purgeEdgeCache(urls, { env = undefined, fetchImpl = globalThis.fetch } = {}) {
  const zone = readEnv(env, 'CF_ZONE_ID');
  const token = readEnv(env, 'CF_PURGE_TOKEN');
  const list = (urls || []).filter(Boolean);
  if (!zone || !token || !/^[a-f0-9]{32}$/i.test(zone) || !list.length) return false;
  let ok = true;
  for (let i = 0; i < list.length; i += 30) {
    try {
      const res = await fetchImpl(`https://api.cloudflare.com/client/v4/zones/${zone}/purge_cache`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: list.slice(i, i + 30) })
      });
      if (!res.ok) ok = false;
    } catch {
      ok = false;
    }
  }
  return ok;
}

/**
 * Build the store lazily: a missing or bad R2 secret / STORAGE_BACKEND value surfaces as an
 * error result on the first storage call instead of crashing the whole function at boot
 * (which would also take down the quarantine and moderation paths).
 */
export function createObjectStore(options = {}) {
  let inner = null;
  const get = () => {
    if (!inner) inner = buildObjectStore(options);
    return inner;
  };
  const guarded = (method, onError) => async (...args) => {
    let store;
    try {
      store = get();
    } catch (error) {
      return onError(error);
    }
    return store[method](...args);
  };
  return {
    get backend() {
      try {
        return get().backend;
      } catch {
        return 'invalid';
      }
    },
    put: guarded('put', (error) => ({ ok: false, url: null, key: null, error })),
    remove: guarded('remove', (error) => ({ ok: false, error })),
    download: guarded('download', (error) => ({ data: null, contentType: null, error })),
    head: (key) => get().head(key),
    publicUrl: (key) => get().publicUrl(key)
  };
}

export function r2Configured(env) {
  return ['R2_ACCOUNT_ID', 'R2_BUCKET_MEMES', 'R2_PUBLIC_BASE_URL', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'].every(
    (name) => readEnv(env, name)
  );
}

/**
 * Map a public URL of the `memes` bucket (Supabase or the R2 custom domain) to its object key.
 * Returns { origin: 'supabase' | 'r2', key } or null for anything else (seed, external, share cards).
 */
export function publicKeyFromUrl(url, env = undefined, supabaseBucket = DEFAULT_SUPABASE_BUCKET) {
  if (typeof url !== 'string' || !url || url.includes('..')) return null;
  const clean = url.split(/[?#]/)[0];
  let r2Base = DEFAULT_R2_PUBLIC_BASE_URL;
  try {
    const raw = readEnv(env, 'R2_PUBLIC_BASE_URL');
    if (raw) r2Base = normalizePublicBaseUrl(raw);
  } catch {
    // fall back to the default custom domain
  }
  const candidates = [['r2', `${r2Base}/`]];
  const supabaseUrl = readEnv(env, 'SUPABASE_URL').replace(/\/+$/, '');
  if (supabaseUrl) candidates.push(['supabase', `${supabaseUrl}/storage/v1/object/public/${supabaseBucket}/`]);
  for (const [origin, prefix] of candidates) {
    if (!clean.startsWith(prefix)) continue;
    let key;
    try {
      key = decodeURIComponent(clean.slice(prefix.length)).trim();
    } catch {
      return null;
    }
    if (!key || key.startsWith('/') || key.includes('..') || key.startsWith('share-cards/')) return null;
    return { origin, key };
  }
  return null;
}

/**
 * Delete public `memes` objects from every backend that may hold them: Supabase always
 * (old rows and the pre-copy originals) and R2 as well whenever R2 is configured, purging
 * the Cloudflare edge cache. Used by takedown and account deletion, so removed content
 * disappears whichever way STORAGE_BACKEND is set.
 */
export async function removePublicEverywhere(keys, { admin, env = undefined, fetchImpl = globalThis.fetch } = {}) {
  const list = (Array.isArray(keys) ? keys : [keys]).filter(Boolean);
  if (!list.length) return { ok: true, error: null };
  const results = [await createObjectStore({ admin, env, fetchImpl, backend: 'supabase' }).remove(list)];
  if (r2Configured(env)) {
    results.push(await createObjectStore({ admin, env, fetchImpl, backend: 'r2' }).remove(list));
  }
  const failed = results.find((r) => !r.ok);
  // purged: true/false when R2 was involved, null when only Supabase holds the files.
  const purged = results.length > 1 ? results[1].purged === true : null;
  return failed ? { ok: false, error: failed.error, purged } : { ok: true, error: null, purged };
}

export function put(key, body, contentType, options) {
  return createObjectStore(options).put(key, body, contentType, options);
}

export function remove(keys, options) {
  return createObjectStore(options).remove(keys);
}

export function download(key, options) {
  return createObjectStore(options).download(key);
}

export function head(key, options) {
  return createObjectStore(options).head(key);
}

export function publicUrl(key, options) {
  return createObjectStore(options).publicUrl(key);
}
