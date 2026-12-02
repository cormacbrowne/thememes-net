import { getTrendingMemes } from './memeFeedBridge';

// ==========================================
// PHASE 33.19: "MEME INVADERS '86" PURE ENGINE
// Deterministic 60fps wave shooter engine:
//   - 5 rows x 8 columns descending emoji/meme sprites
//   - 4 crumbling pixel-block shields
//   - Mystery bonus saucer
//   - Every 5th wave: Boss built from the day's top APPROVED meme
// ==========================================

export const INVADERS_WIDTH = 480;
export const INVADERS_HEIGHT = 600;
export const INVADER_BEST_SCORE_KEY = 'tm_invaders_highscore_v1';
export const BOSS_WAVE_INTERVAL = 5;

export const PLAYER_WIDTH = 44;
export const PLAYER_HEIGHT = 20;
export const PLAYER_Y = 554;
export const PLAYER_SPEED = 320;
export const PLAYER_FIRE_COOLDOWN = 0.24;
export const PLAYER_RAPID_COOLDOWN = 0.13;

export const SHIELD_COLS = 8;
export const SHIELD_ROWS = 5;
export const SHIELD_CELL_W = 6;
export const SHIELD_CELL_H = 6;
export const SHIELD_WIDTH = SHIELD_COLS * SHIELD_CELL_W; // 48
export const SHIELD_HEIGHT = SHIELD_ROWS * SHIELD_CELL_H; // 30
export const SHIELD_Y = 472;

export const INVADER_ROW_TIERS = [
  { id: 'alien', glyph: '👾', points: 50, color: '#00f3ff', label: 'Synth Invader' },
  { id: 'frog', glyph: '🐸', points: 40, color: '#4ade80', label: 'Pepoid Scout' },
  { id: 'moai', glyph: '🗿', points: 30, color: '#c084fc', label: 'Sigma Monolith' },
  { id: 'fire', glyph: '🔥', points: 20, color: '#fb923c', label: 'Hot Take Drone' },
  { id: 'laugh', glyph: '😂', points: 10, color: '#facc15', label: 'Ratio Grunt' }
];

// Arch-shaped 5x8 shield template (1 = intact block, 0 = arch cutout)
const SHIELD_TEMPLATE = [
  [0, 1, 1, 1, 1, 1, 1, 0],
  [1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 0, 0, 1, 1, 1],
  [1, 1, 0, 0, 0, 0, 1, 1]
];

export function isBossWave(wave) {
  const n = Math.floor(Number(wave));
  return Number.isFinite(n) && n >= BOSS_WAVE_INTERVAL && n % BOSS_WAVE_INTERVAL === 0;
}

/**
 * Strictly select ONLY approved memes via memeFeedBridge.getTrendingMemes()
 * so rejected/pending uploads never appear on the wave-5n Boss Sprite.
 */
export function selectDailyTopApprovedMeme(memes = []) {
  if (!Array.isArray(memes) || memes.length === 0) return null;
  const approvedOnly = memes.filter(
    (m) =>
      m &&
      (!m.status || m.status === 'approved') &&
      typeof (m.image_url || m.poster_url) === 'string' &&
      String(m.image_url || m.poster_url).trim().length > 0
  );
  if (approvedOnly.length === 0) return null;
  const top = getTrendingMemes(approvedOnly, 1)[0];
  if (!top) return null;
  return {
    id: top.id,
    title: String(top.title || 'Top Daily Meme').slice(0, 48),
    authorName: String(top.author_name || 'TheMemesHQ').replace(/^@+/, ''),
    imageUrl: top.image_url || top.poster_url,
    score: Number(top.score || 0)
  };
}

export function createCrumblingShields() {
  const xs = [54, 158, 274, 378];
  return xs.map((x, idx) => ({
    id: `shield-${idx}`,
    x,
    y: SHIELD_Y,
    cells: SHIELD_TEMPLATE.map((row) => [...row])
  }));
}

export function createWaveFormation(wave = 1, bossMeme = null) {
  const cleanWave = Math.max(1, Math.floor(Number(wave) || 1));

  if (isBossWave(cleanWave)) {
    const bossTier = Math.max(1, Math.floor(cleanWave / BOSS_WAVE_INTERVAL));
    const maxHp = 22 + (bossTier - 1) * 10;
    const boss = {
      id: `boss-w${cleanWave}`,
      wave: cleanWave,
      x: INVADERS_WIDTH / 2 - 58,
      y: 78,
      width: 116,
      height: 86,
      vx: 76 + bossTier * 12,
      hp: maxHp,
      maxHp,
      hitFlash: 0,
      fireTimer: 1.0,
      title: bossMeme?.title || `WAVE ${cleanWave} OVERLORD`,
      authorName: bossMeme?.authorName || 'TheMemesHQ',
      imageUrl: bossMeme?.imageUrl || null
    };
    const escorts = [
      {
        id: `escort-l-${cleanWave}`,
        row: 0,
        col: 0,
        x: 78,
        y: 184,
        width: 32,
        height: 28,
        glyph: '🛸',
        points: 120,
        color: '#00f3ff',
        alive: true
      },
      {
        id: `escort-r-${cleanWave}`,
        row: 0,
        col: 1,
        x: 370,
        y: 184,
        width: 32,
        height: 28,
        glyph: '🛸',
        points: 120,
        color: '#f472b6',
        alive: true
      }
    ];
    return { invaders: escorts, boss, speedX: 64 + bossTier * 8, dir: 1 };
  }

  const cols = 8;
  const rows = 5;
  const cellX = 46;
  const cellY = 38;
  const startX = 48;
  const startY = Math.min(130, 82 + Math.floor((cleanWave - 1) % 5) * 8);
  const invaders = [];

  for (let r = 0; r < rows; r += 1) {
    const tier = INVADER_ROW_TIERS[r % INVADER_ROW_TIERS.length];
    for (let c = 0; c < cols; c += 1) {
      invaders.push({
        id: `inv-${cleanWave}-${r}-${c}`,
        row: r,
        col: c,
        x: startX + c * cellX,
        y: startY + r * cellY,
        width: 32,
        height: 28,
        glyph: tier.glyph,
        points: tier.points,
        color: tier.color,
        alive: true
      });
    }
  }

  return {
    invaders,
    boss: null,
    speedX: 38 + Math.min(72, (cleanWave - 1) * 7),
    dir: 1
  };
}

