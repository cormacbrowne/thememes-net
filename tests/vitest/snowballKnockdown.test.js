import { describe, expect, it } from 'vitest';
import {
  SNOWBALL_STAGES,
  buildSnowballShareText,
  createSnowballGame,
  getDailySnowballStages,
  loadStage,
  stepSnowballWorld,
  throwSnowball
} from '../../src/utils/snowballKnockdownEngine.js';

describe('Snowball Knockdown 3D engine', () => {
  it('all 12 hand-crafted stages remain stable with 0 fallen blocks after 2 seconds idle', () => {
    for (let i = 0; i < SNOWBALL_STAGES.length; i += 1) {
      const g = createSnowballGame({ mode: 'campaign' });
      loadStage(g, i);
      for (let step = 0; step < 120; step += 1) {
        stepSnowballWorld(g, 1 / 60);
      }
      const downCount = g.blocks.filter((b) => b.down).length;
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

  it('Cryo Core (tntFrost) triggers radial cryoBlast launching adjacent blocks', () => {
    const g = createSnowballGame({ mode: 'campaign' });
    loadStage(g, 2); // Frost Pyramid has tntFrost at (0, 0.55, 8.5)
    throwSnowball(g, { aimX: 0, aimY: 0.6, aimZ: 8.5, power: 1.2 });

    let blasted = false;
    for (let step = 0; step < 180; step += 1) {
      const events = stepSnowballWorld(g, 1 / 60);
      if (events.some((e) => e.type === 'cryoBlast')) blasted = true;
    }
    expect(blasted).toBe(true);
    expect(g.blocks.filter((b) => b.down).length).toBeGreaterThanOrEqual(2);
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
