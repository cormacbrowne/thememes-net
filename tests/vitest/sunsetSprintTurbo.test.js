import { describe, expect, it } from 'vitest';
import {
  CAMERA_DEPTH,
  computeDynamicCameraDepth,
  createInitialSunsetSprintState,
  stepSunsetSprintState
} from '../../src/utils/sunsetSprintEngine.js';

describe('Sunset Sprint Turbo mechanics', () => {
  it('widens dynamic FOV gently as speed & boost climb', () => {
    const idleDepth = computeDynamicCameraDepth(60, false);
    const fastDepth = computeDynamicCameraDepth(160, true);
    expect(idleDepth).toBe(CAMERA_DEPTH);
    expect(fastDepth).toBeLessThan(idleDepth);
    expect(fastDepth).toBeGreaterThanOrEqual(0.7);
  });

  it('smooths steering, charges boost via drift, and drains boost meter on manual nitro', () => {
    const state = createInitialSunsetSprintState({ skipCountdown: true, rng: () => 0.5 });
    state.traffic = [];
    state.cassettes = [];
    state.boostCharge = 20;
    state.speedMph = 110;

    for (let i = 0; i < 10; i += 1) {
      stepSunsetSprintState(state, { right: true, drift: true }, 0.05);
    }
    expect(state.isDrifting).toBe(true);
    expect(state.boostCharge).toBeGreaterThan(20);

    const chargedBeforeBoost = state.boostCharge;
    for (let i = 0; i < 10; i += 1) {
      stepSunsetSprintState(state, { boost: true }, 0.05);
    }
    expect(state.isBoosting).toBe(true);
    expect(state.boostCharge).toBeLessThan(chargedBeforeBoost);
  });

  it('awards Near-Miss bonus & boost refill without colliding when passing close', () => {
    const state = createInitialSunsetSprintState({ skipCountdown: true, rng: () => 0.5 });
    state.cassettes = [];
    state.boostCharge = 40;
    state.playerX = 0;
    state.speedMph = 120;
    state.traffic = [
      {
        id: 'nm-car',
        kind: 'car',
        laneIdx: 2,
        laneX: 0.45,
        targetLaneX: 0.45,
        laneChangeTimer: 5,
        blinkDir: 0,
        z: 0.1,
        speedFactor: 0.35,
        style: { body: '#38bdf8' }
      }
    ];

    const preScore = state.score;
    stepSunsetSprintState(state, {}, 0.016);
    expect(state.nearMissCount).toBe(1);
    expect(state.score).toBeGreaterThanOrEqual(preScore + 100);
    expect(state.boostCharge).toBeGreaterThan(40);
    expect(state.sfxEvents).toContain('nearMiss');
  });
});
