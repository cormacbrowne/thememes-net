// ==========================================
// SNOWBALL KNOCKDOWN 3D — Pure Physics & Stage Engine
// Zero dependencies, deterministic, testable.
// Throw snowballs in 3D perspective to topple neon-ice structures
// in as few throws as possible.
// ==========================================

export const STAGE_COUNT = 12;
export const SERIES_SIZE = 3;
export const WIND_ACCEL_SCALE = 0.85;
export const PEDESTAL_HALF_X = 4.2;
export const PEDESTAL_Z_MIN = 5.4;
export const PEDESTAL_Z_MAX = 11.4;
export const PEDESTAL_CENTER_Z = (PEDESTAL_Z_MIN + PEDESTAL_Z_MAX) * 0.5;
export const SNOWBALL_R = 0.37;
export const GRAVITY = 24;
export const THROW_ORIGIN = { x: 0, y: 2.2, z: -7.2 };
export const DEFAULT_FLIGHT_TIME = 0.86;
export const CRYO_BLAST_RADIUS = 2.65;

export const SNOWBALL_SERIES = [
  { id: 'glacier', index: 0, name: 'Glacier Warmup', shortName: 'S1 Warmup', multiplier: 1.0, stageStart: 0 },
  { id: 'iron', index: 1, name: 'Iron & Dominoes', shortName: 'S2 Iron', multiplier: 1.2, stageStart: 3 },
  { id: 'crosswind', index: 2, name: 'Crosswind Gauntlet', shortName: 'S3 Wind', multiplier: 1.4, stageStart: 6 },
  { id: 'citadel', index: 3, name: 'Frozen Citadel', shortName: 'S4 Citadel', multiplier: 1.65, stageStart: 9 }
];

export function getSeriesInfo(stageIndex = 0) {
  const safeStage = Math.max(0, Math.floor(Number(stageIndex) || 0));
  const seriesIndex = Math.floor(safeStage / SERIES_SIZE);
  if (seriesIndex < SNOWBALL_SERIES.length) return SNOWBALL_SERIES[seriesIndex];
  return {
    id: `endless-${seriesIndex + 1}`,
    index: seriesIndex,
    name: `Endless Frost #${seriesIndex - 3}`,
    shortName: `S${seriesIndex + 1}`,
    multiplier: Number((1.65 + (seriesIndex - 3) * 0.2).toFixed(2)),
    stageStart: seriesIndex * SERIES_SIZE
  };
}

export const BLOCK_MATERIALS = {
  ice: {
    id: 'ice',
    mass: 1.1,
    points: 100,
    fill: '#67e8f9',
    shade: '#0891b2',
    top: '#cffafe',
    edge: '#22d3ee',
    alpha: 0.9
  },
  neonWood: {
    id: 'neonWood',
    mass: 1.65,
    points: 120,
    fill: '#f472b6',
    shade: '#be185d',
    top: '#fbcfe8',
    edge: '#ff2e88',
    alpha: 1
  },
  chrome: {
    id: 'chrome',
    mass: 3.4,
    points: 160,
    fill: '#94a3b8',
    shade: '#334155',
    top: '#e2e8f0',
    edge: '#38bdf8',
    alpha: 1
  },
  tntFrost: {
    id: 'tntFrost',
    mass: 0.95,
    points: 220,
    fill: '#19f0ff',
    shade: '#0e7490',
    top: '#ecfeff',
    edge: '#ffffff',
    alpha: 1,
    explosive: true
  },
  goldTarget: {
    id: 'goldTarget',
    mass: 1.15,
    points: 300,
    fill: '#ffb800',
    shade: '#b45309',
    top: '#fef08a',
    edge: '#fde047',
    alpha: 1,
    gold: true
  },
  patrolShield: {
    id: 'patrolShield',
    mass: 99,
    points: 0,
    fill: '#334155',
    shade: '#0f172a',
    top: '#64748b',
    edge: '#ff2e88',
    alpha: 1,
    obstacle: true
  }
};

