// Unit tests for _shared/objectStore.js, Edge Function storage wiring, and R2 migration scripts.
// Run: npm run test:unit   (node --test; no network)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  R2_CACHE_CONTROL,
  getStorageBackend,
  normalizePublicBaseUrl,
  allowedPublicPrefixes,
  createObjectStore,
  put,
  remove,
  download,
  head,
  publicUrl
} from '../../supabase/functions/_shared/objectStore.js';
import { parseCopyArgs, targetKeyFor } from '../../scripts/r2-copy-storage.mjs';
import { parseRewriteArgs, planRowRewrite, rewriteUrl } from '../../scripts/r2-rewrite-urls.mjs';
import { blockStorage } from '../storageStub.js';

const SUPABASE_URL = 'https://exampleproj.supabase.co';
const R2_ENV = {
  STORAGE_BACKEND: 'r2',
  SUPABASE_URL,
  R2_ACCOUNT_ID: 'acct123456',
  R2_ACCESS_KEY_ID: 'key_id_test',
  R2_SECRET_ACCESS_KEY: 'secret_key_test',
  R2_BUCKET_MEMES: 'thememes-media',
  R2_PUBLIC_BASE_URL: 'https://img.thememes.net/',
  CF_ZONE_ID: '0123456789abcdef0123456789abcdef',
  CF_PURGE_TOKEN: 'purge_token_test'
};

function makeSupabaseAdminMock({ downloadData = null } = {}) {
  const calls = [];
  const admin = {
    storage: {
      from(bucket) {
        return {
          upload(key, body, options) {
            calls.push({ op: 'upload', bucket, key, body, options });
            return Promise.resolve({ data: { path: key }, error: null });
          },
          remove(keys) {
            calls.push({ op: 'remove', bucket, keys });
            return Promise.resolve({ data: keys, error: null });
          },
          download(key) {
            calls.push({ op: 'download', bucket, key });
            return Promise.resolve(
              downloadData
                ? { data: new Blob([downloadData], { type: 'image/jpeg' }), error: null }
                : { data: null, error: { message: 'not_found' } }
            );
          },
          getPublicUrl(key) {
            calls.push({ op: 'getPublicUrl', bucket, key });
            return {
              data: { publicUrl: `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${key}` }
            };
          }
        };
      }
    }
  };
  return { admin, calls };
}

test('getStorageBackend defaults to supabase when unset and validates values', () => {
  assert.equal(getStorageBackend({}), 'supabase');
  assert.equal(getStorageBackend({ STORAGE_BACKEND: '' }), 'supabase');
  assert.equal(getStorageBackend({ STORAGE_BACKEND: '   ' }), 'supabase');
  assert.equal(getStorageBackend({ STORAGE_BACKEND: 'supabase' }), 'supabase');
  assert.equal(getStorageBackend({ STORAGE_BACKEND: 'R2' }), 'r2');
  assert.equal(getStorageBackend(new Map([['STORAGE_BACKEND', 'r2']])), 'r2');
  assert.throws(() => getStorageBackend({ STORAGE_BACKEND: 's3' }), /Invalid STORAGE_BACKEND/);
});

