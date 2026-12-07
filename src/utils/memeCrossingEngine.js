// Meme Crossing: pure lane-hopper engine (no DOM). Deterministic with a seed:
// the same seed always builds the same course, so the Daily Run is identical
// for every player on a UTC day. The hopper is Hopbot, an original neon
// house robot. Rows count upward from the start strip (row 0).

import { createSeededRng } from './dailySeed';

export const CROSSING_GAME_ID = 'crossing';
export const CROSSING_SHARE_PATH = '/games/meme-crossing';
export const CROSSING_BEST_SCORE_KEY = 'tm_crossing_best_v1';

export const CROSSING_COLS = 9;
export const CROSSING_VIEW_ROWS = 14;
export const CROSSING_CELL = 40;
export const CROSSING_WIDTH = CROSSING_COLS * CROSSING_CELL; // 360
export const CROSSING_HEIGHT = CROSSING_VIEW_ROWS * CROSSING_CELL; // 560

export const CHECKPOINT_EVERY = 10;
export const CHECKPOINT_BONUS = 50;
export const POINTS_PER_LANE = 10;

// Obstacles loop over a strip wider than the screen so they enter/leave off-screen.
export const WRAP_START = -3;
export const WRAP_LEN = CROSSING_COLS + 6;

export const HOP_COOLDOWN = 0.1;
export const WIPE_START = -2;
export const WIPE_BASE_SPEED = 0.2; // rows per second
export const WIPE_MAX_SPEED = 0.75;
export const WIPE_MAX_LAG = 6; // the wipe never trails the best row by more than this

const SECTOR_ROWS = CHECKPOINT_EVERY - 1;
const DIRS = {
  UP: { dx: 0, dy: 1 },
  DOWN: { dx: 0, dy: -1 },
  LEFT: { dx: -1, dy: 0 },
  RIGHT: { dx: 1, dy: 0 }
};

const round2 = (n) => Math.round(n * 100) / 100;
const mod = (n, m) => ((n % m) + m) % m;

/** Builds a lane descriptor. Exported so tests (and future lane types) can hand-craft lanes. */
export function makeLane(type, { dir = 1, speed = 0, obstacles = [] } = {}) {
  return { type, dir: dir >= 0 ? 1 : -1, speed, obstacles };
}

function genRoad(rng, dir, speedMul, sector) {
  const r = rng();
  const kind = r < 0.5 ? 'car' : r < 0.78 ? 'van' : 'bike';
  const w = kind === 'van' ? 2 : 1;
  const base = kind === 'bike' ? 2.4 : kind === 'van' ? 1.1 : 1.6;
  const speed = round2((base + rng() * 0.7) * speedMul);
  const minGap = Math.max(2.2, 3.4 - sector * 0.15);
  const maxGap = minGap + 3;
  const obstacles = [];
  let cursor = round2(rng() * 2);
  while (cursor + w <= WRAP_LEN - minGap) {
    obstacles.push({ x0: cursor, w, kind });
    cursor = round2(cursor + w + minGap + rng() * (maxGap - minGap));
  }
  return makeLane('road', { dir, speed, obstacles });
}

function genRiver(rng, dir, speedMul) {
  const pads = rng() < 0.3;
  const speed = round2(Math.min(2.2, (0.7 + rng() * 0.8) * speedMul));
  const obstacles = [];
  let cursor = round2(rng() * 1.5);
  const gapMin = pads ? 0.9 : 1.1;
  const gapMax = pads ? 1.8 : 2.3;
  for (;;) {
    const w = pads ? 1 : 2 + Math.floor(rng() * 2);
    if (cursor + w > WRAP_LEN - gapMin) break;
    obstacles.push({ x0: cursor, w, kind: pads ? 'pad' : 'log' });
    cursor = round2(cursor + w + gapMin + rng() * (gapMax - gapMin));
  }
  return makeLane('river', { dir, speed, obstacles });
}