export function createSeededRng(seed = 1) {
  let s = (Number(seed) || 1) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function blk(x, y, z, w, h, d, mat = 'ice', extra = null) {
  return extra ? { x, y, z, w, h, d, mat, ...extra } : { x, y, z, w, h, d, mat };
}

/**
 * 12 hand-crafted architectural structures grouped into 4 three-structure series.
 * Every block's center `y` is placed cleanly on top of the pedestal (y=0) or its lower layer
 * so towers stand rock-steady until a snowball disturbs them.
 */
export const SNOWBALL_STAGES = [
  {
    name: 'Ice Pillars',
    par: 1,
    balls: 3,
    wind: 0,
    tip: 'Hit the center column or sweep the beam cleanly!',
    blocks: [
      blk(-1.8, 1.0, 8.2, 0.75, 2.0, 0.75, 'ice'),
      blk(0, 1.0, 8.2, 0.75, 2.0, 0.75, 'neonWood'),
      blk(1.8, 1.0, 8.2, 0.75, 2.0, 0.75, 'ice'),
      blk(-0.9, 2.25, 8.2, 2.4, 0.5, 0.85, 'neonWood'),
      blk(0.9, 2.25, 8.2, 2.4, 0.5, 0.85, 'neonWood'),
      blk(0, 3.05, 8.2, 0.9, 1.1, 0.9, 'goldTarget')
    ]
  },
  {
    name: 'Twin Towers',
    par: 2,
    balls: 3,
    wind: 0,
    tip: 'Undercut the base legs — only 3 snowballs to clear both towers.',
    blocks: [
      blk(-1.85, 0.95, 8.4, 0.85, 1.9, 0.85, 'neonWood'),
      blk(-1.85, 2.8, 8.4, 0.85, 1.8, 0.85, 'ice'),
      blk(1.85, 0.95, 8.4, 0.85, 1.9, 0.85, 'neonWood'),
      blk(1.85, 2.8, 8.4, 0.85, 1.8, 0.85, 'ice'),
      blk(0, 3.95, 8.4, 4.5, 0.5, 0.9, 'neonWood'),
      blk(0, 4.7, 8.4, 0.95, 1.0, 0.95, 'goldTarget')
    ]
  },
  {
    name: 'Frost Pyramid',
    par: 2,
    balls: 4,
    wind: 0,
    tip: 'Lob over the front guard or smash through to reach the Cryo Core!',
    blocks: [
      blk(0, 0.55, 7.35, 1.2, 1.1, 0.65, 'neonWood'),
      blk(-1.45, 0.55, 8.9, 1.25, 1.1, 1.0, 'neonWood'),
      blk(0, 0.55, 8.9, 1.15, 1.1, 1.0, 'tntFrost'),
      blk(1.45, 0.55, 8.9, 1.25, 1.1, 1.0, 'neonWood'),
      blk(-0.72, 1.65, 8.9, 1.15, 1.1, 0.95, 'ice'),
      blk(0.72, 1.65, 8.9, 1.15, 1.1, 0.95, 'ice'),
      blk(0, 2.75, 8.9, 1.05, 1.1, 0.95, 'goldTarget')
    ]
  },
  {
    name: 'Domino Deck',
    par: 1,
    balls: 3,
    wind: 0,
    tip: 'Narrower slabs — nail the front slab dead-center for a domino sweep.',
    blocks: [
      blk(0, 1.15, 6.2, 1.35, 2.3, 0.42, 'ice'),
      blk(0, 1.15, 7.15, 1.35, 2.3, 0.42, 'neonWood'),
      blk(0, 1.15, 8.1, 1.35, 2.3, 0.42, 'ice'),
      blk(0, 1.15, 9.05, 1.35, 2.3, 0.42, 'neonWood'),
      blk(0, 1.15, 10.0, 1.35, 2.3, 0.42, 'ice'),
      blk(0, 1.25, 10.95, 1.35, 2.5, 0.52, 'goldTarget')
    ]
  },
  {
    name: 'The Neon Arch',
    par: 2,
    balls: 4,
    wind: 1.4,
    tip: 'Light crosswind pushes right — aim slightly left of the crown.',
    blocks: [
      blk(-2.1, 1.1, 8.6, 0.85, 2.2, 0.95, 'chrome'),
      blk(2.1, 1.1, 8.6, 0.85, 2.2, 0.95, 'chrome'),
      blk(-1.1, 2.45, 8.6, 2.4, 0.5, 0.95, 'ice'),
      blk(1.1, 2.45, 8.6, 2.4, 0.5, 0.95, 'ice'),
      blk(-1.2, 3.35, 8.6, 0.8, 1.3, 0.85, 'neonWood'),
      blk(1.2, 3.35, 8.6, 0.8, 1.3, 0.85, 'neonWood'),
      blk(0, 3.25, 8.6, 0.9, 1.1, 0.9, 'tntFrost'),
      blk(0, 4.35, 8.6, 1.0, 1.1, 0.9, 'goldTarget')
    ]
  },
  {
    name: 'Cryo Fortress',
    par: 2,
    balls: 4,
    wind: -1.8,
    tip: 'Chrome bumper shields the center — curve around into a Cryo Core!',
    blocks: [
      blk(0, 0.6, 7.1, 1.35, 1.2, 0.55, 'chrome'),
      blk(-2.4, 0.75, 8.7, 0.9, 1.5, 0.9, 'chrome'),
      blk(-1.2, 0.65, 8.7, 0.9, 1.3, 0.9, 'tntFrost'),
      blk(0, 0.75, 8.7, 0.9, 1.5, 0.9, 'neonWood'),
      blk(1.2, 0.65, 8.7, 0.9, 1.3, 0.9, 'tntFrost'),
      blk(2.4, 0.75, 8.7, 0.9, 1.5, 0.9, 'chrome'),
      blk(-1.2, 1.75, 8.7, 1.9, 0.5, 0.85, 'ice'),
      blk(1.2, 1.75, 8.7, 1.9, 0.5, 0.85, 'ice'),
      blk(0, 2.55, 8.7, 1.0, 1.1, 0.9, 'goldTarget')
    ]
  },
  {
    name: 'Skyscraper Stack',
    par: 2,
    balls: 4,
    wind: 2.5,
    tip: 'Time your throw past the moving patrol shield & adjust for right wind!',
    blocks: [
      blk(0, 1.15, 6.3, 1.35, 1.9, 0.42, 'patrolShield', {
        patrol: { minX: -2.4, maxX: 2.4, speed: 2.1, phase: 0 }
      }),
      blk(0, 0.55, 8.5, 2.0, 1.1, 1.1, 'chrome'),
      blk(0, 1.6, 8.5, 1.6, 1.0, 0.95, 'neonWood'),
      blk(0, 2.6, 8.5, 1.2, 1.0, 0.85, 'ice'),
      blk(0, 3.6, 8.5, 0.95, 1.0, 0.85, 'tntFrost'),
      blk(0, 4.65, 8.5, 0.9, 1.1, 0.85, 'goldTarget')
    ]
  },
  {
    name: 'Split Citadel',
    par: 3,
    balls: 4,
    wind: -2.8,
    tip: 'Three separated islands and only 4 snowballs — lead into the left wind.',
    blocks: [
      blk(-2.9, 0.85, 8.0, 0.95, 1.7, 0.9, 'neonWood'),
      blk(-2.9, 2.2, 8.0, 0.8, 1.0, 0.8, 'ice'),
      blk(0, 0.85, 9.2, 1.0, 1.7, 0.95, 'tntFrost'),
      blk(0, 2.25, 9.2, 0.95, 1.1, 0.9, 'goldTarget'),
      blk(2.9, 0.85, 8.0, 0.95, 1.7, 0.9, 'neonWood'),
      blk(2.9, 2.2, 8.0, 0.8, 1.0, 0.8, 'ice')
    ]
  },
  {
    name: 'Wind Tunnel',
    par: 2,
    balls: 4,
    wind: 4.0,
    tip: 'Strong crosswind! Aim well left of the Cryo Core to bend it in.',
    blocks: [
      blk(-1.3, 0.9, 8.6, 0.8, 1.8, 0.8, 'ice'),
      blk(0, 0.9, 8.6, 0.8, 1.8, 0.8, 'tntFrost'),
      blk(1.3, 0.9, 8.6, 0.8, 1.8, 0.8, 'ice'),
      blk(-0.65, 2.05, 8.6, 2.0, 0.5, 0.8, 'neonWood'),
      blk(0.65, 2.05, 8.6, 2.0, 0.5, 0.8, 'neonWood'),
      blk(-0.65, 2.85, 8.6, 0.85, 1.1, 0.8, 'ice'),
      blk(0.65, 2.85, 8.6, 0.85, 1.1, 0.8, 'goldTarget')
    ]
  },
  {
    name: 'The Vault',
    par: 3,
    balls: 5,
    wind: -3.2,
    tip: 'Lob over the twin chrome shields or curve around using the left wind.',
    blocks: [
      blk(-1.1, 0.95, 6.7, 1.5, 1.9, 0.65, 'chrome'),
      blk(1.1, 0.95, 6.7, 1.5, 1.9, 0.65, 'chrome'),
      blk(-1.3, 0.8, 9.2, 0.95, 1.6, 0.95, 'tntFrost'),
      blk(1.3, 0.8, 9.2, 0.95, 1.6, 0.95, 'tntFrost'),
      blk(0, 0.85, 9.2, 1.0, 1.7, 0.9, 'neonWood'),
      blk(0, 2.15, 9.2, 1.1, 0.9, 0.9, 'goldTarget')
    ]
  },
  {
    name: 'Domino Spiral',
    par: 2,
    balls: 4,
    wind: 3.0,
    tip: 'Wait for the patrol shield to clear, then sweep the spiral into the core!',
    blocks: [
      blk(0, 1.05, 5.65, 1.3, 1.7, 0.36, 'patrolShield', {
        patrol: { minX: -2.6, maxX: 2.6, speed: 2.4, phase: 1.1 }
      }),
      blk(-2.5, 1.05, 6.9, 0.55, 2.1, 1.05, 'ice'),
      blk(-1.7, 1.05, 7.8, 0.55, 2.1, 1.05, 'neonWood'),
      blk(-0.6, 1.05, 8.4, 0.65, 2.1, 1.05, 'ice'),
      blk(0.6, 1.05, 8.4, 0.65, 2.1, 1.05, 'neonWood'),
      blk(1.7, 1.05, 7.8, 0.55, 2.1, 1.05, 'ice'),
      blk(2.5, 1.05, 6.9, 0.55, 2.1, 1.05, 'neonWood'),
      blk(0, 1.1, 9.8, 1.0, 2.2, 1.0, 'tntFrost'),
      blk(0, 2.75, 9.8, 0.95, 1.1, 0.95, 'goldTarget')
    ]
  },
  {
    name: 'Synthwave Castle',
    par: 3,
    balls: 5,
    wind: -3.6,
    tip: 'Final citadel test: moving shield + strong left wind. Hold to power drive!',
    blocks: [
      blk(0, 1.2, 6.35, 1.45, 2.0, 0.42, 'patrolShield', {
        patrol: { minX: -2.5, maxX: 2.5, speed: 2.75, phase: 0.5 }
      }),
      blk(-2.6, 0.9, 8.6, 0.9, 1.8, 0.9, 'chrome'),
      blk(-2.6, 2.35, 8.6, 0.85, 1.1, 0.85, 'neonWood'),
      blk(-2.6, 3.35, 8.6, 0.75, 0.9, 0.75, 'ice'),
      blk(2.6, 0.9, 8.6, 0.9, 1.8, 0.9, 'chrome'),
      blk(2.6, 2.35, 8.6, 0.85, 1.1, 0.85, 'neonWood'),
      blk(2.6, 3.35, 8.6, 0.75, 0.9, 0.75, 'ice'),
      blk(-0.9, 0.8, 8.6, 0.9, 1.6, 0.9, 'tntFrost'),
      blk(0.9, 0.8, 8.6, 0.9, 1.6, 0.9, 'tntFrost'),
      blk(0, 1.9, 8.6, 2.9, 0.6, 0.95, 'neonWood'),
      blk(0, 2.8, 8.6, 1.0, 1.2, 0.9, 'goldTarget')
    ]
  }
];

export function buildProceduralStage(stageIndex, rng = createSeededRng(stageIndex * 997 + 17)) {
  const rawMag = 1.8 + rng() * 2.7;
  const windMag = (rng() > 0.5 ? 1 : -1) * rawMag;
  const cols = 3 + (rng() > 0.5 ? 1 : 0);
  const spread = cols === 4 ? 1.55 : 1.9;
  const zBase = 7.6 + rng() * 1.6;
  const blocks = [];

  if (stageIndex % 2 === 1) {
    blocks.push(
      blk(0, 1.1, 6.0, 1.35, 1.8, 0.38, 'patrolShield', {
        patrol: {
          minX: -2.45,
          maxX: 2.45,
          speed: Math.min(3.1, 2.1 + (stageIndex - 12) * 0.08),
          phase: rng() * Math.PI * 2
        }
      })
    );
  }

  for (let c = 0; c < cols; c += 1) {
    const x = (c - (cols - 1) * 0.5) * spread;
    const h1 = 1.5 + rng() * 0.5;
    const mat1 = c === Math.floor(cols / 2) ? 'tntFrost' : rng() > 0.6 ? 'chrome' : 'neonWood';
    blocks.push(blk(x, h1 * 0.5, zBase, 0.85, h1, 0.85, mat1));
    if (rng() > 0.25) {
      const h2 = 1.0 + rng() * 0.35;
      const mat2 = c === Math.floor(cols / 2) ? 'goldTarget' : 'ice';
      blocks.push(blk(x, h1 + h2 * 0.5, zBase, 0.78, h2, 0.78, mat2));
    }
  }

  return {
    name: `Frost Sector #${stageIndex + 1}`,
    par: Math.min(3, Math.max(2, Math.round(cols * 0.65))),
    balls: Math.min(6, cols + 1),
    wind: Math.round(windMag * 10) / 10,
    tip: 'Aim into the wind and time the moving shield!',
    blocks
  };
}

export function getDailySnowballStages(dateKey = '2026-12-26') {
  const rng = createSeededRng(hashString(`snowball-daily:${dateKey}`));
  const pool = SNOWBALL_STAGES.map((_, i) => i);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3).map((idx, slot) => ({
    ...SNOWBALL_STAGES[idx],
    name: `Daily ${slot + 1}/3 · ${SNOWBALL_STAGES[idx].name}`
  }));
}

