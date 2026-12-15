import { EIGHTIES_CARS } from '../data/deloreanEras';

export const SPRINT_WIDTH = 480;
export const SPRINT_HEIGHT = 600;
export const SPRINT_HORIZON_Y = 232;
export const SPRINT_BEST_SCORE_KEY = 'thememes_sunset_best_v1';
export const CHECKPOINT_DISTANCE_M = 1200;
export const CHECKPOINT_TIME_BONUS = 18;

export const SPRINT_LANES = [-0.64, 0, 0.64];

export const SEGMENT_LENGTH = 200;
export const WORLD_UNITS_PER_METER = 100;
export const STAGE_SEGMENTS = CHECKPOINT_DISTANCE_M / 2;
export const ROAD_HALF_WIDTH = 950;
export const CAMERA_HEIGHT = 1200;
export const CAMERA_DEPTH = 0.84;
export const DRAW_DISTANCE = 200;
export const DRAW_DISTANCE_LITE = 140;

export function computeDynamicCameraDepth(speedMph = 0, isBoosting = false) {
  const over = Math.max(0, Number(speedMph || 0) - 85) / 560;
  const boostDrop = isBoosting ? 0.03 : 0;
  return Math.max(0.7, CAMERA_DEPTH - Math.min(0.11, over) - boostDrop);
}
export const RUMBLE_LENGTH = 3;
export const MAX_PARTICLES = 64;

export const BILLBOARD_MESSAGES = [
  ['BUY HIGH', 'SELL LOW'],
  ['404 ROAD', 'NOT FOUND'],
  ['NO BRAKES', 'ONLY VIBES'],
  ['TOUCH GRASS', 'NEXT EXIT'],
  ['MAIN CHARACTER', 'ENERGY'],
  ['LOADING...', '99% DONE'],
  ['SKILL ISSUE', 'AHEAD 2 MI'],
  ['THEMEMES.NET', 'FM 86.0']
];

export const STAGE_PALETTES = [
  {
    id: 'sunset-beach',
    name: 'SUNSET BEACH',
    skyTop: '#1c1545',
    skyMid: '#9a3468',
    skyBottom: '#fb923c',
    celestialKind: 'sun',
    celestialTop: '#fef08a',
    celestialBottom: '#f97316',
    celestialStripe: '#b83b5e',
    hasStars: false,
    cloudColor: 'rgba(254, 215, 170, 0.42)',
    horizonKind: 'mountains',
    horizonFar: '#4c265e',
    horizonNear: '#2d1947',
    groundLight: '#2e6f40',
    groundDark: '#245832',
    hasBeach: true,
    sandLight: '#eab676',
    sandDark: '#d89d58',
    seaLight: '#0ea5e9',
    seaDark: '#0284c7',
    roadLight: '#3a3d46',
    roadDark: '#31343d',
    rumbleLight: '#f8fafc',
    rumbleDark: '#ef4444',
    laneColor: 'rgba(248, 250, 252, 0.84)',
    edgeColor: '#f8fafc',
    accentColor: '#19f0ff'
  },
  {
    id: 'neon-city',
    name: 'NEON CITY',
    skyTop: '#08071a',
    skyMid: '#1e1348',
    skyBottom: '#6b1d5c',
    celestialKind: 'sun',
    celestialTop: '#ff70a6',
    celestialBottom: '#9333ea',
    celestialStripe: '#1e1348',
    hasStars: true,
    cloudColor: 'rgba(148, 163, 184, 0.22)',
    horizonKind: 'skyline',
    horizonFar: '#161433',
    horizonNear: '#0d0c21',
    groundLight: '#1c2033',
    groundDark: '#161929',
    hasBeach: false,
    sandLight: '#1c2033',
    sandDark: '#161929',
    seaLight: '#1c2033',
    seaDark: '#161929',
    roadLight: '#272b38',
    roadDark: '#1f2330',
    rumbleLight: '#f8fafc',
    rumbleDark: '#ef4444',
    laneColor: 'rgba(250, 204, 21, 0.84)',
    edgeColor: '#e2e8f0',
    accentColor: '#ff2e88'
  },
  {
    id: 'desert-dusk',
    name: 'DESERT DUSK',
    skyTop: '#29253a',
    skyMid: '#9a3412',
    skyBottom: '#f59e0b',
    celestialKind: 'sun',
    celestialTop: '#fef3c7',
    celestialBottom: '#ea580c',
    celestialStripe: '#c2410c',
    hasStars: false,
    cloudColor: 'rgba(253, 186, 116, 0.36)',
    horizonKind: 'mesas',
    horizonFar: '#7c2d12',
    horizonNear: '#451a03',
    groundLight: '#b45309',
    groundDark: '#92400e',
    hasBeach: false,
    sandLight: '#b45309',
    sandDark: '#92400e',
    seaLight: '#b45309',
    seaDark: '#92400e',
    roadLight: '#44403c',
    roadDark: '#3b3733',
    rumbleLight: '#fef3c7',
    rumbleDark: '#dc2626',
    laneColor: 'rgba(251, 191, 36, 0.84)',
    edgeColor: '#fde68a',
    accentColor: '#ffb800'
  },
  {
    id: 'night-highway',
    name: 'NIGHT HIGHWAY',
    skyTop: '#030614',
    skyMid: '#0b132b',
    skyBottom: '#1c2541',
    celestialKind: 'moon',
    celestialTop: '#f8fafc',
    celestialBottom: '#cbd5e1',
    celestialStripe: '#0b132b',
    hasStars: true,
    cloudColor: 'rgba(100, 116, 139, 0.2)',
    horizonKind: 'night-hills',
    horizonFar: '#0f172a',
    horizonNear: '#070b16',
    groundLight: '#13201b',
    groundDark: '#0e1814',
    hasBeach: false,
    sandLight: '#13201b',
    sandDark: '#0e1814',
    seaLight: '#13201b',
    seaDark: '#0e1814',
    roadLight: '#1e222e',
    roadDark: '#171a24',
    rumbleLight: '#f1f5f9',
    rumbleDark: '#ef4444',
    laneColor: 'rgba(241, 245, 249, 0.85)',
    edgeColor: '#e2e8f0',
    accentColor: '#38bdf8'
  }
];

