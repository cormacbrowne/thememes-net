// Neon Wreckers '86: pure game simulation (no DOM). World units: x/z ground plane, y up.
// A car's heading h faces (sin h, cos h); its right-hand side is (cos h, -sin h).
import { WRECKERS_CAST, getCastMember } from '../data/neonWreckersCast.js';

export const NW_BEST_SCORE_KEY = 'tm_neon_wreckers_best_v1';
export const ARENA_HALF = 90;
export const KOS_TO_WIN = 5;
export const CAR_R = 2.6;
export const NADE_BLAST_R = 13;
const GRAVITY = 34;
const BULLET_SPEED = 100;
const RESPAWN_SECS = 2.4;
const PICKUP_COOLDOWN = 9;
const NADE_REGEN_SECS = 5;

export const OBSTACLES = [
  { x: 0, z: 0, hw: 7, hd: 7, h: 9, kind: 'pyramid' },
  { x: -45, z: 25, hw: 4, hd: 4, h: 12, kind: 'tower' },
  { x: 45, z: -25, hw: 4, hd: 4, h: 12, kind: 'tower' },
  { x: 25, z: 45, hw: 4, hd: 4, h: 12, kind: 'tower' },
  { x: -25, z: -45, hw: 4, hd: 4, h: 12, kind: 'tower' },
  { x: 0, z: -60, hw: 14, hd: 1.5, h: 4, kind: 'wall' },
  { x: 0, z: 60, hw: 14, hd: 1.5, h: 4, kind: 'wall' },
  { x: -60, z: 0, hw: 1.5, hd: 14, h: 4, kind: 'wall' },
  { x: 60, z: 0, hw: 1.5, hd: 14, h: 4, kind: 'wall' }
];

export const JUMP_PADS = [
  { x: -24, z: 0, r: 4 },
  { x: 24, z: 0, r: 4 },
  { x: 0, z: -26, r: 4 },
  { x: 0, z: 26, r: 4 },
  { x: -70, z: 30, r: 4 },
  { x: 70, z: -30, r: 4 }
];

export const PICKUP_SPOTS = [
  { x: -40, z: 0 },
  { x: 40, z: 0 },
  { x: 0, z: -42 },
  { x: 0, z: 42 },
  { x: -20, z: 22 },
  { x: 20, z: -22 },
  { x: -72, z: -72 },
  { x: 72, z: 72 }
];

export const PICKUP_TYPES = ['nade', 'health', 'turbo', 'triple'];

const SPAWNS = [
  { x: -70, z: -70, h: Math.PI / 4 },
  { x: 70, z: 70, h: (-3 * Math.PI) / 4 },
  { x: 70, z: -70, h: -Math.PI / 4 },
  { x: -70, z: 70, h: (3 * Math.PI) / 4 }
];

export const AI_LEVELS = {
  easy: { aim: 0.26, retarget: 0.5, fireCone: 0.2, nadeEvery: 6.5, speedMul: 0.82 },
  normal: { aim: 0.13, retarget: 0.3, fireCone: 0.14, nadeEvery: 4.2, speedMul: 0.93 },
  mean: { aim: 0.06, retarget: 0.15, fireCone: 0.1, nadeEvery: 2.8, speedMul: 1.02 }
};

export const NO_INPUT = Object.freeze({ throttle: 0, steer: 0, fire: false, nade: false });

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export function wrapAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function pick(list, rng) {
  return list[Math.floor(rng() * list.length) % list.length];
}

/** The rival order for 1P: every driver except the player's, in cast order. */
export function getRivalForStage(playerCharId, stage) {
  const rivals = WRECKERS_CAST.filter((c) => c.id !== playerCharId);
  return rivals[(Math.max(1, stage) - 1) % rivals.length].id;
}

function makeCar(slot, charId, spawn, isAi, aiLevel) {
  const member = getCastMember(charId);
  return {
    slot,
    charId: member.id,
    name: member.name,
    color: member.color,
    stats: member.stats,
    isAi,
    ai: isAi ? { ...aiLevel, err: 0, retargetT: 0, nadeT: aiLevel.nadeEvery, reverseT: 0, stuckT: 0, wiggle: 1 } : null,
    x: spawn.x,
    z: spawn.z,
    y: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    heading: spawn.h,
    speed: 0,
    spin: 0,
    stun: 0,
    hp: member.stats.hp,
    maxHp: member.stats.hp,
    alive: true,
    respawn: 0,
    invuln: 0,
    fireCd: 0,
    gunSide: 1,
    nades: member.stats.nades,
    maxNades: member.stats.nades,
    nadeRegen: 0,
    nadeHeld: false,
    turbo: 0,
    triple: 0,
    kos: 0,
    hitFlash: 0,
    mood: 'normal',
    moodT: 0,
    quip: null,
    airTime: 0
  };
}

