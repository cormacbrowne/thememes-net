export const VOID_WIDTH = 480;
export const VOID_HEIGHT = 480;
export const VOID_BEST_SCORE_KEY = 'thememes_void_best_v1';

const ROCK_RADIUS_BY_SIZE = { 3: 36, 2: 21, 1: 12 };
const ROCK_SCORE_BY_SIZE = { 3: 100, 2: 180, 1: 250 };
const ROCK_COLORS_BY_SIZE = { 3: '#19f0ff', 2: '#c084fc', 1: '#ff3ea5' };

export const POWERUP_TYPES = ['spread', 'shield', 'hyperdrive'];
export const MEME_FRAG_TAGS = ['LOL', 'GG', '404', 'BONK'];
const BOSS_LABELS = ['404 CORE', 'LAG TITAN', 'NULL DRIFT', 'BUFFER BOSS'];

const POWERUP_META = {
  spread: { label: 'SPREAD', color: '#19f0ff' },
  shield: { label: 'SHIELD', color: '#39ff88' },
  hyperdrive: { label: 'HYPER', color: '#ff3ea5' }
};

export function wrapCoord(value, max) {
  if (value < 0) return value + max;
  if (value >= max) return value - max;
  return value;
}

function buildRockPolygon(radius, rng, vertexCount = 9) {
  const verts = [];
  for (let i = 0; i < vertexCount; i += 1) {
    const ang = (Math.PI * 2 * i) / vertexCount;
    const jitter = radius * (0.72 + rng() * 0.45);
    verts.push({ x: Math.cos(ang) * jitter, y: Math.sin(ang) * jitter });
  }
  return verts;
}

export function createRock({ x, y, vx, vy, size = 3, tag = null, rng = Math.random }) {
  const radius = ROCK_RADIUS_BY_SIZE[size] || 36;
  return {
    x: wrapCoord(x, VOID_WIDTH),
    y: wrapCoord(y, VOID_HEIGHT),
    vx,
    vy,
    size,
    radius,
    color: tag ? '#ff3ea5' : (ROCK_COLORS_BY_SIZE[size] || '#19f0ff'),
    angle: rng() * Math.PI * 2,
    rotSpeed: (rng() - 0.5) * 2.2,
    isBoss: false,
    hp: 1,
    maxHp: 1,
    tag,
    vertices: buildRockPolygon(radius, rng)
  };
}

export function createBossRock({ x, y, wave = 3, rng = Math.random }) {
  const radius = 44;
  const maxHp = 5 + Math.floor(Math.max(1, wave) / 3) * 3;
  const ang = rng() * Math.PI * 2;
  const spd = 44 + wave * 4;
  return {
    x: wrapCoord(x, VOID_WIDTH),
    y: wrapCoord(y, VOID_HEIGHT),
    vx: Math.cos(ang) * spd,
    vy: Math.sin(ang) * spd,
    size: 4,
    radius,
    color: '#ff3ea5',
    angle: 0,
    rotSpeed: 0.65,
    isBoss: true,
    hp: maxHp,
    maxHp,
    tag: BOSS_LABELS[(Math.floor(wave / 3) - 1) % BOSS_LABELS.length],
    vertices: buildRockPolygon(radius, rng, 12)
  };
}

export function spawnPowerUp(state, x, y, typeOverride = null, rng = Math.random) {
  if (!state) return null;
  if (!Array.isArray(state.powerUps)) state.powerUps = [];
  if (state.powerUps.length >= 3) return null;
  const type = typeOverride || POWERUP_TYPES[Math.floor(rng() * POWERUP_TYPES.length)] || 'spread';
  const meta = POWERUP_META[type] || POWERUP_META.spread;
  const ang = rng() * Math.PI * 2;
  const item = {
    type,
    label: meta.label,
    color: meta.color,
    x: wrapCoord(x, VOID_WIDTH),
    y: wrapCoord(y, VOID_HEIGHT),
    vx: Math.cos(ang) * 24,
    vy: Math.sin(ang) * 24,
    radius: 13,
    life: 11.0,
    maxLife: 11.0
  };
  state.powerUps.push(item);
  return item;
}

