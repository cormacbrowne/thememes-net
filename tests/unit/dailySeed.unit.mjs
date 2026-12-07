import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeededRng, dailySeed, dailyRunNumber, utcDayKey, loadDailyRun, recordDailyAttempt } from '../../src/utils/dailySeed.js';

test('same seed string gives the same sequence', () => {
  const a = createSeededRng('crossing:2026-12-07');
  const b = createSeededRng('crossing:2026-12-07');
  for (let i = 0; i < 20; i += 1) assert.equal(a(), b());
  const c = createSeededRng('crossing:2026-12-08');
  assert.notEqual(createSeededRng('crossing:2026-12-07')(), c());
});

test('daily seed is per game and per UTC day', () => {
  const d = new Date('2026-12-07T23:59:00Z');
  assert.equal(utcDayKey(d), '2026-12-07');
  assert.equal(dailySeed('crossing', d), dailySeed('crossing', new Date('2026-12-07T00:01:00Z')));
  assert.notEqual(dailySeed('crossing', d), dailySeed('defense', d));
  assert.equal(dailyRunNumber(new Date('2026-12-01T12:00:00Z')), 1);
  assert.equal(dailyRunNumber(new Date('2026-12-07T12:00:00Z')), 7);
});

test('daily attempts cap at 3 and keep best, even with storage blocked', () => {
  globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  const d = new Date('2026-12-07T10:00:00Z');
  assert.equal(loadDailyRun('t1', d).left, 3);
  recordDailyAttempt('t1', 50, d);
  recordDailyAttempt('t1', 20, d);
  const r = recordDailyAttempt('t1', 10, d);
  assert.equal(r.left, 0);
  assert.equal(r.best, 50);
  assert.equal(loadDailyRun('t1', new Date('2026-12-08T10:00:00Z')).left, 3);
  delete globalThis.localStorage;
});

test('a started Daily Run counts even if it never finishes (reload mid-run)', async () => {
  const { startDailyAttempt } = await import('../../src/utils/dailySeed.js');
  const store = {};
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  const d = new Date('2026-12-07T10:00:00Z');
  startDailyAttempt('t2', d); // reload: never recorded
  startDailyAttempt('t2', d);
  const done = recordDailyAttempt('t2', 40, d); // normal finish: no double count
  assert.equal(done.attempts, 2);
  assert.equal(done.best, 40);
  startDailyAttempt('t2', d);
  assert.equal(loadDailyRun('t2', d).left, 0);
  delete globalThis.localStorage;
});