/** Rows 10k+1 … 10k+9 for sector k. Pure function of (seed, k). */
export function buildSector(seed, k) {
  const rng = createSeededRng(`crossing:${seed >>> 0}:${k}`);
  const speedMul = Math.min(1.9, 1 + k * 0.08);
  const rows = [];
  let dir = rng() < 0.5 ? 1 : -1;
  let firstGroup = true;
  while (rows.length < SECTOR_ROWS) {
    const prev = rows[rows.length - 1];
    if (prev && prev.type !== 'safe' && rng() < 0.28) {
      rows.push(makeLane('safe'));
      continue;
    }
    // Sector 0 always opens on road: the first car whooshes past on hop two.
    const river = firstGroup && k === 0 ? false : rng() < Math.min(0.5, 0.3 + k * 0.04);
    const maxLen = k === 0 ? 3 : 4;
    const len = Math.min(SECTOR_ROWS - rows.length, 1 + Math.floor(rng() * maxLen));
    for (let i = 0; i < len; i += 1) {
      rows.push(river ? genRiver(rng, dir, speedMul) : genRoad(rng, dir, speedMul, k));
      dir = -dir;
    }
    firstGroup = false;
  }
  return rows;
}

/** Lane at row y for a seed (uncached). Row 0 = start strip, every 10th row = checkpoint. */
export function laneAt(seed, y) {
  if (y <= 0) return makeLane('safe');
  if (y % CHECKPOINT_EVERY === 0) return makeLane('checkpoint');
  const k = Math.floor(y / CHECKPOINT_EVERY);
  return buildSector(seed, k)[(y % CHECKPOINT_EVERY) - 1];
}

/** Cached lane lookup for a running state. Tests may pre-fill state.lanes to hand-craft rows. */
export function getLane(state, y) {
  const cached = state.lanes.get(y);
  if (cached) return cached;
  if (y <= 0) {
    const lane = makeLane('safe');
    state.lanes.set(y, lane);
    return lane;
  }
  if (y % CHECKPOINT_EVERY === 0) {
    const lane = makeLane('checkpoint');
    state.lanes.set(y, lane);
    return lane;
  }
  const k = Math.floor(y / CHECKPOINT_EVERY);
  const sector = buildSector(state.seed, k);
  for (let i = 0; i < sector.length; i += 1) {
    const row = k * CHECKPOINT_EVERY + i + 1;
    if (!state.lanes.has(row)) state.lanes.set(row, sector[i]);
  }
  return state.lanes.get(y);
}

/** Left edge (in cells) of an obstacle at time t. */
export function obstacleX(lane, obstacle, t) {
  return WRAP_START + mod(obstacle.x0 + lane.dir * lane.speed * t, WRAP_LEN);
}

/** All obstacles of a lane at time t as { x, w, kind }. */
export function obstaclesAt(lane, t) {
  const out = [];
  for (let i = 0; i < lane.obstacles.length; i += 1) {
    const o = lane.obstacles[i];
    out.push({ x: obstacleX(lane, o, t), w: o.w, kind: o.kind });
  }
  return out;
}

export function isHitOnRoad(lane, px, t) {
  const left = px + 0.18;
  const right = px + 0.82;
  for (let i = 0; i < lane.obstacles.length; i += 1) {
    const o = lane.obstacles[i];
    const x = obstacleX(lane, o, t);
    if (right > x + 0.06 && left < x + o.w - 0.06) return true;
  }
  return false;
}

export function platformUnder(lane, px, t) {
  const cx = px + 0.5;
  for (let i = 0; i < lane.obstacles.length; i += 1) {
    const o = lane.obstacles[i];
    const x = obstacleX(lane, o, t);
    if (cx >= x - 0.05 && cx <= x + o.w + 0.05) return o;
  }
  return null;
}

export function createCrossingRun({ seed = 1, mode = 'endless', status = 'playing', bestScore = 0 } = {}) {
  return {
    seed: seed >>> 0,
    mode,
    status,
    time: 0,
    lanes: new Map(),
    player: { x: Math.floor(CROSSING_COLS / 2), y: 0, facing: 'UP', hopT: 1, cooldown: 0 },
    queued: null,
    maxRow: 0,
    checkpoints: 0,
    score: 0,
    bestScore,
    wipeY: WIPE_START,
    death: null,
    hops: 0
  };
}

/** Queues a hop (UP/DOWN/LEFT/RIGHT). One buffered input; returns true if accepted. */
export function queueHop(state, dir) {
  if (!state || state.status !== 'playing' || !DIRS[dir]) return false;
  state.queued = dir;
  return true;
}

