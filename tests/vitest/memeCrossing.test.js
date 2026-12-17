import { describe, expect, test } from 'vitest';
import {
  CROSSING_COLS,
  CHECKPOINT_EVERY,
  WIPE_MAX_LAG,
  laneAt,
  makeLane,
  createCrossingRun,
  queueHop,
  stepCrossing,
  obstaclesAt,
  buildCrossingShareText
} from '../../src/utils/memeCrossingEngine';

const DT = 1 / 60;

function run(state, seconds) {
  const events = [];
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps && state.status === 'playing'; i += 1) {
    events.push(...stepCrossing(state, DT).events);
  }
  return events;
}

describe('Meme Crossing engine', () => {
  test('same seed builds the same course; different seeds differ', () => {
    const a = [];
    const b = [];
    const c = [];
    for (let y = 0; y < 60; y += 1) {
      a.push(JSON.stringify(laneAt(1234, y)));
      b.push(JSON.stringify(laneAt(1234, y)));
      c.push(JSON.stringify(laneAt(98765, y)));
    }
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    // cached lookup in a run matches the pure lookup
    const st = createCrossingRun({ seed: 1234 });
    st.status = 'title';
    expect(JSON.stringify(laneAt(1234, 17))).toBe(JSON.stringify(laneAt(st.seed, 17)));
  });

  test('course shape: start strip, checkpoints every 10, sector 0 opens on road, lanes are passable', () => {
    for (const seed of [1, 42, 777, 2026]) {
      expect(laneAt(seed, 0).type).toBe('safe');
      expect(laneAt(seed, 1).type).toBe('road');
      expect(laneAt(seed, CHECKPOINT_EVERY).type).toBe('checkpoint');
      expect(laneAt(seed, CHECKPOINT_EVERY * 3).type).toBe('checkpoint');
      for (let y = 1; y < 80; y += 1) {
        const lane = laneAt(seed, y);
        if (lane.type === 'road' || lane.type === 'river') {
          expect(lane.obstacles.length).toBeGreaterThan(0);
          expect(lane.speed).toBeGreaterThan(0);
        }
      }
    }
  });

  test('identical inputs replay to identical outcomes', () => {
    const play = () => {
      const st = createCrossingRun({ seed: 555 });
      const dirs = ['UP', 'UP', 'LEFT', 'UP', 'RIGHT', 'UP', 'UP', 'UP'];
      for (const d of dirs) {
        queueHop(st, d);
        run(st, 0.35);
      }
      return { y: st.player.y, x: st.player.x, status: st.status, death: st.death, score: st.score };
    };
    expect(play()).toEqual(play());
  });

  test('a car in your cell is a hit', () => {
    const st = createCrossingRun({ seed: 1 });
    st.lanes.set(1, makeLane('road', { dir: 1, speed: 2, obstacles: [{ x0: 5, w: 1, kind: 'car' }] }));
    // car left edge at t: -3 + (5 + 2t) mod 15 = 2 + 2t; reaches player column 4 at t ≈ 1
    queueHop(st, 'UP');
    stepCrossing(st, DT);
    expect(st.player.y).toBe(1);
    expect(st.status).toBe('playing');
    const events = run(st, 1.2);
    expect(st.status).toBe('over');
    expect(st.death.cause).toBe('hit');
    expect(events.some((e) => e.type === 'death' && e.cause === 'hit')).toBe(true);
  });

  test('a clear road lane is safe', () => {
    const st = createCrossingRun({ seed: 1 });
    st.lanes.set(1, makeLane('road', { dir: 1, speed: 1, obstacles: [{ x0: 0, w: 1, kind: 'car' }] }));
    queueHop(st, 'UP');
    run(st, 0.5); // car spans x = -3..-2.5, far from column 4
    expect(st.status).toBe('playing');
  });

  test('river: riding a log carries the hopper', () => {
    const st = createCrossingRun({ seed: 1 });
    // log covers x = 3..6 at t≈0, drifting right at 1 cell/s
    st.lanes.set(1, makeLane('river', { dir: 1, speed: 1, obstacles: [{ x0: 6, w: 3, kind: 'log' }] }));
    queueHop(st, 'UP');
    stepCrossing(st, DT);
    const startX = st.player.x;
    run(st, 0.5);
    expect(st.status).toBe('playing');
    expect(st.player.x).toBeGreaterThan(startX + 0.4);
    expect(st.player.x).toBeLessThan(startX + 0.6);
    const lane = st.lanes.get(1);
    const log = obstaclesAt(lane, st.time)[0];
    expect(st.player.x + 0.5).toBeGreaterThanOrEqual(log.x);
    expect(st.player.x + 0.5).toBeLessThanOrEqual(log.x + log.w);
  });

  test('river: missing the log drowns; drifting off-screen drowns', () => {
    const st = createCrossingRun({ seed: 1 });
    st.lanes.set(1, makeLane('river', { dir: 1, speed: 1, obstacles: [{ x0: 0, w: 2, kind: 'log' }] }));
    queueHop(st, 'UP');
    run(st, 0.1);
    expect(st.status).toBe('over');
    expect(st.death.cause).toBe('drown');

    const st2 = createCrossingRun({ seed: 1 });
    st2.player.x = CROSSING_COLS - 1;
    // long fast log under the right edge: carried off-screen
    st2.lanes.set(1, makeLane('river', { dir: 1, speed: 3, obstacles: [{ x0: 10.5, w: 3, kind: 'log' }] }));
    queueHop(st2, 'UP');
    run(st2, 1);
    expect(st2.status).toBe('over');
    expect(st2.death.cause).toBe('drown');
  });

  test('scroll wipe catches an idle hopper', () => {
    const st = createCrossingRun({ seed: 1 });
    run(st, 5);
    expect(st.status).toBe('playing');
    const events = run(st, 20);
    expect(st.status).toBe('over');
    expect(st.death.cause).toBe('wipe');
    expect(events.some((e) => e.type === 'death' && e.cause === 'wipe')).toBe(true);
  });

  test('scroll wipe snaps up behind a hopper who retreats too far', () => {
    const st = createCrossingRun({ seed: 1 });
    for (let y = 1; y <= 12; y += 1) st.lanes.set(y, makeLane('safe'));
    for (let i = 0; i < 9; i += 1) {
      queueHop(st, 'UP');
      run(st, 0.12);
    }
    expect(st.maxRow).toBe(9);
    for (let i = 0; i < WIPE_MAX_LAG + 1; i += 1) {
      queueHop(st, 'DOWN');
      run(st, 0.12);
    }
    expect(st.status).toBe('over');
    expect(st.death.cause).toBe('wipe');
  });

  test('checkpoints and score', () => {
    const st = createCrossingRun({ seed: 1 });
    for (let y = 1; y < CHECKPOINT_EVERY; y += 1) st.lanes.set(y, makeLane('safe'));
    const events = [];
    for (let i = 0; i < CHECKPOINT_EVERY; i += 1) {
      queueHop(st, 'UP');
      events.push(...run(st, 0.12));
    }
    expect(st.maxRow).toBe(10);
    expect(st.checkpoints).toBe(1);
    expect(events.filter((e) => e.type === 'checkpoint')).toHaveLength(1);
    expect(st.score).toBe(10 * 10 + 50);
    // back-and-forth does not farm points
    queueHop(st, 'DOWN');
    run(st, 0.12);
    queueHop(st, 'UP');
    run(st, 0.12);
    expect(st.score).toBe(150);
  });

  test('cannot hop off the board', () => {
    const st = createCrossingRun({ seed: 1 });
    queueHop(st, 'DOWN');
    run(st, 0.12);
    expect(st.player.y).toBe(0);
    st.player.x = 0;
    queueHop(st, 'LEFT');
    run(st, 0.12);
    expect(st.player.x).toBe(0);
  });

  test('share line format', () => {
    expect(
      buildCrossingShareText({ mode: 'daily', runNumber: 12, lanes: 14, checkpoints: 2, cause: 'hit' })
    ).toBe('🤖 Meme Crossing #12 — 14 lanes ⬆️⬆️💥');
    expect(buildCrossingShareText({ mode: 'daily', runNumber: 3, lanes: 1, cause: 'drown' })).toBe(
      '🤖 Meme Crossing #3 — 1 lane 🌊'
    );
    const endless = buildCrossingShareText({ mode: 'endless', lanes: 22, checkpoints: 2, cause: 'wipe', score: 320 });
    expect(endless).toContain('22 lanes');
    expect(endless).toContain('320 pts');
    expect(buildCrossingShareText({ mode: 'daily' })).not.toMatch(/https?:/);
  });
});