// ==========================================
// 2 DEC 2026 "MORE EXCITING" UPGRADE (Cormac): combos, power-up drops, dive-bombers,
// a golden invader, invader trash-talk, boss enrage, slow-mo, nuke, 1UPs, flawless bonus
// and the classic 4-note march. All pure state; the renderer and sound live in the component.
// ==========================================

export const COMBO_STEP = 5; // every 5 hits in a row adds +1 to the multiplier
export const COMBO_MAX_MULT = 5;
export const EXTRA_LIFE_EVERY = 10000;
export const MAX_LIVES = 5;
export const FLAWLESS_BONUS = 1000;
export const GOLDEN_POINTS = 500;
export const ENTRY_DROP = 260;
export const SLOWMO_FACTOR = 0.45;

export const POWERUP_TYPES = {
  spread: { glyph: '🔱', label: 'TRIPLE SHOT', color: '#38bdf8', duration: 8 },
  slowmo: { glyph: '🐌', label: 'SLO-MO', color: '#c084fc', duration: 6 },
  bubble: { glyph: '🫧', label: 'BUBBLE SHIELD', color: '#22d3ee', duration: 0 },
  nuke: { glyph: '☢️', label: 'MEME NUKE', color: '#facc15', duration: 0 },
  life: { glyph: '❤️', label: '1UP', color: '#fb7185', duration: 0 }
};

const POWERUP_WEIGHTS = [
  ['spread', 30],
  ['bubble', 25],
  ['slowmo', 22],
  ['nuke', 13],
  ['life', 10]
];

const COMBO_SHOUTS = ['NICE!', 'POG!', 'SHEESH!', 'BASED!', 'UNHINGED!', 'GIGACHAD!', 'TOUCH GRASS? NEVER!'];

export const INVADER_TAUNTS = [
  'skill issue',
  'touch grass',
  'ratio',
  'mid',
  'who asked?',
  'cope',
  'lag?',
  'rent free',
  'sus',
  'we live here now',
  'aim assist off?',
  "it's giving… missed",
  'main character? lol',
  'L + ratio',
  'ok boomer',
  'brb, invading'
];

export const BOSS_TAUNTS = [
  'I AM THE META',
  "can't downvote me",
  'top of the feed, baby',
  '10k upvotes. you?',
  'screenshotted. posted.',
  'certified classic'
];

const WAVE_TAGLINES = [
  'THEY BROUGHT FRIENDS',
  'THE FROGS HAVE UNIONISED',
  'THEY HAVE SEEN YOUR SEARCH HISTORY',
  'NOW WITH 20% MORE CRINGE',
  'THE ALGORITHM SENT BACKUP',
  "THEY'RE BACK AND THEY'RE MID",
  'PATCH NOTES: INVADERS BUFFED',
  'NO THOUGHTS, JUST LASERS',
  'THE GROUP CHAT IS INVADING',
  'SPEEDRUN STRATS ENGAGED'
];

function pick(list, rng = Math.random) {
  return list[Math.floor(rng() * list.length) % list.length];
}

export function comboMultiplier(combo) {
  const n = Math.max(0, Math.floor(Number(combo) || 0));
  return Math.min(COMBO_MAX_MULT, 1 + Math.floor(n / COMBO_STEP));
}

export function waveBannerFor(wave, rng = Math.random) {
  if (wave <= 1) return 'WAVE 1 — DEFEND THE MEME GRID!';
  return `⚡ WAVE ${wave} — ${pick(WAVE_TAGLINES, rng)}`;
}

export function pickPowerupType(rng = Math.random, lives = 3) {
  const total = POWERUP_WEIGHTS.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (let i = 0; i < POWERUP_WEIGHTS.length; i += 1) {
    const [type, w] = POWERUP_WEIGHTS[i];
    if (roll < w) return type === 'life' && lives >= MAX_LIVES ? 'bubble' : type;
    roll -= w;
  }
  return 'spread';
}

