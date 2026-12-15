import { describe, expect, it } from 'vitest';
import { pokerStart } from '../../src/utils/multiplayer/mpPokerEngine';

// QA 15 Dec 2026: the table showed "Main / Side" pills on every preflop because blinds make bets unequal.
// The table now shows side pots only when a live seat is all-in; this pins the input it relies on.
describe('poker side-pot display condition', () => {
  it('no live seat is all-in at the start of an 8-player hand', () => {
    const players = Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, name: `P${i}`, avatar: '🙂' }));
    const st = pokerStart(players, 0, () => 0.5);
    expect(st.seats.some((x) => x.inHand && !x.folded && x.allIn)).toBe(false);
  });
});
