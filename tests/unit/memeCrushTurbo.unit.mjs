// Wave 4a: Unit tests for MemeCrush TURBO meter, combo multipliers, and snappy timings.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TURBO_DURATION_MS,
  advanceTurboMeter,
  cascadeTimings,
  classifySpecialLabel,
  computeComboMultiplier,
  computeDropDistances,
  computeMatchPoints,
  isTurboActive,
  turboSecondsRemaining
} from '../../src/utils/memeCrushTurbo.js';

test('TURBO meter charges from combos & specials and triggers 10s overdrive at 100%', () => {
  assert.equal(TURBO_DURATION_MS, 10000);
  let pct = 0;
  let triggered = false;
  for (let i = 0; i < 6; i += 1) {
    const res = advanceTurboMeter(pct, { cascadeStep: 2, specialCount: 1, clearedCount: 6, isTurbo: false });
    pct = res.nextPct;
    if (res.triggered) {
      triggered = true;
      break;
    }
  }
  assert.equal(triggered, true);
  assert.equal(pct, 0);

  const active = advanceTurboMeter(40, { cascadeStep: 3, isTurbo: true });
  assert.equal(active.triggered, false);
  assert.equal(active.nextPct, 0);

  // After TURBO ends, one ordinary match must not re-trigger it.
  const after = advanceTurboMeter(active.nextPct, { cascadeStep: 1, isTurbo: false });
  assert.equal(after.triggered, false);
  assert.ok(after.nextPct < 100);
});

test('TURBO active state and 10s countdown helpers work cleanly', () => {
  const start = 100000;
  const ends = start + TURBO_DURATION_MS;
  assert.equal(isTurboActive(ends, start + 5000), true);
  assert.equal(isTurboActive(ends, start + 10001), false);
  assert.equal(turboSecondsRemaining(ends, start + 2500), 7.5);
  assert.equal(turboSecondsRemaining(ends, start + 15000), 0);
});

test('combo multipliers & scoring scale with cascades, TURBO 2x, and Fever 2x', () => {
  assert.equal(computeComboMultiplier(1, false), 1);
  assert.equal(computeComboMultiplier(4, false), 4);
  assert.equal(computeComboMultiplier(4, true), 8);
  assert.equal(computeComboMultiplier(12, false), 8);

  const base = computeMatchPoints({ baseCells: 3, cascadeStep: 1, turboActive: false, feverActive: false });
  const turbo = computeMatchPoints({ baseCells: 3, cascadeStep: 1, turboActive: true, feverActive: false });
  const both = computeMatchPoints({ baseCells: 3, cascadeStep: 2, turboActive: true, feverActive: true });
  assert.equal(base, 135);
  assert.equal(turbo, 270);
  assert.equal(both, 3 * 45 * 2 * 2 * 2);
});

test('TURBO cascade timings are faster than normal and reduced-motion stays crisp', () => {
  const normal = cascadeTimings(false, false);
  const turbo = cascadeTimings(true, false);
  const rm = cascadeTimings(false, true);
  assert.ok(turbo.popMs < normal.popMs);
  assert.ok(turbo.fallMs < normal.fallMs);
  assert.ok(rm.fallMs <= normal.fallMs);
});

test('special labels and drop-distance tracker identify specials and falling tiles', () => {
  assert.equal(classifySpecialLabel('striped-h'), 'LINE BLASTER');
  assert.equal(classifySpecialLabel('color-bomb'), 'COLOUR BOMB');
  assert.equal(classifySpecialLabel('packet-bomb'), 'MEME-BOMB');

  const prev = [
    [{ id: 1 }, { id: 2 }],
    [null, null],
    [{ id: 3 }, null]
  ];
  const next = [
    [{ id: 9 }, { id: 10 }],
    [{ id: 1 }, null],
    [{ id: 3 }, { id: 2 }]
  ];
  const drops = computeDropDistances(prev, next);
  assert.equal(drops[1], 1);
  assert.equal(drops[2], 2);
  assert.equal(drops[3], undefined);
  assert.equal(drops[9], 1);
});