/**
 * New match. mode '1p' (P1 vs CPU) or '2p' (split-screen). In 1P, stage picks the rival
 * and ramps the CPU; score carries between stages.
 */
export function createWreckersMatch({
  mode = '1p',
  p1Char = 'rae',
  p2Char = null,
  stage = 1,
  score = 0,
  difficulty = 'normal',
  rng = Math.random
} = {}) {
  const base = AI_LEVELS[difficulty] || AI_LEVELS.normal;
  const ramp = Math.pow(0.86, Math.max(0, stage - 1));
  const aiLevel = {
    aim: base.aim * ramp,
    retarget: base.retarget * ramp,
    fireCone: base.fireCone,
    nadeEvery: base.nadeEvery * ramp,
    speedMul: Math.min(1.12, base.speedMul + (stage - 1) * 0.03)
  };
  const rivalId = mode === '1p' ? getRivalForStage(p1Char, stage) : p2Char || getRivalForStage(p1Char, 1);
  const order = rng() < 0.5 ? [0, 1] : [2, 3];
  const p1 = makeCar(0, p1Char, SPAWNS[order[0]], false, aiLevel);
  const p2 = makeCar(1, rivalId, SPAWNS[order[1]], mode === '1p', aiLevel);
  p1.invuln = 1.5;
  p2.invuln = 1.5;
  return {
    mode,
    stage,
    difficulty,
    score,
    status: 'playing',
    countdown: 3.2,
    time: 0,
    cars: [p1, p2],
    bullets: [],
    nades: [],
    particles: [],
    announcements: [],
    pickups: PICKUP_SPOTS.map((spot, i) => ({
      x: spot.x,
      z: spot.z,
      type: PICKUP_TYPES[i % PICKUP_TYPES.length],
      active: true,
      cd: 0
    })),
    winner: null,
    endTimer: 0,
    shake: 0,
    ramCd: 0,
    stats: { shots: 0, hits: 0, nadeHits: 0 }
  };
}

export function announce(st, text, colour = '#ffffff', slot = 'all', ttl = 1.4) {
  st.announcements = st.announcements.filter((a) => !(a.slot === slot && a.text === text));
  st.announcements.push({ text, colour, slot, ttl, max: ttl });
  if (st.announcements.length > 6) st.announcements.shift();
}

function setQuip(car, kind, rng) {
  const member = getCastMember(car.charId);
  const lines = member.quips?.[kind];
  if (!lines?.length) return;
  car.quip = { text: pick(lines, rng), t: 1.9 };
}

function setMood(car, mood, t) {
  car.mood = mood;
  car.moodT = t;
}

export function spawnBurst(st, x, y, z, colours, count, speed, rng, size = 1) {
  const cap = st.particleCap || 420;
  for (let i = 0; i < count; i += 1) {
    if (st.particles.length >= cap) st.particles.shift();
    const a = rng() * Math.PI * 2;
    const up = rng();
    const s = speed * (0.35 + rng() * 0.65);
    st.particles.push({
      x,
      y,
      z,
      vx: Math.cos(a) * s,
      vy: up * speed * 0.9,
      vz: Math.sin(a) * s,
      life: 0.5 + rng() * 0.6,
      max: 1.1,
      colour: pick(colours, rng),
      size: size * (0.6 + rng() * 0.8)
    });
  }
}

/** True when (x, z) at height y sits inside a solid obstacle (optionally grown by pad). */
export function insideObstacle(x, z, y = 0, pad = 0) {
  for (const ob of OBSTACLES) {
    if (y >= ob.h) continue;
    if (Math.abs(x - ob.x) <= ob.hw + pad && Math.abs(z - ob.z) <= ob.hd + pad) return ob;
  }
  return null;
}

/** Line-of-sight test along the ground at gun height. */
export function hasLineOfSight(ax, az, bx, bz) {
  const dist = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(1, Math.ceil(dist / 2.5));
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    if (insideObstacle(ax + (bx - ax) * t, az + (bz - az) * t, 1.2)) return false;
  }
  return true;
}