test('supabase mode (STORAGE_BACKEND unset) matches existing Supabase calls and URLs byte-for-byte', async () => {
  const bytes = new Uint8Array([1, 2, 3, 4]);
  const { admin, calls } = makeSupabaseAdminMock({ downloadData: bytes });
  const env = { SUPABASE_URL };

  // publish-meme store
  const pubStore = createObjectStore({ admin, env, supabaseBucket: 'memes' });
  assert.equal(pubStore.backend, 'supabase');
  assert.equal(
    pubStore.publicUrl('u/abc.webp'),
    `${SUPABASE_URL}/storage/v1/object/public/memes/u/abc.webp`
  );
  const pubPut = await pubStore.put('u/abc.webp', bytes, 'image/webp', {
    cacheControl: '31536000',
    upsert: false
  });
  assert.equal(pubPut.ok, true);
  assert.equal(pubPut.url, `${SUPABASE_URL}/storage/v1/object/public/memes/u/abc.webp`);

  // battle-image store (no upsert key when omitted)
  const battlePut = await pubStore.put('battles/b1.webp', bytes, 'image/webp', {
    cacheControl: '31536000'
  });
  assert.equal(battlePut.url, `${SUPABASE_URL}/storage/v1/object/public/memes/battles/b1.webp`);

  // remove on failed insert
  const remRes = await pubStore.remove(['u/abc.webp', 'posters/abc.webp']);
  assert.equal(remRes.ok, true);

  // share-card store
  const cardStore = createObjectStore({
    admin,
    env,
    supabaseBucket: 'share-cards',
    r2KeyPrefix: 'share-cards/'
  });
  const dl = await cardStore.download('v1/m1.jpg');
  assert.deepEqual(dl.data, bytes);
  assert.equal(dl.contentType, 'image/jpeg');
  await cardStore.put('v1/m1.jpg', bytes, 'image/jpeg', {
    cacheControl: '604800',
    upsert: true
  });

  assert.deepEqual(calls[0], { op: 'getPublicUrl', bucket: 'memes', key: 'u/abc.webp' });
  assert.deepEqual(calls[1], {
    op: 'upload',
    bucket: 'memes',
    key: 'u/abc.webp',
    body: bytes,
    options: { contentType: 'image/webp', cacheControl: '31536000', upsert: false }
  });
  assert.deepEqual(calls[3], {
    op: 'upload',
    bucket: 'memes',
    key: 'battles/b1.webp',
    body: bytes,
    options: { contentType: 'image/webp', cacheControl: '31536000' }
  });
  assert.deepEqual(calls[5], {
    op: 'remove',
    bucket: 'memes',
    keys: ['u/abc.webp', 'posters/abc.webp']
  });
  assert.deepEqual(calls[6], {
    op: 'download',
    bucket: 'share-cards',
    key: 'v1/m1.jpg'
  });
  assert.deepEqual(calls[7], {
    op: 'upload',
    bucket: 'share-cards',
    key: 'v1/m1.jpg',
    body: bytes,
    options: { contentType: 'image/jpeg', cacheControl: '604800', upsert: true }
  });
});

test('r2 mode builds custom-domain URLs and rejects r2.dev or non-https bases', () => {
  assert.equal(normalizePublicBaseUrl('https://img.thememes.net/'), 'https://img.thememes.net');
  assert.throws(() => normalizePublicBaseUrl('https://pub-12345.r2.dev'), /r2\.dev/);
  assert.throws(() => normalizePublicBaseUrl('https://r2.dev/bucket'), /r2\.dev/);
  assert.throws(() => normalizePublicBaseUrl('http://img.thememes.net'), /https:\/\//);

  const memeStore = createObjectStore({ env: R2_ENV, supabaseBucket: 'memes' });
  assert.equal(memeStore.backend, 'r2');
  assert.equal(memeStore.publicUrl('u/id1.webp'), 'https://img.thememes.net/u/id1.webp');
  assert.equal(memeStore.publicUrl('/battles/b1.webp'), 'https://img.thememes.net/battles/b1.webp');

  const cardStore = createObjectStore({
    env: R2_ENV,
    supabaseBucket: 'share-cards',
    r2KeyPrefix: 'share-cards/'
  });
  assert.equal(cardStore.publicUrl('v1/m1.jpg'), 'https://img.thememes.net/share-cards/v1/m1.jpg');
});

test('r2 mode signs PUT to S3 host/bucket with the R2 Cache-Control', async () => {
  const payload = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x57, 0x45, 0x42, 0x50]);
  const expectedSha = crypto.createHash('sha256').update(payload).digest('hex');
  const seen = [];

  const fetchImpl = async (req) => {
    const bodyBuf = new Uint8Array(await req.arrayBuffer());
    seen.push({
      method: req.method,
      url: req.url,
      headers: Object.fromEntries(req.headers.entries()),
      body: bodyBuf
    });
    return new Response(null, { status: 200 });
  };

  const store = createObjectStore({ env: R2_ENV, fetchImpl, supabaseBucket: 'memes' });
  // Whatever cacheControl the caller passes, R2 mode always uses R2_CACHE_CONTROL.
  const res = await store.put('battles/daily.webp', payload, 'image/webp', { cacheControl: '604800' });

  assert.equal(res.ok, true);
  assert.equal(res.key, 'battles/daily.webp');
  assert.equal(res.url, 'https://img.thememes.net/battles/daily.webp');
  assert.equal(seen.length, 1);
  assert.equal(seen[0].method, 'PUT');
  assert.equal(seen[0].url, 'https://acct123456.r2.cloudflarestorage.com/thememes-media/battles/daily.webp');
  assert.equal(seen[0].headers['cache-control'], R2_CACHE_CONTROL);
  assert.equal(seen[0].headers['content-type'], 'image/webp');
  assert.equal(seen[0].headers['x-amz-content-sha256'], expectedSha);
  assert.match(seen[0].headers['x-amz-date'], /^\d{8}T\d{6}Z$/);
  assert.match(
    seen[0].headers.authorization,
    /^AWS4-HMAC-SHA256 Credential=key_id_test\/\d{8}\/auto\/s3\/aws4_request, SignedHeaders=.*host.*, Signature=[0-9a-f]{64}$/
  );
  assert.deepEqual(seen[0].body, payload);
});

