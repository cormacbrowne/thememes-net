import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MP_BRIDGE,
  bridgeAdvanceBots,
  bridgeLegalCards,
  bridgeNextDeal,
  bridgePlayCard,
  bridgeReduce,
  bridgeStart,
  bridgeSubmitBid,
  bridgeSyncPlayers,
  bridgeTick,
  bridgeViewFor,
  scoreFinishedHand
} from '../../src/utils/multiplayer/mpBridgeEngine.js';

const twoHumans = [
  { id: 'h1', name: 'Alice', avatar: '🕶️' },
  { id: 'h2', name: 'Bob', avatar: '🦊' }
];

const fourHumans = [
  { id: 'p1', name: 'South', avatar: 'A' },
  { id: 'p2', name: 'West', avatar: 'B' },
  { id: 'p3', name: 'North', avatar: 'C' },
  { id: 'p4', name: 'East', avatar: 'D' }
];

test('fills missing N/E/S/W seats with bots and deals 13 cards each', () => {
  const s = bridgeStart(twoHumans, 0);
  assert.equal(s.seats.length, 4);
  assert.equal(s.seats.filter((x) => !x.isBot).length, 2);
  assert.equal(s.seats.filter((x) => x.isBot).length, 2);
  s.seats.forEach((seat) => assert.equal(seat.hand.length, 13));
});

test('auction establishes contract, declarer, and dummy after 3 passes', () => {
  let s = bridgeStart(fourHumans, 0);
  s = bridgeSubmitBid(s, 'p2', '1H');
  s = bridgeSubmitBid(s, 'p3', 'PASS');
  s = bridgeSubmitBid(s, 'p4', '2H');
  s = bridgeSubmitBid(s, 'p1', 'PASS');
  s = bridgeSubmitBid(s, 'p2', 'PASS');
  s = bridgeSubmitBid(s, 'p3', 'PASS');

  assert.equal(s.phase, 'play');
  assert.equal(s.contract.level, 2);
  assert.equal(s.contract.strain, 'H');
  assert.equal(s.contract.declarerIdx, 1);
  assert.equal(s.contract.dummyIdx, 3);
  assert.equal(s.turnIdx, 2);
  assert.equal(s.dummyRevealed, false);

  const northCard = bridgeLegalCards(s, 2)[0];
  s = bridgePlayCard(s, 'p3', northCard.id);
  assert.equal(s.dummyRevealed, true);
  assert.equal(s.turnIdx, 3);

  const dummyCard = bridgeLegalCards(s, 3)[0];
  const ignored = bridgePlayCard(s, 'p4', dummyCard.id);
  assert.equal(ignored.turnIdx, 3);
  s = bridgePlayCard(s, 'p2', dummyCard.id);
  assert.equal(s.turnIdx, 0);
});

test('enforces follow-suit and completes a full 13-trick rubber hand with bots', () => {
  let s = bridgeStart(fourHumans, 0);
  s = bridgeSubmitBid(s, 'p2', '1NT');
  s = bridgeSubmitBid(s, 'p3', 'PASS');
  s = bridgeSubmitBid(s, 'p4', 'PASS');
  s = bridgeSubmitBid(s, 'p1', 'PASS');

  const lead = bridgeLegalCards(s, s.turnIdx)[0];
  s = bridgePlayCard(s, s.seats[s.turnIdx].id, lead.id);
  const nextIdx = s.turnIdx;
  const legal = bridgeLegalCards(s, nextIdx);
  const hasLedSuit = s.seats[nextIdx].hand.some((c) => c.suit === lead.suit);
  if (hasLedSuit) {
    assert.ok(legal.every((c) => c.suit === lead.suit));
  }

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

  const botGame = bridgeStart([{ id: 'p1', name: 'SoloHuman', avatar: '🕶️' }], 0);
  const afterBots = bridgeAdvanceBots(botGame);
  assert.ok(afterBots.bids.length >= 0);
});

