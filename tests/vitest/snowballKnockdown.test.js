import { describe, expect, it } from 'vitest';
import {
  SERIES_SIZE,
  SNOWBALL_SERIES,
  SNOWBALL_STAGES,
  buildSnowballShareText,
  createSnowballGame,
  getDailySnowballStages,
  loadStage,
  startSeries,
  stepSnowballWorld,
  throwSnowball
} from '../../src/utils/snowballKnockdownEngine.js';

describe('Snowball Knockdown 3D engine', () => {
  it('all 12 hand-crafted stages remain stable with 0 fallen target blocks after 2 seconds idle', () => {
    for (let i = 0; i < SNOWBALL_STAGES.length; i += 1) {
      const g = createSnowballGame({ mode: 'campaign' });
      loadStage(g, i);
      for (let step = 0; step < 120; step += 1) {
        stepSnowballWorld(g, 1 / 60);
      }
      const downCount = g.blocks.filter((b) => !b.obstacle && b.down).length;
      expect(downCount, `Stage ${i + 1} (${g.stageName}) should not self-collapse`).toBe(0);
    }
  });

  it('throwing a snowball at Stage 1 center hits blocks and awards score', () => {
    const g = createSnowballGame({ mode: 'campaign' });
    const startBalls = g.snowballsLeft;
    throwSnowball(g, { aimX: 0, aimY: 1.2, aimZ: 8.2, power: 1.25 });
    expect(g.snowballsLeft).toBe(startBalls - 1);

    let hitCount = 0;
    for (let step = 0; step < 240; step += 1) {
      const events = stepSnowballWorld(g, 1 / 60);
      hitCount += events.filter((e) => e.type === 'hit').length;
    }
    expect(hitCount).toBeGreaterThan(0);
    expect(g.score).toBeGreaterThan(0);
  });

  it('real crosswind deflects straight throws without auto-compensation', () => {
    const g = createSnowballGame({ mode: 'campaign' });
    loadStage(g, 8); // Wind Tunnel has strong positive crosswind (+4.0)
    expect(g.wind).toBeGreaterThan(2);
    const ball = throwSnowball(g, { aimX: 0, aimY: 2.0, aimZ: 8.6, power: 1.0 });
    expect(ball.vx).toBeCloseTo(0, 5);
    for (let step = 0; step < 25; step += 1) {
      stepSnowballWorld(g, 1 / 60);
    }
    expect(ball.x).toBeGreaterThan(0.15);
  });

  it('moving patrol shield on Stage 7 slides and deflects snowballs without blocking stage clear', () => {
    const g = createSnowballGame({ mode: 'campaign' });
    loadStage(g, 6); // Skyscraper Stack
    const shield = g.blocks.find((b) => b.obstacle);
    expect(shield).toBeTruthy();

    const startX = shield.x;
    for (let step = 0; step < 20; step += 1) {
      stepSnowballWorld(g, 1 / 60);
    }
    expect(Math.abs(shield.x - startX)).toBeGreaterThan(0.3);

    throwSnowball(g, { aimX: shield.x, aimY: 1.15, aimZ: shield.z, power: 1.35 });
    let blocked = false;
    for (let step = 0; step < 120; step += 1) {
      const events = stepSnowballWorld(g, 1 / 60);
      if (events.some((e) => e.type === 'hit' && e.blocked)) blocked = true;
    }
    expect(blocked).toBe(true);
    expect(shield.down).toBe(false);
  });

  it('Cryo Core (tntFrost) triggers radial cryoBlast launching adjacent blocks', () => {
    const g = createSnowballGame({ mode: 'campaign' });
    loadStage(g, 2); // Frost Pyramid has tntFrost at (0, 0.55, 8.9) behind front guard
    throwSnowball(g, { aimX: 0, aimY: 0.55, aimZ: 8.9, power: 1.25 });
    // Clear the front guard to ensure direct line to the Cryo Core for this engine blast test
    g.blocks[0].down = true;
    g.blocks[0].exploded = true;

    let blasted = false;
    for (let step = 0; step < 180; step += 1) {
      const events = stepSnowballWorld(g, 1 / 60);
      if (events.some((e) => e.type === 'cryoBlast')) blasted = true;
    }
    expect(blasted).toBe(true);
    expect(g.blocks.filter((b) => !b.obstacle && b.down).length).toBeGreaterThanOrEqual(2);
  });

  it('groups knockdowns into 3-structure series and only completes on the 3rd structure', () => {
    expect(SNOWBALL_SERIES.length).toBe(4);
    expect(SERIES_SIZE).toBe(3);

    const g = createSnowballGame({ mode: 'campaign' });
    startSeries(g, 0);

    const clearCurrentStage = () => {
      g.blocks.forEach((b) => {
        if (!b.obstacle) b.down = true;
      });
      let clearEvent = null;
      for (let step = 0; step < 80; step += 1) {
        const events = stepSnowballWorld(g, 1 / 60);
        const found = events.find((e) => e.type === 'stageClear');
        if (found) {
          clearEvent = found;
          break;
        }
      }
      return clearEvent;
    };

    const ev1 = clearCurrentStage();
    expect(ev1?.isSeriesEnd).toBe(false);
    expect(g.phase).toBe('stage_clear');

    loadStage(g, 1);
    const ev2 = clearCurrentStage();
    expect(ev2?.isSeriesEnd).toBe(false);
    expect(g.phase).toBe('stage_clear');

    loadStage(g, 2);
    const ev3 = clearCurrentStage();
    expect(ev3?.isSeriesEnd).toBe(true);
    expect(ev3?.seriesBonus).toBeGreaterThan(0);
    expect(g.phase).toBe('series_complete');
    expect(g.seriesStars).toEqual([3, 3, 3]);

    const campaignShare = buildSnowballShareText(g);
    expect(campaignShare).toContain('Series 1');
    expect(campaignShare).toContain('9/9');
  });

  it('Daily 3-stage challenge is deterministic per date key and formats share text cleanly', () => {
    const a = getDailySnowballStages('2026-12-26');
    const b = getDailySnowballStages('2026-12-26');
    expect(a.map((s) => s.name)).toEqual(b.map((s) => s.name));
    expect(a.length).toBe(3);

    const g = createSnowballGame({ mode: 'daily', dateKey: '2026-12-26' });
    g.dailyStars = [3, 2, 1];
    g.score = 4200;
    const share = buildSnowballShareText(g);
    expect(share).toContain('Snowball Knockdown 3D Daily');
    expect(share).toContain('6/9');
    expect(share).toContain('https://www.thememes.net/games/snowball-knockdown');
  });
});