const TRAFFIC_COLORS = [
  { body: '#38bdf8', trim: '#bae6fd', plate: 'TURBO86' },
  { body: '#ec4899', trim: '#fbcfe8', plate: 'WAVE-84' },
  { body: '#4ade80', trim: '#bbf7d0', plate: 'MEME-GT' },
  { body: '#facc15', trim: '#fef08a', plate: 'GOLD-91' }
];

const TRUCK_STYLES = [
  { cab: '#dc2626', trailer: '#f1f5f9', stripe: '#38bdf8', decal: 'MEME FREIGHT' },
  { cab: '#0284c7', trailer: '#e2e8f0', stripe: '#f97316', decal: '86 EXPRESS' },
  { cab: '#7c3aed', trailer: '#f8fafc', stripe: '#ec4899', decal: 'VIBE CARGO' },
  { cab: '#d97706', trailer: '#fef3c7', stripe: '#14b8a6', decal: 'PIXEL HAUL' }
];

let cachedTrackSegments = null;

function easeIn(a, b, pct) {
  return a + (b - a) * pct * pct;
}

function easeOut(a, b, pct) {
  return a + (b - a) * (1 - (1 - pct) * (1 - pct));
}

function easeInOut(a, b, pct) {
  return a + (b - a) * ((-Math.cos(pct * Math.PI) / 2) + 0.5);
}

