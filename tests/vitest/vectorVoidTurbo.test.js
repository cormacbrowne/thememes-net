import { describe, it, expect } from 'vitest';
import {
  VOID_WIDTH,
  VOID_HEIGHT,
  createInitialVectorVoidState,
  createBossRock,
  spawnWaveRocks,
  spawnPowerUp,
  splitVectorRock,
  stepVectorVoidState
} from '../../src/utils/vectorVoidEngine';

describe('Vector Void Turbo mechanics', () => {
  it('keeps dt clamped and advances combo multiplier on rapid kills', () => {
    const state = createInitialVectorVoidState({ wave: 1, rng: () => 0.4 });
    state.rocks = [];
    for (let i = 0; i < 4; i += 1) {
      const rock = createBossRock({ x: 300, y: 240, wave: 3, rng: () => 0.5 });
      rock.isBoss = false;
      rock.size = 1;
      rock.radius = 12;
      rock.hp = 1;
      rock.vx = 0;
      rock.vy = 0;
      rock.x = VOID_WIDTH / 2 + 40;
      rock.y = VOID_HEIGHT / 2;
      state.rocks.push(rock);
    }

    state.bullets.push(
      { x: VOID_WIDTH / 2 + 40, y: VOID_HEIGHT / 2, vx: 0, vy: 0, life: 0.5, radius: 4 },
      { x: VOID_WIDTH / 2 + 40, y: VOID_HEIGHT / 2, vx: 0, vy: 0, life: 0.5, radius: 4 },
      { x: VOID_WIDTH / 2 + 40, y: VOID_HEIGHT / 2, vx: 0, vy: 0, life: 0.5, radius: 4 }
    );

    stepVectorVoidState(state, {}, 0.016, () => 0.5);
    expect(state.comboCount).toBe(3);
    expect(state.comboMultiplier).toBe(2);

    // After 3 seconds without a kill, combo decays back to 1x
    for (let i = 0; i < 65; i += 1) {
      stepVectorVoidState(state, {}, 0.05, () => 0.5);
    }
    expect(state.comboMultiplier).toBe(1);
    expect(state.comboCount).toBe(0);
  });

  it('spawns a boss rock on every 3rd wave that splits into 4 meme fragments', () => {
    const wave3Rocks = spawnWaveRocks(3, { x: 240, y: 240 }, () => 0.25);
    const boss = wave3Rocks.find((rk) => rk.isBoss);
    expect(boss).toBeTruthy();
    expect(boss.hp).toBeGreaterThan(5);

    const fragments = splitVectorRock(boss, () => 0.4);
    expect(fragments.length).toBe(4);
    expect(fragments.every((f) => f.size === 1 && typeof f.tag === 'string')).toBe(true);
  });

  it('activates spread, shield, and hyperdrive power-ups on pickup', () => {
    const state = createInitialVectorVoidState({ wave: 1, rng: () => 0.5 });
    state.rocks = [
      {
        x: 40,
        y: 40,
        vx: 0,
        vy: 0,
        size: 1,
        radius: 12,
        color: '#ff3ea5',
        angle: 0,
        rotSpeed: 0,
        isBoss: false,
        hp: 1,
        maxHp: 1,
        tag: null,
        vertices: [{ x: 10, y: 0 }, { x: -10, y: 10 }, { x: -10, y: -10 }]
      }
    ];

    spawnPowerUp(state, state.ship.x, state.ship.y, 'spread', () => 0.5);
    stepVectorVoidState(state, { fire: true }, 0.016, () => 0.5);
    expect(state.ship.spreadTimer).toBeGreaterThan(0);
    expect(state.bullets.length).toBe(3);

    spawnPowerUp(state, state.ship.x, state.ship.y, 'shield', () => 0.5);
    stepVectorVoidState(state, {}, 0.016, () => 0.5);
    expect(state.ship.shieldHits).toBe(1);

    // Shield absorbs collision instead of losing a life
    state.ship.invulnTimer = 0;
    state.rocks[0].x = state.ship.x;
    state.rocks[0].y = state.ship.y;
    stepVectorVoidState(state, {}, 0.016, () => 0.5);
    expect(state.lives).toBe(3);
    expect(state.ship.shieldHits).toBe(0);

    // Hyperdrive boosts fire cadence
    state.fireCooldown = 0;
    spawnPowerUp(state, state.ship.x, state.ship.y, 'hyperdrive', () => 0.5);
    stepVectorVoidState(state, { fire: true }, 0.016, () => 0.5);
    expect(state.ship.hyperTimer).toBeGreaterThan(0);
    expect(state.fireCooldown).toBeLessThan(0.1);
  });
});