export function crossingScore(state) {
  return state.maxRow * POINTS_PER_LANE + state.checkpoints * CHECKPOINT_BONUS;
}

export function wipeSpeed(maxRow) {
  return Math.min(WIPE_MAX_SPEED, WIPE_BASE_SPEED + maxRow * 0.012);
}

function die(state, cause, events) {
  state.status = 'over';
  state.death = { cause, x: state.player.x, y: state.player.y };
  if (state.score > state.bestScore) state.bestScore = state.score;
  events.push({ type: 'death', cause });
}

function tryHop(state, dir, events) {
  const p = state.player;
  const d = DIRS[dir];
  const ny = p.y + d.dy;
  if (ny < 0) return false;
  let nx = p.x + d.dx;
  if (nx < -0.4 || nx > CROSSING_COLS - 0.6) return false;
  const lane = getLane(state, ny);
  if (lane.type !== 'river') nx = Math.min(CROSSING_COLS - 1, Math.max(0, Math.round(nx)));
  p.x = nx;
  p.y = ny;
  p.facing = dir;
  p.hopT = 0;
  p.cooldown = HOP_COOLDOWN;
  state.hops += 1;
  events.push({ type: 'hop', dir });
  if (ny > state.maxRow) {
    state.maxRow = ny;
    events.push({ type: 'advance', row: ny });
    if (ny % CHECKPOINT_EVERY === 0) {
      state.checkpoints += 1;
      events.push({ type: 'checkpoint', row: ny, count: state.checkpoints });
    }
    state.score = crossingScore(state);
    if (state.score > state.bestScore) state.bestScore = state.score;
  }
  return true;
}

/**
 * Advances the run by dt seconds. Returns { events }.
 * Event types: hop, advance, checkpoint, death {cause: 'hit' | 'drown' | 'wipe'}.
 */
export function stepCrossing(state, dt) {
  const events = [];
  if (!state) return { events };
  if (state.status === 'title') {
    state.time += dt; // attract mode: traffic keeps moving
    return { events };
  }
  if (state.status !== 'playing') return { events };

  state.time += dt;
  const p = state.player;
  p.hopT = Math.min(1, p.hopT + dt / HOP_COOLDOWN);
  p.cooldown = Math.max(0, p.cooldown - dt);

  if (state.queued && p.cooldown <= 0) {
    const dir = state.queued;
    state.queued = null;
    tryHop(state, dir, events);
  }

  const lane = getLane(state, p.y);
  if (lane.type === 'road') {
    if (isHitOnRoad(lane, p.x, state.time)) {
      die(state, 'hit', events);
      return { events };
    }
  } else if (lane.type === 'river') {
    const plat = platformUnder(lane, p.x, state.time);
    if (!plat) {
      die(state, 'drown', events);
      return { events };
    }
    p.x += lane.dir * lane.speed * dt;
    if (p.x < -0.45 || p.x > CROSSING_COLS - 0.55) {
      die(state, 'drown', events);
      return { events };
    }
  }

  state.wipeY = Math.max(state.wipeY + wipeSpeed(state.maxRow) * dt, state.maxRow - WIPE_MAX_LAG);
  if (state.wipeY >= p.y + 0.5) die(state, 'wipe', events);

  return { events };
}

const DEATH_ICON = { hit: '💥', drown: '🌊', wipe: '⏱️' };

/**
 * Spoiler-free share line (no URL; callers add the canonical link via shareText helpers).
 * Daily: "🤖 Meme Crossing #12 — 14 lanes ⬆️💥"
 */
export function buildCrossingShareText({ mode = 'endless', runNumber = 1, lanes = 0, checkpoints = 0, cause = 'hit', score = 0 } = {}) {
  const arrows = '⬆️'.repeat(Math.max(0, Math.min(10, checkpoints)));
  const icon = DEATH_ICON[cause] || DEATH_ICON.hit;
  const laneWord = lanes === 1 ? 'lane' : 'lanes';
  if (mode === 'daily') {
    return `🤖 Meme Crossing #${runNumber} — ${lanes} ${laneWord} ${arrows}${icon}`;
  }
  return `🤖 Meme Crossing — ${lanes} ${laneWord} ${arrows}${icon} ${score} pts. Beat my score:`;
}
