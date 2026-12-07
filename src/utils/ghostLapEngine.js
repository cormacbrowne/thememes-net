// Ghost Lap: pure engine (no DOM). Deterministic with a seed and a fixed tick:
// the same seed always builds the same neon loop, so the Daily Run is identical
// for every player on a UTC day.
//
// The loop: drive a wedge hover-racer around a closed track. Crossing the start
// gate banks a lap, flips you round (every lap runs the other way) and spawns a
// ghost: the lap you just drove, replayed tick-for-tick on a loop. Touch an armed
// ghost and the run ends. Ghosts are stored as one pose (x, y, angle) per fixed
// tick in a Float32Array, so replay is an O(1) lookup per ghost per tick.

import { mulberry32 } from './dailySeed';

export const GHOSTLAP_GAME_ID = 'ghostlap';
export const GHOSTLAP_SHARE_PATH = '/games/ghost-lap';
export const GHOSTLAP_BEST_SCORE_KEY = 'tm_ghostlap_best_v1';

export const GHOSTLAP_WIDTH = 360;
export const GHOSTLAP_HEIGHT = 560;
export const GHOSTLAP_TICK = 1 / 60;

export const TRACK_SAMPLES = 240;
export const TRACK_HALF_WIDTH = 30;
const TRACK_MARGIN = TRACK_HALF_WIDTH + 10;
const MIN_CURVE_RADIUS = 44;
const MIN_CLEARANCE = TRACK_HALF_WIDTH * 2 + 14;

export const CAR_RADIUS = 7;
export const COLLIDE_DIST = 13; // a touch forgiving: two radii minus 1px
export const ARM_DIST = 19; // a fresh ghost arms once it has separated from you
export const NEAR_DIST = 25;
const NEAR_EXIT = NEAR_DIST + 8;
export const CHIP_RADIUS = 7;

export const BASE_SPEED = 70; // px per second
export const SPEED_STEP = 0.05; // +5% per lap
export const SPEED_CAP = 1.9;
export const TURN_RATE = 3.2; // rad per second at base speed
const SCRAPE_TICKS = 30;
export const FLIP_SHIELD_TICKS = 72; // 1.2 s of phase-through after each gate flip
const SCRAPE_SLOW = 0.65;
export const LAP_TIMEOUT_TICKS = 45 * 60;

export const POINTS_PER_LAP = 100;
export const POINTS_PER_NEAR_MISS = 5;
export const POINTS_PER_CHIP = 20;

const TAU = Math.PI * 2;
const wrapAngle = (a) => {
  let r = (a + Math.PI) % TAU;
  if (r < 0) r += TAU;
  return r - Math.PI;
};
const modM = (n, m) => ((n % m) + m) % m;

