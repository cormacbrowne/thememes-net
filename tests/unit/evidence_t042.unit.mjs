// T-042: preservation of child-safety evidence (SI 2026/268 reg. 8). Synthetic bytes only; no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  archiveVerified,
  preserveRefusedUpload,
  preserveUserFiles,
  readBucketObject,
  retryCase,
  runExpiry,
  takeDownBucketFile,
  takeDownMeme,
  takeDownPublicFile
} from '../../supabase/functions/_shared/evidence.js';

const URL_ = 'https://exampleproj.supabase.co';
const ENV = { SUPABASE_URL: URL_ };
const R2 = {
  ...ENV, R2_ACCOUNT_ID: 'acct123456', R2_ACCESS_KEY_ID: 'k', R2_SECRET_ACCESS_KEY: 's', R2_BUCKET_MEMES: 'media',
  R2_PUBLIC_BASE_URL: 'https://img.thememes.net', CF_ZONE_ID: '0'.repeat(32), CF_PURGE_TOKEN: 't'
};
const MEME = '76565181-fda4-46f8-aa65-2bb9b6eb3b4c';
const CASE = '11111111-1111-4111-8111-111111111111';
const BYTES = new TextEncoder().encode('harmless synthetic fixture');
const KEY = `u/${MEME}.webp`;
const pub = (k) => `${URL_}/storage/v1/object/public/memes/${k}`;

/** In-memory Supabase: storage buckets + a tiny query builder. `fail` switches simulate outages. */
function fake({ files = {}, tables = {}, rpc = {}, fail = {} } = {}) {
  const store = new Map(Object.entries(files).map(([k, v]) => [k, v]));
  const calls = { rpc: [], removed: [], order: [] };
  const db = { preservation_files: [], csea_cases: [], memes: [], moderation_incidents: [], ...tables };
  let nextId = 100;
  const admin = {
    storage: {
      from: (bucket) => ({
        upload: async (key, body) => {
          calls.order.push(`upload ${bucket}`);
          const mode = fail.upload?.[bucket];
          if (mode === 'throw') throw new Error('down');
          if (mode === 'error') return { error: { message: 'boom' } };
          const bytes = body instanceof Uint8Array ? body : new Uint8Array(await body.arrayBuffer());
          if (mode === 'silent') return { error: null }; // says OK, stores nothing
          store.set(`${bucket}/${key}`, mode === 'truncate' ? bytes.slice(0, 3) : bytes);
          return { error: null };
        },
        download: async (key) => {
          if (fail.download?.[bucket]) return { data: null, error: { message: 'timeout' } };
          const b = store.get(`${bucket}/${key}`);
          return b ? { data: new Blob([b], { type: 'image/webp' }), error: null } : { data: null, error: { message: 'nope' } };
        },
        list: async (prefix, opts = {}) => {
          if (fail.list?.[bucket]) return { data: null, error: { message: 'timeout' } };
          const p = `${bucket}/${prefix ? `${prefix}/` : ''}`;
          const data = [...store.keys()]
            .filter((k) => k.startsWith(p) && !k.slice(p.length).includes('/'))
            .map((k) => ({ id: k, name: k.slice(p.length) }))
            .filter((o) => !opts.search || o.name.includes(opts.search));
          return { data: opts.offset ? [] : data, error: null };
        },
        remove: async (keys) => {
          calls.order.push(`remove ${bucket}`);
          if (fail.remove?.[bucket]) return { error: { message: 'boom' } };
          for (const k of keys) {
            store.delete(`${bucket}/${k}`);
            calls.removed.push(`${bucket}/${k}`);
          }
          return { data: keys, error: null };
        },
        getPublicUrl: (k) => ({ data: { publicUrl: `${URL_}/storage/v1/object/public/${bucket}/${k}` } })
      })
    },
    rpc: async (name, args) => {
      calls.rpc.push({ name, args });
      return rpc[name] ? rpc[name](args) : { data: null, error: null };
    },
    from: (table) => {
      let rows = db[table] ?? [];
      let op = 'select';
      let payload = null;
      const b = {
        select: () => b,
        insert: (row) => ((op = 'insert'), (payload = row), b),
        update: (row) => ((op = 'update'), (payload = row), b),
        eq: (c, v) => ((rows = rows.filter((r) => r[c] === v)), b),
        neq: (c, v) => ((rows = rows.filter((r) => r[c] !== v)), b),
        in: (c, vs) => ((rows = rows.filter((r) => vs.includes(r[c]))), b),
        gte: (c, v) => ((rows = rows.filter((r) => r[c] >= v)), b),
        lte: (c, v) => ((rows = rows.filter((r) => r[c] <= v)), b),
        order: () => b,
        limit: () => b,
        maybeSingle: () => run(true),
        single: () => run(true),
        then: (ok, ko) => run(false).then(ok, ko)
      };
      const run = async (one) => {
        if (fail.table === table || fail.table === `${op}:${table}`) return { data: null, error: { message: 'db' } };
        if (op === 'insert') {
          const row = { id: nextId++, ...payload };
          db[table].push(row);
          return { data: one ? row : [row], error: null };
        }
        if (op === 'update') rows.forEach((r) => Object.assign(r, payload));
        return { data: one ? (rows[0] ?? null) : rows, error: null };
      };
      return b;
    }
  };
  return { admin, store, calls, db, has: (k) => store.has(k), keys: (p) => [...store.keys()].filter((k) => k.startsWith(p)) };
}

