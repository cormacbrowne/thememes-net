import { describe, it, expect } from 'vitest';
import {
  MP_POKER,
  buildSidePots,
  createPokerBroadcastThrottle,
  dealHand,
  pokerReduce,
  pokerStart,
  pokerSyncPlayers
} from '../../src/utils/multiplayer/mpPokerEngine';

const mkPlayers = (n) =>
  Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Player ${i + 1}`,
    avatar: '🤖'
  }));

describe('8-player Texas Holdem engine', () => {
  it('supports up to 8 seats and rotates dealer, SB, and BB across hands', () => {
    expect(MP_POKER.maxPlayers).toBe(8);
    let s = pokerStart(mkPlayers(8), 0, () => 0);
    expect(s.seats).toHaveLength(8);
    const seenDealers = [];
    for (let hand = 0; hand < 8; hand += 1) {
      seenDealers.push(s.dealer);
      const sb = s.seats.findIndex((seat) => seat.last === 'SB');
      const bb = s.seats.findIndex((seat) => seat.last === 'BB');
      expect(sb).toBe((s.dealer + 1) % 8);
      expect(bb).toBe((s.dealer + 2) % 8);
      s = dealHand(s, hand + 100);
    }
    expect(new Set(seenDealers).size).toBe(8);
  });

  it('transitions smoothly from heads-up up to 8-handed via pokerSyncPlayers', () => {
    let s = pokerStart(mkPlayers(2), 0, () => 0);
    const huSb = s.seats.findIndex((seat) => seat.last === 'SB');
    expect(huSb).toBe(s.dealer); // Heads-up rule: dealer posts SB

    s = pokerSyncPlayers(s, mkPlayers(8));
    expect(s.seats).toHaveLength(8);

    const next = dealHand(s, 500);
    const active = next.seats.filter((seat) => seat.inHand);
    expect(active).toHaveLength(8);
    const eightSb = next.seats.findIndex((seat) => seat.last === 'SB');
    expect(eightSb).not.toBe(next.dealer);
  });

  it('calculates multi-way side pots accurately for cascading short all-ins', () => {
    const seats = [
      { id: 'short1', total: 80, inHand: true, folded: false },
      { id: 'short2', total: 220, inHand: true, folded: false },
      { id: 'mid', total: 500, inHand: true, folded: false },
      { id: 'fold', total: 120, inHand: true, folded: true },
      { id: 'deep1', total: 800, inHand: true, folded: false },
      { id: 'deep2', total: 800, inHand: true, folded: false }
    ];
    const pots = buildSidePots(seats);
    const totalSum = pots.reduce((sum, p) => sum + p.amount, 0);
    expect(totalSum).toBe(80 + 220 + 500 + 120 + 800 + 800);
    expect(pots[0]).toEqual({ amount: 80 * 6, eligible: ['short1', 'short2', 'mid', 'deep1', 'deep2'] });
    expect(pots[1]).toEqual({
      amount: (120 - 80) * 5 + (220 - 120) * 4,
      eligible: ['short2', 'mid', 'deep1', 'deep2']
    });
    expect(pots[2]).toEqual({ amount: (500 - 220) * 3, eligible: ['mid', 'deep1', 'deep2'] });
    expect(pots[3]).toEqual({ amount: (800 - 500) * 2, eligible: ['deep1', 'deep2'] });
  });

  it('conserves chips in a full 8-player preflop fold-around hand', () => {
    let s = pokerStart(mkPlayers(8), 0, () => 0);
    let guard = 0;
    while (s.phase === 'hand' && guard < 12) {
      const seat = s.seats[s.turn];
      s = pokerReduce(s, { from: seat.id, type: 'fold' }, guard + 1);
      guard += 1;
    }
    expect(s.phase).toBe('showdown');
    expect(s.seats.reduce((sum, x) => sum + x.chips, 0)).toBe(8 * MP_POKER.startChips);
  });

  it('throttles rapid mid-hand broadcasts while flushing transitions immediately', () => {
    const sent = [];
    const throttle = createPokerBroadcastThrottle((st) => sent.push(st), 120);
    expect(throttle.push({ phase: 'hand', handNo: 1, seq: 1 }, 1000)).toBe(true);
    expect(throttle.push({ phase: 'hand', handNo: 1, seq: 2 }, 1040)).toBe(false);
    expect(throttle.push({ phase: 'hand', handNo: 1, seq: 3 }, 1080)).toBe(false);
    expect(throttle.flush(1120)).toBe(true);
    expect(sent.map((x) => x.seq)).toEqual([1, 3]);
    // Phase transition flushes immediately regardless of minIntervalMs
    expect(throttle.push({ phase: 'showdown', handNo: 1, seq: 4 }, 1130)).toBe(true);
    expect(sent).toHaveLength(3);
    throttle.reset();
  });

  it('reset sends a pending state instead of dropping it', () => {
    const sent = [];
    const throttle = createPokerBroadcastThrottle((st) => sent.push(st), 120);
    throttle.push({ phase: 'hand', handNo: 2, seq: 1 }, 2000);
    throttle.push({ phase: 'hand', handNo: 2, seq: 2 }, 2030);
    throttle.reset();
    expect(sent.map((x) => x.seq)).toEqual([1, 2]);
  });
});