function damageCar(st, target, amount, attackerSlot, cause, events, rng) {
  if (!target.alive || target.invuln > 0 || st.endTimer > 0) return;
  target.hp -= amount;
  target.hitFlash = 0.18;
  setMood(target, 'ouch', 0.5);
  events.push({ type: 'hit', slot: target.slot, by: attackerSlot, amount, cause });
  const attacker = st.cars[attackerSlot];
  if (attacker && attackerSlot !== target.slot) {
    st.stats.hits += 1;
    if (st.mode === '1p' && attackerSlot === 0) st.score += Math.round(amount * 2);
  }
  if (target.hp > 0) {
    if (amount >= 20 && rng() < 0.6) setQuip(target, 'hurt', rng);
    return;
  }

  // K.O.
  const self = attackerSlot == null || attackerSlot === target.slot;
  const credited = self ? st.cars[1 - target.slot] : attacker;
  const airborne = target.y > 1.5;
  credited.kos += 1;
  target.alive = false;
  target.hp = 0;
  target.respawn = RESPAWN_SECS;
  target.vy = Math.max(target.vy, 13);
  target.spin = (rng() < 0.5 ? -1 : 1) * 7;
  target.turbo = 0;
  target.triple = 0;
  let label = 'WRECKED!';
  if (self) label = 'SELF-WRECK!';
  else if (airborne) label = 'AIR MAIL!';
  else if (cause === 'nade') label = 'KA-BOOM!';
  else if (cause === 'ram') label = 'RAMMED!';
  if (st.mode === '1p' && credited.slot === 0) {
    st.score += 500 + (airborne ? 300 : 0) + (cause === 'nade' ? 150 : 0) + (cause === 'ram' ? 200 : 0);
  }
  announce(st, label, credited.color, 'all', 1.6);
  setMood(credited, 'win', 1.6);
  setQuip(credited, 'ko', rng);
  setQuip(target, 'hurt', rng);
  st.shake = Math.max(st.shake, 1);
  spawnBurst(st, target.x, target.y + 1, target.z, ['#ffb800', '#ff2e88', '#ffffff', target.color], st.lite ? 18 : 46, 26, rng, 1.4);
  events.push({ type: 'ko', victim: target.slot, by: credited.slot, label, self, airborne, cause });

  if (credited.kos >= KOS_TO_WIN) {
    st.winner = credited.slot;
    st.endTimer = 1.8;
    setQuip(credited, 'win', rng);
    setQuip(target, 'lose', rng);
    if (st.mode === '1p' && credited.slot === 0) {
      st.score += 2000 + st.stage * 500 + Math.round(Math.max(0, credited.hp) * 5);
    }
  }
}

function respawnCar(st, car, foe) {
  let best = SPAWNS[0];
  let bestD = -1;
  for (const s of SPAWNS) {
    const d = foe.alive ? Math.hypot(s.x - foe.x, s.z - foe.z) : 1;
    if (d > bestD) {
      bestD = d;
      best = s;
    }
  }
  Object.assign(car, {
    x: best.x,
    z: best.z,
    y: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    heading: best.h,
    speed: 0,
    spin: 0,
    stun: 0,
    hp: car.maxHp,
    alive: true,
    invuln: 2.2,
    nades: Math.max(car.nades, car.maxNades),
    mood: 'normal',
    moodT: 0
  });
}

