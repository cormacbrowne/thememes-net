import { describe, expect, it } from 'vitest';
import {
  JUKEBOX_SKINS,
  LINER_NOTES,
  STATION_ACCENTS,
  analyseBands,
  djLineFor,
  jukeboxCode,
  pickRandom
} from '../../src/utils/jukebox';

const fresh = { bass: 0, mid: 0, high: 0, bassAvg: 0.2, lastKick: 0, kick: 0 };

describe('jukebox helpers', () => {
  it('gives jukebox selection codes A1..A4, B1..', () => {
    expect([0, 1, 3, 4, 9].map(jukeboxCode)).toEqual(['A1', 'A2', 'A4', 'B1', 'C2']);
  });

  it('gives the same DJ line for the same track, and a prompt with no track', () => {
    expect(djLineFor('Study Frog')).toBe(djLineFor('Study Frog'));
    expect(djLineFor('')).toMatch(/Pick a record/);
  });

  it('has liner notes and an accent for every station that has an accent', () => {
    for (const id of Object.keys(STATION_ACCENTS)) expect(LINER_NOTES[id]).toBeTruthy();
    expect(JUKEBOX_SKINS.map((s) => s.id)).toEqual(['jukebox', 'boombox', 'cardeck']);
  });

  it('detects a kick on a bass spike, not on silence, with a cooldown', () => {
    const loud = new Uint8Array(64).fill(40);
    loud.fill(240, 0, 4);
    const quiet = new Uint8Array(64);
    const a = analyseBands(quiet, fresh, 1000);
    expect(a.isKick).toBe(false);
    const b = analyseBands(loud, a, 1100);
    expect(b.isKick).toBe(true);
    expect(b.kick).toBe(1);
    const c = analyseBands(loud, b, 1200);
    expect(c.isKick).toBe(false);
    expect(c.kick).toBeLessThan(1);
    expect(c.bass).toBeGreaterThan(b.bass);
  });

  it('pickRandom handles empty lists and uses the given rng', () => {
    expect(pickRandom([])).toBeNull();
    expect(pickRandom(['a', 'b', 'c'], () => 0.99)).toBe('c');
  });
});