function hydrateBlock(def, idx) {
  const mat = BLOCK_MATERIALS[def.mat] || BLOCK_MATERIALS.ice;
  return {
    id: idx,
    x: def.x,
    y: def.y,
    z: def.z,
    w: def.w,
    h: def.h,
    d: def.d,
    mat: mat.id,
    mass: mat.mass,
    points: mat.points,
    explosive: Boolean(mat.explosive),
    gold: Boolean(mat.gold),
    obstacle: Boolean(mat.obstacle),
    patrol: def.patrol ? { ...def.patrol } : null,
    exploded: false,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    avx: 0,
    avy: 0,
    avz: 0,
    awake: false,
    down: false,
    hitFlash: 0
  };
}

export function createSnowballGame({ mode = 'campaign', dateKey = '' } = {}) {
  const dailyStages = mode === 'daily' ? getDailySnowballStages(dateKey || '2026-12-26') : null;
  const state = {
    mode,
    dateKey: dateKey || '2026-12-26',
    dailyStages,
    stageIndex: 0,
    stageName: '',
    seriesIndex: 0,
    seriesName: '',
    seriesSlot: 0,
    seriesStars: [],
    seriesRetries: 0,
    lastSeriesBonus: 0,
    par: 1,
    wind: 0,
    tip: '',
    snowballsLeft: 3,
    totalBallsAtStart: 3,
    throwsUsedThisStage: 0,
    totalThrows: 0,
    score: 0,
    stageStartScore: 0,
    chainCount: 0,
    chainTimer: 0,
    lastStageStars: 0,
    lastUnusedBonus: 0,
    dailyStars: [],
    blocks: [],
    snowballs: [],
    particles: [],
    shockwaves: [],
    popups: [],
    phase: 'aiming', // 'aiming' | 'stage_clear' | 'stage_fail' | 'series_complete' | 'daily_complete'
    settleTimer: 0,
    clearDelay: 0,
    slowMoTimer: 0,
    elapsedTime: 0,
    aimX: 0,
    aimY: 1.4,
    aimZ: 8.3
  };
  loadStage(state, 0);
  return state;
}

