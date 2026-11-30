// T-039 step 2 (Claude): review fixes on top of Gemini's objectStore layer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  R2_CACHE_CONTROL,
  signS3Request,
  createObjectStore,
  publicKeyFromUrl,
  removePublicEverywhere,
  purgeEdgeCache,
  allowedPublicPrefixes
} from '../../supabase/functions/_shared/objectStore.js';
import { collectUserStoragePaths, extractStorageObjectPath } from '../../supabase/functions/_shared/accountCleanup.js';
import { isAllowedMediaUrl } from '../../src/utils/securityGuard.js';
import { SOURCE_BUCKETS, liveKeysFromRows } from '../../scripts/r2-copy-storage.mjs';
import { REWRITE_TARGETS } from '../../scripts/r2-rewrite-urls.mjs';

const SUPABASE_URL = 'https://exampleproj.supabase.co';
const R2_ENV = {
  SUPABASE_URL,
  R2_ACCOUNT_ID: 'acct123456',
  R2_ACCESS_KEY_ID: 'key_id_test',
  R2_SECRET_ACCESS_KEY: 'secret_key_test',
  R2_BUCKET_MEMES: 'thememes-media',
  R2_PUBLIC_BASE_URL: 'https://img.thememes.net'
};

function adminMock() {
  const calls = [];
  return {
    calls,
    admin: {
      storage: {
        from(bucket) {
          return {
            remove: (keys) => (calls.push({ bucket, keys }), Promise.resolve({ error: null })),
            upload: () => Promise.resolve({ error: null }),
            download: () => Promise.resolve({ data: null, error: null }),
            getPublicUrl: (k) => ({ data: { publicUrl: `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${k}` } })
          };
        }
      }
    }
  };
}

test('SigV4 signer matches the AWS S3 documentation example (GET Object)', async () => {
  const req = await signS3Request({
    method: 'GET',
    url: 'https://examplebucket.s3.amazonaws.com/test.txt',
    headers: { Range: 'bytes=0-9' },
    accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
    secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    region: 'us-east-1',
    service: 's3',
    now: new Date(Date.UTC(2013, 4, 24, 0, 0, 0))
  });
  assert.equal(
    req.headers.get('authorization'),
    'AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, ' +
      'SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, ' +
      'Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41'
  );
});

test('R2 cache is short-lived so takedowns do not linger for a year', () => {
  assert.equal(R2_CACHE_CONTROL, 'public, max-age=3600, s-maxage=86400');
  assert.doesNotMatch(R2_CACHE_CONTROL, /immutable|31536000/);
});

test('store builds lazily: a bad R2 config returns errors instead of throwing at boot', async () => {
  const store = createObjectStore({ env: { STORAGE_BACKEND: 'r2', SUPABASE_URL } }); // no R2 vars
  assert.equal(store.backend, 'invalid');
  const put = await store.put('u/a.webp', new Uint8Array([1]), 'image/webp');
  assert.equal(put.ok, false);
  assert.ok(put.error);
  assert.equal((await store.remove(['u/a.webp'])).ok, false);
  assert.equal((await store.download('u/a.webp')).data, null);
  const bogus = createObjectStore({ env: { STORAGE_BACKEND: 'bogus' } });
  assert.equal((await bogus.put('k', new Uint8Array([1]), 'image/webp')).ok, false);
});

test('a malformed R2_PUBLIC_BASE_URL does not break allowedPublicPrefixes (share-card boot)', () => {
  const prefixes = allowedPublicPrefixes({ SUPABASE_URL, R2_PUBLIC_BASE_URL: 'https://x.r2.dev' });
  assert.deepEqual(prefixes, [`${SUPABASE_URL}/storage/v1/object/public/memes/`]);
});

test('R2 put with upsert:false sends If-None-Match: *', async () => {
  const seen = [];
  const fetchImpl = async (req) => (seen.push(req), new Response(null, { status: 200 }));
  const store = createObjectStore({ env: { ...R2_ENV, STORAGE_BACKEND: 'r2', CF_ZONE_ID: 'd'.repeat(32), CF_PURGE_TOKEN: 't' }, fetchImpl });
  await store.put('u/x.webp', new Uint8Array([1]), 'image/webp', { upsert: false });
  await store.put('u/y.webp', new Uint8Array([1]), 'image/webp', { upsert: true });
  assert.equal(seen[0].headers.get('if-none-match'), '*');
  assert.equal(seen[1].headers.get('if-none-match'), null);
  assert.equal(seen[0].headers.get('cache-control'), R2_CACHE_CONTROL);
});