/** Lift a fresh formation above the screen so it swoops in (no firing until it lands). */
function beginWaveEntry(state) {
  state.entryOffset = ENTRY_DROP;
  for (let i = 0; i < state.invaders.length; i += 1) {
    state.invaders[i].y -= ENTRY_DROP;
  }
}

function setupWaveSurprises(state, rng = Math.random) {
  state.waveHitTaken = false;
  state.diveTimer = 5 + rng() * 3;
  state.tauntTimer = 2.5 + rng() * 2;
  state.taunt = null;
  state.marchStep = 0;
  state.marchTimer = 0.6;
  // Golden invader: from wave 2, half the waves hide one shiny invader worth 500
  if (!state.boss && state.wave >= 2 && rng() < 0.5 && state.invaders.length > 0) {
    const g = state.invaders[Math.floor(rng() * state.invaders.length) % state.invaders.length];
    g.golden = true;
    g.points = GOLDEN_POINTS;
    g.color = '#facc15';
  }
}

export function createInitialInvadersState({ memes = [], topBossMeme: explicitBoss = null } = {}) {
  const topBossMeme = explicitBoss || selectDailyTopApprovedMeme(memes);
  const waveData = createWaveFormation(1, topBossMeme);
  const state = {
    status: 'playing', // 'ready' | 'playing' | 'paused' | 'gameover'
    score: 0,
    wave: 1,
    lives: 3,
    topBossMeme,
    player: {
      x: INVADERS_WIDTH / 2 - PLAYER_WIDTH / 2,
      y: PLAYER_Y,
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
      cooldown: 0,
      invulnTimer: 0,
      rapidTimer: 0,
      spreadTimer: 0,
      bubble: false
    },
    invaders: waveData.invaders,
    invaderDir: waveData.dir,
    invaderSpeed: waveData.speedX,
    boss: waveData.boss,
    shields: createCrumblingShields(),
    playerBullets: [],
    enemyBullets: [],
    saucer: null,
    saucerTimer: 9.5,
    enemyFireTimer: 1.15,
    animClock: 0,
    bannerText: 'WAVE 1 — DEFEND THE MEME GRID!',
    bannerTimer: 2.0,
    particles: [],
    popups: [],
    pickups: [],
    sfxEvents: [],
    // excitement layer
    combo: 0,
    bestCombo: 0,
    shotsFired: 0,
    shotsHit: 0,
    kills: 0,
    slowTimer: 0,
    shake: 0,
    flash: 0,
    nextExtraLife: EXTRA_LIFE_EVERY,
    entryOffset: 0,
    diveTimer: 6,
    tauntTimer: 3,
    taunt: null,
    marchStep: 0,
    marchTimer: 0.6,
    waveHitTaken: false
  };
  beginWaveEntry(state);
  setupWaveSurprises(state);
  return state;
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function damageShieldAtBullet(shields, bx, by, bw, bh, splash = false) {
  for (let s = 0; s < shields.length; s += 1) {
    const sh = shields[s];
    if (!rectsOverlap(bx, by, bw, bh, sh.x, sh.y, SHIELD_WIDTH, SHIELD_HEIGHT)) {
      continue;
    }
    for (let r = 0; r < SHIELD_ROWS; r += 1) {
      for (let c = 0; c < SHIELD_COLS; c += 1) {
        if (!sh.cells[r][c]) continue;
        const cx = sh.x + c * SHIELD_CELL_W;
        const cy = sh.y + r * SHIELD_CELL_H;
        if (rectsOverlap(bx, by, bw, bh, cx, cy, SHIELD_CELL_W, SHIELD_CELL_H)) {
          sh.cells[r][c] = 0;
          if (splash) {
            if (r + 1 < SHIELD_ROWS) sh.cells[r + 1][c] = 0;
            if (c + 1 < SHIELD_COLS) sh.cells[r][c + 1] = 0;
          }
          return true;
        }
      }
    }
  }
  return false;
}

function erodeShieldsWithRect(shields, rx, ry, rw, rh) {
  for (let s = 0; s < shields.length; s += 1) {
    const sh = shields[s];
    if (!rectsOverlap(rx, ry, rw, rh, sh.x, sh.y, SHIELD_WIDTH, SHIELD_HEIGHT)) {
      continue;
    }
    for (let r = 0; r < SHIELD_ROWS; r += 1) {
      for (let c = 0; c < SHIELD_COLS; c += 1) {
        if (!sh.cells[r][c]) continue;
        const cx = sh.x + c * SHIELD_CELL_W;
        const cy = sh.y + r * SHIELD_CELL_H;
        if (rectsOverlap(rx, ry, rw, rh, cx, cy, SHIELD_CELL_W, SHIELD_CELL_H)) {
          sh.cells[r][c] = 0;
        }
      }
    }
  }
}

function spawnBurst(particles, x, y, color, count = 8) {
  if (particles.length > 260) return;
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + (i % 2) * 0.3;
    const speed = 60 + (i % 3) * 45;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.5,
      maxLife: 0.5,
      size: 3 + (i % 3),
      color
    });
  }
}