export function startSeries(state, seriesIndex = 0) {
  const safeSeries = Math.max(0, Math.floor(Number(seriesIndex) || 0));
  state.seriesIndex = safeSeries;
  state.score = 0;
  state.seriesStars = [];
  state.seriesRetries = 0;
  state.lastSeriesBonus = 0;
  state.totalThrows = 0;
  return loadStage(state, safeSeries * SERIES_SIZE);
}

export function loadStage(state, stageIdx) {
  let def;
  if (state.mode === 'daily' && Array.isArray(state.dailyStages)) {
    def = state.dailyStages[Math.min(stageIdx, state.dailyStages.length - 1)];
  } else if (stageIdx < SNOWBALL_STAGES.length) {
    def = SNOWBALL_STAGES[stageIdx];
  } else {
    def = buildProceduralStage(stageIdx);
  }
  const info = getSeriesInfo(stageIdx);
  state.stageIndex = stageIdx;
  state.stageName = def.name;
  state.seriesIndex = state.mode === 'daily' ? 0 : info.index;
  state.seriesName = state.mode === 'daily' ? 'Daily Series' : info.name;
  state.seriesSlot = state.mode === 'daily' ? stageIdx : stageIdx % SERIES_SIZE;
  state.par = def.par;
  state.wind = def.wind || 0;
  state.tip = def.tip || '';
  state.snowballsLeft = def.balls;
  state.totalBallsAtStart = def.balls;
  state.throwsUsedThisStage = 0;
  state.stageStartScore = state.score;
  state.chainCount = 0;
  state.chainTimer = 0;
  state.lastStageStars = 0;
  state.lastUnusedBonus = 0;
  state.blocks = def.blocks.map(hydrateBlock);
  state.snowballs = [];
  state.particles = [];
  state.shockwaves = [];
  state.popups = [];
  state.phase = 'aiming';
  state.settleTimer = 0;
  state.clearDelay = 0;
  state.slowMoTimer = 0;
  state.aimX = 0;
  state.aimY = 1.45;
  state.aimZ = 8.4;
  return state;
}