/** CPU driver: chases, aims with some error, lobs grenades, grabs pickups when hurt. */
export function aiControl(st, car, foe, dt, rng = Math.random) {
  const ai = car.ai;
  const out = { throttle: 1, steer: 0, fire: false, nade: false };
  if (!ai) return out;
  ai.retargetT -= dt;
  ai.nadeT -= dt;
  if (ai.retargetT <= 0) {
    ai.retargetT = ai.retarget + rng() * ai.retarget;
    ai.err = (rng() * 2 - 1) * ai.aim;
    ai.wiggle = rng() < 0.5 ? -1 : 1;
  }

  // Pick a target point.
  let tx = foe.x;
  let tz = foe.z;
  let chasing = foe.alive;
  const wantHealth = car.hp < car.maxHp * 0.35;
  const wantNades = car.nades === 0;
  if (wantHealth || wantNades || !foe.alive) {
    let bestD = Infinity;
    for (const p of st.pickups) {
      if (!p.active) continue;
      if (foe.alive && !((wantHealth && p.type === 'health') || (wantNades && p.type === 'nade'))) continue;
      const d = Math.hypot(p.x - car.x, p.z - car.z);
      if (d < bestD) {
        bestD = d;
        tx = p.x;
        tz = p.z;
        chasing = false;
      }
    }
  }
  const dist = Math.hypot(foe.x - car.x, foe.z - car.z);
  if (chasing) {
    const lead = dist / BULLET_SPEED;
    tx = foe.x + foe.vx * lead;
    tz = foe.z + foe.vz * lead;
  }

  const desired = Math.atan2(tx - car.x, tz - car.z);
  let diff = wrapAngle(desired - car.heading + (chasing ? ai.err : 0));

  // Keep some distance and circle-strafe when close.
  if (chasing && dist < 16) {
    diff = wrapAngle(diff + ai.wiggle * 0.5);
    out.throttle = 0.55;
  }

  // Obstacle avoidance with three feelers.
  const look = 9 + Math.abs(car.speed) * 0.35;
  const blocked = (ang) => {
    const px = car.x + Math.sin(ang) * look;
    const pz = car.z + Math.cos(ang) * look;
    return Math.abs(px) > ARENA_HALF - 4 || Math.abs(pz) > ARENA_HALF - 4 || Boolean(insideObstacle(px, pz, car.y, CAR_R));
  };
  if (car.y < 0.5 && blocked(car.heading)) {
    const leftClear = !blocked(car.heading - 0.75);
    const rightClear = !blocked(car.heading + 0.75);
    if (rightClear && !leftClear) diff = 1;
    else if (leftClear && !rightClear) diff = -1;
    else if (!leftClear && !rightClear) ai.reverseT = Math.max(ai.reverseT, 0.6);
    else diff = diff >= 0 ? 1 : -1;
  }

  // Unstick: reverse out with opposite lock.
  if (Math.abs(car.speed) < 3 && car.y < 0.1) ai.stuckT += dt;
  else ai.stuckT = 0;
  if (ai.stuckT > 0.9) {
    ai.reverseT = 0.8;
    ai.stuckT = 0;
  }
  if (ai.reverseT > 0) {
    ai.reverseT -= dt;
    out.throttle = -1;
    out.steer = diff >= 0 ? -1 : 1;
  } else {
    out.steer = clamp(diff * 2.4, -1, 1);
    // Brake into tight turns rather than orbiting the target forever.
    if (chasing && dist < 60 && Math.abs(diff) > 0.6) out.throttle = Math.abs(car.speed) > 14 ? -0.4 : 0.35;
    if (Math.abs(diff) > 2.3 && chasing && dist < 24) out.throttle = -0.6;
  }

  if (foe.alive && st.countdown <= 0) {
    const aimDiff = Math.abs(wrapAngle(Math.atan2(foe.x - car.x, foe.z - car.z) - car.heading));
    const sight = dist < 85 && hasLineOfSight(car.x, car.z, foe.x, foe.z);
    out.fire = sight && aimDiff < ai.fireCone + 0.04 + (dist < 20 ? 0.12 : 0);
    if (ai.nadeT <= 0 && car.nades > 0 && dist > 16 && dist < 50 && aimDiff < 0.35) {
      out.nade = !car.nadeHeld;
      ai.nadeT = ai.nadeEvery * (0.7 + rng() * 0.6);
    }
  }
  return out;
}