function addPopup(state, x, y, text, color = '#fde047', big = false) {
  if (state.popups.length > 14) state.popups.shift();
  state.popups.push({ x, y, text, color, big, life: big ? 1.3 : 0.9, maxLife: big ? 1.3 : 0.9 });
}

function addScore(state, base, x, y) {
  const mult = comboMultiplier(state.combo);
  const pts = Math.round(base * mult);
  state.score += pts;
  if (typeof x === 'number') {
    addPopup(state, x, y, mult > 1 ? `+${pts} x${mult}` : `+${pts}`, mult > 1 ? '#f472b6' : '#e0f2fe');
  }
  checkExtraLife(state);
  return pts;
}

// Classic arcade 1UP every 10,000 points (also called after flat bonuses)
function checkExtraLife(state) {
  while (state.score >= state.nextExtraLife) {
    state.nextExtraLife += EXTRA_LIFE_EVERY;
    if (state.lives < MAX_LIVES) {
      state.lives += 1;
      addPopup(state, INVADERS_WIDTH / 2, PLAYER_Y - 40, '1UP!', '#4ade80', true);
      state.sfxEvents.push('extraLife');
    }
  }
}

function registerHit(state) {
  state.shotsHit += 1;
  state.combo += 1;
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  if (state.combo > 0 && state.combo % COMBO_STEP === 0) {
    const tier = state.combo / COMBO_STEP;
    addPopup(
      state,
      INVADERS_WIDTH / 2,
      250,
      `${COMBO_SHOUTS[Math.min(COMBO_SHOUTS.length - 1, tier - 1)]} COMBO x${comboMultiplier(state.combo)}`,
      '#f472b6',
      true
    );
    state.sfxEvents.push(state.combo % (COMBO_STEP * 2) === 0 ? 'comboBig' : 'combo');
  }
}

function breakCombo(state) {
  if (state.combo >= COMBO_STEP) {
    addPopup(state, state.player.x + PLAYER_WIDTH / 2, PLAYER_Y - 30, 'COMBO BROKEN', '#94a3b8');
  }
  state.combo = 0;
}

function maybeDropPickup(state, x, y, forced = false, rng = Math.random) {
  if (state.pickups.length >= 2) return;
  if (!forced && rng() > 0.09) return;
  const type = pickPowerupType(rng, state.lives);
  state.pickups.push({ type, x: x - 13, y, width: 26, height: 22, vy: 105 });
}

function killInvader(state, inv, rng = Math.random) {
  inv.alive = false;
  inv.diving = null;
  state.kills += 1;
  registerHit(state);
  addScore(state, inv.points, inv.x + inv.width / 2, inv.y);
  spawnBurst(state.particles, inv.x + inv.width / 2, inv.y + inv.height / 2, inv.color, inv.golden ? 16 : 9);
  if (inv.golden) {
    addPopup(state, inv.x + inv.width / 2, inv.y - 18, '✨ GOLDEN MEME! ✨', '#facc15', true);
    state.sfxEvents.push('golden');
    state.shake = Math.max(state.shake, 0.25);
  }
  if (state.taunt && state.taunt.invId === inv.id) state.taunt = null;
  maybeDropPickup(state, inv.x + inv.width / 2, inv.y + inv.height, Boolean(inv.golden), rng);
  state.sfxEvents.push('hit');
}

function applyPickup(state, pk) {
  const p = state.player;
  const info = POWERUP_TYPES[pk.type];
  const cx = p.x + PLAYER_WIDTH / 2;
  state.sfxEvents.push('pickup');
  if (pk.type === 'spread') {
    p.spreadTimer = info.duration;
  } else if (pk.type === 'slowmo') {
    state.slowTimer = info.duration;
  } else if (pk.type === 'bubble') {
    p.bubble = true;
  } else if (pk.type === 'life') {
    state.lives = Math.min(MAX_LIVES, state.lives + 1);
    state.sfxEvents.push('extraLife');
  } else if (pk.type === 'nuke') {
    // Vaporise the two lowest rows still standing (+ a chunk of any boss)
    const alive = state.invaders.filter((inv) => inv.alive);
    const rows = [...new Set(alive.map((inv) => inv.row))].sort((a, b) => b - a).slice(0, 2);
    for (let i = 0; i < alive.length; i += 1) {
      if (rows.includes(alive[i].row)) killInvader(state, alive[i]);
    }
    if (state.boss && state.boss.hp > 1) {
      state.boss.hp = Math.max(1, state.boss.hp - 8);
      state.boss.hitFlash = 0.3;
    }
    state.flash = 0.45;
    state.shake = Math.max(state.shake, 0.6);
    state.bannerText = '☢️ TACTICAL MEME NUKE INCOMING!';
    state.bannerTimer = 1.8;
    state.sfxEvents.push('nuke');
  }
  addPopup(state, cx, PLAYER_Y - 26, `${info.glyph} ${info.label}!`, info.color, true);
}