test('forced supabase backend ignores STORAGE_BACKEND=r2 (share cards stay private)', async () => {
  const { admin } = adminMock();
  const store = createObjectStore({ admin, env: { ...R2_ENV, STORAGE_BACKEND: 'r2' }, supabaseBucket: 'share-cards', backend: 'supabase' });
  assert.equal(store.backend, 'supabase');
  const src = fs.readFileSync('supabase/functions/share-card/index.ts', 'utf8');
  assert.match(src, /createObjectStore\(\{ admin, supabaseBucket: CARD_BUCKET, backend: 'supabase' \}\)/);
  assert.deepEqual(SOURCE_BUCKETS, ['memes']);
});

test('publicKeyFromUrl maps Supabase and R2 meme URLs to the same key', () => {
  const env = { SUPABASE_URL };
  assert.deepEqual(publicKeyFromUrl(`${SUPABASE_URL}/storage/v1/object/public/memes/u/a.webp`, env), { origin: 'supabase', key: 'u/a.webp' });
  assert.deepEqual(publicKeyFromUrl('https://img.thememes.net/u/a.webp?v=1', env), { origin: 'r2', key: 'u/a.webp' });
  assert.equal(publicKeyFromUrl('https://img.thememes.net/share-cards/v1/a.jpg', env), null);
  assert.equal(publicKeyFromUrl('https://img.thememes.net/u/../x', env), null);
  assert.equal(publicKeyFromUrl('/seed/seed-dank-01.webp', env), null);
  assert.equal(publicKeyFromUrl('https://evil.example/u/a.webp', env), null);
});

test('removePublicEverywhere deletes from Supabase always, and from R2 + purges cache when configured', async () => {
  const supaOnly = adminMock();
  await removePublicEverywhere(['u/a.webp'], { admin: supaOnly.admin, env: { SUPABASE_URL } });
  assert.deepEqual(supaOnly.calls, [{ bucket: 'memes', keys: ['u/a.webp'] }]);

  const both = adminMock();
  const seen = [];
  const fetchImpl = async (req, init) => {
    const url = typeof req === 'string' ? req : req.url;
    seen.push({ url, method: init?.method ?? req.method, body: init?.body });
    return new Response(null, { status: 200 });
  };
  const env = { ...R2_ENV, CF_ZONE_ID: 'a'.repeat(32), CF_PURGE_TOKEN: 'tok' };
  const res = await removePublicEverywhere(['u/a.webp'], { admin: both.admin, env, fetchImpl });
  assert.equal(res.ok, true);
  assert.deepEqual(both.calls, [{ bucket: 'memes', keys: ['u/a.webp'] }]);
  assert.equal(seen[0].method, 'DELETE');
  assert.equal(seen[0].url, 'https://acct123456.r2.cloudflarestorage.com/thememes-media/u/a.webp');
  assert.equal(seen[1].url, `https://api.cloudflare.com/client/v4/zones/${'a'.repeat(32)}/purge_cache`);
  assert.deepEqual(JSON.parse(seen[1].body), { files: ['https://img.thememes.net/u/a.webp'] });
});

test('purgeEdgeCache is a no-op without credentials and batches 30 URLs per call', async () => {
  assert.equal(await purgeEdgeCache(['https://img.thememes.net/a'], { env: {} }), false);
  let calls = 0;
  const urls = Array.from({ length: 31 }, (_, i) => `https://img.thememes.net/u/${i}.webp`);
  const ok = await purgeEdgeCache(urls, {
    env: { CF_ZONE_ID: 'b'.repeat(32), CF_PURGE_TOKEN: 't' },
    fetchImpl: async () => (calls++, new Response('{}', { status: 200 }))
  });
  assert.equal(ok, true);
  assert.equal(calls, 2);
});