function buildTrackSegments() {
  const segments = [];
  let prevY = 0;

  function addSegment(curve, y2) {
    const index = segments.length;
    const bandIndex = Math.floor(index / RUMBLE_LENGTH);
    segments.push({
      index,
      z: index * SEGMENT_LENGTH,
      y1: prevY,
      y2,
      curve,
      colorIndex: bandIndex % 2,
      startLine: false,
      props: []
    });
    prevY = y2;
  }

  function addRoad(enter, hold, leave, curve, yDelta) {
    const startY = prevY;
    const endY = startY + yDelta;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n += 1) {
      const t = (n + 1) / total;
      addSegment(easeIn(0, curve, n / Math.max(1, enter)), easeInOut(startY, endY, t));
    }
    for (let n = 0; n < hold; n += 1) {
      const t = (enter + n + 1) / total;
      addSegment(curve, easeInOut(startY, endY, t));
    }
    for (let n = 0; n < leave; n += 1) {
      const t = (enter + hold + n + 1) / total;
      addSegment(easeOut(curve, 0, (n + 1) / Math.max(1, leave)), easeInOut(startY, endY, t));
    }
  }

  // Stage 0 (0..599): Sunset Beach
  addRoad(0, 25, 0, 0, 0);
  addRoad(25, 45, 20, 2.4, 900);
  addRoad(18, 22, 15, -1.8, 1600);
  addRoad(15, 15, 10, -1.2, -2100);
  addRoad(20, 25, 15, 3.8, 1100);
  addRoad(20, 25, 15, -3.6, -1100);
  addRoad(22, 25, 18, 2.8, 2200);
  addRoad(20, 25, 20, 1.5, -2200);
  addRoad(25, 50, 25, -3.2, -400);
  addRoad(0, 40, 0, 0, 0);

  // Stage 1 (600..1199): Neon City
  addRoad(0, 30, 0, 0, 0);
  addRoad(25, 55, 25, -3.5, 600);
  addRoad(25, 65, 25, 4.2, -600);
  addRoad(25, 40, 25, 0.8, 2000);
  addRoad(25, 40, 25, -0.8, -2000);
  addRoad(25, 70, 25, -2.8, 0);
  addRoad(0, 50, 0, 0, 0);

  // Stage 2 (1200..1799): Desert Dusk
  addRoad(0, 25, 0, 0, 0);
  addRoad(25, 45, 25, 4.5, 2400);
  addRoad(25, 40, 25, -2.0, -1800);
  addRoad(25, 45, 25, -4.0, 1600);
  addRoad(25, 50, 25, 3.0, -2200);
  addRoad(30, 80, 30, -2.2, 0);
  addRoad(0, 55, 0, 0, 0);

  // Stage 3 (1800..2399): Night Highway
  addRoad(0, 25, 0, 0, 0);
  addRoad(25, 60, 25, -4.6, 800);
  addRoad(25, 65, 25, 4.8, -800);
  addRoad(25, 45, 25, 1.8, 2200);
  addRoad(25, 45, 25, -1.8, -2200);
  addRoad(25, 65, 25, -3.0, 0);
  addRoad(0, 45, 0, 0, 0);

  // Populate roadside props, start line, crowd & gantries
  let billboardSeq = 0;
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const stageIdx = Math.floor(i / STAGE_SEGMENTS);
    const localIdx = i % STAGE_SEGMENTS;

    if (i >= 0 && i <= 2) {
      seg.startLine = true;
    }
    if (i === 5) {
      seg.props.push({ kind: 'startGantry', side: 0, offset: 0, variant: 0, messageIdx: 0 });
    }
    if (localIdx === STAGE_SEGMENTS - 2) {
      seg.props.push({ kind: 'checkpointGantry', side: 0, offset: 0, variant: stageIdx, messageIdx: 0 });
    }
    if (i >= 1 && i <= 18 && i % 2 === 1) {
      seg.props.push({ kind: 'crowd', side: -1, offset: 1.38, variant: i % 3, messageIdx: 0 });
      seg.props.push({ kind: 'crowd', side: 1, offset: 1.38, variant: (i + 1) % 3, messageIdx: 0 });
    }

    // Skip dense props directly around start & checkpoint gantries for clear framing
    const nearStart = i <= 20;
    const nearCheckpoint = localIdx >= STAGE_SEGMENTS - 8 || (localIdx <= 5 && stageIdx > 0);
    if (nearStart || nearCheckpoint) continue;

    if (stageIdx === 0) {
      // Sunset Beach: dense palms on both sides + beach umbrellas on right sand
      if (i % 4 === 0) {
        seg.props.push({ kind: 'palm', side: -1, offset: 1.42 + (i % 3) * 0.35, variant: i % 3, messageIdx: 0 });
      }
      if (i % 5 === 0) {
        seg.props.push({ kind: 'palm', side: 1, offset: 1.4, variant: (i + 1) % 3, messageIdx: 0 });
      }
      if (i % 14 === 4) {
        seg.props.push({ kind: 'umbrella', side: 1, offset: 2.18, variant: i % 2, messageIdx: 0 });
      }
      if (i >= 36 && i % 65 === 36) {
        seg.props.push({
          kind: 'billboard',
          side: billboardSeq % 2 === 0 ? -1 : 1,
          offset: 1.58,
          variant: 0,
          messageIdx: billboardSeq % BILLBOARD_MESSAGES.length
        });
        billboardSeq += 1;
      }
    } else if (stageIdx === 1) {
      // Neon City: lamp posts + frequent meme billboards + occasional avenue palms
      if (localIdx % 10 === 0) {
        seg.props.push({ kind: 'lamp', side: -1, offset: 1.24, variant: 1, messageIdx: 0 });
        seg.props.push({ kind: 'lamp', side: 1, offset: 1.24, variant: 1, messageIdx: 0 });
      }
      if (localIdx % 18 === 6) {
        seg.props.push({ kind: 'palm', side: localIdx % 36 === 6 ? -1 : 1, offset: 1.65, variant: localIdx % 3, messageIdx: 0 });
      }
      if (localIdx >= 25 && localIdx % 48 === 25) {
        seg.props.push({
          kind: 'billboard',
          side: billboardSeq % 2 === 0 ? 1 : -1,
          offset: 1.56,
          variant: 1,
          messageIdx: billboardSeq % BILLBOARD_MESSAGES.length
        });
        billboardSeq += 1;
      }
    } else if (stageIdx === 2) {
      // Desert Dusk: rocks, saguaro cacti & roadside billboards
      if (localIdx % 7 === 0) {
        seg.props.push({
          kind: 'rock',
          side: localIdx % 14 === 0 ? -1 : 1,
          offset: 1.48 + (localIdx % 3) * 0.42,
          variant: localIdx % 3,
          messageIdx: 0
        });
      }
      if (localIdx % 9 === 3) {
        seg.props.push({
          kind: 'cactus',
          side: localIdx % 18 === 3 ? 1 : -1,
          offset: 1.62 + (localIdx % 2) * 0.55,
          variant: localIdx % 2,
          messageIdx: 0
        });
      }
      if (localIdx >= 28 && localIdx % 58 === 28) {
        seg.props.push({
          kind: 'billboard',
          side: billboardSeq % 2 === 0 ? -1 : 1,
          offset: 1.58,
          variant: 2,
          messageIdx: billboardSeq % BILLBOARD_MESSAGES.length
        });
        billboardSeq += 1;
      }
    } else {
      // Night Highway: tall sodium lamps, reflective curve chevrons & lit billboards
      if (localIdx % 9 === 0) {
        seg.props.push({ kind: 'lamp', side: -1, offset: 1.24, variant: 3, messageIdx: 0 });
        seg.props.push({ kind: 'lamp', side: 1, offset: 1.24, variant: 3, messageIdx: 0 });
      }
      if (Math.abs(seg.curve) > 2.2 && localIdx % 6 === 2) {
        seg.props.push({
          kind: 'chevron',
          side: seg.curve > 0 ? -1 : 1,
          offset: 1.28,
          variant: seg.curve > 0 ? 1 : -1,
          messageIdx: 0
        });
      }
      if (localIdx >= 30 && localIdx % 56 === 30) {
        seg.props.push({
          kind: 'billboard',
          side: billboardSeq % 2 === 0 ? 1 : -1,
          offset: 1.58,
          variant: 3,
          messageIdx: billboardSeq % BILLBOARD_MESSAGES.length
        });
        billboardSeq += 1;
      }
    }
  }

  return segments;
}