export function computeThrowVelocity(aimX, aimY, aimZ = 8.4, power = 1) {
  const clampedPower = Math.max(0.75, Math.min(1.45, Number(power) || 1));
  const flightTime = DEFAULT_FLIGHT_TIME / clampedPower;
  const dx = aimX - THROW_ORIGIN.x;
  const dy = aimY - THROW_ORIGIN.y;
  const dz = aimZ - THROW_ORIGIN.z;
  return {
    vx: dx / flightTime,
    vy: (dy + 0.5 * GRAVITY * flightTime * flightTime) / flightTime,
    vz: dz / flightTime,
    flightTime
  };
}

export function throwSnowball(state, { aimX, aimY, aimZ = 8.4, power = 1 } = {}) {
  if (state.phase !== 'aiming' || state.snowballsLeft <= 0) return null;
  const targetX = typeof aimX === 'number' ? aimX : state.aimX;
  const targetY = typeof aimY === 'number' ? aimY : state.aimY;
  const targetZ = typeof aimZ === 'number' ? aimZ : state.aimZ;
  const vel = computeThrowVelocity(targetX, targetY, targetZ, power, state.wind);

  state.snowballsLeft -= 1;
  state.throwsUsedThisStage += 1;
  state.totalThrows += 1;
  state.settleTimer = 0;
  state.chainCount = 0;
  state.chainTimer = 0;

  const ball = {
    x: THROW_ORIGIN.x,
    y: THROW_ORIGIN.y,
    z: THROW_ORIGIN.z,
    vx: vel.vx,
    vy: vel.vy,
    vz: vel.vz,
    r: SNOWBALL_R,
    power: Math.max(0.75, Math.min(1.45, Number(power) || 1)),
    hits: 0,
    alive: true,
    trail: []
  };
  state.snowballs.push(ball);
  return ball;
}

function isOnPedestal(b) {
  return (
    Math.abs(b.x) <= PEDESTAL_HALF_X + b.w * 0.25 &&
    b.z >= PEDESTAL_Z_MIN - b.d * 0.25 &&
    b.z <= PEDESTAL_Z_MAX + b.d * 0.25
  );
}

function getSeriesScoreMult(state) {
  return state.mode === 'daily' ? 1.25 : getSeriesInfo(state.stageIndex).multiplier;
}

function isSupported(b, allBlocks) {
  if (b.obstacle) return true;
  const bottom = b.y - b.h * 0.5;
  if (bottom <= 0.08 && isOnPedestal(b)) return true;

  for (let i = 0; i < allBlocks.length; i += 1) {
    const o = allBlocks[i];
    if (o.id === b.id || o.down || o.exploded || o.obstacle) continue;
    const oTop = o.y + o.h * 0.5;
    if (Math.abs(bottom - oTop) > 0.22) continue;
    const overlapX = Math.min(b.x + b.w * 0.48, o.x + o.w * 0.48) - Math.max(b.x - b.w * 0.48, o.x - o.w * 0.48);
    const overlapZ = Math.min(b.z + b.d * 0.48, o.z + o.d * 0.48) - Math.max(b.z - b.d * 0.48, o.z - o.d * 0.48);
    // Support holds only if the lower block isn't badly tilted
    if (overlapX > 0.12 && overlapZ > 0.12 && Math.abs(o.rx) < 0.45 && Math.abs(o.rz) < 0.45) {
      return true;
    }
  }
  return false;
}

function spawnParticles(state, x, y, z, color, count = 10, speed = 6.5) {
  if (state.particles.length > 160) return;
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const up = 1.5 + Math.random() * speed * 0.7;
    const out = (0.35 + Math.random() * 0.65) * speed;
    state.particles.push({
      x,
      y,
      z,
      vx: Math.cos(a) * out,
      vy: up,
      vz: Math.sin(a) * out,
      size: 0.08 + Math.random() * 0.14,
      color,
      life: 0.45 + Math.random() * 0.45,
      maxLife: 0.9
    });
  }
}

function pushPopup(state, x, y, z, text, color = '#19f0ff') {
  state.popups.push({ x, y, z, text, color, life: 1.05, maxLife: 1.05 });
}

function triggerCryoBlast(state, src, events) {
  if (src.exploded) return;
  src.exploded = true;
  src.down = true;
  src.awake = true;

  state.shockwaves.push({
    x: src.x,
    y: src.y,
    z: src.z,
    r: 0.4,
    maxR: CRYO_BLAST_RADIUS * 1.15,
    life: 0.45,
    maxLife: 0.45
  });
  spawnParticles(state, src.x, src.y, src.z, '#19f0ff', 22, 11);
  spawnParticles(state, src.x, src.y, src.z, '#ffffff', 12, 9);
  pushPopup(state, src.x, src.y + 0.9, src.z, 'CRYO BLAST!', '#19f0ff');
  events.push({ type: 'cryoBlast', x: src.x, y: src.y, z: src.z });

  state.chainCount += 1;
  state.chainTimer = 1.6;
  const pts = Math.round(src.points * Math.min(5, Math.max(1, state.chainCount)) * getSeriesScoreMult(state));
  state.score += pts;

  for (let i = 0; i < state.blocks.length; i += 1) {
    const o = state.blocks[i];
    if (o.id === src.id || o.exploded || o.obstacle) continue;
    const dx = o.x - src.x;
    const dy = o.y - src.y + 0.35;
    const dz = o.z - src.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < CRYO_BLAST_RADIUS && dist > 0.001) {
      const falloff = 1 - dist / CRYO_BLAST_RADIUS;
      const force = (11.2 * falloff + 3.2) / Math.sqrt(o.mass);
      o.awake = true;
      o.hitFlash = 0.25;
      o.vx += (dx / dist) * force;
      o.vy += Math.max(3.0, (dy / dist) * force + 2.1);
      o.vz += (dz / dist) * force;
      o.avx += ((dz / dist) * 4.6 + (Math.random() - 0.5) * 2.1) * falloff;
      o.avz -= ((dx / dist) * 4.6 + (Math.random() - 0.5) * 2.1) * falloff;
      if (o.explosive && !o.exploded) {
        triggerCryoBlast(state, o, events);
      }
    }
  }
}