function updateCar(st, car, foe, inp, dt, events, rng) {
  if (car.moodT > 0) {
    car.moodT -= dt;
    if (car.moodT <= 0) car.mood = 'normal';
  }
  if (car.quip) {
    car.quip.t -= dt;
    if (car.quip.t <= 0) car.quip = null;
  }
  car.hitFlash = Math.max(0, car.hitFlash - dt);

  if (!car.alive) {
    // Tumbling wreck, then respawn.
    car.heading += car.spin * dt;
    car.vy -= GRAVITY * dt;
    car.y = Math.max(0, car.y + car.vy * dt);
    car.x += car.vx * dt * 0.5;
    car.z += car.vz * dt * 0.5;
    car.x = clamp(car.x, -ARENA_HALF + CAR_R, ARENA_HALF - CAR_R);
    car.z = clamp(car.z, -ARENA_HALF + CAR_R, ARENA_HALF - CAR_R);
    if (st.endTimer <= 0) {
      car.respawn -= dt;
      if (car.respawn <= 0) {
        respawnCar(st, car, foe);
        events.push({ type: 'respawn', slot: car.slot });
      }
    }
    return;
  }

  car.fireCd -= dt;
  car.invuln = Math.max(0, car.invuln - dt);
  car.turbo = Math.max(0, car.turbo - dt);
  car.triple = Math.max(0, car.triple - dt);
  car.stun = Math.max(0, car.stun - dt);
  if (car.nades < car.maxNades) {
    car.nadeRegen += dt;
    if (car.nadeRegen >= NADE_REGEN_SECS) {
      car.nades += 1;
      car.nadeRegen = 0;
    }
  } else {
    car.nadeRegen = 0;
  }

  const frozen = st.countdown > 0;
  const grounded = car.y <= 0.0001 && car.vy <= 0;
  let maxF = (car.turbo > 0 ? 58 : 38) * car.stats.speed;
  if (car.isAi && car.ai) maxF *= car.ai.speedMul;
  const thr = frozen ? 0 : clamp(inp.throttle || 0, -1, 1);
  const steer = frozen ? 0 : clamp(inp.steer || 0, -1, 1);

  if (grounded) {
    if (thr > 0) car.speed += (car.speed < 0 ? 90 : car.turbo > 0 ? 70 : 46) * thr * dt;
    else if (thr < 0) car.speed += (car.speed > 0 ? 80 : 32) * thr * dt;
    else car.speed -= car.speed * Math.min(1, 1.6 * dt);
    car.speed = clamp(car.speed, -18, maxF);
    const steerScale = clamp(Math.abs(car.speed) / 10, 0.3, 1);
    const dir = car.speed < -0.5 ? -1 : 1;
    car.heading += steer * 2.5 * steerScale * dir * dt;
  } else {
    car.heading += steer * 1.3 * dt;
  }
  car.heading = wrapAngle(car.heading + car.spin * dt);
  car.spin *= Math.exp(-3 * dt);

  const fx = Math.sin(car.heading);
  const fz = Math.cos(car.heading);
  const grip = (grounded ? 6.5 : 0.25) * (car.stun > 0 ? 0.15 : 1);
  const k = 1 - Math.exp(-grip * dt);
  car.vx += (fx * car.speed - car.vx) * k;
  car.vz += (fz * car.speed - car.vz) * k;
  car.x += car.vx * dt;
  car.z += car.vz * dt;

  if (car.y > 0 || car.vy > 0) {
    car.vy -= GRAVITY * dt;
    car.y += car.vy * dt;
    car.airTime += dt;
    if (car.y <= 0) {
      car.y = 0;
      if (car.vy < -12) {
        events.push({ type: 'land', slot: car.slot, power: -car.vy });
        spawnBurst(st, car.x, 0.3, car.z, ['#8a3dff', car.color], st.lite ? 4 : 10, 10, rng, 0.8);
        if (car.airTime > 0.9) announce(st, 'BIG AIR!', car.color, car.slot, 1);
      }
      car.vy = 0;
      car.airTime = 0;
    }
  }

  // Jump pads.
  if (car.y <= 0.0001) {
    for (const pad of JUMP_PADS) {
      if (Math.hypot(car.x - pad.x, car.z - pad.z) < pad.r) {
        car.vy = 21;
        car.y = 0.01;
        car.speed = Math.max(car.speed, 30);
        events.push({ type: 'jump', slot: car.slot });
        break;
      }
    }
  }

  // Arena fence.
  const lim = ARENA_HALF - CAR_R;
  const bounceAxis = (axis) => {
    const v = axis === 'x' ? 'vx' : 'vz';
    const impact = Math.abs(car[v]);
    car[v] *= -0.45;
    car.speed *= -0.3;
    if (impact > 14) events.push({ type: 'bump', slot: car.slot, power: impact });
  };
  if (car.x > lim) { car.x = lim; if (car.vx > 0) bounceAxis('x'); }
  if (car.x < -lim) { car.x = -lim; if (car.vx < 0) bounceAxis('x'); }
  if (car.z > lim) { car.z = lim; if (car.vz > 0) bounceAxis('z'); }
  if (car.z < -lim) { car.z = -lim; if (car.vz < 0) bounceAxis('z'); }

  // Obstacles (cars that are high enough sail over).
  for (const ob of OBSTACLES) {
    if (car.y >= ob.h) continue;
    const cx = clamp(car.x, ob.x - ob.hw, ob.x + ob.hw);
    const cz = clamp(car.z, ob.z - ob.hd, ob.z + ob.hd);
    let nx = car.x - cx;
    let nz = car.z - cz;
    let d = Math.hypot(nx, nz);
    if (d >= CAR_R) continue;
    if (d < 1e-4) {
      const ox = ob.hw - Math.abs(car.x - ob.x);
      const oz = ob.hd - Math.abs(car.z - ob.z);
      if (ox < oz) { nx = Math.sign(car.x - ob.x) || 1; nz = 0; d = -ox; }
      else { nx = 0; nz = Math.sign(car.z - ob.z) || 1; d = -oz; }
    } else {
      nx /= d;
      nz /= d;
    }
    const push = CAR_R - d;
    car.x += nx * push;
    car.z += nz * push;
    const vn = car.vx * nx + car.vz * nz;
    if (vn < 0) {
      car.vx -= 1.45 * vn * nx;
      car.vz -= 1.45 * vn * nz;
      const headOn = fx * nx + fz * nz < -0.35;
      car.speed *= headOn ? -0.35 : 0.85;
      if (-vn > 14) events.push({ type: 'bump', slot: car.slot, power: -vn });
    }
  }

  if (frozen) return;

  // Blaster: alternating barrels, light aim assist toward the foe.
  if (inp.fire && car.fireCd <= 0) {
    car.fireCd = car.stats.fire;
    car.gunSide = -car.gunSide;
    let aimH = car.heading;
    if (foe.alive) {
      const toFoe = Math.atan2(foe.x - car.x, foe.z - car.z);
      const off = wrapAngle(toFoe - car.heading);
      if (Math.abs(off) < 0.12 && Math.hypot(foe.x - car.x, foe.z - car.z) < 85) aimH = car.heading + off * 0.8;
    }
    const spread = car.triple > 0 ? [-0.11, 0, 0.11] : [0];
    const rx = Math.cos(car.heading);
    const rz = -Math.sin(car.heading);
    for (const a of spread) {
      const h = aimH + a;
      st.bullets.push({
        x: car.x + fx * 2.8 + rx * car.gunSide * 0.9,
        z: car.z + fz * 2.8 + rz * car.gunSide * 0.9,
        y: car.y + 1.1,
        px: car.x,
        pz: car.z,
        vx: Math.sin(h) * BULLET_SPEED + car.vx * 0.3,
        vz: Math.cos(h) * BULLET_SPEED + car.vz * 0.3,
        owner: car.slot,
        colour: car.color,
        life: 1.0
      });
    }
    st.stats.shots += car.slot === 0 ? 1 : 0;
    events.push({ type: 'shoot', slot: car.slot });
  }

  // Grenade: one per press.
  const wantNade = Boolean(inp.nade);
  if (wantNade && !car.nadeHeld && car.nades > 0) {
    car.nades -= 1;
    st.nades.push({
      x: car.x + fx * 2.5,
      z: car.z + fz * 2.5,
      y: car.y + 2.2,
      vx: fx * 36 + car.vx * 0.8,
      vz: fz * 36 + car.vz * 0.8,
      vy: 14 + Math.max(0, car.vy),
      owner: car.slot,
      fuse: 1.6,
      age: 0
    });
    events.push({ type: 'throw', slot: car.slot });
  }
  car.nadeHeld = wantNade;
}

