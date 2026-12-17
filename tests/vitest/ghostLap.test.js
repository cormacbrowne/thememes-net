import { describe, expect, test } from 'vitest';
import {
  TRACK_SAMPLES,
  TRACK_HALF_WIDTH,
  GHOSTLAP_WIDTH,
  GHOSTLAP_HEIGHT,
  POINTS_PER_LAP,
  LAP_TIMEOUT_TICKS,
  generateTrack,
  createGhostLapRun,
  stepGhostLap,
  addGhost,
  ghostPose,
  autoSteer,
  autoPilot,
  speedMulFor,
  scoreOf,
  buildGhostLapShareText
} from '../../src/utils/ghostLapEngine';

const offsetFor = (st) => (st.laps % 2 === 0 ? 1 : -1) * 10;

describe('Ghost Lap engine', () => {
  test('same seed builds the same track; different seeds differ', () => {
    const a = generateTrack(1234);
    const b = generateTrack(1234);
    const c = generateTrack(98765);
    expect(Array.from(a.pts)).toEqual(Array.from(b.pts));
    expect(Array.from(a.pts)).not.toEqual(Array.from(c.pts));
    expect(a.M).toBe(TRACK_SAMPLES);
  });

  test('tracks stay on screen, keep their width clear and are a sensible length', () => {
    for (const seed of [1, 42, 777, 2026, 4294967295]) {
      const tr = generateTrack(seed);
      for (let i = 0; i < tr.M; i += 1) {
        expect(tr.pts[i * 2]).toBeGreaterThanOrEqual(TRACK_HALF_WIDTH);
        expect(tr.pts[i * 2]).toBeLessThanOrEqual(GHOSTLAP_WIDTH - TRACK_HALF_WIDTH);
        expect(tr.pts[i * 2 + 1]).toBeGreaterThanOrEqual(TRACK_HALF_WIDTH);
        expect(tr.pts[i * 2 + 1]).toBeLessThanOrEqual(GHOSTLAP_HEIGHT - TRACK_HALF_WIDTH);
      }
      expect(tr.length).toBeGreaterThan(900);
      expect(tr.length).toBeLessThan(1600);
    }
  });

  test('identical inputs replay to identical runs', () => {
    const steers = [];
    for (let i = 0; i < 900; i += 1) steers.push(Math.sin(i / 37) * 0.8);
    const a = createGhostLapRun({ seed: 55 });
    const b = createGhostLapRun({ seed: 55 });
    for (const s of steers) {
      stepGhostLap(a, s);
      stepGhostLap(b, s);
    }
    expect(a.player).toEqual(b.player);
    expect(a.tick).toBe(b.tick);
    expect(Array.from(a.rec.subarray(0, a.recLen * 3))).toEqual(Array.from(b.rec.subarray(0, b.recLen * 3)));
  });

  test('laps count at the gate: each lap adds a ghost, flips direction and speeds up', () => {
    const st = createGhostLapRun({ seed: 2 });
    const lapEvents = [];
    for (let i = 0; i < 60 * 120 && st.laps < 3 && st.status === 'playing'; i += 1) {
      const { events } = stepGhostLap(st, autoPilot(st, offsetFor(st)));
      for (const ev of events) if (ev.type === 'lap') lapEvents.push(ev);
    }
    expect(st.status).toBe('playing');
    expect(st.laps).toBe(3);
    expect(lapEvents.map((e) => e.laps)).toEqual([1, 2, 3]);
    expect(st.ghosts).toHaveLength(3);
    expect(st.ghosts.map((g) => g.dir)).toEqual([1, -1, 1]);
    expect(st.dir).toBe(-1);
    expect(speedMulFor(3)).toBeGreaterThan(speedMulFor(0));
    expect(st.score).toBe(scoreOf(st));
    expect(st.score).toBeGreaterThanOrEqual(3 * POINTS_PER_LAP);
    // a lap is roughly a 20-second loop at the start
    expect(lapEvents[0].lapTicks / 60).toBeGreaterThan(10);
    expect(lapEvents[0].lapTicks / 60).toBeLessThan(25);
  });

  test('driving half a lap and back does not count a lap', () => {
    const st = createGhostLapRun({ seed: 9 });
    for (let i = 0; i < 300; i += 1) stepGhostLap(st, autoSteer(st, 0));
    st.player.a += Math.PI; // turn round
    st.dir = -st.dir; // aim the autopilot back the way we came
    for (let i = 0; i < 600; i += 1) stepGhostLap(st, autoSteer(st, 0));
    st.dir = -st.dir;
    expect(st.laps).toBe(0);
    expect(st.ghosts).toHaveLength(0);
  });

  test('a ghost replays the exact recorded path, tick for tick, on a loop', () => {
    const st = createGhostLapRun({ seed: 2 });
    const lap1 = [];
    while (st.laps === 0 && st.status === 'playing') {
      stepGhostLap(st, autoPilot(st, offsetFor(st)));
      lap1.push([st.player.x, st.player.y, st.player.a]);
    }
    expect(st.ghosts).toHaveLength(1);
    const g = st.ghosts[0];
    expect(g.len).toBe(lap1.length);
    for (let i = 0; i < 400 && st.status === 'playing'; i += 1) {
      stepGhostLap(st, autoPilot(st, offsetFor(st)));
      const pose = ghostPose(st, g);
      const [x, y, a] = lap1[i];
      expect(pose.x).toBeCloseTo(x, 3);
      expect(pose.y).toBeCloseTo(y, 3);
      expect(pose.a).toBeCloseTo(a, 5);
    }
    // looping: one full period later it is back at the same pose
    const t = st.tick;
    const p1 = ghostPose(st, g, t);
    const p2 = ghostPose(st, g, t + g.len);
    expect(p2).toEqual(p1);
  });

  test('touching an armed ghost ends the run; an unarmed one does not', () => {
    const st = createGhostLapRun({ seed: 3 });
    stepGhostLap(st, 0);
    // unarmed ghost parked right on the car: no crash, it stays unarmed while overlapping
    const park = new Float32Array([st.player.x, st.player.y, 0]);
    const ghost = addGhost(st, park, 1, { start: 0, armed: false });
    for (let i = 0; i < 3; i += 1) stepGhostLap(st, 0);
    expect(st.status).toBe('playing');

    // an armed ghost dead ahead
    ghost.armed = true;
    ghost.data = new Float32Array([
      st.player.x + Math.cos(st.player.a) * 3,
      st.player.y + Math.sin(st.player.a) * 3,
      0
    ]);
    const { events } = stepGhostLap(st, 0);
    expect(st.status).toBe('over');
    expect(st.death.cause).toBe('ghost');
    expect(events.some((e) => e.type === 'death' && e.cause === 'ghost')).toBe(true);
    // a finished run ignores further steps
    const tick = st.tick;
    stepGhostLap(st, 1);
    expect(st.tick).toBe(tick);
  });

  test('a near miss scores a small bonus', () => {
    const st = createGhostLapRun({ seed: 3 });
    const p = st.player;
    // ghost sits 16px to the side of the car's path, ~20px ahead
    const nx = -Math.sin(p.a);
    const ny = Math.cos(p.a);
    const gx = p.x + Math.cos(p.a) * 20 + nx * 16;
    const gy = p.y + Math.sin(p.a) * 20 + ny * 16;
    addGhost(st, new Float32Array([gx, gy, 0]), 1, { start: 0, armed: true });
    for (let i = 0; i < 90 && st.status === 'playing'; i += 1) stepGhostLap(st, 0);
    expect(st.status).toBe('playing');
    expect(st.nearMisses).toBe(1);
    expect(st.score).toBe(scoreOf(st));
  });

  test('after a gate flip you phase through ghosts, and anything you overlapped re-arms only once clear', () => {
    const st = createGhostLapRun({ seed: 3 });
    stepGhostLap(st, 0);
    st.shield = 10;
    const p = st.player;
    const ghost = addGhost(st, new Float32Array([p.x, p.y, 0]), 1, { start: 0, armed: true });
    stepGhostLap(st, 0);
    expect(st.status).toBe('playing');
    expect(ghost.armed).toBe(false);
    for (let i = 0; i < 120 && st.status === 'playing'; i += 1) stepGhostLap(st, autoSteer(st, 0));
    expect(st.status).toBe('playing');
    expect(ghost.armed).toBe(true);
  });

  test('a lap that drags on too long times out', () => {
    const st = createGhostLapRun({ seed: 3 });
    st.lapStartTick = -LAP_TIMEOUT_TICKS;
    stepGhostLap(st, 0);
    expect(st.status).toBe('over');
    expect(st.death.cause).toBe('timeout');
  });

  test('share text', () => {
    expect(buildGhostLapShareText({ mode: 'daily', runNumber: 7, laps: 11 })).toBe('👻 Ghost Lap #7 — I survived 11 of me');
    const endless = buildGhostLapShareText({ mode: 'endless', laps: 4, score: 455 });
    expect(endless).toContain('I survived 4 of me');
    expect(endless).not.toMatch(/https?:/);
  });
});