export function spawnWaveRocks(wave = 1, safeCenter = { x: VOID_WIDTH / 2, y: VOID_HEIGHT / 2 }, rng = Math.random) {
  const count = Math.min(9, 3 + wave);
  const rocks = [];
  const baseSpeed = 46 + wave * 9;

  if (wave >= 3 && wave % 3 === 0) {
    let bx = rng() * VOID_WIDTH;
    let by = rng() * VOID_HEIGHT;
    let guard = 0;
    while (Math.hypot(bx - safeCenter.x, by - safeCenter.y) < 145 && guard < 12) {
      bx = rng() * VOID_WIDTH;
      by = rng() * VOID_HEIGHT;
      guard += 1;
    }
    rocks.push(createBossRock({ x: bx, y: by, wave, rng }));
  }

  for (let i = 0; i < count; i += 1) {
    let x = rng() * VOID_WIDTH;
    let y = rng() * VOID_HEIGHT;
    // Keep asteroids safely clear of ship spawn radius
    let guard = 0;
    while (Math.hypot(x - safeCenter.x, y - safeCenter.y) < 120 && guard < 12) {
      x = rng() * VOID_WIDTH;
      y = rng() * VOID_HEIGHT;
      guard += 1;
    }
    const ang = rng() * Math.PI * 2;
    const spd = baseSpeed * (0.75 + rng() * 0.55);
    rocks.push(
      createRock({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3,
        rng
      })
    );
  }
  return rocks;
}

export function createInitialVectorVoidState({ wave = 1, rng = Math.random } = {}) {
  const center = { x: VOID_WIDTH / 2, y: VOID_HEIGHT / 2 };
  return {
    status: 'playing', // 'playing' | 'paused' | 'gameover'
    score: 0,
    lives: 3,
    wave,
    comboCount: 0,
    comboMultiplier: 1,
    comboTimer: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    ship: {
      x: center.x,
      y: center.y,
      vx: 0,
      vy: 0,
      aimAngle: -Math.PI / 2,
      radius: 13,
      invulnTimer: 1.8,
      thrusting: false,
      spreadTimer: 0,
      hyperTimer: 0,
      shieldHits: 0
    },
    bullets: [],
    rocks: spawnWaveRocks(wave, center, rng),
    powerUps: [],
    sparks: [],
    trails: [],
    rings: [],
    popups: [],
    sfxEvents: [],
    fireCooldown: 0,
    animClock: 0,
    rng
  };
}

function emitVectorSparks(state, x, y, color, count = 10) {
  const cap = state.litePerf ? 24 : 84;
  for (let i = 0; i < count; i += 1) {
    if (state.sparks.length >= cap) state.sparks.shift();
    const ang = (Math.PI * 2 * i) / count;
    const spd = 75 + (i % 3) * 55;
    state.sparks.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      color,
      life: 0.48,
      maxLife: 0.48
    });
  }
}

function emitShockRing(state, x, y, color, maxRadius = 46) {
  if (!Array.isArray(state.rings)) state.rings = [];
  if (state.rings.length >= 10) state.rings.shift();
  state.rings.push({ x, y, color, maxRadius, life: 0.36, maxLife: 0.36 });
}

function emitPopup(state, x, y, text, color = '#19f0ff') {
  if (!Array.isArray(state.popups)) state.popups = [];
  if (state.popups.length >= 12) state.popups.shift();
  state.popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
}

function registerComboKill(state) {
  state.comboCount = (state.comboCount || 0) + 1;
  state.comboTimer = 2.8;
  state.comboMultiplier = Math.min(8, 1 + Math.floor(state.comboCount / 3));
  return state.comboMultiplier;
}

export function splitVectorRock(rock, rng = Math.random) {
  if (!rock) return [];
  if (rock.isBoss) {
    const children = [];
    for (let i = 0; i < 4; i += 1) {
      const ang = (Math.PI * 2 * i) / 4 + (rng() - 0.5) * 0.35;
      const spd = 125 + rng() * 55;
      children.push(
        createRock({
          x: rock.x + Math.cos(ang) * 16,
          y: rock.y + Math.sin(ang) * 16,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 1,
          tag: MEME_FRAG_TAGS[i % MEME_FRAG_TAGS.length],
          rng
        })
      );
    }
    return children;
  }
  if (rock.size <= 1) return [];
  const nextSize = rock.size - 1;
  const baseSpeed = Math.hypot(rock.vx, rock.vy) || 60;
  const baseAng = Math.atan2(rock.vy, rock.vx);
  const children = [];
  for (const offset of [-0.65, 0.65]) {
    const ang = baseAng + offset + (rng() - 0.5) * 0.25;
    const spd = Math.min(210, baseSpeed * 1.32);
    children.push(
      createRock({
        x: rock.x + Math.cos(ang) * 8,
        y: rock.y + Math.sin(ang) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: nextSize,
        rng
      })
    );
  }
  return children;
}

