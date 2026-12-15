// Wave 3: Default Italo Disco station + 64-bar variety & Christmas instrumentation checks.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  DEFAULT_RADIO_STATION,
  getRadioState,
  resolveInitialRadioPrefs
} from '../../src/utils/radioBus';
import {
  STATION_IDS_LIST,
  generateStationBars
} from '../../src/utils/musicEngine';

describe('Wave 3: radio defaults & 64-bar musical variety', () => {
  it('defaults to italodisco while respecting stored user preferences', () => {
    expect(DEFAULT_RADIO_STATION).toBe('italodisco');
    expect(getRadioState().station).toBe('italodisco');

    const fresh = resolveInitialRadioPrefs(null);
    expect(fresh.station).toBe('italodisco');
    expect(fresh.engaged).toBe(false);

    const stored = resolveInitialRadioPrefs({ station: 'lofi', on: false, engaged: true });
    expect(stored.station).toBe('lofi');
    expect(stored.engaged).toBe(true);

    const invalid = resolveInitialRadioPrefs({ station: 'nonexistent_station' });
    expect(invalid.station).toBe('italodisco');
  });

  it('generates 64 bars per station with no identical 4-bar block repeated more than 4 times', () => {
    expect(STATION_IDS_LIST.length).toBeGreaterThanOrEqual(13);
    for (const stationId of STATION_IDS_LIST) {
      for (let trackIndex = 0; trackIndex < 6; trackIndex += 1) {
        const bars = generateStationBars(stationId, trackIndex, 64, 0);
        expect(bars).toHaveLength(64);

        const alignedCounts = new Map();
        for (let i = 0; i < 64; i += 4) {
          const key = bars.slice(i, i + 4).map((b) => b.signature).join('##');
          const next = (alignedCounts.get(key) || 0) + 1;
          alignedCounts.set(key, next);
          expect(next, `${stationId} track ${trackIndex} aligned repeat`).toBeLessThanOrEqual(4);
        }

        const slidingCounts = new Map();
        for (let i = 0; i <= 64 - 4; i += 1) {
          const key = bars.slice(i, i + 4).map((b) => b.signature).join('##');
          const next = (slidingCounts.get(key) || 0) + 1;
          slidingCounts.set(key, next);
          expect(next, `${stationId} track ${trackIndex} sliding repeat`).toBeLessThanOrEqual(4);
        }

        const sections = new Set(bars.map((b) => b.section));
        expect([...sections].sort()).toEqual(['A', "A'", 'B', 'C']);
        expect(bars.some((b) => b.drumFill === '4bar')).toBe(true);
        expect(bars.some((b) => b.drumFill === '8bar')).toBe(true);
        expect(bars.some((b) => b.breakdown === true)).toBe(true);
      }
    }
  });

  it('gives Christmas stations sleigh bells, celesta/glockenspiel leads, warm pads, and 6/8 waltz feel', () => {
    const engineSrc = readFileSync(new URL('../../src/utils/musicEngine.js', import.meta.url), 'utf8');
    expect(engineSrc).toMatch(/sleighwave:\s*\{[\s\S]*?stepsPerBar:\s*12/);
    expect(engineSrc).toMatch(/currentSynthId === 'jinglesynth'[\s\S]*?sleighBell[\s\S]*?glock/);
    expect(engineSrc).toMatch(/currentSynthId === 'sleighwave'[\s\S]*?sleighBell[\s\S]*?glock/);

    const jingleBars = generateStationBars('jinglesynth', 0, 64, 0);
    const sleighBars = generateStationBars('sleighwave', 0, 64, 0);
    expect(jingleBars[0].lead).toHaveLength(16);
    expect(sleighBars[0].lead).toHaveLength(12);
    expect(jingleBars.some((b) => b.lead.some((n) => n >= 0))).toBe(true);
    expect(sleighBars.some((b) => b.lead.some((n) => n >= 0))).toBe(true);
  });
  it("is deterministic: same station, track and key give identical bars", () => {
    for (const id of STATION_IDS_LIST) {
      expect(JSON.stringify(generateStationBars(id, 1, 64, 2))).toBe(JSON.stringify(generateStationBars(id, 1, 64, 2)));
    }
  });
  it("brings the A hook back: A and A' share melody and lead except A' last bar, every cycle", () => {
    for (const id of STATION_IDS_LIST) {
      const bars = generateStationBars(id, 0, 64, 0);
      for (let c = 0; c < 4; c += 1) {
        for (let k = 0; k < 3; k += 1) {
          const a = bars[c * 16 + k];
          const a2 = bars[c * 16 + 8 + k];
          expect(a2.section).toBe("A'");
          expect(JSON.stringify([a2.melody, a2.lead])).toBe(JSON.stringify([a.melody, a.lead]));
          expect(JSON.stringify(bars[k].melody)).toBe(JSON.stringify(a.melody));
        }
      }
    }
  });
});
