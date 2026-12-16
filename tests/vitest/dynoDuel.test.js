import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DYNO_SILHOUETTES, DYNO_STARTER_CARDS, DYNO_STATS } from '../../src/data/dynoDuelCards.js';
import {
  DYNO_STAT_BUDGET,
  DYNO_STAT_MAX,
  DYNO_STAT_MIN,
  chooseBotStat,
  createDynoMatch,
  playDynoRound,
  statTotal,
  validateDynoCard
} from '../../src/utils/dynoDuelEngine.js';

describe('Neon Dyno Duel: 100-point budget, 6 silhouettes, solo gameplay', () => {
  it('all starter cards use the 6 valid silhouettes and sum strictly to 100', () => {
    expect(DYNO_SILHOUETTES.length).toBe(6);
    expect(DYNO_STARTER_CARDS.length).toBeGreaterThanOrEqual(8);
    DYNO_STARTER_CARDS.forEach((card) => {
      expect(DYNO_SILHOUETTES).toContain(card.type);
      expect(statTotal(card.stats)).toBe(DYNO_STAT_BUDGET);
      DYNO_STATS.forEach((s) => {
        expect(card.stats[s.key]).toBeGreaterThanOrEqual(DYNO_STAT_MIN);
        expect(card.stats[s.key]).toBeLessThanOrEqual(DYNO_STAT_MAX);
      });
      expect(validateDynoCard(card)).toEqual({ ok: true, error: '' });
    });
  });

  it('never mentions Top Trumps or Trumpz in cards, engine, or component', () => {
    for (const rel of [
      'src/data/dynoDuelCards.js',
      'src/utils/dynoDuelEngine.js',
      'src/components/DynoDuelGame.jsx'
    ]) {
      const src = fs.readFileSync(path.resolve(rel), 'utf8');
      expect(src.toLowerCase()).not.toContain('top trumps');
      expect(src.toLowerCase()).not.toContain('trumpz');
    }
  });

  it('plays wins, losses, ties into the pot, and crowns a winner', () => {
    const pWin = {
      id: 'c1',
      name: 'Alpha Wedge',
      type: 'Wedge Coupe',
      plate: 'ALF-1',
      stats: { boost: 30, grip: 20, drift: 20, neon: 20, chaos: 10 }
    };
    const bLose = {
      id: 'c2',
      name: 'Beta Van',
      type: 'Cyber Van',
      plate: 'BET-2',
      stats: { boost: 10, grip: 20, drift: 20, neon: 20, chaos: 30 }
    };
    const pTie = {
      id: 'c3',
      name: 'Gamma Hatch',
      type: 'Winged Hatch',
      plate: 'GAM-3',
      stats: { boost: 25, grip: 25, drift: 20, neon: 15, chaos: 15 }
    };
    const bTie = {
      id: 'c4',
      name: 'Delta Buggy',
      type: 'Rally Buggy',
      plate: 'DEL-4',
      stats: { boost: 25, grip: 15, drift: 20, neon: 25, chaos: 15 }
    };

    // Deterministic tie then player win
    let m = {
      playerDeck: [pTie, pWin],
      botDeck: [bTie, bLose],
      pot: [],
      turn: 'player',
      round: 0,
      lastRound: null,
      winner: null
    };

    m = playDynoRound(m, 'boost'); // 25 === 25 -> tie
    expect(m.lastRound.outcome).toBe('tie');
    expect(m.pot.length).toBe(2);
    expect(m.playerDeck.length).toBe(1);
    expect(m.botDeck.length).toBe(1);

    m = playDynoRound(m, 'boost'); // 30 > 10 -> player claims pot (4 cards total) and wins!
    expect(m.lastRound.outcome).toBe('player');
    expect(m.lastRound.potClaimed).toBe(4);
    expect(m.playerDeck.length).toBe(4);
    expect(m.botDeck.length).toBe(0);
    expect(m.winner).toBe('player');

    // createDynoMatch splits cards evenly
    const fresh = createDynoMatch(DYNO_STARTER_CARDS, () => 0.5);
    expect(fresh.playerDeck.length).toBe(DYNO_STARTER_CARDS.length / 2);
    expect(fresh.botDeck.length).toBe(DYNO_STARTER_CARDS.length / 2);
    expect(chooseBotStat(pWin)).toBe('boost');
  });

  it('rejects bad sums, out-of-range stats, invalid silhouettes, and blocked names', () => {
    expect(
      validateDynoCard({
        name: 'Bad Sum',
        type: 'Wedge Coupe',
        plate: 'BAD-1',
        stats: { boost: 20, grip: 20, drift: 20, neon: 20, chaos: 19 }
      }).ok
    ).toBe(false);
    expect(
      validateDynoCard({
        name: 'Bad Type',
        type: 'Cube Van',
        plate: 'BAD-2',
        stats: { boost: 20, grip: 20, drift: 20, neon: 20, chaos: 20 }
      }).ok
    ).toBe(false);
    expect(
      validateDynoCard({
        name: 'https://evil.example.com',
        type: 'Cyber Van',
        plate: 'BAD-3',
        stats: { boost: 20, grip: 20, drift: 20, neon: 20, chaos: 20 }
      }).ok
    ).toBe(false);
  });
});

describe('dyno duel odd deck', () => {
  it('keeps a custom car when the deck is odd', async () => {
    const { createDynoMatch } = await import('../../src/utils/dynoDuelEngine.js');
    const { DYNO_STARTER_CARDS } = await import('../../src/data/dynoDuelCards.js');
    const custom = { ...DYNO_STARTER_CARDS[0], id: 'custom-test-1', name: 'Test Ride' };
    for (let i = 0; i < 20; i += 1) {
      const m = createDynoMatch([...DYNO_STARTER_CARDS, custom]);
      const all = [...m.playerDeck, ...m.botDeck];
      expect(all.length).toBe(12);
      expect(all.some((c) => c.id === 'custom-test-1')).toBe(true);
    }
  });
});
