// ==========================================
// NEON STACK DROP — Pure 3D Isometric Stacking Engine
// 1-tap timing game: drop gliding neon slabs, slice overhangs,
// chain Perfect drops to expand the slab back up!
// ==========================================

export const PERFECT_TOLERANCE = 0.048;
export const MIN_SLAB_SIZE = 0.04;
export const SLAB_HEIGHT = 0.24;
export const SLAB_TRAVEL_BOUND = 1.38;
export const BASE_SPEED = 1.42;
export const MAX_SPEED = 2.95;

function createRng(seed = 1) {
  let s = (Number(seed) || 1) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashKey(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createStackDropGame({ mode = 'endless', dateKey = '2026-12-26' } = {}) {
  const rng = mode === 'daily' ? createRng(hashKey(`stackdrop:${dateKey}`)) : Math.random;
  const baseHue = mode === 'daily' ? Math.floor(rng() * 360) : 186;
  const firstAxis = 'x';
  const baseSlab = { x: 0, z: 0, w: 1, d: 1, y: 0, hue: baseHue, perfect: true };

  return {
    mode,
    dateKey,
    rngSeed: mode === 'daily' ? hashKey(`stackdrop:${dateKey}`) : null,
    baseHue,
    phase: 'ready', // 'ready' | 'playing' | 'gameover'
    stack: [baseSlab],
    active: {
      x: -SLAB_TRAVEL_BOUND,
      z: 0,
      w: 1,
      d: 1,
      y: SLAB_HEIGHT,
      axis: firstAxis,
      dir: 1,
      speed: BASE_SPEED,
      hue: (baseHue + 12) % 360
    },
    debris: [],
    rings: [],
    popups: [],
    score: 0,
    floors: 0,
    perfectStreak: 0,
    bestStreak: 0,
    camY: 0,
    elapsed: 0,
    _stepCount: 0
  };
}

function nextSpeedForFloor(floors, mode, rngVal) {
  const ramp = Math.min(MAX_SPEED, BASE_SPEED + floors * 0.048);
  if (mode === 'daily') {
    return Math.min(MAX_SPEED + 0.15, ramp + (rngVal - 0.5) * 0.22);
  }
  return ramp;
}

export function startStackDropGame(state) {
  if (state.phase === 'ready') {
    state.phase = 'playing';
  }
  return state;
}

export function dropStackSlab(state) {
  if (state.phase === 'ready') {
    state.phase = 'playing';
  }
  if (state.phase !== 'playing' || !state.active) {
    return { type: 'ignored' };
  }

  const prev = state.stack[state.stack.length - 1];
  const cur = state.active;
  const axis = cur.axis; // 'x' | 'z'
  const sizeKey = axis === 'x' ? 'w' : 'd';

  const delta = cur[axis] - prev[axis];
  const absDelta = Math.abs(delta);

  // Perfect drop snap!
  if (absDelta <= PERFECT_TOLERANCE) {
    state.perfectStreak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.perfectStreak);
    let grew = false;
    let nextW = cur.w;
    let nextD = cur.d;
    if (state.perfectStreak > 0 && state.perfectStreak % 5 === 0) {
      if (nextW < 1) {
        nextW = Math.min(1, nextW + 0.08);
        grew = true;
      }
      if (nextD < 1) {
        nextD = Math.min(1, nextD + 0.08);
        grew = true;
      }
    }

    const placed = {
      x: prev.x,
      z: prev.z,
      w: nextW,
      d: nextD,
      y: cur.y,
      hue: cur.hue,
      perfect: true
    };
    state.stack.push(placed);
    state.floors += 1;
    const pts = 100 + state.perfectStreak * 50;
    state.score += pts;

    state.rings.push({
      x: placed.x,
      z: placed.z,
      w: placed.w,
      d: placed.d,
      y: placed.y,
      hue: placed.hue,
      life: 0.55,
      maxLife: 0.55
    });
    state.popups.push({
      y: placed.y + 0.5,
      text: grew ? `EXPAND +${pts}!` : `PERFECT x${state.perfectStreak}!`,
      color: grew ? '#39ff88' : '#ffb800',
      life: 0.95,
      maxLife: 0.95
    });

    spawnNextActive(state, placed);
    return { type: 'perfect', streak: state.perfectStreak, grew, pts, floors: state.floors, score: state.score };
  }

  // Partial overlap check
  const overlap = cur[sizeKey] - absDelta;
  if (overlap <= MIN_SLAB_SIZE) {
    // Missed completely — drop whole slab and end game
    state.debris.push({
      x: cur.x,
      z: cur.z,
      w: cur.w,
      d: cur.d,
      y: cur.y,
      hue: cur.hue,
      vx: axis === 'x' ? Math.sign(delta || 1) * 0.6 : 0,
      vz: axis === 'z' ? Math.sign(delta || 1) * 0.6 : 0,
      vy: 0,
      rot: 0,
      vrot: (Math.sign(delta || 1)) * 2.2,
      life: 1.5
    });
    state.active = null;
    state.phase = 'gameover';
    return { type: 'miss', floors: state.floors, score: state.score };
  }

  // Trim slab & slice overhang debris
  const cutSize = cur[sizeKey] - overlap;
  const keptCenter = prev[axis] + delta * 0.5;
  const cutCenter = keptCenter + (delta > 0 ? overlap * 0.5 + cutSize * 0.5 : -(overlap * 0.5 + cutSize * 0.5));

  const placed = {
    x: axis === 'x' ? keptCenter : cur.x,
    z: axis === 'z' ? keptCenter : cur.z,
    w: axis === 'x' ? overlap : cur.w,
    d: axis === 'z' ? overlap : cur.d,
    y: cur.y,
    hue: cur.hue,
    perfect: false
  };
  state.stack.push(placed);
  state.floors += 1;
  state.perfectStreak = 0;
  state.score += 50;

  state.debris.push({
    x: axis === 'x' ? cutCenter : cur.x,
    z: axis === 'z' ? cutCenter : cur.z,
    w: axis === 'x' ? cutSize : cur.w,
    d: axis === 'z' ? cutSize : cur.d,
    y: cur.y,
    hue: cur.hue,
    vx: axis === 'x' ? Math.sign(delta) * 0.75 : 0,
    vz: axis === 'z' ? Math.sign(delta) * 0.75 : 0,
    vy: 0.25,
    rot: 0,
    vrot: Math.sign(delta) * 2.8,
    life: 1.35
  });

  state.popups.push({
    y: placed.y + 0.45,
    text: '+50',
    color: '#19f0ff',
    life: 0.7,
    maxLife: 0.7
  });

  spawnNextActive(state, placed);
  return { type: 'cut', overlap, pts: 50, floors: state.floors, score: state.score };
}

function spawnNextActive(state, top) {
  state._stepCount += 1;
  const nextAxis = state._stepCount % 2 === 1 ? 'z' : 'x';
  const dir = state._stepCount % 4 < 2 ? 1 : -1;
  const rngVal = state.mode === 'daily' ? createRng((state.rngSeed || 1) + state._stepCount * 31)() : 0.5;
  const speed = nextSpeedForFloor(state.floors, state.mode, rngVal);
  state.active = {
    x: nextAxis === 'x' ? -dir * SLAB_TRAVEL_BOUND : top.x,
    z: nextAxis === 'z' ? -dir * SLAB_TRAVEL_BOUND : top.z,
    w: top.w,
    d: top.d,
    y: top.y + SLAB_HEIGHT,
    axis: nextAxis,
    dir,
    speed,
    hue: (state.baseHue + (state.floors + 1) * 11) % 360
  };
}

export function stepStackWorld(state, rawDt) {
  const dt = Math.min(0.05, Math.max(0.001, rawDt || 0.016));
  state.elapsed += dt;

  if (state.phase === 'playing' && state.active) {
    const a = state.active;
    a[a.axis] += a.dir * a.speed * dt;
    if (a[a.axis] >= SLAB_TRAVEL_BOUND) {
      a[a.axis] = SLAB_TRAVEL_BOUND;
      a.dir = -1;
    } else if (a[a.axis] <= -SLAB_TRAVEL_BOUND) {
      a[a.axis] = -SLAB_TRAVEL_BOUND;
      a.dir = 1;
    }
  }

  // Smooth camera tracking
  const targetCamY = Math.max(0, (state.floors - 2) * SLAB_HEIGHT);
  state.camY += (targetCamY - state.camY) * Math.min(1, dt * 6.5);

  for (let i = state.debris.length - 1; i >= 0; i -= 1) {
    const d = state.debris[i];
    d.life -= dt;
    if (d.life <= 0) {
      state.debris.splice(i, 1);
      continue;
    }
    d.vy -= 5.4 * dt;
    d.x += d.vx * dt;
    d.z += d.vz * dt;
    d.y += d.vy * dt;
    d.rot += d.vrot * dt;
  }

  for (let i = state.rings.length - 1; i >= 0; i -= 1) {
    const r = state.rings[i];
    r.life -= dt;
    if (r.life <= 0) state.rings.splice(i, 1);
  }

  for (let i = state.popups.length - 1; i >= 0; i -= 1) {
    const p = state.popups[i];
    p.life -= dt;
    p.y += 0.55 * dt;
    if (p.life <= 0) state.popups.splice(i, 1);
  }
}

export function buildStackDropShareText(state) {
  const tag = state.mode === 'daily' ? ` Daily (${state.dateKey})` : '';
  return `🧱 Neon Stack Drop${tag} — ${state.floors} floors · ${state.bestStreak}x Perfect · ${state.score.toLocaleString()} pts\nhttps://www.thememes.net/games/neon-stack-drop?ref=score`;
}
