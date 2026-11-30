// T-042: preservation of child-safety evidence (SI 2026/268 reg. 8). Synthetic bytes only; no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import { pathToFileURL } from 'node:url';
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

const read = (p) => fs.readFileSync(p, 'utf8');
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
        createSignedUrl: async (k) => ({ data: { signedUrl: `https://x.test/${k}` }, error: null }),
        move: async (from, to) => {
          calls.order.push(`move ${bucket}`);
          if (fail.move?.(from)) return { error: { message: 'boom' } };
          const b = store.get(`${bucket}/${from}`);
          if (!b) return { error: { message: 'Object not found' } };
          store.set(`${bucket}/${to}`, b);
          store.delete(`${bucket}/${from}`);
          if (fail.moveLies?.(from)) return { error: { message: 'timeout after success' } };
          return { data: {}, error: null };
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
        upsert: (row) => ((op = 'upsert'), (payload = row), b),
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
        if (op === 'upsert') {
          db[table] ??= [];
          const key = table === 'held_account_deletions' ? 'user_id' : table === 'profiles' ? 'id' : 'sha256';
          if (db[table].some((x) => x[key] === payload[key])) return { data: one ? null : [], error: null };
        }
        if (op === 'insert' || op === 'upsert') {
          db[table] ??= [];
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
    test(`archive ${mode} (child=${child}): private fallback or original kept, never lost, alerted`, async () => {
      const bucket = child ? 'evidence' : 'quarantine';
      const f = fake({ files: { [`memes/${KEY}`]: BYTES }, fail: { upload: { [bucket]: mode } } });
      const { res, lines } = await quiet(() =>
        takeDownPublicFile({ admin: f.admin, env: ENV, key: KEY, memeId: MEME, caseId: child ? CASE : null, child })
      );
      if (child) {
        assert.equal(res.status, 'withheld');
        assert.equal(res.kept[0].bucket, 'quarantine');
        assert.deepEqual(f.store.get(`quarantine/${res.kept[0].path}`), BYTES);
        assert.equal(f.has(`memes/${KEY}`), false);
        assert.equal(f.db.preservation_files.at(-1).status, 'withheld');
      } else {
        // Quarantine is both the archive and the fallback here, so nothing moves.
        assert.equal(res.status, 'failed');
        assert.equal(f.has(`memes/${KEY}`), true);
        assert.equal(f.db.preservation_files.at(-1).status, 'failed');
      }
      assert.equal(alerts(f).length, 1);
      for (const t of [...lines, alerts(f)[0].args.p_text]) assert.doesNotMatch(t, /webp|sha256|[0-9a-f]{64}|@/);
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

test('B1: no copy is ever written to a public store; original kept, edge purged, alerted', async () => {
  for (const child of [true, false]) {
    const r2 = fakeR2({ [KEY]: BYTES });
    const f = fake({ files: { [`memes/${KEY}`]: BYTES }, fail: { upload: { evidence: 'throw', quarantine: 'throw' } } });
    const { res } = await quiet(() =>
      takeDownPublicFile({ admin: f.admin, env: R2, fetchImpl: r2.fetchImpl, key: KEY, memeId: MEME, caseId: CASE, child })
    );
    assert.equal(res.status, 'failed');
    assert.deepEqual([...r2.m.keys()], [KEY], 'R2 unchanged');
    assert.deepEqual([...f.store.keys()], [`memes/${KEY}`], 'Supabase unchanged');
    assert.ok(!f.calls.order.includes('upload memes'));
    assert.deepEqual(r2.purged, [`https://img.thememes.net/${KEY}`]);
    assert.equal(alerts(f).length, 1);
  }
  assert.doesNotMatch(fs.readFileSync('supabase/functions/_shared/evidence.js', 'utf8'), /WITHHELD_PREFIX|store\.put\(/);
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
  id: CASE, status: 'reported', subject_user_id: 'u1', meme_id: MEME, uploaded_at: '2026-11-30T12:00:00.000Z', snapshot_status: 'complete', purged_at: null, ...extra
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

test('B2: other files are not copied until the report is recorded; retry then does it', async () => {
  const memes = [{ id: 'in', user_id: 'u1', created_at: '2026-11-20T00:00:00.000Z', image_url: pub('u/in.webp') }];
  const f = fake({ files: { 'memes/u/in.webp': BYTES }, tables: { memes, csea_cases: [caseRow({ status: 'open', meme_id: null })] } });
  for (const status of ['open', 'closed_no_report']) {
    f.db.csea_cases[0].status = status;
    assert.deepEqual(await preserveUserFiles({ admin: f.admin, env: ENV, caseId: CASE, supabaseUrl: URL_ }), { status: 'pending' });
  }
  assert.deepEqual([...f.store.keys()], ['memes/u/in.webp']);
  assert.equal(f.db.csea_cases[0].user_files_status, undefined);
  f.db.csea_cases[0].status = 'reported';
  const res = await retryCase({ admin: f.admin, env: ENV, caseId: CASE, supabaseUrl: URL_ });
  assert.equal(res.user_files, 'complete');
  assert.equal(f.keys(`evidence/${CASE}/`).length, 1);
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

// ---- the real Edge Function handlers, with Deno and supabase-js stubbed --------------------------
async function loadHandler(name, admin, stubs = {}) {
  const shared = pathToFileURL(path.resolve('supabase/functions/_shared')).href;
  const src = stripTypeScriptTypes(read(`supabase/functions/${name}/index.ts`).replace(/\r\n/g, '\n'))
    .replace(/import \{ createClient \} from 'npm:[^']+';/, 'const createClient = () => globalThis.__t042.admin;')
    .replace(/import \* as Magick from 'npm:[^']+';/, 'const Magick = {};')
    .replace(/const wasmBytes = await Deno\.readFile\([\s\S]*?\);\nawait Magick[^\n]*\n/, '')
    .replace(/import \{ (transcodeImage|moderateImage, moderateText|verifyTurnstile, extractClientIp, ipHashFor, BOT_ERROR_MESSAGES) \} from '[^']+';/g, 'const { $1 } = globalThis.__t042;')
    .replace('inspectAndCleanVideo, VIDEO_LIMITS', 'VIDEO_LIMITS')
    .replace("import { heldVideoPaths }", "const { inspectAndCleanVideo } = globalThis.__t042;\nimport { heldVideoPaths }")
    .replaceAll('../_shared/', `${shared}/`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 't042-'));
  const file = path.join(dir, 'fn.mjs');
  fs.writeFileSync(file, src);
  let handler;
  const background = [];
  globalThis.__t042 = {
    admin,
    transcodeImage: () => ({ data: BYTES, contentType: 'image/webp', ext: 'webp', kind: 'image', width: 1, height: 1, phash: '00000000000000ff', samples: [BYTES] }),
    moderateImage: async () => ({ decision: 'approve', provider: 'openai', categories: {}, flagged: [], zeroTolerance: false }),
    moderateText: async () => ({ decision: 'approve', categories: {}, flagged: [], zeroTolerance: false }),
    inspectAndCleanVideo: (bytes) => ({ ok: true, container: 'mp4', durationSec: 2, cleaned: bytes, stripped: [] }),
    verifyTurnstile: async () => ({ ok: true }), extractClientIp: () => null, ipHashFor: async () => null, BOT_ERROR_MESSAGES: {},
    ...stubs
  };
  globalThis.Deno = { env: { get: (k) => ENV[k] }, serve: (h) => (handler = h) };
  globalThis.EdgeRuntime = { waitUntil: (p) => background.push(p) };
  try {
    await import(pathToFileURL(file).href);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const post = async (body) => {
    const res = await handler(
      new Request('https://x.test', { method: 'POST', headers: { authorization: 'Bearer t' }, body: JSON.stringify(body) })
    );
    await Promise.all(background);
    return { status: res.status, body: await res.json() };
  };
  globalThis.__t042post = post;
  return post;
}
async function withHandler(name, f, userId, fn, stubs) {
  f.admin.auth = { getUser: async () => ({ data: { user: { id: userId } } }), admin: { deleteUser: async () => (f.calls.order.push('deleteUser'), { error: null }) } };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('{}'); // IndexNow
  try {
    return await fn(await loadHandler(name, f.admin, stubs));
  } finally {
    globalThis.fetch = realFetch;
    delete globalThis.Deno;
    delete globalThis.EdgeRuntime;
    delete globalThis.__t042;
  }
}

test('moderate, real handler: child report then remove + suspend preserves; no preview or approve after', async () => {
  const memes = [{ id: MEME, user_id: 'u1', status: 'pending', media_type: 'image', image_url: pub(KEY), created_at: '2026-11-30T12:00:00.000Z' }];
  const f = fake({
    files: { [`memes/${KEY}`]: BYTES },
    tables: { memes, profiles: [{ id: 'mod', role: 'moderator' }] },
    rpc: {
      // What the migration does in one transaction (the SQL itself is checked against Postgres separately).
      mod_apply_decision_v2: (a) => {
        assert.equal(a.p_decision, 'remove_suspend');
        f.db.memes[0].status = 'removed';
        f.db.csea_cases.push(caseRow({ status: 'open' }));
        return { data: { ok: true, child: true, owner: 'u1', image_url: pub(KEY), poster_url: null, base_image_url: null }, error: null };
      }
    }
  });
  await withHandler('moderate', f, 'mod', async (post) => {
    const res = await post({ memeId: MEME, decision: 'remove_suspend' });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.files.archive_failed, []);
    const rows = f.db.preservation_files;
    assert.deepEqual([rows.length, rows[0].status, rows[0].case_id], [1, 'stored', CASE]);
    assert.deepEqual(f.store.get(`evidence/${rows[0].path}`), BYTES);
    assert.equal(f.has(`memes/${KEY}`), false);
    assert.doesNotMatch(JSON.stringify(res.body), /evidence|sha256/);
    assert.deepEqual((await post({ memeId: MEME, decision: 'approve' })).body, { ok: false, error: 'case_open' });
    assert.equal((await post({ action: 'held-preview', memeId: MEME })).status, 404);
  });
});

// ---- publish-meme, real handler --------------------------------------------------------------------
const UID = '22222222-2222-4222-8222-222222222222';
const P = (n) => `${UID}/${String(n).repeat(8)}-3333-4333-8333-333333333333`;
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(64).fill(1)]);
const ZERO = async () => ({ decision: 'reject', provider: 'openai', categories: { sexual_minors: 1 }, flagged: ['sexual_minors'], zeroTolerance: true });
const IMG = { action: 'publish', path: P(1), basePath: P(2), title: 'a harmless test title', category: 'dank' };
const VID = { action: 'publish', kind: 'video', path: P(1), framePaths: [P(2), P(3)], title: 'a harmless test title', category: 'dank', durationSec: 2 };
const okRpc = (extra = {}) => ({
  check_and_record_rate_limit: () => ({ data: { ok: true }, error: null }),
  is_banned_image: () => ({ data: false, error: null }),
  csea_hash_match: () => ({ data: false, error: null }),
  csea_open_publish_case: () => ({ data: CASE, error: null }),
  csea_capture_snapshot: () => ({ data: 'complete', error: null }),
  ...extra
});
function pubFake({ video = false, rpc = {}, fail = {}, tables = {} } = {}) {
  const files = { [`quarantine/${P(1)}`]: PNG, [`quarantine/${P(2)}`]: PNG, ...(video ? { [`quarantine/${P(3)}`]: PNG } : {}) };
  return fake({
    files, fail, rpc: okRpc(rpc),
    tables: { profiles: [{ id: UID, age_16_plus: true, role: 'user' }], moderation_settings: [], upload_rejections: [], banned_hashes: [], csea_cases: [caseRow({ status: 'open', subject_user_id: UID, meme_id: null })], ...tables }
  });
}
const KINDS = [['image', IMG, false, 2], ['video', VID, true, 3]];
const publish = (f, fn, stubs) => quiet(() => withHandler('publish-meme', f, UID, fn, stubs));

for (const [name, body, video, n] of KINDS) {
  test(`publish-meme ${name}: ordinary publish works, leaves nothing in quarantine but a held video`, async () => {
    const f = pubFake({ video });
    const { res } = await publish(f, (post) => post(body));
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(f.keys('quarantine/inflight/').length, 0);
    assert.equal(f.keys(`quarantine/${UID}/`).length, 0);
    assert.equal(f.db.preservation_files.length, 0);
    // Harmless processing failure: claims are cleaned up, and a fresh upload (what the client does) works.
    const g = pubFake({ video });
    const { res: bad } = await publish(g, (post) => post(body), { transcodeImage: () => { throw new Error('x'); } });
    assert.equal(bad.status, 415);
    assert.equal(g.keys('quarantine/').length, 0);
    for (let i = 1; i <= n; i += 1) g.store.set(`quarantine/${P(i)}`, PNG);
    assert.equal((await publish(g, (post) => post(body))).res.status, 200);
  });

  test(`publish-meme ${name}: copy to evidence fails, then every kind of resubmission: files survive`, async () => {
    const f = pubFake({ video, fail: { upload: { evidence: 'error' } } });
    const { res } = await publish(f, (post) => post(body), { moderateImage: ZERO });
    assert.equal(res.status, 422);
    const kept = f.keys('quarantine/inflight/');
    assert.equal(kept.length, n);
    assert.equal(f.db.preservation_files.filter((x) => x.status === 'failed' && x.case_id === CASE).length, n);
    assert.equal(f.db.banned_hashes.length, 1, 'case open: hash banned');
    // resubmit the same paths: 415; then 429; then 500
    for (const rl of [{ data: { ok: true }, error: null }, { data: { ok: false }, error: null }, { data: null, error: {} }]) {
      f.admin.rpc = (orig => async (nm, a) => (nm === 'check_and_record_rate_limit' ? rl : orig(nm, a)))(f.admin.rpc);
      const { res: again } = await publish(f, (post) => post(body));
      assert.ok([415, 429, 500].includes(again.status));
      assert.deepEqual(f.keys('quarantine/inflight/'), kept);
    }
    // the owner's retry then finishes it
    const g = fake({ files: Object.fromEntries(f.store), tables: { preservation_files: f.db.preservation_files, csea_cases: f.db.csea_cases }, rpc: okRpc() });
    const out = await retryCase({ admin: g.admin, env: ENV, caseId: CASE, supabaseUrl: URL_ });
    assert.deepEqual([out.stored, out.failed], [n, 0]);
    assert.equal(g.keys('quarantine/').length, 0);
  });

  test(`publish-meme ${name}: no case opened = refused, not banned, rows hold the account, resubmission judged again`, async () => {
    const f = pubFake({ video, rpc: { csea_open_publish_case: () => ({ data: null, error: {} }) }, fail: { table: 'insert:moderation_incidents' } });
    const { res } = await publish(f, (post) => post(body), { moderateImage: ZERO });
    assert.equal(res.status, 422);
    assert.equal(f.db.banned_hashes.length, 0);
    const kept = f.keys('quarantine/inflight/');
    assert.equal(kept.length, n);
    const rows = f.db.preservation_files;
    assert.equal(rows.length, n);
    assert.ok(rows.every((x) => x.case_id === null && x.status === 'failed' && x.error_code === 'case_not_opened' && x.subject_user_id === UID));
    assert.equal(alerts(f).length, 1);
    // same pictures again (fresh upload), case opens this time
    for (let i = 1; i <= n; i += 1) f.store.set(`quarantine/${P(i)}`, PNG);
    const orig = f.admin.rpc;
    f.admin.rpc = async (nm, a) => (nm === 'csea_open_publish_case' ? { data: CASE, error: null } : orig(nm, a));
    await publish(f, (post) => post(body), { moderateImage: ZERO });
    assert.deepEqual(f.keys('quarantine/inflight/'), kept, 'first copies untouched');
    assert.ok(f.keys(`evidence/${CASE}/`).length >= 1);
    assert.equal(f.db.banned_hashes.length, 1);
    // and the account-deletion sweep only ever lists the uploader's own folder
    assert.ok(kept.every((k) => !k.startsWith(`quarantine/${UID}/`)));
  });

  test(`publish-meme ${name}: duplicate 429 while the first is in moderation deletes nothing`, async () => {
    const f = pubFake({ video });
    let calls = 0;
    const orig = f.admin.rpc;
    f.admin.rpc = async (nm, a) => (nm === 'check_and_record_rate_limit' && (calls += 1) > 1 ? { data: { ok: false }, error: null } : orig(nm, a));
    let during;
    const { res } = await publish(f, (post) => post(body).then((x) => x), {
      moderateImage: async () => {
        during = f.keys('quarantine/inflight/').length;
        const dup = await globalThis.__t042post(body);
        assert.equal(dup.status, 429);
        assert.equal(f.keys('quarantine/inflight/').length, n);
        return ZERO();
      }
    });
    assert.equal(during, n);
    assert.equal(res.status, 422);
    assert.equal(f.db.preservation_files.filter((x) => x.status === 'stored').length, n);
  });

  test(`publish-meme ${name}: hash check down keeps the files with unassigned rows`, async () => {
    const f = pubFake({ video, rpc: { is_banned_image: () => ({ data: true, error: null }), csea_hash_match: () => ({ data: null, error: {} }) } });
    const { res } = await publish(f, (post) => post(body));
    assert.equal(res.status, 422);
    assert.equal(f.keys('quarantine/inflight/').length, n);
    assert.equal(f.db.preservation_files.filter((x) => x.error_code === 'hash_check_failed' && x.case_id === null).length, n);
    assert.equal(alerts(f).length, 1);
  });

  test(`publish-meme ${name}: a failed or lying claim is an error; unclaimed files stay, claimed ones are cleaned`, async () => {
    const f = pubFake({ video, fail: { move: (k) => k === P(2) } });
    assert.equal((await publish(f, (post) => post(body))).res.status, 415);
    assert.deepEqual(f.keys('quarantine/'), [`quarantine/${P(2)}`]);
    const g = pubFake({ video, fail: { moveLies: (k) => k === P(1) } });
    assert.equal((await publish(g, (post) => post(body))).res.status, 415);
    assert.equal(g.keys('quarantine/').length, 0);
  });

  test(`publish-meme ${name}: source vanishes before the copy = missing row and alert, never success`, async () => {
    const f = pubFake({ video });
    await publish(f, (post) => post(body), {
      moderateImage: async () => {
        for (const k of f.keys('quarantine/inflight/')) f.store.delete(k);
        return ZERO();
      }
    });
    assert.equal(f.db.preservation_files.filter((x) => x.status === 'missing' && x.case_id === CASE).length, n);
    assert.equal(alerts(f).length, n);
  });
}

test('retryCase: a missing source fails, stays open, is not duplicated; one good row resolves on its own', async () => {
  const row = (id, key) => ({ id, case_id: CASE, meme_id: null, role: 'content', source_bucket: 'quarantine', source_key: key, status: 'failed' });
  const f = fake({
    files: { 'quarantine/inflight/a/x': BYTES },
    tables: { csea_cases: [caseRow({ status: 'open', meme_id: null })], preservation_files: [row(1, 'inflight/a/x'), row(2, 'inflight/b/gone')] }
  });
  for (let i = 0; i < 2; i += 1) {
    const { res } = await quiet(() => retryCase({ admin: f.admin, env: ENV, caseId: CASE, supabaseUrl: URL_ }));
    assert.deepEqual([res.stored, res.failed], i ? [0, 1] : [1, 1]);
  }
  const by = (id) => f.db.preservation_files.find((x) => x.id === id).status;
  assert.equal(by(1), 'resolved');
  assert.equal(by(2), 'failed');
  assert.equal(f.db.preservation_files.filter((x) => x.status === 'missing').length, 1);
  assert.equal(alerts(f).length, 2);
});

test('retryCase: a closed case is refused and nothing is touched; partial snapshot is completed', async () => {
  const f = fake({ files: { [`memes/${KEY}`]: BYTES }, tables: { csea_cases: [caseRow({ status: 'closed_no_report' })], memes: [{ id: MEME, image_url: pub(KEY) }] } });
  assert.deepEqual(await retryCase({ admin: f.admin, env: ENV, caseId: CASE, supabaseUrl: URL_ }), { ok: false, error: 'case_closed' });
  assert.deepEqual([...f.store.keys()], [`memes/${KEY}`]);
  const g = fake({ tables: { csea_cases: [caseRow({ status: 'open', meme_id: null, snapshot_status: 'partial' })] }, rpc: okRpc() });
  assert.equal((await retryCase({ admin: g.admin, env: ENV, caseId: CASE, supabaseUrl: URL_ })).snapshot, 'complete');
});

test('retryCase promotes evidence-pending copies into evidence (verified), and keeps them when it cannot', async () => {
  const key = `evidence-pending/${CASE}/f`;
  const mk = (fail) => fake({
    files: { [`quarantine/${key}`]: BYTES }, fail,
    tables: {
      csea_cases: [caseRow({ status: 'open', meme_id: null })],
      preservation_files: [{ id: 1, case_id: CASE, role: 'content', source_bucket: 'memes', source_key: KEY, status: 'withheld', bucket: 'quarantine', path: key }]
    }
  });
  const f = mk();
  assert.equal((await retryCase({ admin: f.admin, env: ENV, caseId: CASE, supabaseUrl: URL_ })).stored, 1);
  assert.equal(f.keys('quarantine/').length, 0);
  assert.equal(f.keys(`evidence/${CASE}/`).length, 1);
  assert.equal(f.db.preservation_files[0].status, 'resolved');
  const g = mk({ upload: { evidence: 'error' } });
  await quiet(() => retryCase({ admin: g.admin, env: ENV, caseId: CASE, supabaseUrl: URL_ }));
  assert.equal(g.has(`quarantine/${key}`), true);
  assert.equal(g.db.preservation_files[0].status, 'withheld');
});

test('csea-evidence, real handler: a moderator is refused', async () => {
  const f = fake({ tables: { profiles: [{ id: 'mod', role: 'moderator' }], csea_cases: [caseRow()] } });
  await withHandler('csea-evidence', f, 'mod', async (post) => {
    assert.equal((await post({ action: 'retry', caseId: CASE })).status, 403);
    assert.equal((await post({ action: 'run-expiry' })).status, 403);
  });
});

test('B4: delete-account, real handler: held = exact owner alert, generic reply, nothing erased', async () => {
  const TEXT = 'A deletion request is waiting on a hold. Owner: review within 7 days, answer within 1 month.';
  const run = async (opts, held, clicks = 1) => {
    const f = fake({
      files: { 'quarantine/secret-user/a': BYTES }, ...opts,
      tables: { held_account_deletions: [] },
      rpc: { csea_account_hold: () => held, ...opts.rpc }
    });
    const { res, lines } = await quiet(() => withHandler('delete-account', f, 'secret-user', async (post) => {
      for (let i = 1; i < clicks; i += 1) await post({ confirm: true });
      return post({ confirm: true });
    }));
    assert.equal(res.status, 500);
    assert.deepEqual(res.body, { ok: false, error: 'server_error' });
    assert.deepEqual(f.calls.removed, []);
    assert.ok(!f.calls.order.includes('deleteUser'));
    for (const t of [...lines, ...alerts(f).map((a) => a.args.p_text)]) assert.doesNotMatch(t, /secret-user/);
    return { f, texts: alerts(f).map((a) => a.args.p_text), lines };
  };
  const ok = await run({}, { data: true, error: null });
  assert.deepEqual(ok.texts, [TEXT]);
  assert.equal(ok.f.db.held_account_deletions[0].user_id, 'secret-user');
  const bad = await run({ fail: { table: 'held_account_deletions' } }, { data: true, error: null });
  assert.equal(bad.texts.length, 1);
  assert.match(bad.texts[0], /could not be recorded/);
  // Repeat clicks: one alert, one row, same reply.
  const again = await run({}, { data: true, error: null }, 3);
  assert.deepEqual(again.texts, [TEXT]);
  assert.equal(again.f.db.held_account_deletions.length, 1);
  // The alert itself failing changes nothing for the caller, but is logged.
  const dead = await run({ rpc: { moderation_instant_alert: () => ({ data: false, error: null }) } }, { data: true, error: null });
  assert.match(dead.lines.join(' '), /held_deletion_alert_failed/);
  // Hold check down: closed, no false alert.
  assert.deepEqual((await run({}, { data: null, error: { message: 'x' } })).texts, []);
});

// ---- wiring and SQL (static) ---------------------------------------------------------------------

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
  assert.equal(src.match(/if \(!evidence && claimed\.length\) await admin\.storage\.from\(QUARANTINE_BUCKET\)\.remove\(claimed\)/g).length, 2);
  // Nothing but this request's own claims (and a held video whose row failed) is ever removed here.
  assert.doesNotMatch(src, /toDelete|remove\(\[?input\./);
  assert.doesNotMatch(src, /read\w+\((input\.|fp of input)/);
  assert.ok(src.indexOf('caseOpen = await keepRefusedUpload') < src.indexOf("from('banned_hashes')"));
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
  assert.match(sql, /as restrictive for all\s+to anon, authenticated\s+using \(bucket_id not in \('evidence', 'quarantine'\)\)/);
  assert.equal(sql.match(/create policy/g).length, 1);
  assert.match(sql, /report_sent_on \+ interval '1 year'/);
  assert.match(sql, /nca_reference_issued_on \+ interval '5 years'/);
  assert.match(sql, /expiry_enabled boolean not null default false/);
  assert.doesNotMatch(sql, /cron\.schedule|grant [^;]* to (anon|authenticated)/);
  assert.match(sql, /set local lock_timeout = '5s'/);
  assert.match(sql, /rate_limit_events where user_id = \$1 and action <> ''report'' and/);
  assert.doesNotMatch(sql, /content_on_hold/);
  // B3: nothing identifies who reported, or what this account reported.
  assert.doesNotMatch(sql, /reports_made|takedown_requests_made|where reporter_id/);
  assert.equal(sql.match(/jsonb_agg\(to_jsonb\(r\) - 'reporter_id'\)/g).length, 2);
  assert.doesNotMatch(sql, /to_jsonb\(r\)\)/);
  // Every function is closed to the public API roles.
  for (const [, name] of sql.matchAll(/create or replace function public\.((?:tg_)?csea_\w+)\(/g)) {
    assert.ok(sql.includes(`'${name}(`), `${name} is in the revoke list`);
  }
  // Nothing in an alert or log line carries an account or file.
  assert.doesNotMatch(read('supabase/functions/_shared/evidence.js'), /console\.error\([^)]*(key|path|sha256|userId)/);
});
