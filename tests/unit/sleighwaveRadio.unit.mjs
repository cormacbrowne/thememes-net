// Sleighwave FM window: 13-24 Dec inclusive, Europe/London date.
// Run: node --test tests/unit/sleighwaveRadio.unit.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSleighwaveSeason, getLondonMonthDay } from '../../src/config/seasonal.js';

test('sleighwave window boundaries (Europe/London)', () => {
  assert.equal(isSleighwaveSeason(new Date('2026-12-12T12:00:00Z')), false);
  assert.equal(isSleighwaveSeason(new Date('2026-12-13T12:00:00Z')), true);
  assert.equal(isSleighwaveSeason(new Date('2026-12-24T12:00:00Z')), true);
  assert.equal(isSleighwaveSeason(new Date('2026-12-25T12:00:00Z')), false);
});

test('sleighwave window edges use London midnight, not local time', () => {
  assert.equal(isSleighwaveSeason(new Date('2026-12-12T23:59:59Z')), false);
  assert.equal(isSleighwaveSeason(new Date('2026-12-13T00:00:00Z')), true);
  assert.equal(isSleighwaveSeason(new Date('2026-12-24T23:59:59Z')), true);
  assert.equal(isSleighwaveSeason(new Date('2026-12-25T00:00:00Z')), false);
  assert.deepEqual(getLondonMonthDay(new Date('2026-12-13T00:30:00Z')), { month: 12, day: 13 });
});

test('sleighwave hidden outside December and preview override works', () => {
  assert.equal(isSleighwaveSeason(new Date('2026-11-20T12:00:00Z')), false);
  assert.equal(isSleighwaveSeason(new Date('2026-07-18T12:00:00Z')), false);
  assert.equal(isSleighwaveSeason(new Date('2026-11-29T12:00:00Z'), '?sleighwave=1'), true);
  assert.equal(isSleighwaveSeason(new Date('2026-12-18T12:00:00Z'), '?sleighwave=0'), false);
  assert.equal(isSleighwaveSeason(new Date('2026-12-18T12:00:00Z'), '?foo=bar'), true);
});
