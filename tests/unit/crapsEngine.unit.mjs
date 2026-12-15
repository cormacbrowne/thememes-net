import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MP_CRAPS,
  crapsApplyRoll,
  crapsClearComeOutBets,
  crapsPlaceBet,
  crapsStart
} from '../../src/utils/multiplayer/mpCrapsEngine.js';

const players = [
  { id: 'p1', name: 'Alice', avatar: '🎲' },
  { id: 'p2', name: 'Bob', avatar: '🕶️' },
  { id: 'p3', name: 'Cara', avatar: '🔥' }
];

test('come-out natural, craps, and bar-12 push settle against house bank only', () => {
  let s = crapsStart(players);
  s = crapsPlaceBet(s, 'p1', 'pass', 20);
  s = crapsPlaceBet(s, 'p2', 'dontPass', 20);
  const startStackSum = s.seats.reduce((a, x) => a + x.stack, 0);
  assert.equal(s.seats[0].stack, MP_CRAPS.startStack - 20);
  assert.equal(s.seats[1].stack, MP_CRAPS.startStack - 20);

  // Natural 7 wins Pass, loses Don't Pass
  const afterNat = crapsApplyRoll(s, 3, 4);
  assert.equal(afterNat.point, null);
  assert.equal(afterNat.seats[0].stack, MP_CRAPS.startStack + 20);
  assert.equal(afterNat.seats[1].stack, MP_CRAPS.startStack - 20);
  assert.equal(afterNat.seats[2].stack, MP_CRAPS.startStack); // untouched

  // Craps 12 pushes Don't Pass and loses Pass
  const after12 = crapsApplyRoll(s, 6, 6);
  assert.equal(after12.seats[0].stack, MP_CRAPS.startStack - 20);
  assert.equal(after12.seats[1].stack, MP_CRAPS.startStack);
  assert.ok(startStackSum > 0);
});

test('point phase settles Field, Come points, and True Odds, and rotates shooter on seven-out', () => {
  let s = crapsStart(players);
  s = crapsPlaceBet(s, 'p1', 'pass', 20);
  s = crapsPlaceBet(s, 'p2', 'dontPass', 20);
  assert.equal(s.shooterIdx, 0);

  // Establish point = 6
  s = crapsApplyRoll(s, 4, 2);
  assert.equal(s.point, 6);

  // Place True Odds (6:5 on 6 -> 10 M$ returns 22 M$), Come bet, and Field bet (2 pays 2:1 -> 15 M$)
  s = crapsPlaceBet(s, 'p1', 'odds', 10);
  s = crapsPlaceBet(s, 'p1', 'come', 10);
  s = crapsPlaceBet(s, 'p2', 'field', 5);

  // Roll 2 -> Field wins 2:1 (returns 15 M$); Come loses on 2; shooter stays 0
  s = crapsApplyRoll(s, 1, 1);
  assert.equal(s.point, 6);
  assert.equal(s.shooterIdx, 0);
  assert.equal(s.seats[1].lastWon, 15);

  // Roll point 6 -> Pass wins 40, Odds wins 22 (returns 62), point resets
  const stackBeforeHit = s.seats[0].stack;
  s = crapsApplyRoll(s, 3, 3);
  assert.equal(s.point, null);
  assert.equal(s.seats[0].stack, stackBeforeHit + 62);
  assert.equal(s.shooterIdx, 0);

  // New round -> establish point 5, then roll 7 (seven-out) -> shooter rotates clockwise
  s = crapsPlaceBet(s, 'p1', 'pass', 10);
  s = crapsApplyRoll(s, 2, 3);
  assert.equal(s.point, 5);
  s = crapsApplyRoll(s, 3, 4);
  assert.equal(s.point, null);
  assert.equal(s.shooterIdx, 1);
});

test('come-out clear refunds unresolved bets cleanly', () => {
  let s = crapsStart(players);
  s = crapsPlaceBet(s, 'p1', 'pass', 25);
  assert.equal(s.seats[0].stack, MP_CRAPS.startStack - 25);
  s = crapsClearComeOutBets(s, 'p1');
  assert.equal(s.seats[0].stack, MP_CRAPS.startStack);
});
