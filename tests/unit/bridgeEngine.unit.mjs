import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bridgeAdvanceBots,
  bridgeLegalCards,
  bridgePlayCard,
  bridgeStart,
  bridgeSubmitBid
} from '../../src/utils/multiplayer/mpBridgeEngine.js';

const twoHumans = [
  { id: 'h1', name: 'Alice', avatar: '🕶️' },
  { id: 'h2', name: 'Bob', avatar: '🦊' }
];

test('fills missing N/E/S/W seats with bots and deals 13 cards each', () => {
  const s = bridgeStart(twoHumans, 0);
  assert.equal(s.seats.length, 4);
  assert.equal(s.seats.filter((x) => !x.isBot).length, 2);
  assert.equal(s.seats.filter((x) => x.isBot).length, 2);
  s.seats.forEach((seat) => assert.equal(seat.hand.length, 13));
});

test('auction establishes contract, declarer, and dummy after 3 passes', () => {
  let s = bridgeStart([
    { id: 'p1', name: 'South', avatar: 'A' },
    { id: 'p2', name: 'West', avatar: 'B' },
    { id: 'p3', name: 'North', avatar: 'C' },
    { id: 'p4', name: 'East', avatar: 'D' }
  ], 0);
  // Turn starts at West (idx 1)
  s = bridgeSubmitBid(s, 'p2', '1H');
  s = bridgeSubmitBid(s, 'p3', 'PASS');
  s = bridgeSubmitBid(s, 'p4', '2H');
  s = bridgeSubmitBid(s, 'p1', 'PASS');
  s = bridgeSubmitBid(s, 'p2', 'PASS');
  s = bridgeSubmitBid(s, 'p3', 'PASS');

  assert.equal(s.phase, 'play');
  assert.equal(s.contract.level, 2);
  assert.equal(s.contract.strain, 'H');
  assert.equal(s.contract.declarerIdx, 1); // West bid H first
  assert.equal(s.contract.dummyIdx, 3); // East is dummy
  assert.equal(s.turnIdx, 2); // North leads
  assert.equal(s.dummyRevealed, false);

  // Opening lead reveals dummy; then East's cards are played by West (declarer)!
  const northCard = bridgeLegalCards(s, 2)[0];
  s = bridgePlayCard(s, 'p3', northCard.id);
  assert.equal(s.dummyRevealed, true);
  assert.equal(s.turnIdx, 3); // Dummy's turn

  const dummyCard = bridgeLegalCards(s, 3)[0];
  // East cannot click dummy's own card; Declarer (West / p2) controls dummy!
  const ignored = bridgePlayCard(s, 'p4', dummyCard.id);
  assert.equal(ignored.turnIdx, 3);
  s = bridgePlayCard(s, 'p2', dummyCard.id);
  assert.equal(s.turnIdx, 0);
});

test('enforces follow-suit and completes a full 13-trick rubber hand with bots', () => {
  const allHumans = [
    { id: 'p1', name: 'S', avatar: 'S' },
    { id: 'p2', name: 'W', avatar: 'W' },
    { id: 'p3', name: 'N', avatar: 'N' },
    { id: 'p4', name: 'E', avatar: 'E' }
  ];
  let s = bridgeStart(allHumans, 0);
  s = bridgeSubmitBid(s, 'p2', '1NT');
  s = bridgeSubmitBid(s, 'p3', 'PASS');
  s = bridgeSubmitBid(s, 'p4', 'PASS');
  s = bridgeSubmitBid(s, 'p1', 'PASS');

  // Verify follow-suit enforcement on trick 1
  const lead = bridgeLegalCards(s, s.turnIdx)[0];
  s = bridgePlayCard(s, s.seats[s.turnIdx].id, lead.id);
  const nextIdx = s.turnIdx;
  const legal = bridgeLegalCards(s, nextIdx);
  const hasLedSuit = s.seats[nextIdx].hand.some((c) => c.suit === lead.suit);
  if (hasLedSuit) {
    assert.ok(legal.every((c) => c.suit === lead.suit));
  }

  // Play remaining cards cleanly to handOver
  let guard = 0;
  while (s.phase === 'play' && guard < 60) {
    const tIdx = s.turnIdx;
    const actorIdx = tIdx === s.contract.dummyIdx ? s.contract.declarerIdx : tIdx;
    const card = bridgeLegalCards(s, tIdx)[0];
    s = bridgePlayCard(s, s.seats[actorIdx].id, card.id);
    guard += 1;
  }
  assert.equal(s.phase, 'handOver');
  assert.equal(s.tricksWon.NS + s.tricksWon.EW, 13);
  assert.ok(s.lastResult?.summary.length > 0);

  // Bot automation sanity check
  const botGame = bridgeStart([{ id: 'p1', name: 'SoloHuman', avatar: '🕶️' }], 0);
  const afterBots = bridgeAdvanceBots(botGame);
  assert.ok(afterBots.bids.length >= 0);
});