function buildCandidate(rng, ampScale) {
  const harmonics = [];
  for (let k = 2; k <= 5; k += 1) {
    const maxAmp = k === 2 ? 0.24 : k === 3 ? 0.17 : k === 4 ? 0.1 : 0.05;
    harmonics.push({ k, amp: rng() * maxAmp * ampScale, phase: rng() * TAU });
  }
  // Dense polyline in polar form (always a simple, star-shaped loop)
  const dense = 960;
  const raw = new Float64Array(dense * 2);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < dense; i += 1) {
    const th = Math.PI / 2 + (TAU * i) / dense;
    let r = 1;
    for (const h of harmonics) r += h.amp * Math.cos(h.k * th + h.phase);
    const x = r * Math.cos(th);
    const y = r * Math.sin(th);
    raw[i * 2] = x;
    raw[i * 2 + 1] = y;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const sx = (GHOSTLAP_WIDTH - TRACK_MARGIN * 2) / (maxX - minX);
  const sy = (GHOSTLAP_HEIGHT - TRACK_MARGIN * 2) / (maxY - minY);
  const lens = new Float64Array(dense + 1);
  for (let i = 0; i < dense; i += 1) {
    raw[i * 2] = TRACK_MARGIN + (raw[i * 2] - minX) * sx;
    raw[i * 2 + 1] = TRACK_MARGIN + (raw[i * 2 + 1] - minY) * sy;
  }
  for (let i = 0; i < dense; i += 1) {
    const j = (i + 1) % dense;
    lens[i + 1] = lens[i] + Math.hypot(raw[j * 2] - raw[i * 2], raw[j * 2 + 1] - raw[i * 2 + 1]);
  }
  const total = lens[dense];
  // Resample to equal arc-length spacing
  const M = TRACK_SAMPLES;
  const pts = new Float64Array(M * 2);
  let seg = 0;
  for (let s = 0; s < M; s += 1) {
    const target = (total * s) / M;
    while (lens[seg + 1] < target) seg += 1;
    const t = (target - lens[seg]) / Math.max(1e-9, lens[seg + 1] - lens[seg]);
    const j = (seg + 1) % dense;
    pts[s * 2] = raw[seg * 2] + (raw[j * 2] - raw[seg * 2]) * t;
    pts[s * 2 + 1] = raw[seg * 2 + 1] + (raw[j * 2 + 1] - raw[seg * 2 + 1]) * t;
  }
  return { pts, length: total };
}

function isValidTrack(pts) {
  const M = TRACK_SAMPLES;
  for (let i = 0; i < M; i += 1) {
    const a = modM(i - 2, M);
    const c = (i + 2) % M;
    const ax = pts[a * 2];
    const ay = pts[a * 2 + 1];
    const bx = pts[i * 2];
    const by = pts[i * 2 + 1];
    const cx = pts[c * 2];
    const cy = pts[c * 2 + 1];
    const ab = Math.hypot(bx - ax, by - ay);
    const bc = Math.hypot(cx - bx, cy - by);
    const ca = Math.hypot(ax - cx, ay - cy);
    const area2 = Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
    if (area2 > 1e-9 && (ab * bc * ca) / (2 * area2) < MIN_CURVE_RADIUS) return false;
  }
  const minGap = 30;
  for (let i = 0; i < M; i += 2) {
    for (let j = i + minGap; j < M; j += 2) {
      if (M - (j - i) < minGap) continue;
      const d = Math.hypot(pts[i * 2] - pts[j * 2], pts[i * 2 + 1] - pts[j * 2 + 1]);
      if (d < MIN_CLEARANCE) return false;
    }
  }
  return true;
}

/** Builds the seeded closed track: equally spaced centreline samples + tangents. Pure. */
export function generateTrack(seed) {
  const rng = mulberry32((Number(seed) >>> 0) ^ 0x6a09e667);
  let cand = null;
  for (let attempt = 0; attempt < 14; attempt += 1) {
    const c = buildCandidate(rng, Math.pow(0.82, attempt));
    if (isValidTrack(c.pts)) {
      cand = c;
      break;
    }
  }
  if (!cand) cand = buildCandidate(() => 0, 0); // plain oval: always valid
  const M = TRACK_SAMPLES;
  const ang = new Float64Array(M);
  for (let i = 0; i < M; i += 1) {
    const a = modM(i - 1, M);
    const b = (i + 1) % M;
    ang[i] = Math.atan2(cand.pts[b * 2 + 1] - cand.pts[a * 2 + 1], cand.pts[b * 2] - cand.pts[a * 2]);
  }
  return { seed: Number(seed) >>> 0, M, pts: cand.pts, ang, length: cand.length, halfWidth: TRACK_HALF_WIDTH };
}