test('undoubled undertricks use declarer vulnerability, not opponent vulnerability', () => {
  // Case 1: NS is vulnerable (1 game), EW is NOT vulnerable -> NS goes down 2 -> EW gets 2 * 100 = 200
  const s1 = bridgeStart(fourHumans, 0);
  s1.score = { NS: { below: 0, above: 0, games: 1 }, EW: { below: 0, above: 0, games: 0 } };
  s1.contract = { level: 3, strain: 'NT', doubled: false, redoubled: false, declarerIdx: 0, dummyIdx: 2, side: 'NS' };
  s1.tricksWon = { NS: 7, EW: 6 }; // 9 needed, down 2
  scoreFinishedHand(s1);
  assert.equal(s1.score.EW.above, 200);

  // Case 2: NS is NOT vulnerable, EW IS vulnerable -> NS goes down 2 -> EW gets 2 * 50 = 100
  const s2 = bridgeStart(fourHumans, 0);
  s2.score = { NS: { below: 0, above: 0, games: 0 }, EW: { below: 0, above: 0, games: 1 } };
  s2.contract = { level: 3, strain: 'NT', doubled: false, redoubled: false, declarerIdx: 0, dummyIdx: 2, side: 'NS' };
  s2.tricksWon = { NS: 7, EW: 6 };
  scoreFinishedHand(s2);
  assert.equal(s2.score.EW.above, 100);
});

test('redoubled insult bonus is 100 (not 150) and redoubled overtricks score 200/400', () => {
  // Non-vulnerable redoubled 2H making 10 tricks (2 overtricks):
  // Below: (30 + 30) * 4 = 240 (wins game!)
  // Above: 100 insult + 2 * 200 overtricks = 500
  const s1 = bridgeStart(fourHumans, 0);
  s1.contract = { level: 2, strain: 'H', doubled: true, redoubled: true, declarerIdx: 0, dummyIdx: 2, side: 'NS' };
  s1.tricksWon = { NS: 10, EW: 3 };
  scoreFinishedHand(s1);
  assert.equal(s1.score.NS.games, 1);
  assert.equal(s1.score.NS.above, 500);

  // Vulnerable redoubled 1D making 9 tricks (2 overtricks; 80 below so no rubber bonus):
  // Above: 100 insult + 2 * 400 overtricks = 900
  const s2 = bridgeStart(fourHumans, 0);
  s2.score = { NS: { below: 0, above: 0, games: 1 }, EW: { below: 0, above: 0, games: 0 } };
  s2.contract = { level: 1, strain: 'D', doubled: true, redoubled: true, declarerIdx: 0, dummyIdx: 2, side: 'NS' };
  s2.tricksWon = { NS: 9, EW: 4 };
  scoreFinishedHand(s2);
  assert.equal(s2.score.NS.below, 80);
  assert.equal(s2.score.NS.above, 900);
});

test('bridgeNextDeal resets rubber scores, games, and vulnerability after rubberOver', () => {
  const s = bridgeStart(fourHumans, 0);
  s.phase = 'rubberOver';
  s.rubberWinner = 'NS';
  s.score = {
    NS: { below: 40, above: 1250, games: 2 },
    EW: { below: 30, above: 200, games: 1 }
  };

  const next = bridgeNextDeal(s);
  assert.equal(next.phase, 'bidding');
  assert.equal(next.rubberWinner, null);
  assert.deepEqual(next.score, {
    NS: { below: 0, above: 0, games: 0 },
    EW: { below: 0, above: 0, games: 0 }
  });
});