export function getTrackSegments() {
  if (!cachedTrackSegments) {
    cachedTrackSegments = buildTrackSegments();
  }
  return cachedTrackSegments;
}

export function getSegmentAtDistance(distanceMeters = 0) {
  const segments = getTrackSegments();
  const trackPos = Math.max(0, distanceMeters) * WORLD_UNITS_PER_METER;
  const idx = Math.floor(trackPos / SEGMENT_LENGTH) % segments.length;
  return segments[idx];
}

export function getStagePalette(stage = 1) {
  const idx = (Math.max(1, Math.floor(stage)) - 1) % STAGE_PALETTES.length;
  return STAGE_PALETTES[idx];
}

export function resolveCarSpec(carId) {
  return EIGHTIES_CARS.find((c) => c.id === carId) || EIGHTIES_CARS[0];
}

export function pickNextRadioStation(stations = [], currentStationId = '') {
  if (!Array.isArray(stations) || stations.length === 0) return null;
  if (stations.length === 1) return stations[0];
  const idx = stations.findIndex((s) => s.id === currentStationId);
  const nextIdx = idx >= 0 ? (idx + 1) % stations.length : 0;
  return stations[nextIdx];
}

function createParticlePool() {
  const pool = [];
  for (let i = 0; i < MAX_PARTICLES; i += 1) {
    pool.push({
      active: false,
      kind: 'spark',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      color: '#fde047',
      life: 0,
      maxLife: 0.45,
      size: 4
    });
  }
  return pool;
}

function spawnParticle(state, kind, x, y, vx, vy, color, maxLife, size) {
  const pool = state.particles;
  for (let i = 0; i < pool.length; i += 1) {
    const p = pool[i];
    if (!p.active) {
      p.active = true;
      p.kind = kind;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.color = color;
      p.life = maxLife;
      p.maxLife = maxLife;
      p.size = size;
      return;
    }
  }
}

function updateParticlePool(state, dt) {
  const pool = state.particles;
  for (let i = 0; i < pool.length; i += 1) {
    const p = pool[i];
    if (!p.active) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      p.life = 0;
    }
  }
}

export function createInitialSunsetSprintState({
  carId = 'delorean',
  rng = Math.random,
  skipCountdown = false
} = {}) {
  return {
    status: skipCountdown ? 'playing' : 'countdown', // 'countdown' | 'playing' | 'paused' | 'gameover'
    pausedFromStatus: 'playing',
    carId,
    score: 0,
    distance: 0,
    trackPos: 0,
    nextCheckpointM: CHECKPOINT_DISTANCE_M,
    stage: 1,
    stagePalette: getStagePalette(1),
    timerSeconds: 35,
    countdownTimer: skipCountdown ? 0 : 3.0,
    countdownStep: skipCountdown ? 0 : 3,
    goBannerTimer: 0,
    isRevving: false,
    revShake: 0,
    isBraking: false,
    speedMph: skipCountdown ? 88 : 0,
    playerX: 0,
    steerVel: 0,
    visualTilt: 0,
    currentCurve: 0,
    curveOffset: 0,
    skyOffset: 0,
    cloudOffset: 0,
    hillOffset: 0,
    spinOutTimer: 0,
    spinOutDir: 1,
    spinOutAngle: 0,
    cassettesCollected: 0,
    carsDodged: 0,
    nearMissCount: 0,
    nearMissBannerTimer: 0,
    boostCharge: 100,
    isDrifting: false,
    turboTimer: 0,
    invulnTimer: 0,
    crashShake: 0,
    checkpointBannerTimer: 0,
    smokeCooldown: 0,
    traffic: [
      {
        id: 't-init-1',
        kind: 'car',
        laneIdx: 0,
        laneX: SPRINT_LANES[0],
        targetLaneX: SPRINT_LANES[0],
        laneChangeTimer: 2.2,
        blinkDir: 0,
        z: 0.72,
        speedFactor: 0.42,
        style: TRAFFIC_COLORS[0]
      },
      {
        id: 't-init-2',
        kind: 'truck',
        laneIdx: 2,
        laneX: SPRINT_LANES[2],
        targetLaneX: SPRINT_LANES[2],
        laneChangeTimer: 2.6,
        blinkDir: 0,
        z: 0.94,
        speedFactor: 0.25,
        style: TRUCK_STYLES[0]
      }
    ],
    cassettes: [{ id: 'c-init-1', laneX: 0, z: 0.56 }],
    trafficSpawnTimer: 0.95,
    cassetteSpawnTimer: 2.8,
    particles: createParticlePool(),
    sfxEvents: [],
    animClock: 0,
    nextEntityId: 10,
    rng
  };
}