function explode(st, g, events, rng) {
  spawnBurst(st, g.x, g.y, g.z, ['#ffb800', '#ff6a00', '#ff2e88', '#ffffff'], st.lite ? 16 : 40, 30, rng, 1.6);
  st.shake = Math.max(st.shake, 0.7);
  events.push({ type: 'boom', x: g.x, z: g.z, owner: g.owner });
  for (const c of st.cars) {
    if (!c.alive || c.invuln > 0) continue;
    const d = Math.hypot(c.x - g.x, c.y + 1 - g.y, c.z - g.z);
    if (d >= NADE_BLAST_R) continue;
    const f = 1 - d / NADE_BLAST_R;
    let nx = c.x - g.x;
    let nz = c.z - g.z;
    const n = Math.hypot(nx, nz);
    if (n < 0.01) {
      const a = rng() * Math.PI * 2;
      nx = Math.cos(a);
      nz = Math.sin(a);
    } else {
      nx /= n;
      nz /= n;
    }
    c.vx += nx * 34 * f;
    c.vz += nz * 34 * f;
    c.vy = Math.max(c.vy, 9 + 14 * f);
    c.y = Math.max(c.y, 0.01);
    c.stun = 0.7;
    c.spin = (rng() < 0.5 ? -1 : 1) * (4 + 6 * f);
    const self = c.slot === g.owner;
    const dmg = Math.round((10 + 42 * f) * (self ? 0.5 : 1));
    if (!self) {
      st.stats.nadeHits += g.owner === 0 ? 1 : 0;
      if (dmg >= 36) announce(st, 'DIRECT HIT!', st.cars[g.owner]?.color || '#ffffff', g.owner, 1.1);
      if (st.mode === '1p' && g.owner === 0) st.score += 25;
    }
    damageCar(st, c, dmg, g.owner, 'nade', events, rng);
  }
}

