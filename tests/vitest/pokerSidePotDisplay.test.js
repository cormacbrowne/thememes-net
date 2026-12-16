import { describe, expect, it } from 'vitest';
import { buildSidePots, pokerStart } from '../../src/utils/multiplayer/mpPokerEngine';

// QA 15 Dec 2026: the table showed "Main / Side" pills on every preflop because blinds make bets unequal.
// The table now shows side pots only when a live seat is all-in; this pins the input it relies on.
describe('poker side-pot display condition', () => {
  it('no live seat is all-in at the start of an 8-player hand', () => {
    const players = Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, name: `P${i}`, avatar: '🙂' }));
    const st = pokerStart(players, 0, () => 0.5);
    expect(st.seats.some((x) => x.inHand && !x.folded && x.allIn)).toBe(false);
  });
  it('a short stack all-in splits the pot into Main and Side, adding up to the whole pot', () => {
    const seats = [
      { id: 'a', inHand: true, folded: false, allIn: true, total: 50 },
      { id: 'b', inHand: true, folded: false, allIn: false, total: 200 },
      { id: 'c', inHand: true, folded: false, allIn: false, total: 200 },
      { id: 'd', inHand: true, folded: true, allIn: false, total: 20 },
    ];
    expect(seats.some((x) => x.inHand && !x.folded && x.allIn)).toBe(true);
    const pots = buildSidePots(seats);
    expect(pots.length).toBe(2);
    expect(pots[0].eligible).toContain('a');
    expect(pots[1].eligible).not.toContain('a');
    expect(pots.reduce((n, p) => n + p.amount, 0)).toBe(470);
  });
});
