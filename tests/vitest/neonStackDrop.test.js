import { describe, expect, it } from 'vitest';
import {
  buildStackDropShareText,
  createStackDropGame,
  dropStackSlab,
  startStackDropGame,
  stepStackWorld
} from '../../src/utils/neonStackDropEngine.js';

describe('Neon Stack Drop 3D engine', () => {
  it('perfect drops keep dimensions, build streak, and expand slab on 5th consecutive perfect', () => {
    const g = createStackDropGame({ mode: 'endless' });
    startStackDropGame(g);

    // Shrink first slab slightly so expansion is observable
    g.active.x = 0.25;
    const cut = dropStackSlab(g);
    expect(cut.type).toBe('cut');
    const shrunkW = g.stack[g.stack.length - 1].w;
    expect(shrunkW).toBeLessThan(1);

    let grew = false;
    for (let i = 0; i < 5; i += 1) {
      g.active.x = g.stack[g.stack.length - 1].x;
      g.active.z = g.stack[g.stack.length - 1].z;
      const res = dropStackSlab(g);
      expect(res.type).toBe('perfect');
      if (res.grew) grew = true;
    }
    expect(grew).toBe(true);
    expect(g.perfectStreak).toBe(5);
    expect(g.stack[g.stack.length - 1].w).toBeGreaterThan(shrunkW);
  });

  it('partial overlap trims slab and spawns falling debris', () => {
    const g = createStackDropGame({ mode: 'endless' });
    startStackDropGame(g);
    g.active.x = 0.32;
    const res = dropStackSlab(g);
    expect(res.type).toBe('cut');
    expect(g.debris.length).toBe(1);
    expect(g.floors).toBe(1);
    expect(g.stack[1].w).toBeCloseTo(0.68, 2);
  });

  it('total miss ends the game cleanly and daily seed is deterministic', () => {
    const g = createStackDropGame({ mode: 'daily', dateKey: '2026-12-26' });
    const g2 = createStackDropGame({ mode: 'daily', dateKey: '2026-12-26' });
    expect(g.baseHue).toBe(g2.baseHue);
    expect(g.rngSeed).toBe(g2.rngSeed);

    startStackDropGame(g);
    g.active.x = 1.25;
    const res = dropStackSlab(g);
    expect(res.type).toBe('miss');
    expect(g.phase).toBe('gameover');
    stepStackWorld(g, 0.05);
    expect(buildStackDropShareText(g)).toContain('Neon Stack Drop Daily (2026-12-26)');
  });
});