function hurtPlayer(state) {
  const p = state.player;
  breakCombo(state);
  if (p.bubble) {
    p.bubble = false;
    p.invulnTimer = 0.8;
    spawnBurst(state.particles, p.x + PLAYER_WIDTH / 2, p.y + 6, '#22d3ee', 14);
    addPopup(state, p.x + PLAYER_WIDTH / 2, p.y - 24, 'BUBBLE POPPED!', '#22d3ee');
    state.sfxEvents.push('bubblePop');
    return;
  }
  state.lives -= 1;
  state.waveHitTaken = true;
  p.invulnTimer = 1.6;
  p.rapidTimer = 0;
  p.spreadTimer = 0;
  state.shake = Math.max(state.shake, 0.45);
  state.flash = Math.max(state.flash, 0.18);
  spawnBurst(state.particles, p.x + PLAYER_WIDTH / 2, p.y + 8, '#ef4444', 16);
  if (state.lives <= 0) {
    state.status = 'gameover';
    state.bannerText = '💥 GAME OVER — SHIP DESTROYED';
    state.sfxEvents.push('gameOver');
  } else {
    state.bannerText = `⚠️ HULL HIT! ${state.lives} ${state.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`;
    state.bannerTimer = 1.5;
    state.sfxEvents.push('playerHit');
  }
}

/**
 * Pure 60fps simulation tick. Mutates and returns the state object (kept in a ref by
 * the component, asserted directly in unit tests). `rng` is injectable for tests.
 */