function updateProjectiles(st, dt, events, rng) {
  // Bullets.
  const keep = [];
  for (const b of st.bullets) {
    b.px = b.x;
    b.pz = b.z;
    b.life -= dt;
    let dead = b.life <= 0;
    // Two sub-steps so fast bolts can't skip through a car.
    for (let s = 0; s < 2 && !dead; s += 1) {
      b.x += b.vx * dt * 0.5;
      b.z += b.vz * dt * 0.5;
      if (Math.abs(b.x) > ARENA_HALF || Math.abs(b.z) > ARENA_HALF || insideObstacle(b.x, b.z, b.y)) {
        dead = true;
        spawnBurst(st, b.x, b.y, b.z, [b.colour, '#ffffff'], st.lite ? 2 : 5, 9, rng, 0.6);
        break;
      }
      for (const c of st.cars) {
        if (c.slot === b.owner || !c.alive) continue;
        if (Math.hypot(c.x - b.x, c.z - b.z) < CAR_R + 0.35 && b.y > c.y - 0.5 && b.y < c.y + 2.8) {
          dead = true;
          spawnBurst(st, b.x, b.y, b.z, [b.colour, '#ffffff', '#ffb800'], st.lite ? 3 : 7, 12, rng, 0.7);
          damageCar(st, c, st.cars[b.owner]?.triple > 0 ? 4 : 5, b.owner, 'blaster', events, rng);
          break;
        }
      }
    }
    if (!dead) keep.push(b);
  }
  st.bullets = keep;

  // Grenades.
  const live = [];
  for (const g of st.nades) {
    g.age += dt;
    g.fuse -= dt;
    g.vy -= GRAVITY * dt;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    g.z += g.vz * dt;
    if (g.y < 0.35) {
      g.y = 0.35;
      if (g.vy < 0) {
        g.vy = -g.vy * 0.45;
        if (g.vy < 2) g.vy = 0;
        g.vx *= 0.72;
        g.vz *= 0.72;
      }
    }
    const lim = ARENA_HALF - 0.5;
    if (Math.abs(g.x) > lim) { g.x = Math.sign(g.x) * lim; g.vx = -g.vx * 0.6; }
    if (Math.abs(g.z) > lim) { g.z = Math.sign(g.z) * lim; g.vz = -g.vz * 0.6; }
    const ob = insideObstacle(g.x, g.z, g.y);
    if (ob) {
      const ox = ob.hw - Math.abs(g.x - ob.x);
      const oz = ob.hd - Math.abs(g.z - ob.z);
      if (ox < oz) { g.x = ob.x + Math.sign(g.x - ob.x) * (ob.hw + 0.05); g.vx = -g.vx * 0.6; }
      else { g.z = ob.z + Math.sign(g.z - ob.z) * (ob.hd + 0.05); g.vz = -g.vz * 0.6; }
    }
    for (const c of st.cars) {
      if (!c.alive || (c.slot === g.owner && g.age < 0.5)) continue;
      if (Math.hypot(c.x - g.x, c.y + 1 - g.y, c.z - g.z) < CAR_R + 0.6) g.fuse = 0;
    }
    if (g.fuse <= 0) explode(st, g, events, rng);
    else live.push(g);
  }
  st.nades = live;
}

