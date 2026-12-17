import { describe, expect, test } from 'vitest';
import {
  AI_LEVELS,
  KOS_TO_WIN,
  OBSTACLES,
  createWreckersMatch,
  getRivalForStage,
  hasLineOfSight,
  stepWreckers
} from '../../src/utils/neonWreckersEngine';
import { WRECKERS_CAST, getGlyph, getPortraitRows } from '../../src/data/neonWreckersCast';
import { ARCADE_GAMES_CATALOG } from '../../src/data/arcadeGamesCatalog';
import { GAME_VIEW_MODE_TO_PATH, getSeoRouteByPath, resolveRouteFromLocation } from '../../src/data/seoRoutes';

function seeded(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function skipCountdown(st, rng) {
  while (st.countdown > 0) stepWreckers(st, [], 1 / 60, rng);
}

describe("Neon Wreckers '86 engine", () => {
  test('1P match pits the player against a CPU rival who is never their own driver', () => {
    const st = createWreckersMatch({ mode: '1p', p1Char: 'granny', rng: seeded() });
    expect(st.cars[0].isAi).toBe(false);
    expect(st.cars[1].isAi).toBe(true);
    expect(st.cars[1].charId).not.toBe('granny');
    const rivals = [1, 2, 3].map((stage) => getRivalForStage('granny', stage));
    expect(new Set(rivals).size).toBe(3);
    expect(rivals).not.toContain('granny');
  });

  test('2P match has two human cars and a countdown that freezes driving', () => {
    const rng = seeded(3);
    const st = createWreckersMatch({ mode: '2p', p1Char: 'rae', p2Char: 'chrome', rng });
    expect(st.cars.every((c) => !c.isAi)).toBe(true);
    const start = { x: st.cars[0].x, z: st.cars[0].z };
    stepWreckers(st, [{ throttle: 1, steer: 0, fire: true, nade: true }, null], 1 / 60, rng);
    expect(st.cars[0].x).toBeCloseTo(start.x, 5);
    expect(st.bullets).toHaveLength(0);
    expect(st.nades).toHaveLength(0);
  });

  test('throttle drives forward, fire spawns bolts and a grenade press throws exactly one', () => {
    const rng = seeded(5);
    const st = createWreckersMatch({ mode: '2p', p1Char: 'rae', p2Char: 'chrome', rng });
    skipCountdown(st, rng);
    const car = st.cars[0];
    const before = Math.hypot(car.x, car.z);
    for (let i = 0; i < 30; i += 1) stepWreckers(st, [{ throttle: 1, steer: 0, fire: true, nade: true }, null], 1 / 60, rng);
    expect(Math.hypot(car.x, car.z)).toBeLessThan(before); // spawns face the centre
    expect(st.stats.shots).toBeGreaterThan(1);
    expect(car.nades).toBe(car.maxNades - 1);
  });

  test('a grenade blast damages, launches and spins a nearby car', () => {
    const rng = seeded(9);
    const st = createWreckersMatch({ mode: '2p', p1Char: 'rae', p2Char: 'chrome', rng });
    skipCountdown(st, rng);
    const victim = st.cars[1];
    victim.invuln = 0;
    st.nades.push({ x: victim.x + 3, y: 1, z: victim.z, vx: 0, vy: 0, vz: 0, owner: 0, fuse: 0.001, age: 1 });
    const events = stepWreckers(st, [], 1 / 60, rng);
    expect(events.some((e) => e.type === 'boom')).toBe(true);
    expect(victim.hp).toBeLessThan(victim.maxHp);
    expect(victim.vy).toBeGreaterThan(0);
    expect(victim.stun).toBeGreaterThan(0);
  });

  test(`a K.O. credits the attacker and ${KOS_TO_WIN} K.O.s end the match`, () => {
    const rng = seeded(11);
    const st = createWreckersMatch({ mode: '1p', p1Char: 'cheese', rng });
    skipCountdown(st, rng);
    let over = false;
    for (let k = 0; k < KOS_TO_WIN && !over; k += 1) {
      const foe = st.cars[1];
      foe.alive = true;
      foe.invuln = 0;
      foe.hp = 1;
      st.nades.push({ x: foe.x, y: foe.y + 1, z: foe.z, vx: 0, vy: 0, vz: 0, owner: 0, fuse: 0.001, age: 1 });
      const ev = stepWreckers(st, [], 1 / 60, rng);
      expect(ev.some((e) => e.type === 'ko' && e.by === 0)).toBe(true);
      for (let i = 0; i < 200 && st.status === 'playing'; i += 1) {
        if (stepWreckers(st, [], 1 / 60, rng).some((e) => e.type === 'matchover')) over = true;
      }
    }
    expect(st.cars[0].kos).toBe(KOS_TO_WIN);
    expect(st.status).toBe('over');
    expect(st.winner).toBe(0);
    expect(st.score).toBeGreaterThan(2000);
  });

  test('CPU vs CPU matches finish without NaNs', () => {
    const rng = seeded(21);
    const st = createWreckersMatch({ mode: '1p', p1Char: 'rae', difficulty: 'mean', rng });
    st.cars[0].isAi = true;
    st.cars[0].ai = { ...AI_LEVELS.mean, err: 0, retargetT: 0, nadeT: 3, reverseT: 0, stuckT: 0, wiggle: 1 };
    let t = 0;
    while (st.status === 'playing' && t < 400) {
      stepWreckers(st, [], 1 / 30, rng);
      t += 1 / 30;
    }
    expect(st.status).toBe('over');
    for (const c of st.cars) {
      expect(Number.isFinite(c.x) && Number.isFinite(c.z) && Number.isFinite(c.heading)).toBe(true);
    }
  });

  test('obstacles block line of sight', () => {
    const tower = OBSTACLES.find((o) => o.kind === 'tower');
    expect(hasLineOfSight(tower.x - 15, tower.z, tower.x + 15, tower.z)).toBe(false);
    expect(hasLineOfSight(-80, -85, 80, -85)).toBe(true);
  });
});

describe("Neon Wreckers '86 cast and wiring", () => {
  test('every portrait is 12x12 in every mood and every palette key is defined', () => {
    for (const c of WRECKERS_CAST) {
      for (const mood of ['normal', 'ouch', 'win']) {
        const rows = getPortraitRows(c.id, mood);
        expect(rows).toHaveLength(12);
        for (const row of rows) {
          expect(row).toHaveLength(12);
          for (const ch of row) if (ch !== '.') expect(c.palette[ch]).toBeTruthy();
        }
      }
      expect(c.quips.ko.length).toBeGreaterThan(0);
    }
  });

  test('bitmap font glyphs are 3x5', () => {
    for (const ch of "ABCXYZ0189!?'-") expect(getGlyph(ch)).toHaveLength(15);
  });

  test('registers the free cabinet route, catalog entry and view mode', () => {
    const item = ARCADE_GAMES_CATALOG.find((g) => g.id === 'wreckers');
    expect(item?.path).toBe('/games/neon-wreckers');
    expect(GAME_VIEW_MODE_TO_PATH.wreckers).toBe('/games/neon-wreckers');
    expect(getSeoRouteByPath('/games/neon-wreckers')?.viewMode).toBe('wreckers');
    expect(resolveRouteFromLocation('/games/neon-wreckers', '').viewMode).toBe('wreckers');
  });
});