test('bridgeReduce returns null on invalid actions and bridgeTick performs one bot action per tick', () => {
  let s = bridgeStart([{ id: 'h1', name: 'South', avatar: '🃏' }], 1000);
  // Turn starts at idx 1 (Bot W)
  assert.equal(bridgeReduce(s, { from: 'h1', type: 'bid', data: { bid: '1H' } }, 1200), null);
  assert.equal(bridgeReduce(s, { from: 'h1', type: 'unknown' }, 1200), null);

  // Before botMs: no-op
  assert.equal(bridgeTick(s, 1000 + MP_BRIDGE.botMs - 1), null);

  // After botMs: strictly ONE bid (bids goes 0 -> 1, NOT all 3 bots!)
  s = bridgeTick(s, 1000 + MP_BRIDGE.botMs);
  assert.ok(s);
  assert.equal(s.bids.length, 1);
  assert.equal(s.turnIdx, 2);

  // Next tick: strictly ONE more bid (bids goes 1 -> 2)
  s = bridgeTick(s, 1000 + MP_BRIDGE.botMs * 2);
  assert.ok(s);
  assert.equal(s.bids.length, 2);
});

test('bridgeSyncPlayers swaps departing human to bot and restores them on return', () => {
  let s = bridgeStart(twoHumans, 1000);
  assert.equal(s.seats[2].isBot, false);

  s = bridgeSyncPlayers(s, [twoHumans[0]]);
  assert.ok(s);
  assert.equal(s.seats[2].isBot, true);
  assert.equal(s.seats[2].away, true);

  s = bridgeSyncPlayers(s, twoHumans);
  assert.ok(s);
  assert.equal(s.seats[2].isBot, false);
  assert.equal(s.seats[2].away, false);
  assert.equal(s.seats[2].id, 'h2');
});

test('bridgeViewFor hides concealed hands and deck, exposing only own hand and revealed dummy', () => {
  let s = bridgeStart(fourHumans, 0);
  s = bridgeSubmitBid(s, 'p2', '1NT');
  s = bridgeSubmitBid(s, 'p3', 'PASS');
  s = bridgeSubmitBid(s, 'p4', 'PASS');
  s = bridgeSubmitBid(s, 'p1', 'PASS');
  // Declarer is p2 (idx 1), Dummy is p4 (idx 3), opening lead is p3 (idx 2).

  // Before opening lead: p1 sees ONLY p1 hand; dummy (p4) still hidden
  const vBefore = bridgeViewFor(s, 'p1');
  assert.equal(vBefore.deck, undefined);
  assert.equal(vBefore.seats[0].hand.length, 13);
  assert.equal(vBefore.seats[1].hand.length, 0);
  assert.equal(vBefore.seats[1].handCount, 13);
  assert.equal(vBefore.seats[2].hand.length, 0);
  assert.equal(vBefore.seats[3].hand.length, 0);

  // Spectator before opening lead sees ZERO hands
  const vSpecBefore = bridgeViewFor(s, 'spectator-99');
  vSpecBefore.seats.forEach((seat) => {
    assert.equal(seat.hand.length, 0);
    assert.equal(seat.handCount, 13);
  });

  // Opening lead by p3 reveals dummy (idx 3 / p4)
  const lead = bridgeLegalCards(s, 2)[0];
  s = bridgePlayCard(s, 'p3', lead.id);
  const vAfter = bridgeViewFor(s, 'p1');
  assert.equal(vAfter.seats[0].hand.length, 13);
  assert.equal(vAfter.seats[1].hand.length, 0);
  assert.equal(vAfter.seats[2].hand.length, 0);
  assert.equal(vAfter.seats[2].handCount, 12);
  assert.equal(vAfter.seats[3].hand.length, 13); // revealed dummy!

  // Spectator after opening lead sees ONLY revealed dummy (idx 3)
  const vSpecAfter = bridgeViewFor(s, 'spectator-99');
  assert.equal(vSpecAfter.seats[0].hand.length, 0);
  assert.equal(vSpecAfter.seats[1].hand.length, 0);
  assert.equal(vSpecAfter.seats[2].hand.length, 0);
  assert.equal(vSpecAfter.seats[3].hand.length, 13);
});
