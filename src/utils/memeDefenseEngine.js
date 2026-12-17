// ==========================================
// MEME DEFENSE ENGINE (pure, no DOM)
// Cringe drops fall on the meme feed. Tap the sky to send a neon burst up from
// the nearest relay; anything caught in a burst pops and bursts too (chains).
// Deterministic: a numeric seed + wave number always builds the same wave script.
// ==========================================

import { createSeededRng } from './dailySeed';

export const DEFENSE_GAME_ID = 'defense';
export const DEFENSE_BEST_SCORE_KEY = 'tm_meme_defense_best_v1';

// Logical playfield (portrait, phone-first). The component scales it with CSS.
export const DEFENSE_W = 360;
export const DEFENSE_H = 560;
export const DEFENSE_GROUND_Y = 512;
export const DEFENSE_MIN_TARGET_Y = 40;
export const DEFENSE_MAX_TARGET_Y = DEFENSE_GROUND_Y - 34;

const STEP = 1 / 60;

// 9 slots along the horizon: relays at both ends and the middle, servers between.
export const RELAY_X = [22, 180, 338];
export const SERVER_X = [62, 101, 140, 220, 259, 298];
export const SERVER_COUNT = SERVER_X.length;

export const SHOT_SPEED = 560; // px/s, relay to target
export const BURST_RADIUS = 36;
export const CHAIN_BURST_RADIUS = 28;
export const BURST_GROW = 0.32;
export const BURST_HOLD = 0.22;
export const BURST_FADE = 0.3;
export const BURST_LIFE = BURST_GROW + BURST_HOLD + BURST_FADE;

export const INTERMISSION_SECONDS = 2.2;
export const MAX_CHAIN_MULT = 6;

/**
 * Threat types (all original glyphs):
 * - drop:     cringe blob, falls straight at a server
 * - swarm:    bot cube, zig-zags on the way down
 * - splitter: spam envelope, splits into 3 drops part-way down ("reply-all")
 * - mega:     mega-cringe, slow, needs 2 hits from 2 different bursts
 */
export const THREAT_TYPES = {
  drop: { radius: 7, hp: 1, points: 25, speedMul: 1 },
  swarm: { radius: 7, hp: 1, points: 50, speedMul: 1.05 },
  splitter: { radius: 8, hp: 1, points: 75, speedMul: 0.9 },
  mega: { radius: 12, hp: 2, points: 150, speedMul: 0.55 }
};

export function relayChargeForWave(wave) {
  return Math.min(16, 9 + Math.floor(wave / 2));
}

export function waveMultiplier(wave) {
  return 1 + Math.floor((Math.max(1, wave) - 1) / 2);
}

function pickWeighted(rng, weights) {
  let total = 0;
  for (const [, w] of weights) total += w;
  let roll = rng() * total;
  for (const [key, w] of weights) {
    roll -= w;
    if (roll < 0) return key;
  }
  return weights[weights.length - 1][0];
}

/**
 * Builds the spawn script for one wave. Pure: same (seed, wave) → same script.
 * Returns { wave, speed, spawns: [{ t, type, x, target, splitY?, zigAmp?, zigFreq? }] }.
 */
export function generateWaveScript(seed, wave) {
  const rng = createSeededRng(`defense:${seed >>> 0}:${wave}`);
  const count = Math.min(32, 6 + wave * 2);
  const duration = Math.max(9, 18 - wave * 0.6);
  const speed = Math.min(118, 34 + wave * 7);
  const weights = [['drop', 10]];
  if (wave >= 2) weights.push(['swarm', 3 + wave * 0.6]);
  if (wave >= 3) weights.push(['splitter', 2 + wave * 0.5]);
  if (wave >= 4) weights.push(['mega', 1.2 + wave * 0.3]);

  const spawns = [];
  for (let i = 0; i < count; i += 1) {
    const t = Math.round(((i / count) * duration + rng() * 0.8) * 1000) / 1000;
    const type = pickWeighted(rng, weights);
    const x = Math.round(16 + rng() * (DEFENSE_W - 32));
    const target = Math.floor(rng() * SERVER_COUNT);
    const spawn = { t, type, x, target };
    if (type === 'splitter') spawn.splitY = Math.round(150 + rng() * 140);
    if (type === 'swarm') {
      spawn.zigAmp = Math.round(18 + rng() * 26);
      spawn.zigFreq = Math.round((2 + rng() * 2.5) * 100) / 100;
    }
    spawns.push(spawn);
  }
  // A guaranteed mega from wave 4 on, so the 2-hit rule shows up in every run.
  if (wave >= 4 && !spawns.some((s) => s.type === 'mega')) {
    spawns[Math.floor(count / 2)].type = 'mega';
  }
  spawns.sort((a, b) => a.t - b.t);
  return { wave, speed, spawns };
}