export function stepSunsetSprintState(state, input = {}, dt = 0.016, rngOverride = null) {
  if (!state) return state;
  state.sfxEvents.length = 0;

  if (state.status === 'paused' || state.status === 'gameover') {
    return state;
  }

  const rng = rngOverride || state.rng || Math.random;
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  state.animClock += clampedDt;

  // Pre-race start-line 3-2-1-GO countdown
  if (state.status === 'countdown') {
    state.isBraking = false;
    if (input.boost) {
      state.isRevving = true;
      state.revShake = 0.14;
      state.smokeCooldown = Math.max(0, (state.smokeCooldown || 0) - clampedDt);
      if (state.smokeCooldown <= 0) {
        state.smokeCooldown = 0.06;
        const px = SPRINT_WIDTH / 2 + state.playerX * 165;
        const py = SPRINT_HEIGHT - 56;
        spawnParticle(state, 'smoke', px - 22, py, -18 + (rng() - 0.5) * 16, 26 + rng() * 14, 'rgba(226, 232, 240, 0.72)', 0.35, 6);
        spawnParticle(state, 'smoke', px + 22, py, 18 + (rng() - 0.5) * 16, 26 + rng() * 14, 'rgba(226, 232, 240, 0.72)', 0.35, 6);
      }
    } else {
      state.isRevving = false;
      if (state.revShake > 0) state.revShake = Math.max(0, state.revShake - clampedDt);
    }

    state.countdownTimer = Math.max(0, state.countdownTimer - clampedDt);
    const nextStep = Math.max(0, Math.ceil(state.countdownTimer));
    if (nextStep < state.countdownStep && nextStep > 0) {
      state.countdownStep = nextStep;
      state.sfxEvents.push('countdownTick');
    }

    if (state.countdownTimer <= 0) {
      state.countdownTimer = 0;
      state.countdownStep = 0;
      state.status = 'playing';
      state.goBannerTimer = 1.1;
      state.speedMph = state.isRevving ? 48 : 34;
      state.isRevving = false;
      state.revShake = 0;
      state.sfxEvents.push('countdownGo');
    }

    updateParticlePool(state, clampedDt);
    return state;
  }

  // Countdown checkpoint timer
  state.timerSeconds = Math.max(0, state.timerSeconds - clampedDt);
  if (state.timerSeconds <= 0) {
    state.status = 'gameover';
    state.speedMph = 0;
    state.isBraking = false;
    state.sfxEvents.push('gameOver');
    return state;
  }

  // Timers
  if (state.goBannerTimer > 0) state.goBannerTimer = Math.max(0, state.goBannerTimer - clampedDt);
  if (state.turboTimer > 0) state.turboTimer = Math.max(0, state.turboTimer - clampedDt);
  if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - clampedDt);
  if (state.crashShake > 0) state.crashShake = Math.max(0, state.crashShake - clampedDt);
  if (state.revShake > 0) state.revShake = Math.max(0, state.revShake - clampedDt);
  if (state.checkpointBannerTimer > 0) {
    state.checkpointBannerTimer = Math.max(0, state.checkpointBannerTimer - clampedDt);
  }
  if (state.nearMissBannerTimer > 0) {
    state.nearMissBannerTimer = Math.max(0, state.nearMissBannerTimer - clampedDt);
  }

  const baseSeg = getSegmentAtDistance(state.distance);
  state.currentCurve = baseSeg.curve;
  state.curveOffset = baseSeg.curve;

  // Spin-out physics vs normal eased steering + drift
  if (state.spinOutTimer > 0) {
    state.isDrifting = false;
    state.spinOutTimer = Math.max(0, state.spinOutTimer - clampedDt);
    const spinProgress = 1 - state.spinOutTimer / 0.85;
    state.spinOutAngle = state.spinOutTimer > 0 ? spinProgress * Math.PI * 2 * state.spinOutDir : 0;
    state.playerX = Math.max(-1.12, Math.min(1.12, state.playerX + state.spinOutDir * 0.52 * clampedDt));
    state.steerVel = state.spinOutDir * 0.85;
    state.visualTilt = state.spinOutDir * 0.9;

    state.smokeCooldown = Math.max(0, (state.smokeCooldown || 0) - clampedDt);
    if (state.smokeCooldown <= 0) {
      state.smokeCooldown = 0.04;
      const px = SPRINT_WIDTH / 2 + state.playerX * 165;
      const py = SPRINT_HEIGHT - 60;
      spawnParticle(state, 'smoke', px - 24, py, (rng() - 0.5) * 35, -10 - rng() * 20, 'rgba(226, 232, 240, 0.82)', 0.55, 10);
      spawnParticle(state, 'smoke', px + 24, py, (rng() - 0.5) * 35, -10 - rng() * 20, 'rgba(203, 213, 225, 0.78)', 0.55, 10);
    }
  } else {
    state.spinOutAngle = 0;
    let targetDir = 0;

    if (typeof input.targetRoadX === 'number' && !Number.isNaN(input.targetRoadX)) {
      const clampedTarget = Math.max(-1.08, Math.min(1.08, input.targetRoadX));
      const diff = clampedTarget - state.playerX;
      const step = 4.2 * clampedDt;
      if (Math.abs(diff) <= step) state.playerX = clampedTarget;
      else state.playerX += Math.sign(diff) * step;
      targetDir = Math.abs(diff) > 0.01 ? Math.sign(diff) : 0;
      state.steerVel += (targetDir - (state.steerVel || 0)) * Math.min(1, 16 * clampedDt);
    } else {
      if (input.left) targetDir -= 1;
      if (input.right) targetDir += 1;
      if (typeof input.moveAxis === 'number' && Math.abs(input.moveAxis) > 0.15) {
        targetDir = Math.max(-1, Math.min(1, input.moveAxis));
      }
      const easeRate = targetDir !== 0 ? 18 : 13;
      state.steerVel += (targetDir - (state.steerVel || 0)) * Math.min(1, easeRate * clampedDt);
      if (targetDir === 0 && Math.abs(state.steerVel) < 0.02) state.steerVel = 0;
    }

    const drifting = Boolean(input.drift) && Math.abs(state.steerVel) > 0.22 && state.speedMph >= 55;
    state.isDrifting = drifting;

    if (typeof input.targetRoadX !== 'number' || Number.isNaN(input.targetRoadX)) {
      const steerSpeed = drifting ? 2.55 : 2.15;
      state.playerX += state.steerVel * steerSpeed * clampedDt;
    }

    if (drifting) {
      state.boostCharge = Math.min(100, (state.boostCharge ?? 100) + 28 * clampedDt);
      state.smokeCooldown = Math.max(0, (state.smokeCooldown || 0) - clampedDt);
      if (state.smokeCooldown <= 0) {
        state.smokeCooldown = 0.05;
        const px = SPRINT_WIDTH / 2 + state.playerX * 165;
        const py = SPRINT_HEIGHT - 56;
        spawnParticle(state, 'spark', px - 22, py, -state.steerVel * 32, 16, '#19f0ff', 0.28, 5);
        spawnParticle(state, 'spark', px + 22, py, -state.steerVel * 32, 16, '#ff3ea5', 0.28, 5);
      }
    }

    // Centrifugal force pushes player outwards on curves proportional to speed^2 (halved while drifting)
    const speedRatio = Math.max(0, state.speedMph) / 125;
    const curveGrip = drifting ? 0.5 : 1;
    state.playerX -= baseSeg.curve * speedRatio * speedRatio * 0.28 * curveGrip * clampedDt;
    state.playerX = Math.max(-1.18, Math.min(1.18, state.playerX));

    const targetTilt = state.steerVel * (drifting ? 1.15 : 0.85) - Math.max(-1, Math.min(1, baseSeg.curve / 4.2)) * 0.35;
    state.visualTilt += (targetTilt - (state.visualTilt || 0)) * Math.min(1, 10 * clampedDt);
  }

  // Speed acceleration, braking, boost charge & off-road drag
  const prevSpeed = state.speedMph;
  const carSpec = resolveCarSpec(state.carId);
  const offRoad = Math.abs(state.playerX) > 0.96;
  const brakingInput = Boolean(input.brake);
  const hasManualBoost = Boolean(input.boost) && (state.boostCharge ?? 0) > 1;
  const boosting =
    !brakingInput &&
    state.spinOutTimer <= 0 &&
    (hasManualBoost || state.turboTimer > 0);
  if (hasManualBoost && state.turboTimer <= 0) {
    state.boostCharge = Math.max(0, (state.boostCharge ?? 100) - 24 * clampedDt);
  } else if (!state.isDrifting) {
    state.boostCharge = Math.min(100, (state.boostCharge ?? 100) + 5 * clampedDt);
  }
  state.isBoosting = boosting;
  const baseCruiseMph = Math.min(152, (carSpec.topSpeedMph || 120) * 0.84 + (state.stage - 1) * 5);
  const targetMph =
    state.spinOutTimer > 0
      ? 28
      : brakingInput
        ? 42
        : offRoad
          ? 62
          : boosting
            ? Math.max(162, (carSpec.topSpeedMph || 135) + 18)
            : baseCruiseMph;

  if (state.speedMph < targetMph) {
    state.speedMph = Math.min(targetMph, state.speedMph + (boosting ? 72 : 48) * clampedDt);
  } else {
    state.speedMph = Math.max(targetMph, state.speedMph - (brakingInput ? 96 : 58) * clampedDt);
  }
  state.isBraking = brakingInput || state.speedMph < prevSpeed - 0.12;

  if (offRoad && state.speedMph > 40 && state.spinOutTimer <= 0) {
    state.smokeCooldown = Math.max(0, (state.smokeCooldown || 0) - clampedDt);
    if (state.smokeCooldown <= 0) {
      state.smokeCooldown = 0.08;
      const px = SPRINT_WIDTH / 2 + state.playerX * 165;
      const py = SPRINT_HEIGHT - 54;
      spawnParticle(state, 'dust', px - 22, py, (rng() - 0.5) * 28, 12, 'rgba(217, 119, 6, 0.55)', 0.38, 7);
      spawnParticle(state, 'dust', px + 22, py, (rng() - 0.5) * 28, 12, 'rgba(217, 119, 6, 0.55)', 0.38, 7);
    }
  }

  // Advance distance, parallax layers & score proportionally to speed
  const metersPerSec = state.speedMph * 1.15;
  const deltaMeters = metersPerSec * clampedDt;
  state.distance += deltaMeters;
  state.trackPos = state.distance * WORLD_UNITS_PER_METER;
  state.score += Math.floor(deltaMeters * (boosting ? 1.5 : 1));

  const curveSlide = baseSeg.curve * (deltaMeters / 120);
  state.skyOffset = (state.skyOffset + curveSlide * 18) % SPRINT_WIDTH;
  state.cloudOffset = (state.cloudOffset + curveSlide * 36 + clampedDt * 6) % SPRINT_WIDTH;
  state.hillOffset = (state.hillOffset + curveSlide * 75) % SPRINT_WIDTH;

  // Checkpoint crossing check
  if (state.distance >= state.nextCheckpointM) {
    state.timerSeconds += CHECKPOINT_TIME_BONUS;
    state.score += 500 * state.stage;
    state.stage += 1;
    state.stagePalette = getStagePalette(state.stage);
    state.nextCheckpointM += CHECKPOINT_DISTANCE_M;
    state.checkpointBannerTimer = 2.4;
    state.sfxEvents.push('checkpoint');
  }

  // Spawn approaching traffic (cars & big trucks, always leaving at least one open lane)
  state.trafficSpawnTimer -= clampedDt * (0.85 + state.stage * 0.08);
  if (state.trafficSpawnTimer <= 0 && state.traffic.length < 6) {
    state.trafficSpawnTimer = 0.68 + rng() * 0.62;
    const laneIdx = Math.floor(rng() * SPRINT_LANES.length);
    const laneX = SPRINT_LANES[laneIdx];

    const occupiedNearLanes = new Set();
    let sameLaneBlocked = false;
    let truckCount = 0;
    for (let i = 0; i < state.traffic.length; i += 1) {
      const other = state.traffic[i];
      if (other.kind === 'truck') truckCount += 1;
      if (other.z > 0.65) {
        for (let lIdx = 0; lIdx < SPRINT_LANES.length; lIdx += 1) {
          if (Math.abs(other.laneX - SPRINT_LANES[lIdx]) < 0.28) {
            occupiedNearLanes.add(lIdx);
          }
        }
        if (Math.abs(other.laneX - laneX) < 0.28) sameLaneBlocked = true;
      }
    }

    if (!sameLaneBlocked && occupiedNearLanes.size < SPRINT_LANES.length - 1) {
      state.nextEntityId += 1;
      const truckChance = Math.min(0.42, 0.28 + (state.stage - 1) * 0.04);
      const isTruck = truckCount < 2 && rng() < truckChance;
      state.traffic.push({
        id: `t-${state.nextEntityId}`,
        kind: isTruck ? 'truck' : 'car',
        laneIdx,
        laneX,
        targetLaneX: laneX,
        laneChangeTimer: 1.5 + rng() * 1.8,
        blinkDir: 0,
        z: 1.0,
        speedFactor: isTruck ? 0.2 + rng() * 0.1 : 0.36 + rng() * 0.22,
        style: isTruck
          ? TRUCK_STYLES[state.nextEntityId % TRUCK_STYLES.length]
          : TRAFFIC_COLORS[state.nextEntityId % TRAFFIC_COLORS.length]
      });
    }
  }

  // Spawn collectible FM radio cassette tapes
  state.cassetteSpawnTimer -= clampedDt;
  if (state.cassetteSpawnTimer <= 0 && state.cassettes.length < 2) {
    state.cassetteSpawnTimer = 3.2 + rng() * 2.4;
    const laneX = SPRINT_LANES[Math.floor(rng() * SPRINT_LANES.length)];
    state.nextEntityId += 1;
    state.cassettes.push({
      id: `c-${state.nextEntityId}`,
      laneX,
      z: 1.0
    });
  }

  // Update traffic positions, lane changes & collisions
  for (let i = state.traffic.length - 1; i >= 0; i -= 1) {
    const t = state.traffic[i];
    const relSpeed = (state.speedMph / 110) * (1 - t.speedFactor);
    t.z -= Math.max(0.16, relSpeed) * 0.58 * clampedDt;

    // Occasional lane changes while approaching
    if (t.z > 0.28 && t.z < 0.85) {
      if (typeof t.laneChangeTimer !== 'number') t.laneChangeTimer = 1.6;
      t.laneChangeTimer -= clampedDt;
      if (t.laneChangeTimer <= 0) {
        t.laneChangeTimer = 1.8 + rng() * 1.6;
        if (rng() < 0.42) {
          const curIdx =
            typeof t.laneIdx === 'number'
              ? t.laneIdx
              : SPRINT_LANES.reduce(
                  (best, lx, idx) =>
                    Math.abs(lx - t.laneX) < Math.abs(SPRINT_LANES[best] - t.laneX) ? idx : best,
                  1
                );
          const stepDir = curIdx === 0 ? 1 : curIdx === 2 ? -1 : rng() < 0.5 ? -1 : 1;
          const nextIdx = curIdx + stepDir;
          const candidateX = SPRINT_LANES[nextIdx];
          let laneClear = true;
          for (let j = 0; j < state.traffic.length; j += 1) {
            if (j === i) continue;
            const other = state.traffic[j];
            const otherTarget = typeof other.targetLaneX === 'number' ? other.targetLaneX : other.laneX;
            if (Math.abs(other.z - t.z) < 0.22 && Math.abs(otherTarget - candidateX) < 0.26) {
              laneClear = false;
              break;
            }
          }
          if (laneClear) {
            t.laneIdx = nextIdx;
            t.targetLaneX = candidateX;
            t.blinkDir = stepDir;
          }
        }
      }
    }

    if (typeof t.targetLaneX === 'number' && Math.abs(t.targetLaneX - t.laneX) > 0.005) {
      const shiftRate = (t.kind === 'truck' ? 0.55 : 0.92) * clampedDt;
      const diff = t.targetLaneX - t.laneX;
      if (Math.abs(diff) <= shiftRate) {
        t.laneX = t.targetLaneX;
        t.blinkDir = 0;
      } else {
        t.laneX += Math.sign(diff) * shiftRate;
      }
    } else {
      t.blinkDir = 0;
    }

    if (t.z <= 0.13 && t.z >= 0.03) {
      const isTruck = t.kind === 'truck';
      const hitHalfW = isTruck ? 0.42 : 0.32;
      if (Math.abs(t.laneX - state.playerX) < hitHalfW && state.invulnTimer <= 0) {
        const px = SPRINT_WIDTH / 2 + state.playerX * 165;
        const py = SPRINT_HEIGHT - 68;
        state.turboTimer = 0;

        if (isTruck) {
          // Hitting a big truck spins the player out rather than ending the run
          state.spinOutTimer = 0.85;
          state.spinOutDir = state.playerX >= t.laneX ? 1 : -1;
          state.spinOutAngle = 0;
          state.speedMph = Math.max(24, state.speedMph * 0.3);
          state.invulnTimer = 1.45;
          state.crashShake = 0.52;
          for (let k = 0; k < 10; k += 1) {
            const ang = (Math.PI * 2 * k) / 10;
            spawnParticle(
              state,
              'smoke',
              px + Math.cos(ang) * 14,
              py + 6,
              Math.cos(ang) * 55,
              Math.sin(ang) * 35,
              'rgba(226, 232, 240, 0.85)',
              0.6,
              11
            );
          }
          for (let k = 0; k < 8; k += 1) {
            const ang = (Math.PI * 2 * k) / 8;
            spawnParticle(
              state,
              'spark',
              px,
              py,
              Math.cos(ang) * (95 + (k % 3) * 40),
              Math.sin(ang) * (95 + (k % 3) * 40),
              k % 2 === 0 ? '#facc15' : '#fb923c',
              0.42,
              4
            );
          }
          state.sfxEvents.push('spinout');
        } else {
          state.speedMph = Math.max(42, state.speedMph * 0.45);
          state.invulnTimer = 1.15;
          state.crashShake = 0.38;
          for (let k = 0; k < 12; k += 1) {
            const ang = (Math.PI * 2 * k) / 12;
            spawnParticle(
              state,
              'spark',
              px,
              py,
              Math.cos(ang) * (80 + (k % 3) * 45),
              Math.sin(ang) * (80 + (k % 3) * 45),
              k % 2 === 0 ? '#facc15' : '#ef4444',
              0.45,
              4
            );
          }
          state.sfxEvents.push('crash');
        }

        state.traffic.splice(i, 1);
        continue;
      }
    }

    if (!t.nearMissAwarded && t.z <= 0.14 && t.z >= 0.01) {
      const distLat = Math.abs(t.laneX - state.playerX);
      const minGap = t.kind === 'truck' ? 0.42 : 0.32;
      if (distLat >= minGap && distLat <= minGap + 0.32 && state.speedMph >= 75) {
        t.nearMissAwarded = true;
        state.nearMissCount = (state.nearMissCount || 0) + 1;
        state.nearMissBannerTimer = 1.05;
        state.score += 100;
        state.boostCharge = Math.min(100, (state.boostCharge ?? 100) + 22);
        state.sfxEvents.push('nearMiss');
      }
    }

    if (t.z < 0) {
      state.carsDodged += 1;
      state.score += 50;
      state.traffic.splice(i, 1);
    }
  }

  // Update cassette collectibles -> switch THE MEMES FM station + nitro boost
  for (let i = state.cassettes.length - 1; i >= 0; i -= 1) {
    const cas = state.cassettes[i];
    cas.z -= (state.speedMph / 110) * 0.76 * clampedDt;

    if (cas.z <= 0.16 && cas.z >= 0.02 && Math.abs(cas.laneX - state.playerX) < 0.38) {
      state.cassettesCollected += 1;
      state.score += 250;
      state.turboTimer = 2.8;
      state.sfxEvents.push('cassette');
      state.cassettes.splice(i, 1);
      continue;
    }

    if (cas.z < 0) {
      state.cassettes.splice(i, 1);
    }
  }

  updateParticlePool(state, clampedDt);
  return state;
}
