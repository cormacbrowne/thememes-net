import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MP_CRAPS,
  crapsApplyRoll,
  crapsClearComeOutBets,
  crapsPlaceBet,
  crapsReduce,
  crapsStart,
  crapsSyncPlayers,
  crapsTick
} from '../../src/utils/multiplayer/mpCrapsEngine.js';

const players = [
  { id: 'p1', name: 'Alice', avatar: '🎲' },
  { id: 'p2', name: 'Bob', avatar: '🕶️' },
  { id: 'p3', name: 'Cara', avatar: '🔥' }
];

test('come-out natural, craps, and bar-12 push settle against table chips only', () => {
  let s = crapsStart(players, 1000);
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
  let s = crapsStart(players, 1000);
  s = crapsPlaceBet(s, 'p1', 'pass', 20);
  s = crapsPlaceBet(s, 'p2', 'dontPass', 20);
  assert.equal(s.shooterIdx, 0);

  // Establish point = 6
  s = crapsApplyRoll(s, 4, 2);
  assert.equal(s.point, 6);

  // Place True Odds (6:5 on 6 -> 10 chips returns 22), Come bet, and Field bet (2 pays 2:1 -> 15)
  s = crapsPlaceBet(s, 'p1', 'odds', 10);
  s = crapsPlaceBet(s, 'p1', 'come', 10);
  s = crapsPlaceBet(s, 'p2', 'field', 5);

  // Roll 2 -> Field wins 2:1 (returns 15); Come loses on 2; shooter stays 0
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

test('established come points settle on come-out rolls (win on own number, lose on come-out 7)', () => {
  let s = crapsStart(players, 1000);
  // Establish main point 6
  s = crapsApplyRoll(s, 4, 2);
  // Place come bet and establish come point on 8
  s = crapsPlaceBet(s, 'p1', 'come', 15);
  s = crapsApplyRoll(s, 4, 4);
  assert.equal(s.seats[0].bets.comePoints[8], 15);

  // Shooter hits main point 6 -> table is now back in come-out (point === null) with come point 8 still working
  s = crapsApplyRoll(s, 3, 3);
  assert.equal(s.point, null);
  assert.equal(s.seats[0].bets.comePoints[8], 15);

  // Come-out roll of 8 MUST win and settle the come point 8 (returns 30 chips)
  const stackBefore = s.seats[0].stack;
  const hitOnComeOut = crapsApplyRoll(s, 4, 4);
  assert.equal(hitOnComeOut.seats[0].bets.comePoints[8], undefined);
  assert.equal(hitOnComeOut.seats[0].stack, stackBefore + 30);

  // Come-out roll of 7 MUST lose and clear any working come point
  const sevenOnComeOut = crapsApplyRoll(s, 3, 4);
  assert.equal(sevenOnComeOut.seats[0].bets.comePoints[8], undefined);
});

test('come-out clear refunds unresolved bets cleanly', () => {
  let s = crapsStart(players, 1000);
  s = crapsPlaceBet(s, 'p1', 'pass', 25);
  assert.equal(s.seats[0].stack, MP_CRAPS.startStack - 25);
  s = crapsClearComeOutBets(s, 'p1');
  assert.equal(s.seats[0].stack, MP_CRAPS.startStack);
});

test('crapsReduce rejects rolls from non-shooters and ignores client dice values', () => {
  const s = crapsStart(players, 1000);
  assert.equal(s.shooterIdx, 0);

  // Non-shooter p2 tries to roll -> rejected (null)
  assert.equal(crapsReduce(s, { from: 'p2', type: 'roll' }, 1100), null);
  // Invalid bet / unknown player -> rejected (null)
  assert.equal(crapsReduce(s, { from: 'unknown', type: 'roll' }, 1100), null);
  assert.equal(crapsReduce(s, { from: 'p1', type: 'bet', data: { betType: 'come', amount: 10 } }, 1100), null);

  // Shooter p1 rolls with spoofed dice in data -> ignored; host rng (0 -> 1, 1) governs
  const rolled = crapsReduce(s, { from: 'p1', type: 'roll', data: { dice: [6, 6] } }, 1500, () => 0);
  assert.ok(rolled);
  assert.deepEqual(rolled.dice, [1, 1]);
  assert.equal(rolled.deadline, 1500 + MP_CRAPS.turnMs);
});

test('crapsTick auto-rolls when shooter is idle past turn deadline and crapsSyncPlayers passes dice on leave', () => {
  const start = 1000;
  let s = crapsStart(players, start);

  // Before deadline: no-op
  assert.equal(crapsTick(s, start + 5000), null);

  // Past deadline: auto-rolls with host rng
  const autoRolled = crapsTick(s, start + MP_CRAPS.turnMs, () => 0.5);
  assert.ok(autoRolled);
  assert.equal(autoRolled.rollSeq, 1);
  assert.match(autoRolled.banner, /Auto-roll/);

  // Shooter p1 leaves -> sync passes dice to Bob (idx 1)
  const synced = crapsSyncPlayers(s, [players[1], players[2]], 5000);
  assert.ok(synced);
  assert.equal(synced.seats[0].away, true);
  assert.equal(synced.shooterIdx, 1);
});