export function stepSnowballWorld(state, rawDt) {
  const dt = Math.min(0.05, Math.max(0.001, rawDt || 0.016));
  const simDt = state.slowMoTimer > 0 ? dt * 0.42 : dt;
  if (state.slowMoTimer > 0) state.slowMoTimer = Math.max(0, state.slowMoTimer - dt);
  state.elapsedTime += dt;

  const events = [];

  if (state.chainTimer > 0) {
    state.chainTimer -= dt;
    if (state.chainTimer <= 0) state.chainCount = 0;
  }

  // Update visual particles, shockwaves, popups even in clear/fail overlays
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    p.vy -= GRAVITY * 0.7 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
  }

  for (let i = state.shockwaves.length - 1; i >= 0; i -= 1) {
    const sw = state.shockwaves[i];
    sw.life -= dt;
    if (sw.life <= 0) {
      state.shockwaves.splice(i, 1);
      continue;
    }
    const t = 1 - sw.life / sw.maxLife;
    sw.r = 0.4 + t * sw.maxR;
  }

  for (let i = state.popups.length - 1; i >= 0; i -= 1) {
    const pop = state.popups[i];
    pop.life -= dt;
    pop.y += 1.35 * dt;
    if (pop.life <= 0) state.popups.splice(i, 1);
  }

  if (
    state.phase === 'stage_clear' ||
    state.phase === 'stage_fail' ||
    state.phase === 'series_complete' ||
    state.phase === 'daily_complete'
  ) {
    return events;
  }

  // 0. Update moving patrol shield obstacles
  for (let i = 0; i < state.blocks.length; i += 1) {
    const b = state.blocks[i];
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
    if (b.obstacle && b.patrol) {
      const mid = (b.patrol.minX + b.patrol.maxX) * 0.5;
      const amp = (b.patrol.maxX - b.patrol.minX) * 0.5;
      b.x = mid + Math.sin(state.elapsedTime * b.patrol.speed + (b.patrol.phase || 0)) * amp;
    }
  }

  // 1. Step active snowballs
  for (let i = state.snowballs.length - 1; i >= 0; i -= 1) {
    const ball = state.snowballs[i];
    if (!ball.alive) {
      state.snowballs.splice(i, 1);
      continue;
    }
    ball.vx += state.wind * WIND_ACCEL_SCALE * simDt;
    ball.vy -= GRAVITY * simDt;
    ball.x += ball.vx * simDt;
    ball.y += ball.vy * simDt;
    ball.z += ball.vz * simDt;

    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
    if (ball.trail.length > 14) ball.trail.shift();

    // Pedestal bounce
    if (ball.y - ball.r < 0 && Math.abs(ball.x) <= PEDESTAL_HALF_X && ball.z >= PEDESTAL_Z_MIN && ball.z <= PEDESTAL_Z_MAX) {
      ball.y = ball.r;
      ball.vy = Math.abs(ball.vy) * 0.28;
      ball.vx *= 0.72;
      ball.vz *= 0.72;
      spawnParticles(state, ball.x, 0.08, ball.z, '#e0f2fe', 5, 3.2);
    }

    // Snowball vs blocks
    for (let j = 0; j < state.blocks.length; j += 1) {
      const b = state.blocks[j];
      if (b.exploded) continue;
      const hx = b.w * 0.5 + ball.r;
      const hy = b.h * 0.5 + ball.r;
      const hz = b.d * 0.5 + ball.r;
      const dx = b.x - ball.x;
      const dy = b.y - ball.y;
      const dz = b.z - ball.z;
      if (Math.abs(dx) <= hx && Math.abs(dy) <= hy && Math.abs(dz) <= hz) {
        const speed = Math.hypot(ball.vx, ball.vy, ball.vz);

        // Moving patrol shields cleanly deflect snowballs
        if (b.obstacle) {
          b.hitFlash = 0.24;
          ball.vx *= 0.45;
          ball.vy = Math.max(ball.vy * 0.4, 1.4);
          ball.vz = -Math.abs(ball.vz) * 0.6;
          ball.alive = false;
          spawnParticles(state, ball.x, ball.y, ball.z, '#ff2e88', 10, 6.2);
          spawnParticles(state, ball.x, ball.y, ball.z, '#ffffff', 6, 4.5);
          pushPopup(state, b.x, b.y + b.h * 0.65, b.z, 'BLOCKED!', '#ff2e88');
          events.push({ type: 'hit', mat: 'patrolShield', blocked: true, speed });
          break;
        }

        ball.hits += 1;
        b.awake = true;
        b.hitFlash = 0.22;

        const impulseScale = (0.78 * ball.power) / b.mass;
        b.vx += ball.vx * impulseScale;
        b.vy += Math.max(1.2, ball.vy * impulseScale * 0.35 + 1.0);
        b.vz += ball.vz * impulseScale * 0.94;

        // Apply realistic torque based on impact offset from center
        const offX = ball.x - b.x;
        const offY = ball.y - b.y;
        b.avx += (offY / Math.max(0.4, b.h)) * 5.6 * impulseScale;
        b.avz -= (offX / Math.max(0.4, b.w)) * 5.4 * impulseScale;
        b.avy += (offX * ball.vz * 0.2) / b.mass;

        // Snowball slows slightly and deflects so it can pierce light ice
        const drag = b.mat === 'chrome' ? 0.16 : b.mat === 'ice' ? 0.52 : b.mat === 'neonWood' ? 0.36 : 0.4;
        ball.vx *= drag;
        ball.vy = Math.max(ball.vy * drag, 0.8);
        ball.vz *= drag;
        if (b.mat === 'chrome') {
          ball.vz = -Math.abs(ball.vz) * 0.62;
          ball.alive = false;
        }

        const matInfo = BLOCK_MATERIALS[b.mat] || BLOCK_MATERIALS.ice;
        spawnParticles(state, ball.x, ball.y, ball.z, matInfo.top, 9, 5.5);
        events.push({ type: 'hit', mat: b.mat, speed });

        if (b.explosive && !b.exploded) {
          triggerCryoBlast(state, b, events);
        }

        if (!ball.alive || speed < 4 || ball.hits >= 2) {
          ball.alive = false;
          spawnParticles(state, ball.x, ball.y, ball.z, '#ffffff', 8, 4.5);
          break;
        }
      }
    }

    if (ball.z > 20 || ball.y < -6 || Math.abs(ball.x) > 14) {
      ball.alive = false;
    }
  }

  // 2. Wake unsupported blocks
  for (let i = 0; i < state.blocks.length; i += 1) {
    const b = state.blocks[i];
    if (b.exploded || b.awake || b.obstacle) continue;
    if (!isSupported(b, state.blocks)) {
      b.awake = true;
    }
  }

  // 3. Step awake blocks
  let anyBlockMoving = false;
  for (let i = 0; i < state.blocks.length; i += 1) {
    const b = state.blocks[i];
    if (b.exploded || b.obstacle || !b.awake) continue;

    b.vy -= GRAVITY * simDt;
    b.x += b.vx * simDt;
    b.y += b.vy * simDt;
    b.z += b.vz * simDt;
    b.rx += b.avx * simDt;
    b.ry += b.avy * simDt;
    b.rz += b.avz * simDt;

    // Air damping
    b.vx *= 0.992;
    b.vz *= 0.992;

    const halfH = b.h * 0.5;
    const onLedge = isOnPedestal(b);

    // Pedestal floor collision
    if (onLedge && b.y - halfH < 0 && b.y > -0.65) {
      b.y = halfH;
      if (b.vy < -1.5) {
        b.vy = -b.vy * 0.2;
      } else {
        b.vy = 0;
      }
      b.vx *= 0.84;
      b.vz *= 0.84;
      b.avx *= 0.86;
      b.avy *= 0.86;
      b.avz *= 0.86;

      // Geometry-based tipping stability
      const tipThreshold = Math.min(0.54, Math.max(0.28, Math.atan2(Math.min(b.w, b.d), b.h) * 0.62));
      if (Math.abs(b.rx) > tipThreshold && Math.abs(b.rx) < 1.48) {
        b.avx += Math.sign(b.rx) * 5.4 * simDt;
      } else if (Math.abs(b.rx) < tipThreshold * 0.85 && Math.abs(b.avx) < 1.2) {
        b.rx *= 0.93;
      }
      if (Math.abs(b.rz) > tipThreshold && Math.abs(b.rz) < 1.48) {
        b.avz += Math.sign(b.rz) * 5.4 * simDt;
      } else if (Math.abs(b.rz) < tipThreshold * 0.85 && Math.abs(b.avz) < 1.2) {
        b.rz *= 0.93;
      }
    }

    const motion = Math.hypot(b.vx, b.vy, b.vz) + Math.hypot(b.avx, b.avy, b.avz) * 0.25;
    if (motion > 0.35 && b.y > -5) anyBlockMoving = true;
  }

  // 4. Block-to-block momentum transfer (domino chains & collapsing towers)
  for (let i = 0; i < state.blocks.length; i += 1) {
    const a = state.blocks[i];
    if (a.exploded || a.obstacle) continue;
    for (let j = i + 1; j < state.blocks.length; j += 1) {
      const b = state.blocks[j];
      if (b.exploded || b.obstacle) continue;
      if (!a.awake && !b.awake) continue;

      const ox = (a.w + b.w) * 0.5 - Math.abs(a.x - b.x);
      const oy = (a.h + b.h) * 0.5 - Math.abs(a.y - b.y);
      const oz = (a.d + b.d) * 0.5 - Math.abs(a.z - b.z);
      if (ox > 0.02 && oy > 0.02 && oz > 0.02) {
        // Ignore calm vertical stacking rest
        const isVerticalStack = oy < ox && oy < oz && Math.abs(a.vx - b.vx) < 0.7 && Math.abs(a.vz - b.vz) < 0.7 && Math.abs(a.vy - b.vy) < 1.2;
        if (isVerticalStack) continue;

        a.awake = true;
        b.awake = true;
        const speedA = Math.hypot(a.vx, a.vy, a.vz) + Math.hypot(a.avx, a.avz) * 0.6;
        const speedB = Math.hypot(b.vx, b.vy, b.vz) + Math.hypot(b.avx, b.avz) * 0.6;

        // Positional nudge along smallest overlap axis
        if (ox <= oz && ox <= oy) {
          const dir = a.x < b.x ? -1 : 1;
          a.x += dir * ox * 0.35;
          b.x -= dir * ox * 0.35;
          if (speedA > speedB + 0.3) {
            b.vx += (a.vx || -dir * 2.5) * 0.72 * (a.mass / b.mass);
            b.avz += dir * 3.8;
            a.vx *= 0.65;
          } else if (speedB > speedA + 0.3) {
            a.vx += (b.vx || dir * 2.5) * 0.72 * (b.mass / a.mass);
            a.avz -= dir * 3.8;
            b.vx *= 0.65;
          }
        } else if (oz <= ox && oz <= oy) {
          const dir = a.z < b.z ? -1 : 1;
          a.z += dir * oz * 0.35;
          b.z -= dir * oz * 0.35;
          if (speedA > speedB + 0.3) {
            b.vz += (a.vz || -dir * 2.6) * 0.78 * (a.mass / b.mass);
            b.avx += -dir * 4.4;
            a.vz *= 0.68;
          } else if (speedB > speedA + 0.3) {
            a.vz += (b.vz || dir * 2.6) * 0.78 * (b.mass / a.mass);
            a.avx -= -dir * 4.4;
            b.vz *= 0.68;
          }
        } else {
          const dir = a.y < b.y ? -1 : 1;
          a.y += dir * oy * 0.25;
          b.y -= dir * oy * 0.25;
        }

        if (a.explosive && !a.exploded && speedB > 3.2) triggerCryoBlast(state, a, events);
        if (b.explosive && !b.exploded && speedA > 3.2) triggerCryoBlast(state, b, events);
      }
    }
  }

  // 5. Check knockdowns (skip non-target patrol shields)
  let remaining = 0;
  const seriesMult = getSeriesScoreMult(state);
  for (let i = 0; i < state.blocks.length; i += 1) {
    const b = state.blocks[i];
    if (b.obstacle) continue;
    if (!b.down) {
      const tipped = (Math.abs(b.rx) > 1.02 || Math.abs(b.rz) > 1.02) && b.y <= b.h * 0.75 + 0.4;
      const fallenOff = b.y < -0.35 || (!isOnPedestal(b) && b.y < 0.25);
      if (tipped || fallenOff) {
        b.down = true;
        state.chainCount += 1;
        state.chainTimer = 1.6;
        const mult = Math.min(5, state.chainCount);
        const pts = Math.round(b.points * mult * seriesMult);
        state.score += pts;
        const matInfo = BLOCK_MATERIALS[b.mat] || BLOCK_MATERIALS.ice;
        spawnParticles(state, b.x, Math.max(0.2, b.y), b.z, matInfo.edge, 8, 5.2);
        pushPopup(
          state,
          b.x,
          Math.max(0.8, b.y + 0.8),
          b.z,
          state.chainCount >= 3 ? `+${pts} x${mult}!` : `+${pts}`,
          b.gold ? '#ffb800' : state.chainCount >= 3 ? '#ff2e88' : '#39ff88'
        );
        events.push({ type: 'knock', mat: b.mat, pts, chain: state.chainCount, gold: b.gold });
      }
    }
    if (!b.down) remaining += 1;
  }

  // 6. Stage clear / fail resolution
  if (remaining === 0) {
    if (state.clearDelay === 0) {
      state.slowMoTimer = 0.45;
      events.push({ type: 'finalSlowMo' });
    }
    state.clearDelay += dt;
    if (state.clearDelay >= 0.78) {
      const stars = state.throwsUsedThisStage <= state.par ? 3 : state.throwsUsedThisStage <= state.par + 1 ? 2 : 1;
      const unusedBonus = state.snowballsLeft * 500;
      state.lastStageStars = stars;
      state.lastUnusedBonus = unusedBonus;
      state.score += unusedBonus;
      state.seriesStars[state.seriesSlot] = stars;
      if (state.mode === 'daily') {
        state.dailyStars[state.stageIndex] = stars;
      }
      const isSeriesEnd =
        state.mode === 'daily'
          ? state.stageIndex >= state.dailyStages.length - 1
          : state.seriesSlot >= SERIES_SIZE - 1;
      if (isSeriesEnd) {
        const totalSeriesStars = state.seriesStars.reduce((a, b) => a + (b || 0), 0);
        const seriesBonus =
          state.mode === 'daily'
            ? 500 + (totalSeriesStars >= 9 ? 1000 : 0)
            : 750 + state.seriesIndex * 250 + (state.seriesRetries === 0 ? 500 : 0) + (totalSeriesStars >= 9 ? 1000 : 0);
        state.lastSeriesBonus = seriesBonus;
        state.score += seriesBonus;
        state.phase = state.mode === 'daily' ? 'daily_complete' : 'series_complete';
      } else {
        state.lastSeriesBonus = 0;
        state.phase = 'stage_clear';
      }
      events.push({
        type: 'stageClear',
        stars,
        unusedBonus,
        seriesBonus: isSeriesEnd ? state.lastSeriesBonus : 0,
        isSeriesEnd,
        score: state.score,
        throws: state.throwsUsedThisStage
      });
    }
  } else if (state.snowballsLeft === 0 && state.snowballs.length === 0) {
    if (!anyBlockMoving) state.settleTimer += dt;
    else state.settleTimer = 0;
    if (state.settleTimer >= 1.1) {
      state.seriesStars[state.seriesSlot] = 0;
      if (state.mode === 'daily') {
        state.dailyStars[state.stageIndex] = 0;
      }
      state.phase = 'stage_fail';
      events.push({ type: 'stageFail', remaining });
    }
  }

  return events;
}