test('account cleanup collects R2 URLs too, never share cards', () => {
  assert.equal(extractStorageObjectPath('https://img.thememes.net/u/a.webp'), 'u/a.webp');
  assert.equal(extractStorageObjectPath('https://img.thememes.net/share-cards/v1/a.jpg'), null);
  assert.deepEqual(
    collectUserStoragePaths([
      { image_url: 'https://img.thememes.net/u/a.webp', poster_url: `${SUPABASE_URL}/storage/v1/object/public/memes/posters/a.webp` }
    ]),
    ['u/a.webp', 'posters/a.webp']
  );
});

test('front-end media guard accepts img.thememes.net but not its share-cards or lookalikes', () => {
  assert.equal(isAllowedMediaUrl('https://img.thememes.net/u/a.webp'), true);
  assert.equal(isAllowedMediaUrl('https://img.thememes.net/share-cards/v1/a.jpg'), false);
  assert.equal(isAllowedMediaUrl('https://img.thememes.net.evil.com/u/a.webp'), false);
  assert.equal(isAllowedMediaUrl('https://img.thememes.net/'), false);
});

test('rewrite script also covers caption_battle_winners (keyed by battle_date)', () => {
  const w = REWRITE_TARGETS.find((t) => t.table === 'caption_battle_winners');
  assert.deepEqual(w, { table: 'caption_battle_winners', columns: ['image_url'], key: 'battle_date' });
});

test('moderate and delete-account delete from both stores', () => {
  const mod = fs.readFileSync('supabase/functions/moderate/index.ts', 'utf8');
  assert.match(mod, /takeDownMeme\(\{ admin, meme, caseId, child/); // T-042: archive first, then delete everywhere
  assert.match(fs.readFileSync('supabase/functions/_shared/evidence.js', 'utf8'), /removePublicEverywhere\(\[key\]/);
  const del = fs.readFileSync('supabase/functions/delete-account/index.ts', 'utf8');
  assert.match(del, /removePublicEverywhere\(fileKeys, \{ admin \}\)/);
  assert.doesNotMatch(del, /storage\.from\('memes'\)\.remove/);
});

test('CSP allows img.thememes.net identically in index.html and vercel.json', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const vercel = fs.readFileSync('vercel.json', 'utf8');
  for (const dir of ['img-src', 'media-src', 'connect-src']) {
    const re = new RegExp(`${dir} [^;]*https://img\\.thememes\\.net`);
    assert.match(html, re, `index.html ${dir}`);
    assert.match(vercel, re, `vercel.json ${dir}`);
  }
});

test('legal conditions: r2 as live backend needs the purge token; failures surface; copy skips orphans', async () => {
  const noPurge = createObjectStore({ env: { ...R2_ENV, STORAGE_BACKEND: 'r2' } });
  assert.equal(noPurge.backend, 'invalid');
  const withPurge = createObjectStore({ env: { ...R2_ENV, STORAGE_BACKEND: 'r2', CF_ZONE_ID: 'c'.repeat(32), CF_PURGE_TOKEN: 't' } });
  assert.equal(withPurge.backend, 'r2');

  const { admin } = adminMock();
  const res = await removePublicEverywhere(['u/a.webp'], {
    admin,
    env: R2_ENV, // R2 configured, no purge token
    fetchImpl: async () => new Response(null, { status: 204 })
  });
  assert.equal(res.ok, true);
  assert.equal(res.purged, false);

  const mod = fs.readFileSync('supabase/functions/moderate/index.ts', 'utf8');
  assert.match(mod, /cache_purge_failed/);
  assert.match(mod, /purge_failed: \[\]/);
  assert.match(fs.readFileSync('src/components/ModerationPage.jsx', 'utf8'), /purge_failed/);

  const prefix = `${SUPABASE_URL}/storage/v1/object/public/memes/`;
  const keys = liveKeysFromRows(
    [{ image_url: `${prefix}u/a.webp`, poster_url: null }, { image_url: '/seed/x.webp' }, { image_url: `${prefix}u/../b` }],
    ['image_url', 'poster_url'],
    SUPABASE_URL
  );
  assert.deepEqual([...keys], ['u/a.webp']);
  assert.match(fs.readFileSync('src/data/legalPages.js', 'utf8'), /Cloudflare \(storing and delivering public meme images/);
});