// Minimal R2 + Cloudflare purge endpoint over fetch.
function fakeR2(objects = {}, { failPut = false } = {}) {
  const m = new Map(Object.entries(objects));
  const purged = [];
  const fetchImpl = async (req, init) => {
    const url = typeof req === 'string' ? req : req.url;
    if (url.includes('api.cloudflare.com')) {
      purged.push(...JSON.parse(init.body).files);
      return new Response('{}');
    }
    const key = new URL(url).pathname.replace(/^\/media\//, '');
    if (req.method === 'GET') return m.has(key) ? new Response(m.get(key)) : new Response(null, { status: 404 });
    if (req.method === 'DELETE') return (m.delete(key), new Response(null, { status: 204 }));
    if (req.method === 'PUT') {
      if (failPut) return new Response(null, { status: 500 });
      m.set(key, new Uint8Array(await req.arrayBuffer()));
      return new Response(null);
    }
    return new Response(null, { status: 400 });
  };
  return { m, purged, fetchImpl };
}

async function quiet(fn) {
  const real = console.error;
  const lines = [];
  console.error = (l) => lines.push(String(l));
  try {
    return { res: await fn(), lines };
  } finally {
    console.error = real;
  }
}
const alerts = (f) => f.calls.rpc.filter((c) => c.name === 'moderation_instant_alert');

test('child case: evidence copy is verified and recorded before the public file goes', async () => {
  const f = fake({ files: { [`memes/${KEY}`]: BYTES } });
  const res = await takeDownPublicFile({ admin: f.admin, env: ENV, key: KEY, memeId: MEME, caseId: CASE, child: true });
  assert.equal(res.status, 'removed');
  assert.equal(f.has(`memes/${KEY}`), false);
  const [path] = f.keys(`evidence/${CASE}/`);
  assert.deepEqual(f.store.get(path), BYTES);
  assert.equal(f.keys('quarantine/').length, 0);
  assert.ok(f.calls.order.indexOf('upload evidence') < f.calls.order.indexOf('remove memes'));
  const row = f.db.preservation_files[0];
  assert.equal(row.status, 'stored');
  assert.equal(row.size_bytes, BYTES.length);
  assert.match(row.sha256, /^[0-9a-f]{64}$/);
  assert.equal(alerts(f).length, 0);
});

for (const child of [true, false]) {
  for (const mode of ['error', 'throw', 'silent', 'truncate']) {
    test(`archive ${mode} (child=${child}): bytes survive, hidden copy, record and alert`, async () => {
      const bucket = child ? 'evidence' : 'quarantine';
      const f = fake({ files: { [`memes/${KEY}`]: BYTES }, fail: { upload: { [bucket]: mode } } });
      const { res, lines } = await quiet(() =>
        takeDownPublicFile({ admin: f.admin, env: ENV, key: KEY, memeId: MEME, caseId: child ? CASE : null, child })
      );
      assert.equal(res.status, 'withheld');
      const place = res.kept[0];
      assert.deepEqual(f.store.get(`${place.bucket}/${place.path}`), BYTES);
      assert.equal(f.has(`memes/${KEY}`), false, 'known public path is closed');
      assert.equal(f.db.preservation_files.at(-1).status, 'withheld');
      assert.equal(alerts(f).length, 1);
      for (const t of [...lines, alerts(f)[0].args.p_text]) assert.doesNotMatch(t, /webp|withheld\/|sha256|[0-9a-f]{64}|@/);
    });
  }
}

test('every store down: original kept, nothing removed, failure recorded and alerted', async () => {
  const f = fake({
    files: { [`memes/${KEY}`]: BYTES },
    fail: { upload: { evidence: 'error', quarantine: 'error', memes: 'throw' } }
  });
  const { res } = await quiet(() =>
    takeDownPublicFile({ admin: f.admin, env: ENV, key: KEY, memeId: MEME, caseId: CASE, child: true })
  );
  assert.equal(res.status, 'failed');
  assert.equal(f.has(`memes/${KEY}`), true);
  assert.deepEqual(f.calls.removed, []);
  assert.equal(f.db.preservation_files[0].status, 'failed');
  assert.equal(alerts(f).length, 1);
});

test('unreadable source or unproven absence is a failure, never a delete', async () => {
  for (const fail of [{ download: { memes: true } }, { download: { memes: true }, list: { memes: true } }, { list: { memes: true } }]) {
    const f = fake({ files: fail.download ? { [`memes/${KEY}`]: BYTES } : {}, fail });
    for (const child of [true, false]) {
      const { res } = await quiet(() =>
        takeDownPublicFile({ admin: f.admin, env: ENV, key: KEY, memeId: MEME, caseId: CASE, child })
      );
      assert.equal(res.status, 'failed');
    }
    assert.deepEqual(f.calls.removed, []);
  }
});

test('a missing evidence record counts as a failure: original stays', async () => {
  const f = fake({ files: { [`memes/${KEY}`]: BYTES }, fail: { table: 'insert:preservation_files' } });
  const { res } = await quiet(() =>
    takeDownPublicFile({ admin: f.admin, env: ENV, key: KEY, memeId: MEME, caseId: CASE, child: true })
  );
  assert.equal(res.status, 'failed');
  assert.equal(f.has(`memes/${KEY}`), true);
});

test('ordinary removal: verified appeals copy, then the public file goes', async () => {
  const f = fake({ files: { [`memes/${KEY}`]: BYTES } });
  const res = await takeDownPublicFile({ admin: f.admin, env: ENV, key: KEY, memeId: MEME });
  assert.equal(res.status, 'removed');
  assert.deepEqual(f.store.get(`quarantine/removed/${MEME}/${MEME}.webp`), BYTES);
  assert.equal(f.keys('evidence/').length, 0);
});

test('R2: both stores archived (even different bytes), both deleted, edge purged', async () => {
  const other = new TextEncoder().encode('a different harmless fixture');
  const r2 = fakeR2({ [KEY]: other });
  const f = fake({ files: { [`memes/${KEY}`]: BYTES } });
  const res = await takeDownPublicFile({
    admin: f.admin, env: R2, fetchImpl: r2.fetchImpl, key: KEY, origin: 'r2', memeId: MEME, caseId: CASE, child: true
  });
  assert.equal(res.status, 'removed');
  assert.equal(res.purged, true);
  assert.equal(f.keys(`evidence/${CASE}/`).length, 2);
  assert.equal(r2.m.size, 0);
  assert.deepEqual(r2.purged, [`https://img.thememes.net/${KEY}`]);
});

test('R2 withheld fallback when all of Supabase storage refuses writes', async () => {
  const r2 = fakeR2({ [KEY]: BYTES });
  const f = fake({ fail: { upload: { evidence: 'throw', quarantine: 'throw', memes: 'throw' } } });
  const { res } = await quiet(() =>
    takeDownPublicFile({ admin: f.admin, env: R2, fetchImpl: r2.fetchImpl, key: KEY, memeId: MEME, caseId: CASE, child: true })
  );
  assert.equal(res.status, 'withheld');
  assert.equal(r2.m.has(KEY), false);
  const [k] = [...r2.m.keys()];
  assert.match(k, /^withheld\/[0-9a-f-]{72}$/);
  assert.deepEqual(r2.m.get(k), BYTES);
});

test('R2 URL without R2 access fails closed; failure still purges the edge when it can', async () => {
  const f = fake();
  const { res } = await quiet(() => takeDownPublicFile({ admin: f.admin, env: ENV, key: KEY, origin: 'r2', memeId: MEME }));
  assert.equal(res.status, 'failed');

  const r2 = fakeR2({ [KEY]: BYTES }, { failPut: true });
  const g = fake({ fail: { upload: { evidence: 'throw', quarantine: 'throw', memes: 'throw' } } });
  const { res: res2 } = await quiet(() =>
    takeDownPublicFile({ admin: g.admin, env: R2, fetchImpl: r2.fetchImpl, key: KEY, memeId: MEME, caseId: CASE, child: true })
  );
  assert.equal(res2.status, 'failed');
  assert.equal(r2.m.has(KEY), true);
  assert.deepEqual(r2.purged, [`https://img.thememes.net/${KEY}`]);
});

test('delete failure after a good archive is recorded and alerted', async () => {
  const f = fake({ files: { [`memes/${KEY}`]: BYTES }, fail: { remove: { memes: true } } });
  const { res } = await quiet(() =>
    takeDownPublicFile({ admin: f.admin, env: ENV, key: KEY, memeId: MEME, caseId: CASE, child: true })
  );
  assert.equal(res.status, 'delete_failed');
  assert.equal(f.db.preservation_files.at(-1).status, 'delete_failed');
  assert.equal(alerts(f).length, 1);
});

test('archiveVerified is repeatable (content-addressed)', async () => {
  const f = fake();
  const args = { admin: f.admin, bucket: 'evidence', path: 'x/y', bytes: BYTES, contentType: 'image/webp' };
  assert.equal((await archiveVerified(args)).ok, true);
  assert.equal((await archiveVerified(args)).ok, true);
  assert.equal((await readBucketObject(f.admin, 'evidence', 'x/none')).state, 'absent');
});

test('takeDownMeme, child case: held files and earlier appeals copies move to evidence, nothing left to preview', async () => {
  const meme = { id: MEME, media_type: 'video', image_url: pub(`videos/${MEME}.mp4`), poster_url: pub(`posters/${MEME}.webp`), base_image_url: null };
  const f = fake({
    files: {
      [`quarantine/held/${MEME}.mp4`]: BYTES,
      [`quarantine/held/${MEME}-poster.webp`]: BYTES,
      [`quarantine/removed/${MEME}/old.webp`]: BYTES
    }
  });
  const out = await takeDownMeme({ admin: f.admin, env: ENV, meme, caseId: CASE, child: true, supabaseUrl: URL_ });
  assert.equal(out.archived.length, 3);
  assert.equal(out.failed.length, 0);
  assert.equal(f.keys('quarantine/').length, 0);
  assert.equal(f.keys(`evidence/${CASE}/`).length, 3);
});

test('takeDownMeme: shared files. Ordinary skips them; a child case archives and removes the picture, only copies a shared base', async () => {
  const base = pub('bases/shared.webp');
  const meme = { id: MEME, media_type: 'image', image_url: pub(KEY), poster_url: null, base_image_url: base };
  const memes = [{ id: 'other', status: 'approved', image_url: `https://img.thememes.net/${KEY}`, base_image_url: base, poster_url: null }];
  const files = { [`memes/${KEY}`]: BYTES, 'memes/bases/shared.webp': BYTES };
  const f = fake({ files, tables: { memes } });
  const out = await takeDownMeme({ admin: f.admin, env: ENV, meme, supabaseUrl: URL_ });
  assert.deepEqual(out.archived, []);
  assert.deepEqual(f.calls.removed, []);

  const g = fake({ files, tables: { memes: [...memes] } });
  await quiet(() => takeDownMeme({ admin: g.admin, env: ENV, meme, caseId: CASE, child: true, supabaseUrl: URL_ }));
  assert.equal(g.has(`memes/${KEY}`), false);
  assert.equal(g.has('memes/bases/shared.webp'), true);
  assert.equal(g.keys(`evidence/${CASE}/`).length, 2);

  // Cannot check for sharing: an ordinary removal keeps the file and alerts.
  const h = fake({ files, fail: { table: 'memes' } });
  const { res } = await quiet(() => takeDownMeme({ admin: h.admin, env: ENV, meme, supabaseUrl: URL_ }));
  assert.deepEqual(res.failed, ['unknown']);
  assert.deepEqual(h.calls.removed, []);
});

test('legacy public bucket follows the same rule', async () => {
  const meme = { id: MEME, media_type: 'image', image_url: `${URL_}/storage/v1/object/public/meme-images/a.png` };
  const f = fake({ files: { 'meme-images/a.png': BYTES }, fail: { upload: { quarantine: 'silent' } } });
  const { res } = await quiet(() => takeDownMeme({ admin: f.admin, env: ENV, meme, supabaseUrl: URL_ }));
  assert.equal(res.failed.length, 1);
  assert.equal(f.has('meme-images/a.png'), true);
});

test('preserveRefusedUpload: opens the case, moves the upload; failures leave quarantine untouched', async () => {
  const args = { userId: 'u1', paths: ['u1/a', 'u1/b'], sha256: 'a'.repeat(64), phash: null, provider: 'openai', categories: {}, content: {} };
  const files = { 'quarantine/u1/a': BYTES, 'quarantine/u1/b': BYTES };
  const open = { csea_open_publish_case: () => ({ data: CASE, error: null }) };
  const f = fake({ files, rpc: open });
  assert.deepEqual(await preserveRefusedUpload({ admin: f.admin, ...args }), { caseId: CASE, kept: ['u1/a', 'u1/b'] });
  assert.equal(f.keys('quarantine/').length, 0);
  assert.equal(f.keys(`evidence/${CASE}/`).length, 2);

  const g = fake({ files, rpc: open, fail: { upload: { evidence: 'truncate' } } });
  const { res } = await quiet(() => preserveRefusedUpload({ admin: g.admin, ...args }));
  assert.deepEqual(res.kept, []);
  assert.equal(g.keys('quarantine/u1/').length, 2);
  assert.equal(alerts(g).length, 2);

  const h = fake({ files, rpc: { csea_open_publish_case: () => ({ data: null, error: { message: 'x' } }) } });
  const { res: none } = await quiet(() => preserveRefusedUpload({ admin: h.admin, ...args }));
  assert.equal(none.caseId, null);
  assert.equal(h.keys('quarantine/u1/').length, 2);
  assert.equal(h.db.moderation_incidents.length, 1, 'plain incident still raised');
  assert.equal(alerts(h).length, 1);
});

const caseRow = (extra = {}) => ({
  id: CASE, subject_user_id: 'u1', meme_id: MEME, uploaded_at: '2026-11-30T12:00:00.000Z', snapshot_status: 'complete', purged_at: null, ...extra
});

test('preserveUserFiles copies the 2-week window without deleting, and reports partial on failure', async () => {
  const memes = [
    { id: 'in', user_id: 'u1', created_at: '2026-11-20T00:00:00.000Z', image_url: pub('u/in.webp') },
    { id: 'out', user_id: 'u1', created_at: '2026-11-01T00:00:00.000Z', image_url: pub('u/out.webp') },
    { id: 'else', user_id: 'u2', created_at: '2026-11-20T00:00:00.000Z', image_url: pub('u/else.webp') }
  ];
  const files = { 'memes/u/in.webp': BYTES, 'memes/u/out.webp': BYTES, 'memes/u/else.webp': BYTES, 'quarantine/u1/pending': BYTES };
  const f = fake({ files, tables: { memes, csea_cases: [caseRow()] } });
  assert.equal((await preserveUserFiles({ admin: f.admin, env: ENV, caseId: CASE, supabaseUrl: URL_ })).status, 'complete');
  assert.equal(f.keys(`evidence/${CASE}/`).length, 2);
  assert.deepEqual(f.calls.removed, []);
  assert.equal(f.db.csea_cases[0].user_files_status, 'complete');
  // second run skips what is stored
  f.calls.order.length = 0;
  await preserveUserFiles({ admin: f.admin, env: ENV, caseId: CASE, supabaseUrl: URL_ });
  assert.ok(!f.calls.order.includes('upload evidence'));

  const g = fake({ files, tables: { memes, csea_cases: [caseRow()] }, fail: { upload: { evidence: 'error' } } });
  const { res } = await quiet(() => preserveUserFiles({ admin: g.admin, env: ENV, caseId: CASE, supabaseUrl: URL_ }));
  assert.equal(res.status, 'partial');
  assert.deepEqual(g.calls.removed, []);
});

test('retryCase finishes a failed takedown and closes the old failure', async () => {
  const f = fake({
    files: { [`memes/${KEY}`]: BYTES },
    tables: {
      csea_cases: [caseRow()],
      memes: [{ id: MEME, user_id: 'u1', status: 'removed', created_at: '2026-11-30T12:00:00.000Z', image_url: pub(KEY), media_type: 'image' }],
      preservation_files: [{ id: 1, case_id: CASE, meme_id: MEME, role: 'content', source_bucket: 'memes', source_key: KEY, status: 'failed' }]
    }
  });
  const res = await retryCase({ admin: f.admin, env: ENV, caseId: CASE, supabaseUrl: URL_ });
  assert.equal(res.ok, true);
  assert.equal(res.failed, 0);
  assert.equal(f.has(`memes/${KEY}`), false);
  assert.equal(f.db.preservation_files[0].status, 'resolved');
  assert.ok(f.db.preservation_files.some((r) => r.status === 'stored'));
});

test('expiry is off by default and needs confirmed deletion before rows are cleared', async () => {
  const due = { csea_expired_cases: () => ({ data: [CASE], error: null }), csea_finish_purge: () => ({ data: true, error: null }) };
  const rows = () => [{ id: 1, case_id: CASE, status: 'stored', bucket: 'evidence', path: `${CASE}/f`, backend: 'supabase' }];
  const files = { [`evidence/${CASE}/f`]: BYTES };
  const off = fake({ files, rpc: due, tables: { preservation_files: rows() } });
  assert.equal((await runExpiry({ admin: off.admin, env: {} })).enabled, false);
  assert.equal(off.calls.rpc.length, 0);
  assert.equal(off.has(`evidence/${CASE}/f`), true);

  const stuck = fake({ files, rpc: due, tables: { preservation_files: rows() }, fail: { remove: { evidence: true } } });
  const s = await runExpiry({ admin: stuck.admin, env: { CSEA_EXPIRY_ENABLED: 'true' } });
  assert.deepEqual([s.purged, s.failed], [0, 1]);
  assert.ok(!stuck.calls.rpc.some((c) => c.name === 'csea_finish_purge'));

  const on = fake({ files, rpc: due, tables: { preservation_files: rows() } });
  const o = await runExpiry({ admin: on.admin, env: { CSEA_EXPIRY_ENABLED: 'true' } });
  assert.deepEqual([o.purged, o.failed], [1, 0]);
  assert.equal(on.has(`evidence/${CASE}/f`), false);
});

test('takeDownBucketFile: absent file is not an error; copy mode never deletes', async () => {
  const f = fake({ files: { 'quarantine/held/a.mp4': BYTES } });
  assert.equal((await takeDownBucketFile({ admin: f.admin, bucket: 'quarantine', key: 'held/none', caseId: CASE, child: true })).status, 'missing');
  assert.equal(
    (await takeDownBucketFile({ admin: f.admin, bucket: 'quarantine', key: 'held/a.mp4', caseId: CASE, child: true, remove: false })).status,
    'copied'
  );
  assert.equal(f.has('quarantine/held/a.mp4'), true);
});

// ---- wiring and SQL (static) ---------------------------------------------------------------------
const read = (p) => fs.readFileSync(p, 'utf8');

test('moderate: no direct deletes of removed content, no preview or approval while a case is open', () => {
  const src = read('supabase/functions/moderate/index.ts');
  assert.doesNotMatch(src, /removePublicEverywhere|keepCopy|files\.deleted\.push/);
  // The only remaining direct remove is the approve path (after a successful public copy).
  assert.equal(src.match(/\.remove\(/g).length, 1);
  assert.match(src, /error: 'case_open'/);
  assert.match(src, /if \(existing\.error \|\| existing\.caseId\) return json\(req, 404/);
  assert.doesNotMatch(src, /createSignedUrl\([^)]*evidence/i);
});

test('publish-meme: zero-tolerance files are never deleted by the cleanup', () => {
  const src = read('supabase/functions/publish-meme/index.ts').replace(/\r\n/g, '\n');
  assert.equal(src.match(/if \(!evidence\) await admin\.storage\.from\(QUARANTINE_BUCKET\)\.remove\(toDelete\)/g).length, 2);
  assert.equal(src.match(/if \(imageVerdict\.zeroTolerance\) evidence = true;/g).length, 2);
  assert.equal(src.match(/evidence = true; \/\/ until we know it is not\n\s+const match = await matchesCase/g).length, 2);
  assert.equal(src.match(/if \(match === false\) evidence = false;/g).length, 2);
  // The flag is set before the first await that follows the verdict.
  for (const part of src.split('if (imageVerdict.zeroTolerance) evidence = true;').slice(0, 2)) {
    assert.doesNotMatch(part.slice(part.lastIndexOf("'rejected') {")), /await/);
  }
});

test('delete-account checks the hold first and fails closed without saying why', () => {
  const src = read('supabase/functions/delete-account/index.ts');
  const hold = src.indexOf("rpc('csea_account_hold'");
  assert.ok(hold > 0);
  for (const s of ['.delete()', 'removePublicEverywhere(fileKeys', '.remove(', 'deleteUser(']) assert.ok(src.indexOf(s, 700) > hold, s);
  assert.match(src, /if \(holdErr \|\| held !== false\)/);
  assert.ok(src.indexOf("from('memes').delete()") < src.indexOf('removePublicEverywhere(fileKeys'));
  const block = src.slice(hold, src.indexOf('const { data: userMemes }'));
  assert.doesNotMatch(block, /error: '(?!server_error)/);
});

test('csea-evidence: admin only, counts only', () => {
  const src = read('supabase/functions/csea-evidence/index.ts');
  assert.match(src, /profile\?\.role !== 'admin'/);
  assert.doesNotMatch(src, /createSignedUrl|download\(/);
});

test('migration: private bucket, default deny, 1 year / 5 years, expiry disabled and unscheduled', () => {
  const sql = read('supabase/migrations/20261130180000_t042_csea_preservation.sql').replace(/\r\n/g, '\n');
  assert.match(sql, /values \('evidence', 'evidence', false,/);
  assert.match(sql, /as restrictive for all\s+to anon, authenticated\s+using \(bucket_id <> 'evidence'\)/);
  assert.equal(sql.match(/create policy/g).length, 1);
  assert.match(sql, /report_sent_on \+ interval '1 year'/);
  assert.match(sql, /nca_reference_issued_on \+ interval '5 years'/);
  assert.match(sql, /expiry_enabled boolean not null default false/);
  assert.doesNotMatch(sql, /cron\.schedule|grant [^;]* to (anon|authenticated)/);
  // Every function is closed to the public API roles.
  for (const [, name] of sql.matchAll(/create or replace function public\.((?:tg_)?csea_\w+)\(/g)) {
    assert.ok(sql.includes(`'${name}(`), `${name} is in the revoke list`);
  }
  // Nothing in an alert or log line carries an account or file.
  assert.doesNotMatch(read('supabase/functions/_shared/evidence.js'), /console\.error\([^)]*(key|path|sha256|userId)/);
});
