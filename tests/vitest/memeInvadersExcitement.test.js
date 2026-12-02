import { describe, expect, it } from 'vitest';
import {
  COMBO_STEP,
  EXTRA_LIFE_EVERY,
  FLAWLESS_BONUS,
  INVADERS_WIDTH,
  MAX_LIVES,
  PLAYER_Y,
  comboMultiplier,
  createInitialInvadersState,
  pickPowerupType,
  stepInvadersState,
  waveBannerFor
} from '../../src/utils/memeInvadersEngine';

// Deterministic rng that never triggers random drops/surprises unless asked
const calm = () => 0.99;

function landedState() {
  const st = createInitialInvadersState({ memes: [] });
  // Finish the swoop-in so the formation is in place
  for (let i = 0; i < 40 && st.entryOffset > 0; i += 1) stepInvadersState(st, {}, 0.05, calm);
  st.enemyBullets = [];
  st.enemyFireTimer = 99;
  st.tauntTimer = 99;
  st.saucerTimer = 99;
  return st;
}

function shootAt(st, inv) {
  st.playerBullets.push({ x: inv.x + inv.width / 2 - 2, y: inv.y + inv.height - 8, width: 4, height: 12, vx: 0, vy: -100 });
}

describe('Meme Invaders excitement layer (2 Dec 2026)', () => {
  it('starts each wave above the screen and swoops in without firing', () => {
    const st = createInitialInvadersState({ memes: [] });
    expect(st.entryOffset).toBeGreaterThan(0);
    const firstY = st.invaders[0].y;
    expect(firstY).toBeLessThan(0);
    stepInvadersState(st, {}, 0.05, calm);
    expect(st.invaders[0].y).toBeGreaterThan(firstY);
    expect(st.enemyBullets).toHaveLength(0);
  });

  it('builds a combo multiplier from hits in a row and breaks it on a miss', () => {
    expect(comboMultiplier(0)).toBe(1);
    expect(comboMultiplier(COMBO_STEP)).toBe(2);
    expect(comboMultiplier(999)).toBe(5);

    const st = landedState();
    st.combo = COMBO_STEP; // already x2
    const target = st.invaders.find((inv) => inv.alive && inv.row === 4);
    const before = st.score;
    shootAt(st, target);
    stepInvadersState(st, {}, 0.016, calm);
    expect(target.alive).toBe(false);
    expect(st.score - before).toBe(target.points * 2);
    expect(st.combo).toBe(COMBO_STEP + 1);

    st.playerBullets.push({ x: 2, y: -20, width: 4, height: 12, vx: 0, vy: -100 });
    stepInvadersState(st, {}, 0.016, calm);
    expect(st.combo).toBe(0);
    expect(st.bestCombo).toBe(COMBO_STEP + 1);
  });

  it('applies caught power-ups: bubble absorbs a hit, nuke clears the two lowest rows, 1UP caps', () => {
    const st = landedState();
    const p = st.player;
    st.pickups.push({ type: 'bubble', x: p.x + 8, y: p.y, width: 26, height: 22, vy: 0 });
    stepInvadersState(st, {}, 0.016, calm);
    expect(p.bubble).toBe(true);
    st.enemyBullets.push({ x: p.x + 20, y: p.y + 4, vx: 0, vy: 1, width: 4, height: 12 });
    stepInvadersState(st, {}, 0.016, calm);
    expect(st.lives).toBe(3);
    expect(p.bubble).toBe(false);
    expect(st.sfxEvents).toContain('bubblePop');

    st.pickups.push({ type: 'nuke', x: p.x + 8, y: p.y, width: 26, height: 22, vy: 0 });
    stepInvadersState(st, {}, 0.016, calm);
    expect(st.invaders.filter((inv) => inv.alive && inv.row >= 3)).toHaveLength(0);
    expect(st.invaders.filter((inv) => inv.alive && inv.row < 3).length).toBe(24);
    expect(st.sfxEvents).toContain('nuke');

    expect(pickPowerupType(() => 0.99, MAX_LIVES)).toBe('bubble');
  });

  it('awards an extra life every 10,000 points and a flawless bonus for a clean wave', () => {
    const st = landedState();
    st.score = EXTRA_LIFE_EVERY - 5;
    const target = st.invaders.find((inv) => inv.alive && inv.row === 4);
    shootAt(st, target);
    stepInvadersState(st, {}, 0.016, calm);
    expect(st.lives).toBe(4);
    expect(st.sfxEvents).toContain('extraLife');

    st.invaders.forEach((inv) => {
      inv.alive = false;
    });
    const before = st.score;
    stepInvadersState(st, {}, 0.016, calm);
    expect(st.wave).toBe(2);
    expect(st.score - before).toBe(FLAWLESS_BONUS + 250);
    expect(waveBannerFor(2, () => 0)).toMatch(/^⚡ WAVE 2 — /);
  });

  it('sends dive-bombers from wave 2 that hurt on contact and return home if they miss', () => {
    const st = landedState();
    st.wave = 2;
    st.diveTimer = 0;
    stepInvadersState(st, {}, 0.016, calm);
    const diver = st.invaders.find((inv) => inv.diving);
    expect(diver).toBeTruthy();
    expect(st.sfxEvents).toContain('dive');

    // Park the cannon far away, let it fly off the bottom and glide back into its slot
    st.player.x = diver.x < INVADERS_WIDTH / 2 ? INVADERS_WIDTH - 60 : 12;
    st.player.invulnTimer = 999;
    for (let i = 0; i < 400 && diver.diving; i += 1) {
      st.enemyBullets = [];
      st.diveTimer = 99;
      stepInvadersState(st, {}, 0.02, calm);
    }
    expect(diver.diving).toBeNull();
    expect(diver.alive).toBe(true);
    expect(diver.y).toBeLessThan(PLAYER_Y);
  });

  it('enrages the boss at half health', () => {
    const st = landedState();
    st.wave = 4;
    st.invaders.forEach((inv) => {
      inv.alive = false;
    });
    stepInvadersState(st, {}, 0.016, calm);
    expect(st.boss).toBeTruthy();
    const boss = st.boss;
    boss.hp = Math.floor(boss.maxHp / 2) + 1;
    st.invaders.forEach((inv) => {
      inv.alive = false;
    });
    st.playerBullets.push({ x: boss.x + 10, y: boss.y + boss.height - 2, width: 4, height: 12, vx: 0, vy: -1 });
    stepInvadersState(st, {}, 0.016, calm);
    expect(boss.enraged).toBe(true);
    expect(st.sfxEvents).toContain('enrage');
  });
});