test('r2 mode prefixes share-cards/, handles download/head/remove, and supports injected awsClient', async () => {
  const cardBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  const calls = [];

  const awsClient = {
    async sign(url, init) {
      calls.push({ signUrl: url, method: init.method, headers: init.headers });
      return new Request(url, {
        method: init.method,
        headers: { ...(init.headers || {}), authorization: 'AWS4-MOCK' },
        body: init.body
      });
    }
  };

  const fetchImpl = async (req) => {
    calls.push({ fetchUrl: req.url, method: req.method });
    if (req.method === 'GET' && req.url.endsWith('/share-cards/v1/missing.jpg')) {
      return new Response('missing', { status: 404 });
    }
    if (req.method === 'GET') {
      return new Response(cardBytes, { status: 200, headers: { 'Content-Type': 'image/jpeg' } });
    }
    if (req.method === 'HEAD') {
      return new Response(null, { status: 200, headers: { 'Content-Length': '4' } });
    }
    if (req.method === 'DELETE') {
      return new Response(null, { status: 204 });
    }
    return new Response(null, { status: 200 });
  };

  const cardStore = createObjectStore({
    env: R2_ENV,
    fetchImpl,
    awsClient,
    supabaseBucket: 'share-cards',
    r2KeyPrefix: 'share-cards/'
  });

  const miss = await cardStore.download('v1/missing.jpg');
  assert.equal(miss.data, null);
  assert.equal(miss.error, null);

  const hit = await cardStore.download('v1/hit.jpg');
  assert.deepEqual(hit.data, cardBytes);
  assert.equal(hit.contentType, 'image/jpeg');

  const headRes = await cardStore.head('v1/hit.jpg');
  assert.deepEqual(headRes, { exists: true, status: 200, contentLength: 4 });

  const delRes = await cardStore.remove(['v1/hit.jpg', 'v1/missing.jpg']);
  assert.equal(delRes.ok, true);

  assert.equal(
    calls[0].signUrl,
    'https://acct123456.r2.cloudflarestorage.com/thememes-media/share-cards/v1/missing.jpg'
  );
  assert.equal(
    calls[2].signUrl,
    'https://acct123456.r2.cloudflarestorage.com/thememes-media/share-cards/v1/hit.jpg'
  );
  assert.equal(calls[6].method, 'DELETE');
  assert.equal(calls[8].method, 'DELETE');
});

test('top-level exports (put, remove, download, head, publicUrl) and allowedPublicPrefixes work', async () => {
  const prefixes = allowedPublicPrefixes({
    SUPABASE_URL,
    R2_PUBLIC_BASE_URL: 'https://img.thememes.net/'
  });
  assert.deepEqual(prefixes, [
    `${SUPABASE_URL}/storage/v1/object/public/memes/`,
    'https://img.thememes.net/'
  ]);

  assert.equal(
    publicUrl('u/test.webp', { env: R2_ENV }),
    'https://img.thememes.net/u/test.webp'
  );

  assert.throws(() => publicUrl('../secret.webp', { env: R2_ENV }), /Invalid object key/);

  const fetchImpl = async (req) => {
    if (req.method === 'HEAD') return new Response(null, { status: 404 });
    if (req.method === 'GET') return new Response('ok', { status: 200 });
    return new Response(null, { status: 204 });
  };

  const putRes = await put('u/top.webp', new Uint8Array([1]), 'image/webp', { env: R2_ENV, fetchImpl });
  assert.equal(putRes.ok, true);
  assert.deepEqual(await head('u/top.webp', { env: R2_ENV, fetchImpl }), {
    exists: false,
    status: 404,
    contentLength: null
  });
  const dlRes = await download('u/top.webp', { env: R2_ENV, fetchImpl });
  assert.equal(new TextDecoder().decode(dlRes.data), 'ok');
  const rmRes = await remove(['u/top.webp'], { env: R2_ENV, fetchImpl });
  assert.equal(rmRes.ok, true);
});

