import { describe, expect, test } from 'vitest';
import {
  DEFENSE_GROUND_Y,
  SERVER_X,
  BURST_LIFE,
  THREAT_TYPES,
  createDefenseState,
  generateWaveScript,
  fireBurst,
  makeThreat,
  spawnBurst,
  resolveBursts,
  stepDefenseState,
  relayChargeForWave,
  aliveServerCount,
  pickRelay,
  buildDefenseShareLine,
  serverSquares
} from '../../src/utils/memeDefenseEngine.js';

function run(state, seconds) {
  const events = [];
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) events.push(...stepDefenseState(state, 1 / 60).events);
  return events;
}

// A quiet state: no scripted spawns, so tests place threats by hand.
function quietState(seed = 7) {
  const st = createDefenseState({ seed });
  st.script = { wave: 1, speed: 40, spawns: [] };
  st.scriptIdx = 0;
  return st;
}

describe('Meme Defense engine', () => {
  test('same seed builds the same wave scripts; different seeds differ', () => {
    for (const wave of [1, 3, 6, 10]) {
      expect(generateWaveScript(12345, wave)).toEqual(generateWaveScript(12345, wave));
    }
    expect(generateWaveScript(12345, 5)).not.toEqual(generateWaveScript(54321, 5));
    expect(generateWaveScript(12345, 5)).not.toEqual(generateWaveScript(12345, 6));
  });

  test('wave scripts ramp up and introduce threat types in order', () => {
    const w1 = generateWaveScript(99, 1);
    expect(w1.spawns.every((s) => s.type === 'drop')).toBe(true);
    const w6 = generateWaveScript(99, 6);
    expect(w6.spawns.length).toBeGreaterThan(w1.spawns.length);
    expect(w6.speed).toBeGreaterThan(w1.speed);
    expect(w6.spawns.some((s) => s.type === 'mega')).toBe(true);
    for (let i = 1; i < w6.spawns.length; i += 1) {
      expect(w6.spawns[i].t).toBeGreaterThanOrEqual(w6.spawns[i - 1].t);
    }
  });

  test('two runs with the same seed and inputs end identically', () => {
    const play = () => {
      const st = createDefenseState({ seed: 2026 });
      for (let i = 0; i < 60 * 40; i += 1) {
        if (i % 45 === 0 && st.threats[0]) fireBurst(st, st.threats[0].x, st.threats[0].y + 30);
        stepDefenseState(st, 1 / 60);
        if (st.status !== 'playing') break;
      }
      return { score: st.score, wave: st.wave, servers: serverSquares(st.servers), kills: st.stats.kills };
    };
    expect(play()).toEqual(play());
  });

  test('fire uses the nearest charged relay and spends one charge', () => {
    const st = quietState();
    const charge = relayChargeForWave(1);
    expect(pickRelay(st, 10)).toBe(0);
    expect(pickRelay(st, 200)).toBe(1);
    fireBurst(st, 330, 200);
    expect(st.relays[2].charge).toBe(charge - 1);
    st.relays[2].charge = 0;
    expect(pickRelay(st, 330)).toBe(1);
    st.relays.forEach((r) => {
      r.charge = 0;
    });
    expect(fireBurst(st, 100, 100)).toBeNull();
  });

  test('a shot travels, bursts and pops a threat inside the ring', () => {
    const st = quietState();
    const th = makeThreat(st, { type: 'drop', x: 180, target: 3, y0: 200 }, 0);
    st.threats.push(th);
    fireBurst(st, 180, 200);
    const events = run(st, 1);
    expect(events.some((e) => e.type === 'burst')).toBe(true);
    expect(events.some((e) => e.type === 'pop')).toBe(true);
    expect(st.threats).toHaveLength(0);
    expect(st.score).toBe(THREAT_TYPES.drop.points);
  });

  test('chain reactions resolve through a line of threats with rising multipliers', () => {
    const st = quietState();
    // Five frozen threats 30px apart: each chain burst (r 28 + 7) reaches only the next.
    for (let i = 0; i < 5; i += 1) {
      st.threats.push(makeThreat(st, { type: 'drop', x: 60 + i * 30, target: 0, y0: 200 }, 0));
    }
    spawnBurst(st, 40, 200);
    const events = run(st, BURST_LIFE * 7);
    const pops = events.filter((e) => e.type === 'pop');
    expect(pops).toHaveLength(5);
    expect(pops.map((p) => p.chainMult)).toEqual([1, 2, 3, 4, 5]);
    expect(pops.reduce((sum, p) => sum + p.points, 0)).toBe(25 * (1 + 2 + 3 + 4 + 5));
    expect(events.some((e) => e.type === 'combo' && e.count === 5)).toBe(true);
    expect(st.stats.bestCombo).toBe(5);
  });

  test('a mega needs hits from two different bursts', () => {
    const st = quietState();
    const mega = makeThreat(st, { type: 'mega', x: 180, target: 3, y0: 200 }, 0);
    st.threats.push(mega);
    const first = spawnBurst(st, 180, 200);
    first.r = 30;
    resolveBursts(st);
    resolveBursts(st); // same burst again must not count twice
    expect(st.threats).toHaveLength(1);
    expect(mega.hp).toBe(1);
    const second = spawnBurst(st, 182, 200);
    second.r = 30;
    resolveBursts(st);
    expect(st.threats).not.toContain(mega);
    expect(st.score).toBe(THREAT_TYPES.mega.points);
  });

  test('splitter splits into three drops part-way down', () => {
    const st = quietState();
    st.threats.push(makeThreat(st, { type: 'splitter', x: 180, target: 2, y0: 100, splitY: 110 }, 60));
    const events = run(st, 0.5);
    expect(events.some((e) => e.type === 'split')).toBe(true);
    expect(st.threats.filter((t) => t.type === 'drop')).toHaveLength(3);
  });

  test('a threat reaching the ground takes down the server below it', () => {
    const st = quietState();
    st.threats.push(makeThreat(st, { type: 'drop', x: SERVER_X[4], target: 4, y0: DEFENSE_GROUND_Y - 20 }, 120));
    const events = run(st, 0.5);
    expect(events.some((e) => e.type === 'server_lost' && e.index === 4)).toBe(true);
    expect(st.servers[4].alive).toBe(false);
    expect(aliveServerCount(st)).toBe(5);
    expect(serverSquares(st.servers)).toBe('🟦🟦🟦🟦🟥🟦');
  });

  test('clearing a wave pays bonuses and starts the next wave', () => {
    const st = quietState();
    const before = st.score;
    const events = run(st, 0.1);
    const clear = events.find((e) => e.type === 'wave_clear');
    expect(clear).toBeTruthy();
    expect(clear.serverBonus).toBe(600);
    expect(st.score).toBeGreaterThan(before);
    run(st, 2.5);
    expect(st.wave).toBe(2);
    expect(st.relays.every((r) => r.charge === relayChargeForWave(2))).toBe(true);
  });

  test('game over when every server is down', () => {
    const st = quietState();
    st.servers.forEach((s, i) => {
      if (i > 0) s.alive = false;
    });
    st.threats.push(makeThreat(st, { type: 'drop', x: SERVER_X[0], target: 0, y0: DEFENSE_GROUND_Y - 10 }, 120));
    const events = run(st, 0.5);
    expect(events.some((e) => e.type === 'gameover')).toBe(true);
    expect(st.status).toBe('gameover');
    // share squares use the servers alive when the last wave began
    expect(serverSquares(st.waveStartServers)).toBe('🟦🟦🟦🟦🟦🟦');
    expect(stepDefenseState(st, 1).events).toHaveLength(0);
    expect(fireBurst(st, 100, 100)).toBeNull();
  });

  test('share line matches the daily format', () => {
    const servers = [true, true, true, false, true, false].map((alive) => ({ alive }));
    expect(buildDefenseShareLine({ mode: 'daily', dayNumber: 12, wave: 9, servers, score: 48200 })).toBe(
      '🛡️ Meme Defense #12 — wave 9 🟦🟦🟦🟥🟦🟥 48,200'
    );
    expect(buildDefenseShareLine({ mode: 'endless', wave: 3, servers, score: 900 })).toContain('Endless');
  });
});