/** Seeded chip spot for a lap: the far half of the loop, somewhere across the width. */
export function chipFor(track, lap) {
  const rng = mulberry32((track.seed ^ Math.imul(lap + 1, 0x9e3779b1)) >>> 0);
  const M = track.M;
  const idx = Math.floor(M * (0.25 + rng() * 0.5)) % M;
  const off = (rng() * 2 - 1) * (track.halfWidth - 10);
  const a = track.ang[idx];
  return {
    x: track.pts[idx * 2] - Math.sin(a) * off,
    y: track.pts[idx * 2 + 1] + Math.cos(a) * off,
    taken: false
  };
}

export function createGhostLapRun({ seed = 1, mode = 'endless', status = 'playing', track } = {}) {
  const tr = track && track.seed === Number(seed) >>> 0 ? track : generateTrack(seed);
  const a0 = tr.ang[0];
  const cap = 2048;
  return {
    seed: tr.seed,
    mode,
    status,
    track: tr,
    tick: 0,
    lapStartTick: 0,
    dir: 1,
    laps: 0,
    prog: 0,
    lapStartProg: 0,
    wrongWay: false,
    shield: 0,
    player: { x: tr.pts[0], y: tr.pts[1], a: a0, px: tr.pts[0], py: tr.pts[1], idx: 0, slow: 0, scrapeCd: 0 },
    rec: new Float32Array(cap * 3),
    recLen: 0,
    ghosts: [],
    chip: chipFor(tr, 0),
    nearMisses: 0,
    chips: 0,
    score: 0,
    bestLapTicks: 0,
    death: null
  };
}

export function speedMulFor(laps) {
  return Math.min(SPEED_CAP, 1 + SPEED_STEP * laps);
}

/** Adds a ghost from a pose buffer (x, y, a per tick). Replays from tick `start`. */
export function addGhost(state, data, len, { start = state.tick + 1, armed = false, lap = state.ghosts.length + 1 } = {}) {
  const g = { data, len: Math.max(1, len), start, armed, near: false, lap, dir: 1 };
  state.ghosts.push(g);
  return g;
}

/** Replay index of a ghost at a tick (defaults to the current tick). */
export function ghostIndex(state, g, tick = state.tick) {
  return modM(tick - g.start, g.len);
}

/** Ghost pose at a tick: { x, y, a }. Pass `out` to avoid allocation in hot loops. */
export function ghostPose(state, g, tick = state.tick, out = { x: 0, y: 0, a: 0 }) {
  const i = ghostIndex(state, g, tick) * 3;
  out.x = g.data[i];
  out.y = g.data[i + 1];
  out.a = g.data[i + 2];
  return out;
}

