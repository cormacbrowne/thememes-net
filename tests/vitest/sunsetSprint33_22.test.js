import { describe, expect, it } from 'vitest';
import {
  CHECKPOINT_DISTANCE_M,
  CHECKPOINT_TIME_BONUS,
  SPRINT_LANES,
  createInitialSunsetSprintState,
  getSegmentAtDistance,
  getStagePalette,
  getTrackSegments,
  pickNextRadioStation,
  resolveCarSpec,
  stepSunsetSprintState
} from '../../src/utils/sunsetSprintEngine.js';
import { EIGHTIES_CARS } from '../../src/data/deloreanEras.js';
import { isLeaderboardGame } from '../../src/utils/arcadeLeaderboards.js';
import { GAME_VIEW_MODE_TO_PATH, resolveRouteFromLocation } from '../../src/data/seoRoutes.js';

describe('Task 33.22 — Sunset Sprint arcade road racer & FM cassettes', () => {
  it('registers /games/sunset-sprint, leaderboard, and reuses all 80s garage cars', () => {
    for (const car of EIGHTIES_CARS) {
      expect(resolveCarSpec(car.id).id).toBe(car.id);
    }
    const state = createInitialSunsetSprintState({ carId: 'cosworth' });
    expect(state.status).toBe('countdown');
    expect(state.carId).toBe('cosworth');
    expect(state.stagePalette.id).toBe('sunset-beach');
    expect(isLeaderboardGame('sunset')).toBe(true);
    expect(GAME_VIEW_MODE_TO_PATH.sunset).toBe('/games/sunset-sprint');
    expect(resolveRouteFromLocation('/games/sunset-sprint', '').viewMode).toBe('sunset');
  });

  it('countdown blocks driving and steering input until GO, while allowing revving', () => {
    const state = createInitialSunsetSprintState({ rng: () => 0.5 });
    expect(state.status).toBe('countdown');
    expect(state.countdownStep).toBe(3);
    expect(state.speedMph).toBe(0);

    const events = [];
    for (let i = 0; i < 41; i += 1) {
      stepSunsetSprintState(state, { left: true, targetRoadX: 0.8, boost: true }, 0.05);
      events.push(...state.sfxEvents);
    }

    // Still in countdown at 2.05s elapsed: no driving, no steering, timer untouched, revving active
    expect(state.status).toBe('countdown');
    expect(state.countdownStep).toBe(1);
    expect(state.distance).toBe(0);
    expect(state.playerX).toBe(0);
    expect(state.speedMph).toBe(0);
    expect(state.timerSeconds).toBe(35);
    expect(state.isRevving).toBe(true);
    expect(state.revShake).toBeGreaterThan(0);
    expect(events).toContain('countdownTick');

    // Finish remaining 1.0s of countdown to hit GO!
    for (let i = 0; i < 22; i += 1) {
      stepSunsetSprintState(state, { boost: true }, 0.05);
      events.push(...state.sfxEvents);
    }

    expect(state.status).toBe('playing');
    expect(state.countdownStep).toBe(0);
    expect(events).toContain('countdownGo');
    expect(state.speedMph).toBeGreaterThan(0);

    // Steering and driving now respond
    stepSunsetSprintState(state, { right: true }, 0.05);
    expect(state.distance).toBeGreaterThan(0);
    expect(state.playerX).toBeGreaterThan(0);
  });

  it('curves push the car outwards via centrifugal force', () => {
    const segments = getTrackSegments();
    const rightCurveSeg = segments.find((s) => s.curve > 2.0);
    const leftCurveSeg = segments.find((s) => s.curve < -2.0);
    expect(rightCurveSeg).toBeTruthy();
    expect(leftCurveSeg).toBeTruthy();
    expect(segments.some((s) => s.y1 > 1000)).toBe(true);

    // Positive (right) curve pushes playerX negatively (left / outwards)
    const stateRight = createInitialSunsetSprintState({ skipCountdown: true, rng: () => 0.5 });
    stateRight.traffic = [];
    stateRight.cassettes = [];
    stateRight.distance = rightCurveSeg.index * 2;
    stateRight.speedMph = 130;
    stateRight.playerX = 0;
    stepSunsetSprintState(stateRight, {}, 0.05);
    expect(getSegmentAtDistance(stateRight.distance).curve).toBeGreaterThan(2.0);
    expect(stateRight.playerX).toBeLessThan(0);

    // Negative (left) curve pushes playerX positively (right / outwards)
    const stateLeft = createInitialSunsetSprintState({ skipCountdown: true, rng: () => 0.5 });
    stateLeft.traffic = [];
    stateLeft.cassettes = [];
    stateLeft.distance = leftCurveSeg.index * 2;
    stateLeft.speedMph = 130;
    stateLeft.playerX = 0;
    stepSunsetSprintState(stateLeft, {}, 0.05);
    expect(stateLeft.playerX).toBeGreaterThan(0);
  });

  it('hitting a truck triggers a tyre-smoke spin-out rather than game over', () => {
    const state = createInitialSunsetSprintState({ skipCountdown: true, rng: () => 0.5 });
    state.cassettes = [];
    state.invulnTimer = 0;
    state.playerX = 0;
    state.speedMph = 130;
    state.traffic = [
      {
        id: 't-truck',
        kind: 'truck',
        laneIdx: 1,
        laneX: 0,
        targetLaneX: 0,
        laneChangeTimer: 5,
        blinkDir: 0,
        z: 0.1,
        speedFactor: 0.25,
        style: { cab: '#dc2626', trailer: '#f1f5f9', stripe: '#38bdf8', decal: 'MEME FREIGHT' }
      }
    ];

    stepSunsetSprintState(state, {}, 0.016);
    expect(state.status).toBe('playing');
    expect(state.spinOutTimer).toBeGreaterThan(0.5);
    expect(state.speedMph).toBeLessThan(60);
    expect(state.sfxEvents).toContain('spinout');
    expect(state.particles.some((p) => p.active && p.kind === 'smoke')).toBe(true);
  });

  it('stage palette changes across checkpoints and awards time bonus', () => {
    const state = createInitialSunsetSprintState({ skipCountdown: true, rng: () => 0.5 });
    state.traffic = [];
    state.cassettes = [];
    expect(state.stage).toBe(1);
    expect(state.nextCheckpointM).toBe(CHECKPOINT_DISTANCE_M);
    expect(state.stagePalette.id).toBe('sunset-beach');

    const expectedPalettes = ['neon-city', 'desert-dusk', 'night-highway'];
    for (let idx = 0; idx < expectedPalettes.length; idx += 1) {
      state.distance = state.nextCheckpointM - 1;
      state.timerSeconds = 12;
      state.speedMph = 120;
      stepSunsetSprintState(state, {}, 0.04);

      expect(state.stage).toBe(idx + 2);
      expect(state.stagePalette.id).toBe(expectedPalettes[idx]);
      expect(state.stagePalette).toEqual(getStagePalette(idx + 2));
      expect(state.timerSeconds).toBeGreaterThanOrEqual(12 + CHECKPOINT_TIME_BONUS - 1);
      expect(state.sfxEvents).toContain('checkpoint');
    }
  });

  it('collects cassettes for turbo boost & FM switch, bumps cars cleanly, and moves traffic lanes', () => {
    const state = createInitialSunsetSprintState({ skipCountdown: true, rng: () => 0.5 });
    state.cassettes = [{ id: 'c-test', laneX: 0, z: 0.12 }];
    state.traffic = [];
    state.playerX = 0;

    stepSunsetSprintState(state, {}, 0.02);
    expect(state.cassettesCollected).toBe(1);
    expect(state.turboTimer).toBeGreaterThan(2);
    expect(state.sfxEvents).toContain('cassette');

    const stations = [
      { id: 'synthwave', name: 'Synthwave Drive' },
      { id: 'chiptune', name: '8-Bit Chiptune' }
    ];
    expect(pickNextRadioStation(stations, 'synthwave')?.id).toBe('chiptune');
    expect(pickNextRadioStation(stations, 'chiptune')?.id).toBe('synthwave');

    // Traffic car bump drops speed cleanly
    state.invulnTimer = 0;
    state.traffic = [
      {
        id: 't-car',
        kind: 'car',
        laneIdx: 1,
        laneX: state.playerX,
        targetLaneX: state.playerX,
        laneChangeTimer: 2,
        blinkDir: 0,
        z: 0.11,
        speedFactor: 0.3,
        style: { body: '#fff' }
      }
    ];
    const preCrashMph = state.speedMph;
    stepSunsetSprintState(state, {}, 0.016);
    expect(state.sfxEvents).toContain('crash');
    expect(state.speedMph).toBeLessThan(preCrashMph);

    // Traffic lane changes stay within valid highway bounds
    state.traffic = [
      {
        id: 't-lane',
        kind: 'car',
        laneIdx: 0,
        laneX: SPRINT_LANES[0],
        targetLaneX: SPRINT_LANES[0],
        laneChangeTimer: 0.01,
        blinkDir: 0,
        z: 0.65,
        speedFactor: 0.4,
        style: { body: '#38bdf8' }
      }
    ];
    for (let i = 0; i < 15; i += 1) {
      stepSunsetSprintState(state, {}, 0.05, () => 0.1);
    }
    expect(state.traffic[0].laneX).toBeGreaterThanOrEqual(SPRINT_LANES[0]);
    expect(state.traffic[0].laneX).toBeLessThanOrEqual(SPRINT_LANES[2]);
  });

  it('ends the run cleanly when countdown timer expires', () => {
    const state = createInitialSunsetSprintState({ skipCountdown: true });
    state.timerSeconds = 0.01;
    stepSunsetSprintState(state, {}, 0.04);
    expect(state.status).toBe('gameover');
    expect(state.sfxEvents).toContain('gameOver');
  });
});