export function createDefenseState({ seed = 1, mode = 'endless', status = 'playing', bestScore = 0 } = {}) {
  const state = {
    seed: seed >>> 0,
    mode,
    status,
    wave: 0,
    score: 0,
    bestScore: Math.max(0, Math.floor(bestScore) || 0),
    servers: SERVER_X.map((x) => ({ x, alive: true })),
    relays: RELAY_X.map((x) => ({ x, charge: 0 })),
    threats: [],
    shots: [],
    bursts: [],
    script: null,
    scriptIdx: 0,
    waveClock: 0,
    intermission: 0,
    lastWaveBonus: null,
    animClock: 0,
    nextId: 1,
    combos: {},
    stats: { kills: 0, shots: 0, bestCombo: 0, wavesCleared: 0 },
    acc: 0
  };
  startWave(state, 1);
  return state;
}

export function startWave(state, wave) {
  state.wave = wave;
  state.script = generateWaveScript(state.seed, wave);
  state.scriptIdx = 0;
  state.waveClock = 0;
  state.intermission = 0;
  const charge = relayChargeForWave(wave);
  for (const relay of state.relays) relay.charge = charge;
  // Snapshot for the share line: which servers went into this wave alive.
  state.waveStartServers = state.servers.map((s) => ({ alive: s.alive }));
  return state;
}

export function aliveServerCount(state) {
  let n = 0;
  for (const s of state.servers) if (s.alive) n += 1;
  return n;
}