function nearestIndex(track, x, y, from, radius) {
  const M = track.M;
  let best = from;
  let bestD = Infinity;
  for (let k = -radius; k <= radius; k += 1) {
    const i = modM(from + k, M);
    const dx = x - track.pts[i * 2];
    const dy = y - track.pts[i * 2 + 1];
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function pushRecord(state) {
  const p = state.player;
  if ((state.recLen + 1) * 3 > state.rec.length) {
    const next = new Float32Array(state.rec.length * 2);
    next.set(state.rec);
    state.rec = next;
  }
  const o = state.recLen * 3;
  state.rec[o] = p.x;
  state.rec[o + 1] = p.y;
  state.rec[o + 2] = p.a;
  state.recLen += 1;
}

function die(state, cause, events, extra = {}) {
  state.status = 'over';
  state.death = { cause, x: state.player.x, y: state.player.y, ...extra };
  events.push({ type: 'death', cause, ...extra });
}

const scratchPose = { x: 0, y: 0, a: 0 };

/**
 * Advances the run by exactly one fixed tick. `steer` in [-1, 1]: negative turns
 * the car to its left, positive to its right. Returns { events }.
 */
export function stepGhostLap(state, steer = 0) {
  const events = [];
  if (state.status !== 'playing') return { events };
  const tr = state.track;
  const p = state.player;
  const dt = GHOSTLAP_TICK;
  state.tick += 1;

  const s = Math.max(-1, Math.min(1, Number(steer) || 0));
  const mul = speedMulFor(state.laps);
  const speed = BASE_SPEED * mul * (p.slow > 0 ? SCRAPE_SLOW : 1);
  if (p.slow > 0) p.slow -= 1;
  if (p.scrapeCd > 0) p.scrapeCd -= 1;
  p.a = wrapAngle(p.a + s * TURN_RATE * Math.sqrt(mul) * dt);
  p.px = p.x;
  p.py = p.y;
  p.x += Math.cos(p.a) * speed * dt;
  p.y += Math.sin(p.a) * speed * dt;

  // Track progress + walls
  const prevIdx = p.idx;
  p.idx = nearestIndex(tr, p.x, p.y, p.idx, 8);
  let delta = p.idx - prevIdx;
  if (delta > tr.M / 2) delta -= tr.M;
  if (delta < -tr.M / 2) delta += tr.M;
  state.prog += delta;

  const ta = tr.ang[p.idx];
  const nx = -Math.sin(ta);
  const ny = Math.cos(ta);
  const lat = (p.x - tr.pts[p.idx * 2]) * nx + (p.y - tr.pts[p.idx * 2 + 1]) * ny;
  const limit = tr.halfWidth - CAR_RADIUS;
  if (Math.abs(lat) > limit) {
    const side = Math.sign(lat);
    const excess = Math.abs(lat) - limit;
    p.x -= nx * side * excess;
    p.y -= ny * side * excess;
    // slide along the wall: drop the outward part of the heading
    let vx = Math.cos(p.a);
    let vy = Math.sin(p.a);
    const out = (vx * nx + vy * ny) * side;
    if (out > 0) {
      vx -= nx * side * out;
      vy -= ny * side * out;
      if (Math.hypot(vx, vy) < 0.2) {
        const fwd = Math.cos(p.a - ta) >= 0 ? ta : ta + Math.PI;
        vx = Math.cos(fwd);
        vy = Math.sin(fwd);
      }
      p.a = Math.atan2(vy, vx);
    }
    p.slow = SCRAPE_TICKS;
    if (p.scrapeCd <= 0) {
      p.scrapeCd = 15;
      events.push({ type: 'scrape', x: p.x, y: p.y });
    }
  }

  pushRecord(state);
  if (state.shield > 0) state.shield -= 1;

  // Ghosts: arm, near-miss, collide (O(ghosts) per tick, O(1) each)
  for (let gi = 0; gi < state.ghosts.length; gi += 1) {
    const g = state.ghosts[gi];
    if (g.len > 1 && ghostIndex(state, g) === 0) g.armed = false; // a looping ghost respawns at the gate unarmed
    const gp = ghostPose(state, g, state.tick, scratchPose);
    const d = Math.hypot(gp.x - p.x, gp.y - p.y);
    if (state.shield > 0) {
      // phased: anything you overlap now stays harmless until you separate from it
      if (d < ARM_DIST) g.armed = false;
      g.near = false;
      continue;
    }
    if (!g.armed) {
      if (d > ARM_DIST) g.armed = true;
      continue;
    }
    if (d < COLLIDE_DIST) {
      die(state, 'ghost', events, { ghost: g.lap, gx: gp.x, gy: gp.y });
      break;
    }
    if (d < NEAR_DIST) g.near = true;
    else if (g.near && d > NEAR_EXIT) {
      g.near = false;
      state.nearMisses += 1;
      events.push({ type: 'near', x: p.x, y: p.y, ghost: g.lap });
    }
  }
  if (state.status !== 'playing') {
    state.score = scoreOf(state);
    return { events };
  }

  // Chip pickup
  const chip = state.chip;
  if (chip && !chip.taken && Math.hypot(chip.x - p.x, chip.y - p.y) < CAR_RADIUS + CHIP_RADIUS) {
    chip.taken = true;
    state.chips += 1;
    events.push({ type: 'chip', x: chip.x, y: chip.y });
  }

  // Lap gate
  const lapProg = state.dir * (state.prog - state.lapStartProg);
  state.wrongWay = lapProg < -tr.M * 0.12;
  if (lapProg >= tr.M) {
    const lapTicks = state.tick - state.lapStartTick;
    state.laps += 1;
    if (!state.bestLapTicks || lapTicks < state.bestLapTicks) state.bestLapTicks = lapTicks;
    const data = state.rec.slice(0, state.recLen * 3);
    const g = addGhost(state, data, state.recLen, { start: state.tick + 1, lap: state.laps });
    g.dir = state.dir;
    state.recLen = 0;
    state.lapStartTick = state.tick;
    state.lapStartProg += state.dir * tr.M;
    state.dir = -state.dir;
    p.a = wrapAngle(p.a + Math.PI); // the gate flips you round
    state.shield = FLIP_SHIELD_TICKS;
    state.chip = chipFor(tr, state.laps);
    events.push({ type: 'lap', laps: state.laps, lapTicks, x: p.x, y: p.y });
  } else if (state.tick - state.lapStartTick >= LAP_TIMEOUT_TICKS) {
    die(state, 'timeout', events);
  }

  state.score = scoreOf(state);
  return { events };
}

export function scoreOf(state) {
  return state.laps * POINTS_PER_LAP + state.nearMisses * POINTS_PER_NEAR_MISS + state.chips * POINTS_PER_CHIP;
}

/**
 * Simple autopilot: steers toward a point a little ahead on the racing line,
 * `offset` px across the track (signed along the track normal). Used by tests
 * and by the title-screen attract demo.
 */
export function autoSteer(state, offset = 0, look = 9) {
  const tr = state.track;
  const p = state.player;
  const i = modM(p.idx + state.dir * look, tr.M);
  const a = tr.ang[i];
  const tx = tr.pts[i * 2] - Math.sin(a) * offset;
  const ty = tr.pts[i * 2 + 1] + Math.cos(a) * offset;
  const want = Math.atan2(ty - p.y, tx - p.x);
  return Math.max(-1, Math.min(1, wrapAngle(want - p.a) * 3));
}

/**
 * Autopilot that also sidesteps the nearest armed ghost ahead by switching to the
 * other side of the track. Used by tests and the title-screen attract demo.
 */
export function autoPilot(state, baseOffset = 0) {
  const tr = state.track;
  const p = state.player;
  const hx = Math.cos(p.a);
  const hy = Math.sin(p.a);
  let bestD = 140;
  let offset = baseOffset;
  for (let gi = 0; gi < state.ghosts.length; gi += 1) {
    const g = state.ghosts[gi];
    if (!g.armed) continue;
    const gp = ghostPose(state, g, state.tick, scratchPose);
    const dx = gp.x - p.x;
    const dy = gp.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < bestD && dx * hx + dy * hy > -4) {
      bestD = d;
      const gi2 = nearestIndex(tr, gp.x, gp.y, p.idx, 20);
      const a = tr.ang[gi2];
      const lat = (gp.x - tr.pts[gi2 * 2]) * -Math.sin(a) + (gp.y - tr.pts[gi2 * 2 + 1]) * Math.cos(a);
      offset = lat > 0 ? -16 : 16;
    }
  }
  return autoSteer(state, offset, bestD < 140 ? 6 : 9);
}

/**
 * Share line (no URL; callers add the canonical link via shareText helpers).
 * Daily: "👻 Ghost Lap #12 — I survived 11 of me"
 */
export function buildGhostLapShareText({ mode = 'endless', runNumber = 1, laps = 0, score = 0 } = {}) {
  const n = Math.max(0, Math.floor(laps));
  if (mode === 'daily') return `👻 Ghost Lap #${runNumber} — I survived ${n} of me`;
  return `👻 Ghost Lap — I survived ${n} of me (${Math.floor(score)} pts). Beat me:`;
}
