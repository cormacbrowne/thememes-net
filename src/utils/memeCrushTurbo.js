// Wave 4a: Pure TURBO, combo multiplier, special tile labels, and drop-delta helpers for MemeCrush.

export const TURBO_DURATION_MS = 10000;

export function isTurboActive(turboEndsAt, now = Date.now()) {
  return Number(turboEndsAt) > now;
}

export function turboSecondsRemaining(turboEndsAt, now = Date.now()) {
  const rem = Math.max(0, (Number(turboEndsAt) || 0) - now);
  return rem / 1000;
}

/**
 * Escalating combo multiplier: 1x..8x from cascade depth, doubled during TURBO.
 */
export function computeComboMultiplier(cascadeStep, turboActive = false) {
  const base = Math.min(8, Math.max(1, Math.floor(Number(cascadeStep) || 1)));
  return turboActive ? base * 2 : base;
}

/**
 * Computes score for a cleared cluster with cascade combo, TURBO 2x, and Disco Fever 2x.
 */
export function computeMatchPoints({
  baseCells = 0,
  locksBroken = 0,
  jellyCleared = 0,
  cascadeStep = 1,
  turboActive = false,
  feverActive = false
}) {
  const combo = Math.min(8, Math.max(1, Math.floor(Number(cascadeStep) || 1)));
  const turboMult = turboActive ? 2 : 1;
  const feverMult = feverActive ? 2 : 1;
  const core = baseCells * 45 * combo + locksBroken * 120 + jellyCleared * 110;
  return core * turboMult * feverMult;
}

/**
 * Advances the 0..100 TURBO meter from cascades & special triggers.
 * When >= 100, triggers 10s of TURBO overdrive and resets meter to 0.
 */
export function advanceTurboMeter(currentPct, { cascadeStep = 1, specialCount = 0, clearedCount = 0, isTurbo = false } = {}) {
  if (isTurbo) {
    // The meter stays empty while TURBO runs, so it has to be earned again afterwards
    // (returning 100 here made TURBO re-trigger on the first match after it ended).
    return { nextPct: 0, triggered: false };
  }
  const gain =
    14 +
    Math.max(0, cascadeStep - 1) * 14 +
    specialCount * 12 +
    Math.floor(Math.max(0, clearedCount) / 3) * 4;
  const sum = Math.max(0, Number(currentPct) || 0) + gain;
  if (sum >= 100) {
    return { nextPct: 0, triggered: true };
  }
  return { nextPct: Math.min(99, sum), triggered: false };
}

/**
 * Cascade & gravity step timings (ms). TURBO runs at ~double speed; reduced motion stays crisp.
 */
export function cascadeTimings(turboActive = false, reduceMotion = false) {
  if (reduceMotion) {
    return { popMs: 40, clearMs: 40, fallMs: 45 };
  }
  if (turboActive) {
    return { popMs: 48, clearMs: 52, fallMs: 62 };
  }
  return { popMs: 92, clearMs: 96, fallMs: 112 };
}

export function classifySpecialLabel(special) {
  switch (special) {
    case 'striped-h':
    case 'striped-v':
      return 'LINE BLASTER';
    case 'color-bomb':
      return 'COLOUR BOMB';
    case 'packet-bomb':
      return 'MEME-BOMB';
    case 'seeking-rocket':
      return 'SEEKER';
    default:
      return '';
  }
}

/**
 * Maps each tile id in `nextBoard` to how many rows it dropped from `prevBoard`.
 * Newly spawned tiles at the top receive their row index + 1 so they fall in smoothly.
 */
export function computeDropDistances(prevBoard, nextBoard) {
  const prevRowById = new Map();
  for (let r = 0; r < prevBoard.length; r += 1) {
    for (let c = 0; c < (prevBoard[r]?.length || 0); c += 1) {
      const tile = prevBoard[r][c];
      if (tile?.id != null) prevRowById.set(tile.id, r);
    }
  }
  const drops = {};
  for (let r = 0; r < nextBoard.length; r += 1) {
    for (let c = 0; c < (nextBoard[r]?.length || 0); c += 1) {
      const tile = nextBoard[r][c];
      if (!tile || tile.id == null) continue;
      const oldR = prevRowById.get(tile.id);
      if (oldR === undefined) {
        drops[tile.id] = Math.min(4, r + 1);
      } else if (r > oldR) {
        drops[tile.id] = Math.min(6, r - oldR);
      }
    }
  }
  return drops;
}