/** Picks the relay that fires a shot: the nearest one with charge (or the forced one). */
export function pickRelay(state, x, forcedIdx = null) {
  if (forcedIdx != null) {
    const r = state.relays[forcedIdx];
    return r && r.charge > 0 ? forcedIdx : -1;
  }
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < state.relays.length; i += 1) {
    if (state.relays[i].charge <= 0) continue;
    const d = Math.abs(state.relays[i].x - x);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

/**
 * Fires a shot toward (x, y). Returns the shot or null (no charge / not playing).
 */
export function fireBurst(state, x, y, relayIdx = null) {
  if (!state || state.status !== 'playing') return null;
  const idx = pickRelay(state, x, relayIdx);
  if (idx < 0) return null;
  const relay = state.relays[idx];
  relay.charge -= 1;
  const tx = Math.max(6, Math.min(DEFENSE_W - 6, x));
  const ty = Math.max(DEFENSE_MIN_TARGET_Y, Math.min(DEFENSE_MAX_TARGET_Y, y));
  const sx = relay.x;
  const sy = DEFENSE_GROUND_Y - 22;
  const dist = Math.hypot(tx - sx, ty - sy);
  const shot = {
    id: state.nextId++,
    relay: idx,
    sx,
    sy,
    x: sx,
    y: sy,
    tx,
    ty,
    travel: dist / SHOT_SPEED,
    t: 0
  };
  state.shots.push(shot);
  state.stats.shots += 1;
  return shot;
}

export function spawnBurst(state, x, y, { depth = 0, rootId = null } = {}) {
  const id = state.nextId++;
  const burst = {
    id,
    rootId: rootId ?? id,
    depth,
    x,
    y,
    t: 0,
    maxR: depth === 0 ? BURST_RADIUS : CHAIN_BURST_RADIUS,
    r: 0
  };
  state.bursts.push(burst);
  return burst;
}

export function burstRadiusAt(t, maxR) {
  if (t <= 0) return 0;
  if (t < BURST_GROW) return maxR * (t / BURST_GROW);
  if (t < BURST_GROW + BURST_HOLD) return maxR;
  if (t < BURST_LIFE) return maxR * (1 - (t - BURST_GROW - BURST_HOLD) / BURST_FADE);
  return 0;
}

export function makeThreat(state, spawn, speed) {
  const def = THREAT_TYPES[spawn.type] || THREAT_TYPES.drop;
  const target = state.servers[spawn.target] || state.servers[0];
  const x0 = spawn.x0 ?? spawn.x;
  const y0 = spawn.y0 ?? -10;
  const dx = target.x - x0;
  const dy = DEFENSE_GROUND_Y - y0;
  const len = Math.hypot(dx, dy) || 1;
  const v = speed * def.speedMul;
  return {
    id: state.nextId++,
    type: spawn.type,
    hp: def.hp,
    radius: def.radius,
    points: def.points,
    target: spawn.target,
    x0,
    y0,
    baseX: x0,
    x: x0,
    y: y0,
    vx: (dx / len) * v,
    vy: (dy / len) * v,
    age: 0,
    splitY: spawn.splitY ?? null,
    zigAmp: spawn.zigAmp ?? 0,
    zigFreq: spawn.zigFreq ?? 0,
    hitBy: []
  };
}

function nearestServerIdx(x) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < SERVER_X.length; i += 1) {
    const d = Math.abs(SERVER_X[i] - x);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function addCombo(state, rootId, events, x, y) {
  const n = (state.combos[rootId] || 0) + 1;
  state.combos[rootId] = n;
  if (n > state.stats.bestCombo) state.stats.bestCombo = n;
  if (n >= 3) events.push({ type: 'combo', count: n, x, y });
}

/**
 * Burst vs threat collision and chain resolution for the current instant.
 * A burst hits each threat at most once; a mega needs hits from 2 different bursts.
 * Every destroyed threat spawns a chain burst one step deeper.
 */
export function resolveBursts(state, events = []) {
  const mult = waveMultiplier(state.wave);
  for (let b = 0; b < state.bursts.length; b += 1) {
    const burst = state.bursts[b];
    if (burst.r <= 0) continue;
    for (let i = state.threats.length - 1; i >= 0; i -= 1) {
      const th = state.threats[i];
      if (th.hitBy.includes(burst.id)) continue;
      const reach = burst.r + th.radius;
      const dx = th.x - burst.x;
      const dy = th.y - burst.y;
      if (dx * dx + dy * dy > reach * reach) continue;
      th.hitBy.push(burst.id);
      th.hp -= 1;
      if (th.hp > 0) {
        events.push({ type: 'hit', threat: th.type, x: th.x, y: th.y });
        continue;
      }
      state.threats.splice(i, 1);
      const chainMult = Math.min(MAX_CHAIN_MULT, burst.depth + 1);
      const pts = th.points * chainMult * mult;
      state.score += pts;
      state.stats.kills += 1;
      events.push({
        type: 'pop',
        threat: th.type,
        x: th.x,
        y: th.y,
        depth: burst.depth + 1,
        points: pts,
        chainMult
      });
      addCombo(state, burst.rootId, events, th.x, th.y);
      spawnBurst(state, th.x, th.y, { depth: burst.depth + 1, rootId: burst.rootId });
    }
  }
  return events;
}

function loseServer(state, idx, events, x) {
  const server = state.servers[idx];
  if (server && server.alive) {
    server.alive = false;
    events.push({ type: 'server_lost', index: idx, x: server.x, y: DEFENSE_GROUND_Y });
  } else {
    events.push({ type: 'ground_hit', x, y: DEFENSE_GROUND_Y });
  }
}

function endWave(state, events) {
  const alive = aliveServerCount(state);
  let charge = 0;
  for (const r of state.relays) charge += Math.max(0, r.charge);
  const mult = waveMultiplier(state.wave);
  const serverBonus = alive * 100 * mult;
  const chargeBonus = charge * 5 * mult;
  state.score += serverBonus + chargeBonus;
  state.stats.wavesCleared += 1;
  let rebooted = -1;
  // Every 4th wave cleared reboots one fallen server.
  if (state.wave % 4 === 0) {
    rebooted = state.servers.findIndex((s) => !s.alive);
    if (rebooted >= 0) state.servers[rebooted].alive = true;
  }
  state.lastWaveBonus = { wave: state.wave, alive, charge, serverBonus, chargeBonus, rebooted };
  state.intermission = INTERMISSION_SECONDS;
  state.combos = {};
  events.push({ type: 'wave_clear', ...state.lastWaveBonus });
}

function stepOnce(state, dt, events) {
  state.animClock += dt;

  if (state.intermission > 0) {
    state.intermission -= dt;
    if (state.intermission <= 0) {
      startWave(state, state.wave + 1);
      events.push({ type: 'wave_start', wave: state.wave });
    }
    return;
  }

  state.waveClock += dt;
  const script = state.script;
  while (state.scriptIdx < script.spawns.length && script.spawns[state.scriptIdx].t <= state.waveClock) {
    const spawn = script.spawns[state.scriptIdx];
    state.scriptIdx += 1;
    // Aim at a live server when the scripted one is already down (keeps pressure fair).
    let target = spawn.target;
    if (!state.servers[target].alive) {
      for (let k = 1; k < SERVER_COUNT; k += 1) {
        const cand = (target + k) % SERVER_COUNT;
        if (state.servers[cand].alive) {
          target = cand;
          break;
        }
      }
    }
    state.threats.push(makeThreat(state, { ...spawn, target }, script.speed));
  }

  // Shots travel; arrival spawns a player burst.
  for (let i = state.shots.length - 1; i >= 0; i -= 1) {
    const shot = state.shots[i];
    shot.t += dt;
    const k = Math.min(1, shot.travel > 0 ? shot.t / shot.travel : 1);
    shot.x = shot.sx + (shot.tx - shot.sx) * k;
    shot.y = shot.sy + (shot.ty - shot.sy) * k;
    if (k >= 1) {
      state.shots.splice(i, 1);
      spawnBurst(state, shot.tx, shot.ty, { depth: 0 });
      events.push({ type: 'burst', x: shot.tx, y: shot.ty });
    }
  }

  // Threat movement, splitting, ground impact.
  for (let i = state.threats.length - 1; i >= 0; i -= 1) {
    const th = state.threats[i];
    th.age += dt;
    th.baseX += th.vx * dt;
    th.y += th.vy * dt;
    th.x = th.zigAmp
      ? Math.max(6, Math.min(DEFENSE_W - 6, th.baseX + Math.sin(th.age * th.zigFreq * Math.PI) * th.zigAmp))
      : th.baseX;

    if (th.type === 'splitter' && th.splitY != null && th.y >= th.splitY) {
      state.threats.splice(i, 1);
      const base = th.target;
      for (let k = -1; k <= 1; k += 1) {
        const target = (base + k + SERVER_COUNT) % SERVER_COUNT;
        state.threats.push(
          makeThreat(state, { type: 'drop', x0: th.x, y0: th.y, target }, script.speed * 1.1)
        );
      }
      events.push({ type: 'split', x: th.x, y: th.y });
      continue;
    }

    if (th.y >= DEFENSE_GROUND_Y - 6) {
      state.threats.splice(i, 1);
      loseServer(state, nearestServerIdx(th.x), events, th.x);
    }
  }

  // Bursts grow/hold/fade, then collide and chain.
  for (let i = state.bursts.length - 1; i >= 0; i -= 1) {
    const b = state.bursts[i];
    b.t += dt;
    b.r = burstRadiusAt(b.t, b.maxR);
    if (b.t >= BURST_LIFE) state.bursts.splice(i, 1);
  }
  resolveBursts(state, events);

  if (aliveServerCount(state) === 0) {
    state.status = 'gameover';
    state.threats = [];
    state.shots = [];
    if (state.score > state.bestScore) state.bestScore = state.score;
    events.push({ type: 'gameover', score: state.score, wave: state.wave });
    return;
  }

  const scriptDone = state.scriptIdx >= script.spawns.length;
  if (scriptDone && state.threats.length === 0 && state.shots.length === 0 && state.bursts.length === 0) {
    endWave(state, events);
  }
}

/**
 * Advances the simulation by dt seconds using fixed 1/60 s sub-steps.
 * Returns { events } for sound/particles/HUD.
 */
export function stepDefenseState(state, dt) {
  const events = [];
  if (!state || state.status !== 'playing') return { events };
  state.acc += Math.min(0.1, Math.max(0, dt));
  let guard = 0;
  while (state.acc >= STEP - 1e-9 && guard < 8) {
    state.acc -= STEP;
    guard += 1;
    stepOnce(state, STEP, events);
    if (state.status !== 'playing') {
      state.acc = 0;
      break;
    }
  }
  if (state.score > state.bestScore) state.bestScore = state.score;
  return { events };
}

/** 🟦 alive / 🟥 down, left to right. At game over pass state.waveStartServers (all are down by then). */
export function serverSquares(servers) {
  return servers.map((s) => (s.alive ? '🟦' : '🟥')).join('');
}

/**
 * Share line (no URL; the component appends the canonical link via shareText helpers).
 * Daily: "🛡️ Meme Defense #12 — wave 9 🟦🟦🟦🟥🟦🟥 48,200"
 * Endless: "🛡️ Meme Defense Endless — wave 9 🟦🟦🟦🟥🟦🟥 48,200"
 */
export function buildDefenseShareLine({ mode, dayNumber, wave, servers, score }) {
  const tag = mode === 'daily' && dayNumber ? `#${dayNumber}` : 'Endless';
  const pts = Math.floor(score || 0).toLocaleString('en-GB');
  return `🛡️ Meme Defense ${tag} — wave ${wave} ${serverSquares(servers)} ${pts}`;
}