function updateCarCollision(st, events, rng) {
  const [a, b] = st.cars;
  st.ramCd = Math.max(0, st.ramCd);
  if (!a.alive || !b.alive || Math.abs(a.y - b.y) > 2) return;
  let nx = b.x - a.x;
  let nz = b.z - a.z;
  const d = Math.hypot(nx, nz);
  if (d >= CAR_R * 2 || d < 1e-4) return;
  nx /= d;
  nz /= d;
  const push = (CAR_R * 2 - d) / 2;
  a.x -= nx * push;
  a.z -= nz * push;
  b.x += nx * push;
  b.z += nz * push;
  const aTo = a.vx * nx + a.vz * nz;
  const bTo = -(b.vx * nx + b.vz * nz);
  const rel = aTo + bTo;
  if (rel <= 0) return;
  // Swap the closing velocities (equal masses) with a little extra bounce.
  const j = rel * 0.6;
  a.vx -= nx * j;
  a.vz -= nz * j;
  b.vx += nx * j;
  b.vz += nz * j;
  a.speed *= 0.6;
  b.speed *= 0.6;
  events.push({ type: 'bump', slot: 0, power: rel });
  if (rel > 24 && st.ramCd <= 0) {
    st.ramCd = 0.6;
    const attacker = aTo >= bTo ? a : b;
    const victim = attacker === a ? b : a;
    const dmg = Math.round((rel - 18) * 0.9);
    victim.stun = 0.4;
    victim.spin = (rng() < 0.5 ? -1 : 1) * 5;
    if (dmg >= 12) announce(st, 'RAM JAM!', attacker.color, attacker.slot, 1);
    damageCar(st, victim, dmg, attacker.slot, 'ram', events, rng);
  }
}

function updatePickups(st, dt, events, rng) {
  for (const p of st.pickups) {
    if (!p.active) {
      p.cd -= dt;
      if (p.cd <= 0) {
        p.active = true;
        p.type = pick(PICKUP_TYPES, rng);
      }
      continue;
    }
    for (const c of st.cars) {
      if (!c.alive || c.y > 3 || Math.hypot(c.x - p.x, c.z - p.z) > 3.8) continue;
      p.active = false;
      p.cd = PICKUP_COOLDOWN;
      let label;
      if (p.type === 'nade') {
        c.nades = Math.min(c.maxNades + 3, c.nades + 2);
        label = '+2 GRENADES';
      } else if (p.type === 'health') {
        c.hp = Math.min(c.maxHp, c.hp + 40);
        label = 'REPAIRED!';
      } else if (p.type === 'turbo') {
        c.turbo = 6;
        label = 'TURBO!';
      } else {
        c.triple = 8;
        label = 'TRIPLE SHOT!';
      }
      if (st.mode === '1p' && c.slot === 0) st.score += 50;
      announce(st, label, c.color, c.slot, 1.1);
      events.push({ type: 'pickup', slot: c.slot, kind: p.type });
      break;
    }
  }
}

function updateParticles(st, dt) {
  const keep = [];
  for (const p of st.particles) {
    p.life -= dt;
    if (p.life <= 0) continue;
    p.vy -= 22 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    if (p.y < 0.05) {
      p.y = 0.05;
      p.vy = -p.vy * 0.3;
      p.vx *= 0.7;
      p.vz *= 0.7;
    }
    keep.push(p);
  }
  st.particles = keep;
}

/**
 * Advances the match by dt seconds. inputs = [p1Input, p2Input]; CPU cars ignore theirs.
 * Returns a list of events for sound and UI.
 */
export function stepWreckers(st, inputs = [], dt = 1 / 60, rng = Math.random) {
  const events = [];
  if (!st || st.status !== 'playing') return events;
  st.time += dt;
  st.shake = Math.max(0, st.shake - dt * 2.2);
  st.ramCd -= dt;
  st.announcements = st.announcements.filter((a) => {
    a.ttl -= dt;
    return a.ttl > 0;
  });

  if (st.countdown > 0) {
    const before = Math.ceil(st.countdown);
    st.countdown -= dt;
    const after = Math.ceil(st.countdown);
    if (st.countdown <= 0) {
      announce(st, 'WRECK EM!', '#ffb800', 'all', 1.1);
      events.push({ type: 'go' });
    } else if (after !== before) {
      events.push({ type: 'count', n: after });
    }
  }

  const [p1, p2] = st.cars;
  const in1 = p1.isAi ? aiControl(st, p1, p2, dt, rng) : inputs[0] || NO_INPUT;
  const in2 = p2.isAi ? aiControl(st, p2, p1, dt, rng) : inputs[1] || NO_INPUT;
  updateCar(st, p1, p2, in1, dt, events, rng);
  updateCar(st, p2, p1, in2, dt, events, rng);
  updateCarCollision(st, events, rng);
  updateProjectiles(st, dt, events, rng);
  updatePickups(st, dt, events, rng);
  updateParticles(st, dt);

  if (st.endTimer > 0) {
    st.endTimer -= dt;
    if (st.endTimer <= 0) {
      st.status = 'over';
      events.push({ type: 'matchover', winner: st.winner });
    }
  }
  return events;
}