test('Edge Functions route public storage through objectStore and leave quarantine untouched', () => {
  const pubSrc = fs.readFileSync(path.resolve('supabase/functions/publish-meme/index.ts'), 'utf8');
  assert.match(pubSrc, /from '\.\.\/_shared\/objectStore\.js'/);
  assert.match(pubSrc, /publicStore\.put\(/);
  assert.match(pubSrc, /publicStore\.publicUrl\(/);
  assert.match(pubSrc, /publicStore\.remove\(/);
  assert.match(pubSrc, /from\(QUARANTINE_BUCKET\)\.download\(/);
  assert.match(pubSrc, /from\(QUARANTINE_BUCKET\)\.createSignedUploadUrl\(/);

  const battleSrc = fs.readFileSync(path.resolve('supabase/functions/battle-image/index.ts'), 'utf8');
  assert.match(battleSrc, /from '\.\.\/_shared\/objectStore\.js'/);
  assert.match(battleSrc, /publicStore\.put\(/);

  const cardSrc = fs.readFileSync(path.resolve('supabase/functions/share-card/index.ts'), 'utf8');
  assert.match(cardSrc, /from '\.\.\/_shared\/objectStore\.js'/);
  assert.match(cardSrc, /allowedPublicPrefixes\(/);
  assert.match(cardSrc, /cardStore\.download\(/);
  assert.match(cardSrc, /cardStore\s*\.put\(/);
});

test('R2 copy and rewrite script helpers default to dry-run and preserve keys', () => {
  assert.deepEqual(parseCopyArgs([]), { dryRun: true, apply: false, help: false });
  assert.deepEqual(parseCopyArgs(['--dry-run']), { dryRun: true, apply: false, help: false });
  assert.deepEqual(parseCopyArgs(['--apply']), { dryRun: false, apply: true, help: false });
  assert.throws(() => parseCopyArgs(['--dry-run', '--apply']));

  assert.equal(targetKeyFor('memes', 'battles/a.webp'), 'battles/a.webp');
  assert.equal(targetKeyFor('share-cards', 'v1/abc.jpg'), 'share-cards/v1/abc.jpg');

  assert.deepEqual(parseRewriteArgs([]), { dryRun: true, apply: false, help: false });
  assert.deepEqual(parseRewriteArgs(['--apply']), { dryRun: false, apply: true, help: false });
  assert.throws(() => parseRewriteArgs(['--dry-run', '--apply']));

  const oldPrefix = `${SUPABASE_URL}/storage/v1/object/public/memes/`;
  const newBase = 'https://img.thememes.net';
  assert.equal(rewriteUrl(`${oldPrefix}u/1.webp`, oldPrefix, newBase), 'https://img.thememes.net/u/1.webp');
  assert.equal(rewriteUrl('/seed/tpl-drake-compare.webp', oldPrefix, newBase), null);

  const plan = planRowRewrite(
    {
      id: 'm1',
      image_url: `${oldPrefix}u/1.webp`,
      poster_url: null,
      base_image_url: '/seed/seed-dank-01.webp'
    },
    ['image_url', 'poster_url', 'base_image_url'],
    oldPrefix,
    newBase
  );
  assert.deepEqual(plan.patch, { image_url: 'https://img.thememes.net/u/1.webp' });
});

test('blockStorage stubs both Supabase Storage and https://img.thememes.net/**', async () => {
  const routes = [];
  const target = {
    async route(glob, handler) {
      routes.push({ glob, handler });
    }
  };
  await blockStorage(target);
  assert.deepEqual(
    routes.map((r) => r.glob),
    ['**/storage/v1/{object,render}/**', 'https://img.thememes.net/**']
  );

  const r2Handler = routes[1].handler;
  let fulfilled = null;
  await r2Handler({
    request: () => ({ method: () => 'GET', url: () => 'https://img.thememes.net/u/abc.webp' }),
    fulfill: (res) => {
      fulfilled = res;
    },
    fallback: () => {
      throw new Error('should not fallback');
    }
  });
  assert.equal(fulfilled.status, 200);
  assert.equal(fulfilled.contentType, 'image/gif');

  let videoFulfilled = null;
  await r2Handler({
    request: () => ({ method: () => 'GET', url: () => 'https://img.thememes.net/videos/abc.mp4' }),
    fulfill: (res) => {
      videoFulfilled = res;
    },
    fallback: () => {
      throw new Error('should not fallback');
    }
  });
  assert.equal(videoFulfilled.status, 404);
});