export function stepVectorVoidState(state, input = {}, dt = 0.016, rngOverride = null) {
  if (!state) return state;
  state.sfxEvents = [];

  if (state.status !== 'playing') {
    return state;
  }

  const rng = rngOverride || state.rng || Math.random;
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  state.animClock += clampedDt;
  state.fireCooldown = Math.max(0, state.fireCooldown - clampedDt);
  state.litePerf = Boolean(input.litePerf);
  if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - clampedDt);

  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - clampedDt);
    if (state.comboTimer <= 0) {
      state.comboCount = 0;
      state.comboMultiplier = 1;
    }
  }

  const ship = state.ship;
  if (ship.invulnTimer > 0) {
    ship.invulnTimer = Math.max(0, ship.invulnTimer - clampedDt);
  }
  if (ship.spreadTimer > 0) {
    ship.spreadTimer = Math.max(0, ship.spreadTimer - clampedDt);
  }
  if (ship.hyperTimer > 0) {
    ship.hyperTimer = Math.max(0, ship.hyperTimer - clampedDt);
  }

  // Twin-stick Left Stick / WASD translational thrust + zero-G inertia damping
  const mx = Number(input.moveX || 0);
  const my = Number(input.moveY || 0);
  const moveMag = Math.hypot(mx, my);
  ship.thrusting = moveMag > 0.12;
  const isHyper = ship.hyperTimer > 0;

  if (ship.thrusting) {
    const nx = mx / Math.max(1, moveMag);
    const ny = my / Math.max(1, moveMag);
    const thrustAccel = isHyper ? 660 : 490;
    ship.vx += nx * thrustAccel * Math.min(1, moveMag) * clampedDt;
    ship.vy += ny * thrustAccel * Math.min(1, moveMag) * clampedDt;
    if (Math.hypot(input.aimX || 0, input.aimY || 0) <= 0.15) {
      ship.aimAngle = Math.atan2(ny, nx);
    }
    if (!Array.isArray(state.trails)) state.trails = [];
    const trailCap = state.litePerf ? 8 : 26;
    if (state.trails.length >= trailCap) state.trails.shift();
    state.trails.push({
      x: wrapCoord(ship.x - Math.cos(ship.aimAngle) * 14, VOID_WIDTH),
      y: wrapCoord(ship.y - Math.sin(ship.aimAngle) * 14, VOID_HEIGHT),
      color: isHyper ? '#ff3ea5' : '#19f0ff',
      life: 0.28,
      maxLife: 0.28
    });
  }

  // Gentle space damping so ship feels agile on touch & desktop
  const damping = Math.pow(0.28, clampedDt);
  ship.vx *= damping;
  ship.vy *= damping;

  const maxSpeed = isHyper ? 360 : 270;
  const curSpd = Math.hypot(ship.vx, ship.vy);
  if (curSpd > maxSpeed) {
    ship.vx = (ship.vx / curSpd) * maxSpeed;
    ship.vy = (ship.vy / curSpd) * maxSpeed;
  }

  ship.x = wrapCoord(ship.x + ship.vx * clampedDt, VOID_WIDTH);
  ship.y = wrapCoord(ship.y + ship.vy * clampedDt, VOID_HEIGHT);

  // Power-ups movement & pickup (resolved before firing so spread/hyper activate immediately)
  if (!Array.isArray(state.powerUps)) state.powerUps = [];
  for (let p = state.powerUps.length - 1; p >= 0; p -= 1) {
    const pu = state.powerUps[p];
    pu.x = wrapCoord(pu.x + pu.vx * clampedDt, VOID_WIDTH);
    pu.y = wrapCoord(pu.y + pu.vy * clampedDt, VOID_HEIGHT);
    pu.life -= clampedDt;
    if (pu.life <= 0) {
      state.powerUps.splice(p, 1);
      continue;
    }
    if (Math.hypot(pu.x - ship.x, pu.y - ship.y) <= ship.radius + pu.radius) {
      if (pu.type === 'spread') ship.spreadTimer = Math.max(ship.spreadTimer, 8.0);
      else if (pu.type === 'shield') ship.shieldHits = 1;
      else if (pu.type === 'hyperdrive') ship.hyperTimer = Math.max(ship.hyperTimer, 7.0);
      state.score += 120 * (state.comboMultiplier || 1);
      emitShockRing(state, pu.x, pu.y, pu.color, 44);
      emitPopup(state, pu.x, pu.y - 10, `${pu.label} ONLINE!`, pu.color);
      state.sfxEvents.push('powerUp');
      state.powerUps.splice(p, 1);
    }
  }

  const fireHyper = ship.hyperTimer > 0;

  // Right Stick / Arrow / Mouse Aiming & Fire
  const ax = Number(input.aimX || 0);
  const ay = Number(input.aimY || 0);
  const aimMag = Math.hypot(ax, ay);
  if (aimMag > 0.15) {
    ship.aimAngle = Math.atan2(ay, ax);
  }

  const wantsFire = Boolean(input.fire) || aimMag > 0.28;
  if (wantsFire && state.fireCooldown <= 0) {
    const bulletSpeed = fireHyper ? 560 : 480;
    const hasSpread = ship.spreadTimer > 0 || fireHyper;
    const angles = hasSpread
      ? [ship.aimAngle - 0.18, ship.aimAngle, ship.aimAngle + 0.18]
      : [ship.aimAngle];
    for (let i = 0; i < angles.length; i += 1) {
      const ang = angles[i];
      state.bullets.push({
        x: wrapCoord(ship.x + Math.cos(ang) * 16, VOID_WIDTH),
        y: wrapCoord(ship.y + Math.sin(ang) * 16, VOID_HEIGHT),
        vx: Math.cos(ang) * bulletSpeed + ship.vx * 0.25,
        vy: Math.sin(ang) * bulletSpeed + ship.vy * 0.25,
        life: 0.92,
        radius: hasSpread ? 3.4 : 3,
        color: fireHyper ? '#ff3ea5' : '#19f0ff'
      });
    }
    state.fireCooldown = fireHyper ? 0.085 : 0.15;
    state.sfxEvents.push('shoot');
  }

  // Advance & wrap bullets
  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const b = state.bullets[i];
    b.x = wrapCoord(b.x + b.vx * clampedDt, VOID_WIDTH);
    b.y = wrapCoord(b.y + b.vy * clampedDt, VOID_HEIGHT);
    b.life -= clampedDt;
    if (b.life <= 0) state.bullets.splice(i, 1);
  }

  // Advance & wrap rocks + bullet collision / splitting
  for (let r = state.rocks.length - 1; r >= 0; r -= 1) {
    const rock = state.rocks[r];
    rock.x = wrapCoord(rock.x + rock.vx * clampedDt, VOID_WIDTH);
    rock.y = wrapCoord(rock.y + rock.vy * clampedDt, VOID_HEIGHT);
    rock.angle += rock.rotSpeed * clampedDt;

    let destroyed = false;
    for (let bi = state.bullets.length - 1; bi >= 0; bi -= 1) {
      const b = state.bullets[bi];
      const dist = Math.hypot(b.x - rock.x, b.y - rock.y);
      if (dist <= rock.radius + b.radius) {
        state.bullets.splice(bi, 1);
        if (rock.isBoss && rock.hp > 1) {
          rock.hp -= 1;
          state.score += 40 * (state.comboMultiplier || 1);
          emitVectorSparks(state, b.x, b.y, '#ff3ea5', 6);
          state.sfxEvents.push('bossHit');
          break;
        }
        state.rocks.splice(r, 1);
        const mult = registerComboKill(state);
        const basePts = rock.isBoss ? 600 : (ROCK_SCORE_BY_SIZE[rock.size] || 100);
        const pts = basePts * mult;
        state.score += pts;
        emitVectorSparks(state, rock.x, rock.y, rock.color, rock.isBoss ? 18 : 10);
        emitShockRing(state, rock.x, rock.y, rock.color, rock.isBoss ? 72 : 38);
        emitPopup(
          state,
          rock.x,
          rock.y,
          mult > 1 ? `+${pts} ${mult}x` : `+${pts}`,
          rock.isBoss ? '#ff3ea5' : rock.color
        );
        state.shakeTimer = Math.max(state.shakeTimer || 0, rock.isBoss ? 0.35 : 0.12);
        state.shakeIntensity = Math.max(state.shakeIntensity || 0, rock.isBoss ? 7 : 3);

        const kids = splitVectorRock(rock, rng);
        for (let k = 0; k < kids.length; k += 1) {
          state.rocks.push(kids[k]);
        }
        if (rock.isBoss) {
          spawnPowerUp(state, rock.x, rock.y, null, rng);
          state.sfxEvents.push('bossClear');
        } else {
          if (rock.size >= 2 && !rock.tag && rng() < 0.16) {
            spawnPowerUp(state, rock.x, rock.y, null, rng);
          }
          state.sfxEvents.push(kids.length > 0 ? 'split' : 'shatter');
        }
        destroyed = true;
        break;
      }
    }
    if (destroyed) continue;

    // Ship collision
    if (ship.invulnTimer <= 0) {
      const shipDist = Math.hypot(ship.x - rock.x, ship.y - rock.y);
      if (shipDist <= ship.radius + rock.radius * 0.85) {
        if (ship.shieldHits > 0) {
          ship.shieldHits = 0;
          ship.invulnTimer = 1.4;
          emitShockRing(state, ship.x, ship.y, '#39ff88', 54);
          emitPopup(state, ship.x, ship.y - 14, 'SHIELD ABSORBED!', '#39ff88');
          state.sfxEvents.push('shieldHit');
          continue;
        }
        emitVectorSparks(state, ship.x, ship.y, '#ef4444', 16);
        emitShockRing(state, ship.x, ship.y, '#ef4444', 58);
        state.shakeTimer = 0.32;
        state.shakeIntensity = 6;
        state.comboCount = 0;
        state.comboMultiplier = 1;
        state.comboTimer = 0;
        state.lives -= 1;
        if (state.lives <= 0) {
          state.status = 'gameover';
          state.sfxEvents.push('gameOver');
          return state;
        }
        ship.x = VOID_WIDTH / 2;
        ship.y = VOID_HEIGHT / 2;
        ship.vx = 0;
        ship.vy = 0;
        ship.invulnTimer = 2.4;
        state.sfxEvents.push('shipHit');
      }
    }
  }

  // Wave clear -> advance sector
  if (state.rocks.length === 0 && state.status === 'playing') {
    state.score += 300 * state.wave;
    state.wave += 1;
    ship.invulnTimer = Math.max(ship.invulnTimer, 2.0);
    state.rocks = spawnWaveRocks(state.wave, { x: ship.x, y: ship.y }, rng);
    emitPopup(state, VOID_WIDTH / 2, VOID_HEIGHT / 2 - 26, `SECTOR ${state.wave}`, '#19f0ff');
    state.sfxEvents.push('waveClear');
  }

  // Sparks, trails, shock rings & popups
  for (let i = state.sparks.length - 1; i >= 0; i -= 1) {
    const sp = state.sparks[i];
    sp.x = wrapCoord(sp.x + sp.vx * clampedDt, VOID_WIDTH);
    sp.y = wrapCoord(sp.y + sp.vy * clampedDt, VOID_HEIGHT);
    sp.life -= clampedDt;
    if (sp.life <= 0) state.sparks.splice(i, 1);
  }
  for (let i = state.trails.length - 1; i >= 0; i -= 1) {
    state.trails[i].life -= clampedDt;
    if (state.trails[i].life <= 0) state.trails.splice(i, 1);
  }
  for (let i = state.rings.length - 1; i >= 0; i -= 1) {
    state.rings[i].life -= clampedDt;
    if (state.rings[i].life <= 0) state.rings.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i -= 1) {
    const pop = state.popups[i];
    pop.y -= 18 * clampedDt;
    pop.life -= clampedDt;
    if (pop.life <= 0) state.popups.splice(i, 1);
  }

  return state;
}
