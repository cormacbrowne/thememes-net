import { describe, expect, it } from 'vitest';
import {
  MP_21,
  twentyOneMergeSecret,
  twentyOneRecover,
  twentyOneRedact,
  twentyOneReduce,
  twentyOneStart
} from '../../src/utils/multiplayer/mpTwentyOneEngine';

const players = [
  { id: 'p0', name: 'Player 0', avatar: '😎' },
  { id: 'p1', name: 'Player 1', avatar: '🃏' }
];

function dealPlayingRound(now = 1000) {
  let st = twentyOneStart(players, now);
  st = twentyOneReduce(st, { from: 'p0', type: 'bet', data: { amount: 25 } }, now + 10);
  st = twentyOneReduce(st, { from: 'p1', type: 'bet', data: { amount: 25 } }, now + 20);
  return st;
}

describe("21's privacy: what the host broadcasts", () => {
  it('the public table has no deck and hides the dealer hole card during playing', () => {
    let st = dealPlayingRound(1000);
    // Guarantee phase is 'playing' (if dealer happened to have natural blackjack, re-deal)
    let tries = 0;
    while (st.phase !== 'playing' && tries < 10) {
      tries += 1;
      st = dealPlayingRound(1000 + tries * 100);
    }
    expect(st.phase).toBe('playing');

    const { pub, secrets } = twentyOneRedact(st);
    expect(pub.deck).toEqual([]);
    expect(pub.redacted).toBe(true);
    expect(pub.dealer.length).toBe(2);
    expect(pub.dealer[0]).toEqual(st.dealer[0]);
    expect(pub.dealer[1]).toBeNull();
    expect(JSON.stringify(pub)).not.toContain(JSON.stringify(st.dealer[1]));
    expect(secrets).toEqual({});
  });

  it('dealer cards stay public once the dealer reveals or settles', () => {
    let st = dealPlayingRound(1000);
    st = { ...st, phase: 'dealer' };
    const { pub } = twentyOneRedact(st);
    expect(pub.deck).toEqual([]);
    expect(pub.dealer).toEqual(st.dealer);
    expect(pub.dealer.every((c) => c && c.id)).toBe(true);
  });

  it('mergeSecret safely returns the public table', () => {
    const st = dealPlayingRound(1000);
    const { pub } = twentyOneRedact(st);
    expect(twentyOneMergeSecret(pub, 'p0', undefined)).toEqual(pub);
  });

  it('a new host mid-hand cancels the round fairly with chips intact and deals a fresh hand', () => {
    let st = dealPlayingRound(1000);
    while (st.phase !== 'playing') {
      st = dealPlayingRound(1500);
    }
    const chipsBefore = st.seats.reduce((n, x) => n + x.chips, 0);
    const { pub } = twentyOneRedact(st);
    const next = twentyOneRecover(pub, 5000);

    expect(next.redacted).toBeUndefined();
    expect(next.headline).toMatch(/New host/);
    expect(next.round).toBe(st.round + 1);
    expect(next.deck.length).toBeGreaterThan(0);
    expect(next.dealer.length).toBe(2);
    next.dealer.forEach((c) => expect(Boolean(c && c.id)).toBe(true));
    next.seats.forEach((x) => {
      expect(x.hand.length).toBe(2);
      expect(x.hand.every((c) => Boolean(c && c.id))).toBe(true);
    });
    if (next.phase === 'playing') {
      expect(next.seats.reduce((n, x) => n + x.chips, 0)).toBe(chipsBefore);
    }
  });

  it('a new host between hands keeps the phase and refills the deck', () => {
    const st = twentyOneStart(players, 1000);
    expect(st.phase).toBe('betting');
    const { pub } = twentyOneRedact(st);
    const next = twentyOneRecover(pub, 2000);
    expect(next.redacted).toBeUndefined();
    expect(next.phase).toBe('betting');
    expect(next.deck.length).toBe(104);
    expect(next.seats.every((x) => x.chips === MP_21.startChips)).toBe(true);
  });
});