export function stepInvadersState(state, input = {}, rawDt = 1 / 60, rng = Math.random) {
  if (!state || state.status !== 'playing') {
    if (state && state.sfxEvents?.length) {
      state.sfxEvents = [];
    }
    return state;
  }

  const dt = Math.max(0.001, Math.min(0.05, Number(rawDt) || 1 / 60));
  // Back-fill fields for states created by older code paths
  if (!state.popups) state.popups = [];
  if (!state.pickups) state.pickups = [];
  state.sfxEvents = [];
  state.animClock += dt;
  if (state.bannerTimer > 0) {
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  }
  state.shake = Math.max(0, (state.shake || 0) - dt);
  state.flash = Math.max(0, (state.flash || 0) - dt);
  state.slowTimer = Math.max(0, (state.slowTimer || 0) - dt);
  // Enemies (formation, boss, divers, enemy bullets) crawl during SLO-MO
  const edt = state.slowTimer > 0 ? dt * SLOWMO_FACTOR : dt;

  const p = state.player;
  p.cooldown = Math.max(0, p.cooldown - dt);
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.rapidTimer = Math.max(0, p.rapidTimer - dt);
  p.spreadTimer = Math.max(0, (p.spreadTimer || 0) - dt);

  // Player horizontal movement (keyboard, gamepad axis, or direct pointer X)
  if (typeof input.targetX === 'number' && Number.isFinite(input.targetX)) {
    const clampedTarget = Math.max(
      12,
      Math.min(INVADERS_WIDTH - PLAYER_WIDTH - 12, input.targetX - PLAYER_WIDTH / 2)
    );
    const diff = clampedTarget - p.x;
    const maxStep = PLAYER_SPEED * 1.6 * dt;
    p.x += Math.abs(diff) <= maxStep ? diff : Math.sign(diff) * maxStep;
  } else {
    const moveAxis =
      typeof input.moveAxis === 'number' && Math.abs(input.moveAxis) > 0.15
        ? Math.max(-1, Math.min(1, input.moveAxis))
        : (input.right ? 1 : 0) - (input.left ? 1 : 0);
    p.x = Math.max(
      12,
      Math.min(INVADERS_WIDTH - PLAYER_WIDTH - 12, p.x + moveAxis * PLAYER_SPEED * dt)
    );
  }

  // Player fire (TRIPLE SHOT fans three bolts)
  const spread = p.spreadTimer > 0;
  const maxBolts = (p.rapidTimer > 0 ? 4 : 2) * (spread ? 3 : 1);
  const fireRate = p.rapidTimer > 0 ? PLAYER_RAPID_COOLDOWN : PLAYER_FIRE_COOLDOWN;
  if (input.fire && p.cooldown <= 0 && state.playerBullets.length < maxBolts) {
    const bx = p.x + PLAYER_WIDTH / 2 - 2;
    const vxs = spread ? [-110, 0, 110] : [0];
    for (let i = 0; i < vxs.length; i += 1) {
      state.playerBullets.push({ x: bx, y: p.y - 10, width: 4, height: 12, vx: vxs[i], vy: -510 });
    }
    state.shotsFired += 1;
    p.cooldown = fireRate;
    state.sfxEvents.push('shoot');
  }

  // Update player bullets
  const nextPlayerBullets = [];
  for (let i = 0; i < state.playerBullets.length; i += 1) {
    const b = state.playerBullets[i];
    b.x += (b.vx || 0) * dt;
    b.y += b.vy * dt;
    if (b.y + b.height < 0 || b.x < -10 || b.x > INVADERS_WIDTH + 10) {
      // A straight shot that sails off the top is a miss: the combo resets
      if (!b.vx) breakCombo(state);
      continue;
    }

    if (damageShieldAtBullet(state.shields, b.x, b.y, b.width, b.height, false)) {
      state.sfxEvents.push('shield');
      continue;
    }

    // Bonus Saucer hit
    if (
      state.saucer &&
      rectsOverlap(b.x, b.y, b.width, b.height, state.saucer.x, state.saucer.y, 46, 20)
    ) {
      registerHit(state);
      const pts = addScore(state, state.saucer.points, state.saucer.x + 23, state.saucer.y + 24);
      p.rapidTimer = 7.0;
      spawnBurst(state.particles, state.saucer.x + 23, state.saucer.y + 10, '#f472b6', 14);
      state.bannerText = `🛸 MYSTERY SAUCER +${pts} PTS + RAPID LASER!`;
      state.bannerTimer = 2.2;
      state.saucer = null;
      state.sfxEvents.push('saucer');
      continue;
    }

    // Boss hit (Wave 5, 10, 15...)
    if (
      state.boss &&
      state.boss.hp > 0 &&
      rectsOverlap(
        b.x,
        b.y,
        b.width,
        b.height,
        state.boss.x,
        state.boss.y,
        state.boss.width,
        state.boss.height
      )
    ) {
      const boss = state.boss;
      boss.hp -= 1;
      boss.hitFlash = 0.14;
      registerHit(state);
      addScore(state, 35);
      spawnBurst(state.particles, b.x + 2, b.y, '#00f3ff', 5);
      if (boss.hp <= 0) {
        const bonus = 1500 + state.wave * 120;
        state.score += bonus;
        checkExtraLife(state);
        spawnBurst(state.particles, boss.x + boss.width / 2, boss.y + boss.height / 2, '#facc15', 24);
        spawnBurst(state.particles, boss.x + boss.width / 2, boss.y + boss.height / 2, '#f472b6', 18);
        state.bannerText = `💥 TOP MEME BOSS DEFEATED! +${bonus} PTS`;
        state.bannerTimer = 2.6;
        state.shake = Math.max(state.shake, 0.7);
        state.flash = Math.max(state.flash, 0.35);
        addPopup(state, INVADERS_WIDTH / 2, 200, 'GG EZ', '#facc15', true);
        state.sfxEvents.push('bossDefeated');
      } else {
        if (!boss.enraged && boss.hp <= boss.maxHp / 2) {
          boss.enraged = true;
          boss.vx *= 1.35;
          state.bannerText = '😡 BOSS ENRAGED — IT READ THE COMMENTS';
          state.bannerTimer = 2;
          state.shake = Math.max(state.shake, 0.35);
          state.sfxEvents.push('enrage');
        }
        state.sfxEvents.push('hit');
      }
      continue;
    }

    // Standard Invader hit
    let hitInvader = false;
    for (let k = 0; k < state.invaders.length; k += 1) {
      const inv = state.invaders[k];
      if (!inv.alive) continue;
      if (rectsOverlap(b.x, b.y, b.width, b.height, inv.x, inv.y, inv.width, inv.height)) {
        killInvader(state, inv, rng);
        hitInvader = true;
        break;
      }
    }
    if (!hitInvader) {
      nextPlayerBullets.push(b);
    }
  }
  state.playerBullets = nextPlayerBullets;

  // Power-up capsules fall; catch them with the cannon
  const nextPickups = [];
  for (let i = 0; i < state.pickups.length; i += 1) {
    const pk = state.pickups[i];
    pk.y += pk.vy * dt;
    if (pk.y > INVADERS_HEIGHT) continue;
    if (rectsOverlap(pk.x, pk.y, pk.width, pk.height, p.x, p.y - 4, PLAYER_WIDTH, PLAYER_HEIGHT + 8)) {
      applyPickup(state, pk);
      continue;
    }
    nextPickups.push(pk);
  }
  state.pickups = nextPickups;
  if (state.status !== 'playing') return state;

  // Bonus saucer spawn & movement
  if (state.saucer) {
    state.saucer.x += state.saucer.vx * dt;
    if (state.saucer.x < -60 || state.saucer.x > INVADERS_WIDTH + 60) {
      state.saucer = null;
    }
  } else {
    state.saucerTimer -= dt;
    if (state.saucerTimer <= 0) {
      const fromLeft = rng() < 0.5;
      const ptsPool = [100, 150, 250, 300];
      state.saucer = {
        x: fromLeft ? -48 : INVADERS_WIDTH + 4,
        y: 34,
        vx: fromLeft ? 128 : -128,
        points: ptsPool[Math.floor(rng() * ptsPool.length) % ptsPool.length]
      };
      state.saucerTimer = 11 + rng() * 6;
      state.sfxEvents.push('saucerArrive');
    }
  }

  // Boss movement & attack (enraged bosses fire a 5-way fan)
  if (state.boss && state.boss.hp > 0) {
    const boss = state.boss;
    boss.hitFlash = Math.max(0, boss.hitFlash - dt);
    boss.x += boss.vx * edt;
    if (boss.x <= 18) {
      boss.x = 18;
      boss.vx = Math.abs(boss.vx);
    } else if (boss.x + boss.width >= INVADERS_WIDTH - 18) {
      boss.x = INVADERS_WIDTH - 18 - boss.width;
      boss.vx = -Math.abs(boss.vx);
    }
    boss.fireTimer -= edt;
    if (boss.fireTimer <= 0) {
      const cx = boss.x + boss.width / 2;
      const cy = boss.y + boss.height;
      const fan = boss.enraged ? [-95, -50, 0, 50, 95] : [-55, 0, 55];
      for (let i = 0; i < fan.length; i += 1) {
        state.enemyBullets.push({
          x: cx - 3,
          y: cy,
          vx: fan[i],
          vy: fan[i] === 0 ? 245 : 215,
          width: 6,
          height: 12,
          color: fan[i] === 0 ? '#facc15' : '#f43f5e'
        });
      }
      boss.fireTimer = Math.max(0.75, 1.45 - Math.floor(state.wave / 5) * 0.12) * (boss.enraged ? 0.85 : 1);
    }
  }

  // Descending invaders step
  const aliveInvaders = state.invaders.filter((inv) => inv.alive);
  const formation = aliveInvaders.filter((inv) => !inv.diving);
  const entering = (state.entryOffset || 0) > 0;
  if (entering) {
    const d = Math.min(state.entryOffset, 320 * dt);
    state.entryOffset -= d;
    for (let i = 0; i < aliveInvaders.length; i += 1) aliveInvaders[i].y += d;
  } else if (aliveInvaders.length > 0) {
    const swarmBoost = 1 + (40 - Math.min(40, aliveInvaders.length)) * 0.025;
    const dx = state.invaderDir * state.invaderSpeed * swarmBoost * edt;
    let hitWall = false;
    for (let i = 0; i < formation.length; i += 1) {
      const nx = formation[i].x + dx;
      if (nx <= 14 || nx + formation[i].width >= INVADERS_WIDTH - 14) {
        hitWall = true;
        break;
      }
    }

    if (hitWall) {
      state.invaderDir *= -1;
      for (let i = 0; i < aliveInvaders.length; i += 1) {
        const inv = aliveInvaders[i];
        if (inv.diving) {
          inv.diving.homeY += 18;
          continue;
        }
        inv.y += 18;
        erodeShieldsWithRect(state.shields, inv.x, inv.y, inv.width, inv.height);
        if (inv.y + inv.height >= PLAYER_Y - 4) {
          state.lives = 0;
          state.status = 'gameover';
          state.bannerText = '👾 INVADERS BREACHED THE GRID!';
          state.sfxEvents.push('gameOver');
          return state;
        }
      }
    } else {
      for (let i = 0; i < aliveInvaders.length; i += 1) {
        const inv = aliveInvaders[i];
        if (inv.diving) inv.diving.homeX += dx;
        else inv.x += dx;
      }
    }

    // Classic 4-note march: faster as the swarm thins out
    if (!state.boss) {
      state.marchTimer -= edt;
      if (state.marchTimer <= 0) {
        state.marchStep = (state.marchStep + 1) % 4;
        state.marchTimer = 0.16 + 0.5 * (aliveInvaders.length / 40);
        state.sfxEvents.push(`march${state.marchStep}`);
      }
    }

    // Dive-bombers: from wave 2 an invader peels off and swoops at the cannon
    if (state.wave >= 2) {
      state.diveTimer -= edt;
      const divingNow = aliveInvaders.length - formation.length;
      if (state.diveTimer <= 0 && formation.length > 3 && divingNow < 1 + Math.floor(state.wave / 6)) {
        const diver = formation[Math.floor(rng() * formation.length) % formation.length];
        diver.diving = { t: 0, phase: 'dive', homeX: diver.x, homeY: diver.y, baseX: diver.x, shot: false };
        state.diveTimer = Math.max(2.2, 6.5 - state.wave * 0.35) + rng() * 2;
        state.sfxEvents.push('dive');
      }
    }

    // Invader fire from front-most row sprites
    state.enemyFireTimer -= edt;
    if (state.enemyFireTimer <= 0) {
      const shooter = aliveInvaders[Math.floor(rng() * aliveInvaders.length) % aliveInvaders.length];
      if (shooter) {
        state.enemyBullets.push({
          x: shooter.x + shooter.width / 2 - 2,
          y: shooter.y + shooter.height,
          vx: 0,
          vy: 205 + Math.min(90, state.wave * 10),
          width: 4,
          height: 12,
          color: '#fb7185'
        });
      }
      state.enemyFireTimer = Math.max(0.45, 1.2 - state.wave * 0.06);
    }
  }

  // Dive-bomber flight: sine swoop toward the cannon, wrap to the top, glide home
  for (let i = 0; i < aliveInvaders.length; i += 1) {
    const inv = aliveInvaders[i];
    const dv = inv.diving;
    if (!dv) continue;
    dv.t += edt;
    if (dv.phase === 'dive') {
      dv.baseX += Math.sign(p.x + PLAYER_WIDTH / 2 - (dv.baseX + inv.width / 2)) * 55 * edt;
      inv.x = Math.max(8, Math.min(INVADERS_WIDTH - inv.width - 8, dv.baseX + Math.sin(dv.t * 3.2) * 70));
      inv.y += (190 + Math.min(80, state.wave * 6)) * edt;
      erodeShieldsWithRect(state.shields, inv.x + 6, inv.y + 6, inv.width - 12, inv.height - 12);
      if (!dv.shot && inv.y > 240) {
        dv.shot = true;
        state.enemyBullets.push({
          x: inv.x + inv.width / 2 - 2,
          y: inv.y + inv.height,
          vx: 0,
          vy: 260,
          width: 4,
          height: 12,
          color: '#fb7185'
        });
      }
      if (
        p.invulnTimer <= 0 &&
        rectsOverlap(inv.x + 4, inv.y + 4, inv.width - 8, inv.height - 8, p.x, p.y, PLAYER_WIDTH, PLAYER_HEIGHT)
      ) {
        inv.alive = false;
        inv.diving = null;
        spawnBurst(state.particles, inv.x + inv.width / 2, inv.y + inv.height / 2, inv.color, 10);
        hurtPlayer(state);
        if (state.status !== 'playing') return state;
        continue;
      }
      if (inv.y > INVADERS_HEIGHT + 10) {
        dv.phase = 'return';
        dv.homeX = Math.max(14, Math.min(INVADERS_WIDTH - inv.width - 14, dv.homeX));
        inv.x = dv.homeX;
        inv.y = -inv.height - 6;
      }
    } else {
      inv.x = Math.max(14, Math.min(INVADERS_WIDTH - inv.width - 14, dv.homeX));
      inv.y += 220 * edt;
      if (inv.y >= dv.homeY) {
        inv.y = dv.homeY;
        inv.diving = null;
      }
    }
  }

  // Trash talk: an invader (or the boss) pipes up with a speech bubble
  if (state.taunt) {
    state.taunt.life -= dt;
    if (state.taunt.life <= 0) state.taunt = null;
  }
  state.tauntTimer -= dt;
  if (state.tauntTimer <= 0 && !entering) {
    state.tauntTimer = 4 + rng() * 3.5;
    if (state.boss && state.boss.hp > 0) {
      state.taunt = { invId: 'boss', text: pick(BOSS_TAUNTS, rng), life: 2 };
    } else if (formation.length > 0) {
      const talker = formation[Math.floor(rng() * formation.length) % formation.length];
      state.taunt = { invId: talker.id, text: pick(INVADER_TAUNTS, rng), life: 1.8 };
    }
  }

  // Update enemy bullets
  const nextEnemyBullets = [];
  for (let i = 0; i < state.enemyBullets.length; i += 1) {
    const eb = state.enemyBullets[i];
    eb.x += (eb.vx || 0) * edt;
    eb.y += eb.vy * edt;
    if (eb.y > INVADERS_HEIGHT + 16 || eb.x < -16 || eb.x > INVADERS_WIDTH + 16) continue;

    if (damageShieldAtBullet(state.shields, eb.x, eb.y, eb.width, eb.height, true)) {
      state.sfxEvents.push('shield');
      continue;
    }

    if (
      p.invulnTimer <= 0 &&
      rectsOverlap(eb.x, eb.y, eb.width, eb.height, p.x + 3, p.y + 3, p.width - 6, p.height - 4)
    ) {
      hurtPlayer(state);
      if (state.status !== 'playing') {
        state.enemyBullets = [];
        return state;
      }
      continue;
    }

    nextEnemyBullets.push(eb);
  }
  state.enemyBullets = nextEnemyBullets;

  // Update particles & floating score popups
  const nextParticles = [];
  for (let i = 0; i < state.particles.length; i += 1) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life > 0) nextParticles.push(pt);
  }
  state.particles = nextParticles;
  const nextPopups = [];
  for (let i = 0; i < state.popups.length; i += 1) {
    const pop = state.popups[i];
    pop.y -= (pop.big ? 22 : 38) * dt;
    pop.life -= dt;
    if (pop.life > 0) nextPopups.push(pop);
  }
  state.popups = nextPopups;

  // Wave cleared check
  const bossAlive = Boolean(state.boss && state.boss.hp > 0);
  const anyAlive = state.invaders.some((inv) => inv.alive);
  if (!bossAlive && !anyAlive) {
    if (!state.waveHitTaken) {
      state.score += FLAWLESS_BONUS;
      addPopup(state, INVADERS_WIDTH / 2, 300, `FLAWLESS WAVE +${FLAWLESS_BONUS}`, '#4ade80', true);
      state.sfxEvents.push('flawless');
    }
    state.wave += 1;
    state.score += 250;
    checkExtraLife(state);
    const waveData = createWaveFormation(state.wave, state.topBossMeme);
    state.invaders = waveData.invaders;
    state.invaderDir = waveData.dir;
    state.invaderSpeed = waveData.speedX;
    state.boss = waveData.boss;
    state.playerBullets = [];
    state.enemyBullets = [];
    state.taunt = null;
    // Restore shields after clearing a Boss wave
    if ((state.wave - 1) % BOSS_WAVE_INTERVAL === 0) {
      state.shields = createCrumblingShields();
    }
    beginWaveEntry(state);
    setupWaveSurprises(state, rng);
    if (isBossWave(state.wave)) {
      state.bannerText = `🚨 WAVE ${state.wave} BOSS: ${state.boss.title.toUpperCase()}!`;
      state.shake = Math.max(state.shake, 0.4);
      state.sfxEvents.push('bossAppear');
    } else {
      state.bannerText = waveBannerFor(state.wave, rng);
      state.sfxEvents.push('waveClear');
    }
    state.bannerTimer = 2.4;
  }

  return state;
}