export function buildSnowballShareText(state) {
  if (state.mode === 'daily') {
    const grid = (state.dailyStars || []).map((s) => (s >= 3 ? '🟩' : s === 2 ? '🟨' : s === 1 ? '🟦' : '⬜')).join('');
    const totalStars = (state.dailyStars || []).reduce((a, b) => a + b, 0);
    return `❄️ Snowball Knockdown 3D Daily (${state.dateKey})\n${grid} ${totalStars}/9★ · ${state.score.toLocaleString()} pts\nhttps://www.thememes.net/games/snowball-knockdown?ref=daily`;
  }
  const sStars = state.seriesStars || [];
  const grid = [0, 1, 2]
    .map((i) => {
      const s = Number(sStars[i]) || 0;
      return s >= 3 ? '🟩' : s === 2 ? '🟨' : s === 1 ? '🟦' : '⬜';
    })
    .join('');
  const totalStars = sStars.reduce((a, b) => a + (Number(b) || 0), 0);
  const seriesNum = (state.seriesIndex || 0) + 1;
  return `❄️ Snowball Knockdown 3D — Series ${seriesNum} (${state.seriesName})\n${grid} ${totalStars}/9★ · ${state.score.toLocaleString()} pts\nhttps://www.thememes.net/games/snowball-knockdown?ref=score`;
}
