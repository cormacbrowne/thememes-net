import { useCallback, useEffect, useRef, useState } from 'react';
import GameShell from './GameShell';
import ResumeCountdown, { isReducedMotionActive } from './ui/ResumeCountdown';
import { EightiesCarSvg } from './DeLoreanTimeMachine';
import { EIGHTIES_CARS } from '../data/deloreanEras';
import { sfx } from '../utils/soundEngine';
import {
  getRadioState,
  getUnlockedStations,
  setRadioStation,
  subscribeRadio,
  toggleRadio
} from '../utils/radioBus';
import {
  BILLBOARD_MESSAGES,
  CAMERA_DEPTH,
  CAMERA_HEIGHT,
  DRAW_DISTANCE,
  DRAW_DISTANCE_LITE,
  ROAD_HALF_WIDTH,
  SEGMENT_LENGTH,
  SPRINT_BEST_SCORE_KEY,
  SPRINT_HEIGHT,
  SPRINT_HORIZON_Y,
  SPRINT_WIDTH,
  computeDynamicCameraDepth,
  createInitialSunsetSprintState,
  getStagePalette,
  getTrackSegments,
  pickNextRadioStation,
  resolveCarSpec,
  stepSunsetSprintState
} from '../utils/sunsetSprintEngine';
import './SunsetSprintGame.css';

const PLAYER_CAM_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
const PROJ_Y_SCALE = SPRINT_HEIGHT / 2;
const BUCKET_COUNT = DRAW_DISTANCE + 4;

const PROJ_POOL = Array.from({ length: BUCKET_COUNT }, () => ({
  x1: 0,
  y1: 0,
  w1: 0,
  scale1: 0,
  x2: 0,
  y2: 0,
  w2: 0,
  scale2: 0,
  clip: SPRINT_HEIGHT,
  seg: null
}));

const TRAFFIC_BUCKETS = Array.from({ length: BUCKET_COUNT }, () => []);
const CASSETTE_BUCKETS = Array.from({ length: BUCKET_COUNT }, () => []);

const STAR_COORDS = [
  [34, 24, 1.5],
  [82, 46, 1.2],
  [124, 18, 1.8],
  [172, 54, 1.1],
  [215, 29, 1.6],
  [268, 16, 1.4],
  [318, 44, 1.7],
  [365, 22, 1.2],
  [412, 52, 1.5],
  [452, 27, 1.3],
  [58, 78, 1.1],
  [148, 86, 1.4],
  [288, 72, 1.2],
  [394, 82, 1.5]
];

const PALM_TRUNK_PALETTE = ['#5c3a21', '#6f4729', '#4a2e1a'];
const PALM_FROND_PALETTE = ['#15803d', '#16a34a', '#22c55e'];
const CROWD_COLORS = ['#ff2e88', '#19f0ff', '#ffb800', '#f8fafc', '#4ade80'];

const gradientCache = new WeakMap();

function getStageGradients(ctx, palette) {
  let map = gradientCache.get(ctx);
  if (!map) {
    map = Object.create(null);
    gradientCache.set(ctx, map);
  }
  let entry = map[palette.id];
  if (!entry) {
    const sky = ctx.createLinearGradient(0, 0, 0, SPRINT_HORIZON_Y + 48);
    sky.addColorStop(0, palette.skyTop);
    sky.addColorStop(0.58, palette.skyMid);
    sky.addColorStop(1, palette.skyBottom);

    const celestial = ctx.createLinearGradient(0, -64, 0, 64);
    celestial.addColorStop(0, palette.celestialTop);
    celestial.addColorStop(1, palette.celestialBottom);

    entry = { sky, celestial };
    map[palette.id] = entry;
  }
  return entry;
}

function readStoredBest() {
  try {
    return Math.max(0, Number(localStorage.getItem(SPRINT_BEST_SCORE_KEY) || 0));
  } catch {
    return 0;
  }
}

function writeStoredBest(score) {
  try {
    localStorage.setItem(SPRINT_BEST_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // ignore quota errors
  }
}

function wrapMod(n, m) {
  return ((n % m) + m) % m;
}

function drawPolygon(ctx, x1, y1, w1, x2, y2, w2) {
  ctx.beginPath();
  ctx.moveTo(x1 - w1, y1 + 0.8);
  ctx.lineTo(x1 + w1, y1 + 0.8);
  ctx.lineTo(x2 + w2, y2 - 0.5);
  ctx.lineTo(x2 - w2, y2 - 0.5);
  ctx.closePath();
  ctx.fill();
}

function drawStripQuad(ctx, ax1, y1, ax2, bx1, y2, bx2) {
  ctx.beginPath();
  ctx.moveTo(ax1, y1 + 0.8);
  ctx.lineTo(ax2, y1 + 0.8);
  ctx.lineTo(bx2, y2 - 0.5);
  ctx.lineTo(bx1, y2 - 0.5);
  ctx.closePath();
  ctx.fill();
}

function drawHorizonClouds(ctx, palette, horizonY, cloudOffset) {
  ctx.fillStyle = palette.cloudColor;
  const shift = wrapMod(cloudOffset, SPRINT_WIDTH);
  for (let rep = -1; rep <= 1; rep += 1) {
    const ox = rep * SPRINT_WIDTH - shift;
    ctx.beginPath();
    ctx.ellipse(ox + 95, horizonY - 122, 54, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(ox + 128, horizonY - 128, 36, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(ox + 335, horizonY - 96, 62, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(ox + 368, horizonY - 102, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHorizonLayer(ctx, palette, horizonY, hillOffset) {
  const shift = wrapMod(hillOffset, SPRINT_WIDTH);

  if (palette.horizonKind === 'skyline') {
    for (let rep = -1; rep <= 1; rep += 1) {
      const ox = rep * SPRINT_WIDTH - shift;
      // Far buildings
      ctx.fillStyle = palette.horizonFar;
      ctx.fillRect(ox + 12, horizonY - 68, 42, 70);
      ctx.fillRect(ox + 72, horizonY - 92, 50, 94);
      ctx.fillRect(ox + 150, horizonY - 58, 46, 60);
      ctx.fillRect(ox + 216, horizonY - 104, 54, 106);
      ctx.fillRect(ox + 294, horizonY - 76, 48, 78);
      ctx.fillRect(ox + 366, horizonY - 88, 52, 90);
      ctx.fillRect(ox + 432, horizonY - 62, 44, 64);

      // Near skyline silhouette
      ctx.fillStyle = palette.horizonNear;
      ctx.fillRect(ox + 0, horizonY - 46, 36, 48);
      ctx.fillRect(ox + 48, horizonY - 74, 44, 76);
      ctx.fillRect(ox + 114, horizonY - 52, 40, 54);
      ctx.fillRect(ox + 178, horizonY - 82, 46, 84);
      ctx.fillRect(ox + 252, horizonY - 64, 42, 66);
      ctx.fillRect(ox + 324, horizonY - 96, 48, 98);
      ctx.fillRect(ox + 394, horizonY - 54, 46, 56);

      // Lit neon & amber skyscraper windows
      ctx.fillStyle = '#19f0ff';
      for (let r = 0; r < 4; r += 1) {
        ctx.fillRect(ox + 82, horizonY - 82 + r * 14, 10, 4);
        ctx.fillRect(ox + 228, horizonY - 92 + r * 16, 12, 4);
        ctx.fillRect(ox + 334, horizonY - 84 + r * 14, 10, 4);
      }
      ctx.fillStyle = '#ff2e88';
      for (let r = 0; r < 3; r += 1) {
        ctx.fillRect(ox + 58, horizonY - 64 + r * 14, 8, 4);
        ctx.fillRect(ox + 190, horizonY - 70 + r * 15, 10, 4);
        ctx.fillRect(ox + 378, horizonY - 76 + r * 15, 10, 4);
      }
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ox + 236, horizonY - 114, 4, 10);
      ctx.fillRect(ox + 346, horizonY - 106, 4, 10);
    }
    return;
  }

  if (palette.horizonKind === 'mesas') {
    for (let rep = -1; rep <= 1; rep += 1) {
      const ox = rep * SPRINT_WIDTH - shift;
      ctx.fillStyle = palette.horizonFar;
      ctx.beginPath();
      ctx.moveTo(ox, horizonY + 4);
      ctx.lineTo(ox + 36, horizonY - 54);
      ctx.lineTo(ox + 112, horizonY - 54);
      ctx.lineTo(ox + 148, horizonY - 16);
      ctx.lineTo(ox + 206, horizonY - 68);
      ctx.lineTo(ox + 292, horizonY - 68);
      ctx.lineTo(ox + 332, horizonY - 22);
      ctx.lineTo(ox + 388, horizonY - 48);
      ctx.lineTo(ox + 448, horizonY - 48);
      ctx.lineTo(ox + SPRINT_WIDTH, horizonY + 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = palette.horizonNear;
      ctx.beginPath();
      ctx.moveTo(ox, horizonY + 4);
      ctx.lineTo(ox + 68, horizonY - 30);
      ctx.lineTo(ox + 144, horizonY - 30);
      ctx.lineTo(ox + 186, horizonY - 8);
      ctx.lineTo(ox + 260, horizonY - 40);
      ctx.lineTo(ox + 342, horizonY - 40);
      ctx.lineTo(ox + 390, horizonY - 12);
      ctx.lineTo(ox + SPRINT_WIDTH, horizonY + 4);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  // Mountains (sunset-beach) or night-hills (night-highway)
  for (let rep = -1; rep <= 1; rep += 1) {
    const ox = rep * SPRINT_WIDTH - shift;
    ctx.fillStyle = palette.horizonFar;
    ctx.beginPath();
    ctx.moveTo(ox, horizonY + 4);
    ctx.lineTo(ox + 66, horizonY - 52);
    ctx.lineTo(ox + 138, horizonY - 18);
    ctx.lineTo(ox + 226, horizonY - 66);
    ctx.lineTo(ox + 318, horizonY - 24);
    ctx.lineTo(ox + 402, horizonY - 58);
    ctx.lineTo(ox + SPRINT_WIDTH, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.horizonNear;
    ctx.beginPath();
    ctx.moveTo(ox, horizonY + 4);
    ctx.lineTo(ox + 42, horizonY - 26);
    ctx.lineTo(ox + 114, horizonY - 10);
    ctx.lineTo(ox + 182, horizonY - 38);
    ctx.lineTo(ox + 264, horizonY - 14);
    ctx.lineTo(ox + 344, horizonY - 42);
    ctx.lineTo(ox + 434, horizonY - 16);
    ctx.lineTo(ox + SPRINT_WIDTH, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    if (palette.horizonKind === 'night-hills') {
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(ox + 88, horizonY - 7, 3, 2);
      ctx.fillRect(ox + 95, horizonY - 6, 2, 2);
      ctx.fillRect(ox + 252, horizonY - 9, 3, 2);
      ctx.fillRect(ox + 260, horizonY - 7, 3, 2);
      ctx.fillRect(ox + 412, horizonY - 8, 3, 2);
    }
  }
}

function drawPalmSprite(ctx, x, y, scale, variant, side) {
  const h = 232 * scale;
  if (h < 5) return;
  const lean = (variant === 1 ? -18 : variant === 2 ? 20 : 10) * side * scale;
  const trunkBaseW = Math.max(2, 12 * scale);
  const trunkTopW = Math.max(1.5, 5.5 * scale);
  const topX = x + lean;
  const topY = y - h;

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(4, 22 * scale), Math.max(2, 6 * scale), 0, 0, Math.PI * 2);
  ctx.fill();

  // Segmented curved trunk
  ctx.fillStyle = PALM_TRUNK_PALETTE[variant % PALM_TRUNK_PALETTE.length];
  ctx.beginPath();
  ctx.moveTo(x - trunkBaseW * 0.5, y);
  ctx.quadraticCurveTo(x + lean * 0.4 - trunkBaseW * 0.3, y - h * 0.5, topX - trunkTopW * 0.5, topY);
  ctx.lineTo(topX + trunkTopW * 0.5, topY);
  ctx.quadraticCurveTo(x + lean * 0.4 + trunkBaseW * 0.3, y - h * 0.5, x + trunkBaseW * 0.5, y);
  ctx.closePath();
  ctx.fill();

  // Second shorter twin trunk for variant 1
  if (variant === 1 && h > 16) {
    const subX = x - side * 14 * scale;
    const subY = y - h * 0.72;
    ctx.beginPath();
    ctx.moveTo(x - trunkBaseW * 0.3, y);
    ctx.quadraticCurveTo(x - side * 8 * scale, y - h * 0.36, subX - trunkTopW * 0.4, subY);
    ctx.lineTo(subX + trunkTopW * 0.4, subY);
    ctx.quadraticCurveTo(x - side * 5 * scale, y - h * 0.36, x + trunkBaseW * 0.2, y);
    ctx.closePath();
    ctx.fill();
    drawPalmCrown(ctx, subX, subY, scale * 0.72, variant);
  }

  drawPalmCrown(ctx, topX, topY, scale, variant);
  ctx.restore();
}

function drawPalmCrown(ctx, topX, topY, scale, variant) {
  const frondLen = 58 * scale;
  const frondCount = variant === 2 ? 7 : 6;
  for (let f = 0; f < frondCount; f += 1) {
    const ang = -Math.PI + (Math.PI * (f + 0.35)) / (frondCount - 0.3) + (variant - 1) * 0.12;
    const tipX = topX + Math.cos(ang) * frondLen;
    const tipY = topY + Math.sin(ang) * frondLen * 0.52 + 18 * scale;
    const ctrlX = topX + Math.cos(ang) * frondLen * 0.55;
    const ctrlY = topY + Math.sin(ang) * frondLen * 0.3 - 14 * scale;

    ctx.fillStyle = PALM_FROND_PALETTE[(f + variant) % PALM_FROND_PALETTE.length];
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(ctrlX, ctrlY - 8 * scale, tipX, tipY);
    ctx.quadraticCurveTo(ctrlX, ctrlY + 10 * scale, topX, topY + 3 * scale);
    ctx.closePath();
    ctx.fill();
  }

  // Coconuts cluster
  if (scale > 0.14) {
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(topX - 3 * scale, topY + 4 * scale, 3.4 * scale, 0, Math.PI * 2);
    ctx.arc(topX + 3.5 * scale, topY + 4.5 * scale, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBillboardSprite(ctx, x, y, scale, messageIdx, palette) {
  const bw = 188 * scale;
  const bh = 74 * scale;
  const poleH = 114 * scale;
  if (bw < 10) return;

  const lines = BILLBOARD_MESSAGES[messageIdx % BILLBOARD_MESSAGES.length];
  ctx.save();
  // Twin steel poles
  ctx.fillStyle = '#475569';
  ctx.fillRect(x - bw * 0.34, y - poleH + bh * 0.5, Math.max(1.5, 6 * scale), poleH - bh * 0.5);
  ctx.fillRect(x + bw * 0.28, y - poleH + bh * 0.5, Math.max(1.5, 6 * scale), poleH - bh * 0.5);

  const bx = x - bw * 0.5;
  const by = y - poleH;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = palette.accentColor;
  ctx.lineWidth = Math.max(1, 3 * scale);
  ctx.strokeRect(bx, by, bw, bh);

  if (bw >= 34) {
    const fontSize = Math.max(6, Math.round(14 * scale));
    ctx.font = `900 ${fontSize}px "Oxanium", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(lines[0], x, by + bh * 0.34);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(lines[1], x, by + bh * 0.7);
  }
  ctx.restore();
}

function drawLampSprite(ctx, x, y, scale, side, palette) {
  const h = 210 * scale;
  if (h < 8) return;
  const arm = -side * 34 * scale;
  const poleW = Math.max(1.5, 5 * scale);

  ctx.save();
  ctx.fillStyle = '#64748b';
  ctx.fillRect(x - poleW * 0.5, y - h, poleW, h);
  ctx.fillRect(Math.min(x, x + arm), y - h, Math.abs(arm) + poleW * 0.5, Math.max(1.5, 4 * scale));

  const lx = x + arm;
  const ly = y - h + 4 * scale;
  ctx.fillStyle = palette.id === 'neon-city' ? '#19f0ff' : '#fde68a';
  ctx.beginPath();
  ctx.arc(lx, ly, Math.max(1.5, 5.5 * scale), 0, Math.PI * 2);
  ctx.fill();

  if (scale > 0.16) {
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(lx, ly + 8 * scale, 18 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRockSprite(ctx, x, y, scale, variant) {
  const w = (54 + variant * 14) * scale;
  const h = (38 + variant * 10) * scale;
  if (w < 4) return;
  ctx.save();
  ctx.fillStyle = variant === 0 ? '#9a3412' : variant === 1 ? '#7c2d12' : '#b45309';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.52, y);
  ctx.lineTo(x - w * 0.36, y - h * 0.72);
  ctx.lineTo(x + w * 0.06, y - h);
  ctx.lineTo(x + w * 0.44, y - h * 0.55);
  ctx.lineTo(x + w * 0.55, y);
  ctx.closePath();
  ctx.fill();

  // Sunlit edge
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.36, y - h * 0.72);
  ctx.lineTo(x + w * 0.06, y - h);
  ctx.lineTo(x + w * 0.02, y - h * 0.42);
  ctx.lineTo(x - w * 0.22, y - h * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCactusSprite(ctx, x, y, scale, variant) {
  const h = 104 * scale;
  if (h < 5) return;
  const w = Math.max(2, 13 * scale);
  ctx.save();
  ctx.fillStyle = '#15803d';
  ctx.fillRect(x - w * 0.5, y - h, w, h);
  ctx.fillRect(x - w * 1.9, y - h * 0.72, w * 1.4, w * 0.8);
  ctx.fillRect(x - w * 1.9, y - h * 0.92, w * 0.75, h * 0.25);
  if (variant === 0) {
    ctx.fillRect(x + w * 0.5, y - h * 0.56, w * 1.4, w * 0.8);
    ctx.fillRect(x + w * 1.15, y - h * 0.82, w * 0.75, h * 0.3);
  }
  ctx.restore();
}

function drawUmbrellaSprite(ctx, x, y, scale, variant) {
  const h = 76 * scale;
  const r = 36 * scale;
  if (r < 4) return;
  ctx.save();
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(x - 2 * scale, y - h, Math.max(1.5, 4 * scale), h);
  ctx.fillStyle = variant === 0 ? '#ef4444' : '#0ea5e9';
  ctx.beginPath();
  ctx.arc(x, y - h, r, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(x, y - h, r * 0.55, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawChevronSprite(ctx, x, y, scale, dir) {
  const w = 42 * scale;
  const h = 52 * scale;
  if (w < 4) return;
  ctx.save();
  ctx.fillStyle = '#64748b';
  ctx.fillRect(x - 2 * scale, y - h * 0.4, Math.max(1.5, 4 * scale), h * 0.4);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(x - w * 0.5, y - h * 1.15, w, h * 0.75);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  if (dir > 0) {
    ctx.moveTo(x - w * 0.22, y - h * 1.02);
    ctx.lineTo(x + w * 0.26, y - h * 0.78);
    ctx.lineTo(x - w * 0.22, y - h * 0.52);
  } else {
    ctx.moveTo(x + w * 0.22, y - h * 1.02);
    ctx.lineTo(x - w * 0.26, y - h * 0.78);
    ctx.lineTo(x + w * 0.22, y - h * 0.52);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCrowdSprite(ctx, x, y, scale, variant, clock, reduceMotion) {
  const w = 94 * scale;
  const h = 44 * scale;
  if (w < 8) return;
  ctx.save();
  // Low barrier fence
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x - w * 0.5, y - h * 0.45, w, h * 0.45);
  ctx.fillStyle = variant % 2 === 0 ? '#ef4444' : '#f8fafc';
  ctx.fillRect(x - w * 0.5, y - h * 0.45, w, Math.max(1.5, 4 * scale));

  // Cheerful arcade spectators
  const count = 5;
  for (let i = 0; i < count; i += 1) {
    const sx = x - w * 0.36 + (i / (count - 1)) * w * 0.72;
    const bob = reduceMotion ? 0 : Math.abs(Math.sin(clock * 6 + i * 1.3 + variant)) * 5 * scale;
    const sy = y - h * 0.68 - bob;
    ctx.fillStyle = CROWD_COLORS[(i + variant) % CROWD_COLORS.length];
    ctx.fillRect(sx - 5 * scale, sy, 10 * scale, 14 * scale);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(sx, sy - 4 * scale, 4.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGantrySprite(ctx, cx, y, halfW, scale, isStart, state) {
  const span = halfW * 2.38;
  const postH = 195 * scale;
  const bannerH = 54 * scale;
  if (span < 28) return;

  const leftX = cx - span * 0.5;
  const rightX = cx + span * 0.5;
  const topY = y - postH;
  const postW = Math.max(2.5, 11 * scale);

  ctx.save();
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(leftX, topY, postW, postH);
  ctx.fillRect(rightX - postW, topY, postW, postH);

  // Header truss banner
  ctx.fillStyle = isStart ? '#0f172a' : '#111827';
  ctx.fillRect(leftX, topY, span, bannerH);
  ctx.strokeStyle = isStart ? '#fb923c' : '#19f0ff';
  ctx.lineWidth = Math.max(1.5, 3 * scale);
  ctx.strokeRect(leftX, topY, span, bannerH);

  // Checkered trim on start gantry
  if (isStart && span > 60) {
    const sq = Math.max(4, 10 * scale);
    const cols = Math.floor(span / sq);
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = c % 2 === 0 ? '#f8fafc' : '#090d16';
      ctx.fillRect(leftX + c * sq, topY + bannerH - sq * 0.65, sq, sq * 0.65);
    }
  }

  if (span > 52) {
    const fontSize = Math.max(7, Math.round(20 * scale));
    ctx.font = `900 ${fontSize}px "Orbitron", "Oxanium", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isStart ? '#fde047' : '#19f0ff';
    ctx.fillText(isStart ? 'SUNSET SPRINT' : 'CHECKPOINT', cx, topY + bannerH * 0.44);
  }

  // Start gantry 3-lamp countdown light bar
  if (isStart && span > 70) {
    const boxW = 68 * scale;
    const boxH = 22 * scale;
    const bx = cx - boxW * 0.5;
    const by = topY + bannerH + 4 * scale;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.strokeRect(bx, by, boxW, boxH);

    const step = state.status === 'countdown' ? state.countdownStep : 0;
    const goLit = state.status === 'playing' && state.goBannerTimer > 0;
    const red1 = step >= 1 && step <= 3;
    const red2 = step >= 1 && step <= 2;

    const r = 6.2 * scale;
    const ly = by + boxH * 0.5;
    ctx.fillStyle = red1 ? '#ef4444' : '#450a0a';
    ctx.beginPath();
    ctx.arc(cx - 19 * scale, ly, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = red2 ? '#ef4444' : '#450a0a';
    ctx.beginPath();
    ctx.arc(cx, ly, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = goLit ? '#22c55e' : '#052e16';
    ctx.beginPath();
    ctx.arc(cx + 19 * scale, ly, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCassetteSprite(ctx, x, y, scale, clock) {
  const w = 42 * scale;
  const h = 28 * scale;
  if (w < 6) return;

  ctx.save();
  ctx.translate(x, y - h * 0.85);
  // Glow ring
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = Math.max(1.5, 2 * scale);
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.68, 0, Math.PI * 2);
  ctx.stroke();

  // Tape body
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
  ctx.strokeStyle = '#19f0ff';
  ctx.lineWidth = Math.max(1, 1.8 * scale);
  ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);

  // Label band
  ctx.fillStyle = '#fb923c';
  ctx.fillRect(-w * 0.42, -h * 0.36, w * 0.84, h * 0.36);

  // Twin spinning tape reels
  const spin = clock * 6;
  ctx.fillStyle = '#f8fafc';
  for (let side = -1; side <= 1; side += 2) {
    const rx = side * w * 0.2;
    const ry = h * 0.1;
    ctx.beginPath();
    ctx.arc(rx, ry, Math.max(1.5, 4.2 * scale), 0, Math.PI * 2);
    ctx.fill();
    if (w > 18) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rx + Math.cos(spin) * 3 * scale, ry + Math.sin(spin) * 3 * scale);
      ctx.lineTo(rx - Math.cos(spin) * 3 * scale, ry - Math.sin(spin) * 3 * scale);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawTrafficVehicle(ctx, x, y, scale, vehicle, clock) {
  if (vehicle.kind === 'truck') {
    const w = 114 * scale;
    const h = 128 * scale;
    if (w < 8) return;

    ctx.save();
    ctx.translate(x, y);
    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(-w * 0.56, -4 * scale, w * 1.12, 8 * scale);

    // Dual rear wheels & mudflaps
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-w * 0.48, -h * 0.16, w * 0.2, h * 0.16);
    ctx.fillRect(w * 0.28, -h * 0.16, w * 0.2, h * 0.16);

    // Cab roof peeking above trailer
    ctx.fillStyle = vehicle.style.cab || '#dc2626';
    ctx.fillRect(-w * 0.34, -h * 1.05, w * 0.68, h * 0.1);

    // Tall wide box trailer (blocks road & cars behind it)
    ctx.fillStyle = vehicle.style.trailer || '#f1f5f9';
    ctx.fillRect(-w * 0.5, -h * 0.96, w, h * 0.78);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(w * 0.36, -h * 0.96, w * 0.14, h * 0.78);

    // Accent stripe & door seam
    ctx.fillStyle = vehicle.style.stripe || '#38bdf8';
    ctx.fillRect(-w * 0.5, -h * 0.56, w, h * 0.1);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(1, 1.8 * scale);
    ctx.strokeRect(-w * 0.48, -h * 0.94, w * 0.96, h * 0.74);
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.94);
    ctx.lineTo(0, -h * 0.2);
    ctx.stroke();

    // Roof clearance lamps
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-w * 0.32, -h * 0.99, w * 0.08, h * 0.03);
    ctx.fillRect(-w * 0.04, -h * 0.99, w * 0.08, h * 0.03);
    ctx.fillRect(w * 0.24, -h * 0.99, w * 0.08, h * 0.03);

    // Rear hazard bumper + tail lights
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-w * 0.5, -h * 0.18, w, h * 0.09);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-w * 0.44, -h * 0.16, w * 0.18, h * 0.05);
    ctx.fillRect(w * 0.26, -h * 0.16, w * 0.18, h * 0.05);

    // Blinking lane-change indicator
    if (vehicle.blinkDir !== 0 && Math.floor(clock * 8) % 2 === 0) {
      ctx.fillStyle = '#facc15';
      const bx = vehicle.blinkDir < 0 ? -w * 0.49 : w * 0.37;
      ctx.fillRect(bx, -h * 0.28, w * 0.12, h * 0.08);
    }

    if (w >= 46 && vehicle.style.decal) {
      ctx.fillStyle = '#0f172a';
      ctx.font = `900 ${Math.max(6, Math.round(10 * scale))}px "Oxanium", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vehicle.style.decal, 0, -h * 0.74);
    }
    ctx.restore();
    return;
  }

  // Regular traffic car
  const w = 80 * scale;
  const h = 44 * scale;
  if (w < 6) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.fillRect(-w * 0.54, -3 * scale, w * 1.08, 6 * scale);

  // Rear tyres
  ctx.fillStyle = '#090d16';
  ctx.fillRect(-w * 0.48, -h * 0.28, w * 0.18, h * 0.28);
  ctx.fillRect(w * 0.3, -h * 0.28, w * 0.18, h * 0.28);

  // Cabin & rear window
  ctx.fillStyle = vehicle.style.trim || '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(-w * 0.36, -h * 0.56);
  ctx.lineTo(-w * 0.26, -h * 0.94);
  ctx.lineTo(w * 0.26, -h * 0.94);
  ctx.lineTo(w * 0.36, -h * 0.56);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-w * 0.23, -h * 0.86, w * 0.46, h * 0.26);

  // Lower body
  ctx.fillStyle = vehicle.style.body || '#38bdf8';
  ctx.fillRect(-w * 0.5, -h * 0.58, w, h * 0.4);

  // Bumper & tail lights
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-w * 0.48, -h * 0.26, w * 0.96, h * 0.12);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-w * 0.44, -h * 0.48, w * 0.22, h * 0.14);
  ctx.fillRect(w * 0.22, -h * 0.48, w * 0.22, h * 0.14);

  // Blinking lane-change indicator
  if (vehicle.blinkDir !== 0 && Math.floor(clock * 8) % 2 === 0) {
    ctx.fillStyle = '#facc15';
    const bx = vehicle.blinkDir < 0 ? -w * 0.49 : w * 0.37;
    ctx.fillRect(bx, -h * 0.48, w * 0.12, h * 0.14);
  }
  ctx.restore();
}

function drawPlayerRearCar(ctx, state, cx, cy, reduceMotion) {
  // Respawn blink at 2.5 Hz (photosensitivity); steady under reduced motion.
  if (state.invulnTimer > 0 && !reduceMotion && Math.floor(state.animClock * 5) % 2 === 0) {
    ctx.globalAlpha = 0.6;
  }

  const carId = state.carId;
  const spec = resolveCarSpec(carId);
  const tiltDeg = (state.visualTilt || 0) * 6.5;
  const revJitterY =
    !reduceMotion && state.isRevving ? Math.sin(state.animClock * 65) * 2.2 : 0;
  const revJitterX =
    !reduceMotion && state.isRevving ? Math.cos(state.animClock * 52) * 1.5 : 0;

  ctx.save();
  ctx.translate(cx + revJitterX, cy + revJitterY);
  if (!reduceMotion && state.spinOutTimer > 0) {
    ctx.rotate(state.spinOutAngle || 0);
  } else {
    ctx.rotate(tiltDeg * (Math.PI / 180));
  }

  // Ground contact shadow + subtle neon underglow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 62, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = spec.accent || '#19f0ff';
  ctx.globalAlpha = state.turboTimer > 0 ? 0.5 : 0.22;
  ctx.beginPath();
  ctx.ellipse(0, 24, 54, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Wide rear performance tyres
  ctx.fillStyle = '#090d16';
  ctx.fillRect(-54, 4, 18, 22);
  ctx.fillRect(36, 4, 18, 22);

  // Distinct rear-view silhouette per 80s car ID in EIGHTIES_CARS
  if (carId === 'cosworth') {
    // '86 Whale-Tail Turbo Hatch
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-42, -10);
    ctx.lineTo(-32, -26);
    ctx.lineTo(32, -26);
    ctx.lineTo(42, -10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-28, -23, 56, 11);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-50, -10, 100, 24);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(-50, 10, 100, 5);
    // Signature whale-tail rear wing
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(-52, -31, 104, 7);
    ctx.fillRect(-40, -24, 8, 14);
    ctx.fillRect(32, -24, 8, 14);
  } else if (carId === 'lagonda') {
    // '82 Razor Saloon
    ctx.fillStyle = '#134e4a';
    ctx.beginPath();
    ctx.moveTo(-44, -8);
    ctx.lineTo(-34, -22);
    ctx.lineTo(34, -22);
    ctx.lineTo(44, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-30, -19, 60, 10);
    ctx.fillStyle = '#115e59';
    ctx.fillRect(-52, -8, 104, 24);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(-50, -5, 100, 3);
  } else if (carId === 'porsche911') {
    // '84 Flat-Six Roadster (wide rear fenders, open cabin)
    ctx.fillStyle = '#db2777';
    ctx.fillRect(-32, -22, 64, 14);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-26, -20, 52, 9);
    // Driver helmet silhouette
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(-11, -21, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff2a85';
    ctx.fillRect(-54, -8, 108, 24);
    ctx.fillStyle = '#9d174d';
    ctx.fillRect(-50, -12, 100, 5);
  } else {
    // '81 Neon Warp Coupe (silver wedge over UV purple bumper)
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(-42, -9);
    ctx.lineTo(-30, -24);
    ctx.lineTo(30, -24);
    ctx.lineTo(42, -9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-26, -21, 52, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-52, -9, 104, 22);
    ctx.fillStyle = '#7c3aed';
    ctx.fillRect(-52, 9, 104, 8);
  }

  // Tail-light bar + reactive brake light flare
  const braking = Boolean(state.isBraking);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-48, -3, 96, 12);

  if (braking) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-34, 3, 20, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(34, 3, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // High-mount brake lamp
    ctx.fillStyle = '#ff4d5e';
    ctx.fillRect(-10, -14, 20, 4);
  }

  ctx.fillStyle = braking ? '#ff6b6b' : '#dc2626';
  ctx.fillRect(-46, -1, 24, 8);
  ctx.fillRect(22, -1, 24, 8);

  // License plate
  ctx.fillStyle = '#fde047';
  ctx.fillRect(-19, 0, 38, 10);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 6px "Oxanium", "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((spec.plate || '80S-RUN').slice(0, 8), 0, 5.5);

  // Dual exhaust pipes + turbo boost flames
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-32, 16, 8, 5);
  ctx.fillRect(24, 16, 8, 5);
  if (state.turboTimer > 0 || state.isRevving) {
    const flameLen = state.turboTimer > 0 ? 11 : 7;
    ctx.fillStyle = '#19f0ff';
    ctx.beginPath();
    ctx.ellipse(-28, 24, 6, flameLen, 0, 0, Math.PI * 2);
    ctx.ellipse(28, 24, 6, flameLen, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSunsetSprintFrame(ctx, state, opts) {
  if (!ctx || !state) return;

  const reduceMotion = Boolean(opts?.reduceMotion);
  const litePerf = Boolean(opts?.litePerf);
  const drawDist = litePerf ? DRAW_DISTANCE_LITE : DRAW_DISTANCE;

  const segments = getTrackSegments();
  const totalSegs = segments.length;
  const palette = state.stagePalette || getStagePalette(state.stage);
  const grads = getStageGradients(ctx, palette);

  const playerTrackPos = Math.max(0, state.trackPos || 0);
  const camTrackPos = wrapMod(playerTrackPos - PLAYER_CAM_Z, totalSegs * SEGMENT_LENGTH);
  const baseIdx = Math.floor(camTrackPos / SEGMENT_LENGTH) % totalSegs;
  const basePercent = (camTrackPos % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const baseSeg = segments[baseIdx];
  const camRoadY = baseSeg.y1 + (baseSeg.y2 - baseSeg.y1) * basePercent;
  const camY = CAMERA_HEIGHT + camRoadY;
  const camX = state.playerX * ROAD_HALF_WIDTH;

  // Subtle horizon pitch shift on hills
  const slope = (baseSeg.y2 - baseSeg.y1) / SEGMENT_LENGTH;
  const pitchShift = reduceMotion ? 0 : Math.max(-24, Math.min(24, slope * 58));
  const horizonY = SPRINT_HORIZON_Y + pitchShift;

  const shakeMag =
    reduceMotion || litePerf
      ? 0
      : state.crashShake > 0
        ? Math.sin(state.animClock * 55) * 5.5
        : state.revShake > 0
          ? Math.sin(state.animClock * 70) * 2.2
          : 0;

  ctx.save();
  if (shakeMag !== 0) {
    ctx.translate(shakeMag, 0);
  }

  // 1. Sky, Stars, Sun/Moon, Clouds & Parallax Horizon
  ctx.fillStyle = grads.sky;
  ctx.fillRect(-10, 0, SPRINT_WIDTH + 20, SPRINT_HEIGHT);

  if (palette.hasStars) {
    ctx.fillStyle = '#f8fafc';
    for (let s = 0; s < STAR_COORDS.length; s += 1) {
      const star = STAR_COORDS[s];
      const twinkle =
        reduceMotion || litePerf ? 0.7 : 0.45 + 0.45 * Math.sin(state.animClock * 2.5 + s);
      ctx.globalAlpha = twinkle;
      ctx.fillRect(star[0], star[1], star[2], star[2]);
    }
    ctx.globalAlpha = 1;
  }

  // Celestial body (sun or crescent moon)
  const sunX = wrapMod(SPRINT_WIDTH * 0.5 - state.skyOffset, SPRINT_WIDTH + 120) - 60;
  const sunY = horizonY - 46;
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.fillStyle = grads.celestial;
  if (palette.celestialKind === 'moon') {
    ctx.beginPath();
    ctx.arc(0, -18, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.skyMid;
    ctx.beginPath();
    ctx.arc(10, -24, 26, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.celestialStripe;
    for (let s = 0; s < 5; s += 1) {
      const sy = 6 + s * 10;
      ctx.fillRect(-66, sy, 132, 2 + s * 0.75);
    }
  }
  ctx.restore();

  drawHorizonClouds(ctx, palette, horizonY, state.cloudOffset || 0);
  drawHorizonLayer(ctx, palette, horizonY, state.hillOffset || 0);

  // Ground fill below horizon so dips never expose sky
  ctx.fillStyle = palette.groundDark;
  ctx.fillRect(-10, horizonY, SPRINT_WIDTH + 20, SPRINT_HEIGHT - horizonY);

  // Speed-driven FOV pumping is motion: off under reduced motion / calm.
  const camDepth = reduceMotion ? CAMERA_DEPTH : computeDynamicCameraDepth(state.speedMph, state.isBoosting);

  // 2. Pseudo-3D Road Projection (front-to-back)
  let x = 0;
  let dx = -(baseSeg.curve * basePercent);
  let maxY = SPRINT_HEIGHT;

  for (let n = 0; n < drawDist; n += 1) {
    TRAFFIC_BUCKETS[n].length = 0;
    CASSETTE_BUCKETS[n].length = 0;

    const seg = segments[(baseIdx + n) % totalSegs];
    const z1 = Math.max(40, (n - basePercent) * SEGMENT_LENGTH);
    const z2 = Math.max(50, (n + 1 - basePercent) * SEGMENT_LENGTH);

    const scale1 = camDepth / z1;
    const scale2 = camDepth / z2;

    const projX1 = SPRINT_WIDTH * 0.5 + scale1 * (x - camX) * (SPRINT_WIDTH * 0.5);
    const projY1 = horizonY - scale1 * (seg.y1 - camY) * PROJ_Y_SCALE;
    const projW1 = scale1 * ROAD_HALF_WIDTH * (SPRINT_WIDTH * 0.5);

    const nextX = x + dx;
    const nextDx = dx + seg.curve;
    const projX2 = SPRINT_WIDTH * 0.5 + scale2 * (nextX - camX) * (SPRINT_WIDTH * 0.5);
    const projY2 = horizonY - scale2 * (seg.y2 - camY) * PROJ_Y_SCALE;
    const projW2 = scale2 * ROAD_HALF_WIDTH * (SPRINT_WIDTH * 0.5);

    x = nextX;
    dx = nextDx;

    const slot = PROJ_POOL[n];
    slot.x1 = projX1;
    slot.y1 = projY1;
    slot.w1 = projW1;
    slot.scale1 = scale1;
    slot.x2 = projX2;
    slot.y2 = projY2;
    slot.w2 = projW2;
    slot.scale2 = scale2;
    slot.clip = maxY;
    slot.seg = seg;

    if (projY1 <= projY2 || projY2 >= maxY) {
      continue;
    }

    const isLight = seg.colorIndex === 0;

    // Ground terrain
    ctx.fillStyle = isLight ? palette.groundLight : palette.groundDark;
    ctx.fillRect(-10, projY2 - 0.5, SPRINT_WIDTH + 20, projY1 - projY2 + 1.5);

    // Coastal beach sand & turquoise ocean surf strip on right side
    if (palette.hasBeach) {
      const sandStart1 = projX1 + projW1 * 1.15;
      const sandStart2 = projX2 + projW2 * 1.15;
      const seaStart1 = projX1 + projW1 * 2.55;
      const seaStart2 = projX2 + projW2 * 2.55;

      ctx.fillStyle = isLight ? palette.sandLight : palette.sandDark;
      drawStripQuad(ctx, sandStart1, projY1, seaStart1, sandStart2, projY2, seaStart2);

      ctx.fillStyle = isLight ? palette.seaLight : palette.seaDark;
      drawStripQuad(ctx, seaStart1, projY1, SPRINT_WIDTH + 20, seaStart2, projY2, SPRINT_WIDTH + 20);

      if (isLight) {
        const surfW1 = Math.max(2, projW1 * 0.12);
        const surfW2 = Math.max(1, projW2 * 0.12);
        ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
        drawStripQuad(ctx, seaStart1 - surfW1, projY1, seaStart1 + surfW1, seaStart2 - surfW2, projY2, seaStart2 + surfW2);
      }
    }

    // Alternating red/white rumble curbs
    const r1 = projW1 * 1.16;
    const r2 = projW2 * 1.16;
    ctx.fillStyle = isLight ? palette.rumbleLight : palette.rumbleDark;
    drawPolygon(ctx, projX1, projY1, r1, projX2, projY2, r2);

    // Asphalt surface
    ctx.fillStyle = isLight ? palette.roadLight : palette.roadDark;
    drawPolygon(ctx, projX1, projY1, projW1, projX2, projY2, projW2);

    // Start-line checkered grid
    if (seg.startLine) {
      const cols = 12;
      const colW1 = (projW1 * 2) / cols;
      const colW2 = (projW2 * 2) / cols;
      for (let c = 0; c < cols; c += 1) {
        const parity = (c + seg.index) % 2 === 0;
        ctx.fillStyle = parity ? '#f8fafc' : '#090d16';
        const ax1 = projX1 - projW1 + c * colW1;
        const bx1 = projX2 - projW2 + c * colW2;
        drawStripQuad(ctx, ax1, projY1, ax1 + colW1, bx1, projY2, bx1 + colW2);
      }
    } else if (isLight) {
      // Crisp 3-lane dashed markers
      ctx.fillStyle = palette.laneColor;
      const lw1 = Math.max(1, projW1 * 0.024);
      const lw2 = Math.max(0.8, projW2 * 0.024);
      drawPolygon(ctx, projX1 - projW1 * 0.33, projY1, lw1, projX2 - projW2 * 0.33, projY2, lw2);
      drawPolygon(ctx, projX1 + projW1 * 0.33, projY1, lw1, projX2 + projW2 * 0.33, projY2, lw2);
    }

    maxY = projY2;
  }

  // Bucket cassettes & traffic into segment depth slots (zero allocation)
  for (let i = 0; i < state.cassettes.length; i += 1) {
    const cas = state.cassettes[i];
    const zNorm = Math.max(0, (cas.z - 0.06) / 0.94);
    const segOffset = Math.max(4, Math.min(drawDist - 2, Math.round(5 + Math.pow(zNorm, 2.4) * (drawDist - 22))));
    CASSETTE_BUCKETS[segOffset].push(cas);
  }

  for (let i = 0; i < state.traffic.length; i += 1) {
    const car = state.traffic[i];
    const zNorm = Math.max(0, (car.z - 0.06) / 0.94);
    const segOffset = Math.max(4, Math.min(drawDist - 2, Math.round(5 + Math.pow(zNorm, 2.4) * (drawDist - 22))));
    TRAFFIC_BUCKETS[segOffset].push(car);
  }

  // 3. Back-to-Front Clipped Roadside Scenery, Cassettes & Traffic
  for (let n = drawDist - 1; n >= 1; n -= 1) {
    const slot = PROJ_POOL[n];
    const seg = slot.seg;
    if (!seg) continue;

    const props = seg.props;
    const casBucket = CASSETTE_BUCKETS[n];
    const trfBucket = TRAFFIC_BUCKETS[n];
    if (props.length === 0 && casBucket.length === 0 && trfBucket.length === 0) continue;
    if (slot.y1 >= slot.clip && slot.y2 >= slot.clip) continue;

    const spriteScale = slot.w1 / 190;
    if (spriteScale <= 0.02) continue;

    ctx.save();
    ctx.beginPath();
    ctx.rect(-10, 0, SPRINT_WIDTH + 20, slot.clip);
    ctx.clip();

    for (let p = 0; p < props.length; p += 1) {
      const prop = props[p];
      if (
        litePerf &&
        n % 2 === 1 &&
        (prop.kind === 'palm' || prop.kind === 'rock' || prop.kind === 'cactus' || prop.kind === 'umbrella')
      ) {
        continue;
      }
      if (prop.kind === 'startGantry') {
        drawGantrySprite(ctx, slot.x1, slot.y1, slot.w1, spriteScale, true, state);
      } else if (prop.kind === 'checkpointGantry') {
        drawGantrySprite(ctx, slot.x1, slot.y1, slot.w1, spriteScale, false, state);
      } else {
        const px = slot.x1 + prop.side * prop.offset * slot.w1;
        const py = slot.y1;
        if (prop.kind === 'palm') {
          drawPalmSprite(ctx, px, py, spriteScale, prop.variant, prop.side);
        } else if (prop.kind === 'billboard') {
          drawBillboardSprite(ctx, px, py, spriteScale, prop.messageIdx, palette);
        } else if (prop.kind === 'lamp') {
          drawLampSprite(ctx, px, py, spriteScale, prop.side, palette);
        } else if (prop.kind === 'rock') {
          drawRockSprite(ctx, px, py, spriteScale, prop.variant);
        } else if (prop.kind === 'cactus') {
          drawCactusSprite(ctx, px, py, spriteScale, prop.variant);
        } else if (prop.kind === 'umbrella') {
          drawUmbrellaSprite(ctx, px, py, spriteScale, prop.variant);
        } else if (prop.kind === 'chevron') {
          drawChevronSprite(ctx, px, py, spriteScale, prop.variant);
        } else if (prop.kind === 'crowd') {
          drawCrowdSprite(ctx, px, py, spriteScale, prop.variant, state.animClock, reduceMotion || litePerf);
        }
      }
    }

    for (let c = 0; c < casBucket.length; c += 1) {
      const cas = casBucket[c];
      const cx = slot.x1 + cas.laneX * slot.w1;
      drawCassetteSprite(ctx, cx, slot.y1, spriteScale, state.animClock);
    }

    for (let t = 0; t < trfBucket.length; t += 1) {
      const car = trfBucket[t];
      const tx = slot.x1 + car.laneX * slot.w1;
      drawTrafficVehicle(ctx, tx, slot.y1, spriteScale, car, state.animClock);
    }

    ctx.restore();
  }

  // 4. Player Car in Foreground
  const playerScreenX = SPRINT_WIDTH / 2 + state.playerX * 165;
  const playerScreenY = SPRINT_HEIGHT - 64;
  drawPlayerRearCar(ctx, state, playerScreenX, playerScreenY, reduceMotion || litePerf);

  // 5. Particle Pool (Tyre Smoke, Dust, Sparks)
  const particles = state.particles;
  for (let i = 0; i < particles.length; i += 1) {
    const pt = particles[i];
    if (!pt.active) continue;
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    if (pt.kind === 'smoke' || pt.kind === 'dust') {
      const radius = pt.size * (1.35 - alpha * 0.45);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
    }
  }
  ctx.globalAlpha = 1;

  // 6. Start-Line Countdown Lights & Stage / Spin-Out Callouts
  if (state.status === 'countdown' || state.goBannerTimer > 0) {
    const isGo = state.status === 'playing' && state.goBannerTimer > 0;
    const step = state.countdownStep;
    const boxW = 204;
    const boxH = 74;
    const bx = (SPRINT_WIDTH - boxW) * 0.5;
    const by = 22;

    ctx.save();
    ctx.fillStyle = 'rgba(7, 6, 15, 0.86)';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = isGo ? '#22c55e' : '#fb923c';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, boxW, boxH);

    // Red, Red, Green lamps
    const red1 = !isGo && step <= 3 && step >= 1;
    const red2 = !isGo && step <= 2 && step >= 1;
    const green = isGo;
    const cy = by + 22;
    ctx.fillStyle = red1 ? '#ef4444' : '#450a0a';
    ctx.beginPath();
    ctx.arc(SPRINT_WIDTH * 0.5 - 42, cy, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = red2 ? '#ef4444' : '#450a0a';
    ctx.beginPath();
    ctx.arc(SPRINT_WIDTH * 0.5, cy, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = green ? '#22c55e' : '#052e16';
    ctx.beginPath();
    ctx.arc(SPRINT_WIDTH * 0.5 + 42, cy, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '900 18px "Orbitron", "Oxanium", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isGo ? '#4ade80' : '#fde047';
    ctx.fillText(isGo ? 'GO! SPRINT!' : `READY... ${step}`, SPRINT_WIDTH * 0.5, by + 50);

    if (!isGo) {
      ctx.font = '700 10px "Oxanium", sans-serif';
      ctx.fillStyle = '#d2cceb';
      ctx.fillText('HOLD NITRO TO REV ENGINE', SPRINT_WIDTH * 0.5, by + 66);
    }
    ctx.restore();
  }

  if (state.checkpointBannerTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 6, 15, 0.84)';
    ctx.fillRect(46, 86, SPRINT_WIDTH - 92, 54);
    ctx.strokeStyle = palette.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 86, SPRINT_WIDTH - 92, 54);
    ctx.font = '900 17px "Orbitron", "Oxanium", sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.fillText('CHECKPOINT! +18s BONUS', SPRINT_WIDTH / 2, 109);
    ctx.font = '800 12px "Oxanium", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`STAGE ${state.stage} • ${palette.name}`, SPRINT_WIDTH / 2, 129);
    ctx.restore();
  }

  if (!reduceMotion && !litePerf && state.status === 'playing' && (state.speedMph >= 122 || state.isBoosting)) {
    const intensity = Math.min(1, (state.speedMph - 110) / 55 + (state.isBoosting ? 0.35 : 0));
    ctx.save();
    ctx.strokeStyle = state.isBoosting ? '#ff3ea5' : '#19f0ff';
    ctx.globalAlpha = 0.25 + intensity * 0.35;
    ctx.lineWidth = 1.6;
    const cx0 = SPRINT_WIDTH * 0.5;
    const cy0 = horizonY + 12;
    for (let k = 0; k < 10; k += 1) {
      const ang = (Math.PI * 2 * k) / 10 + (state.animClock * 5) % (Math.PI * 2);
      const r1 = 155 + (k % 3) * 28;
      const r2 = r1 + 52 + intensity * 45;
      ctx.beginPath();
      ctx.moveTo(cx0 + Math.cos(ang) * r1, cy0 + Math.sin(ang) * r1);
      ctx.lineTo(cx0 + Math.cos(ang) * r2, cy0 + Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (state.nearMissBannerTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 6, 15, 0.86)';
    ctx.fillRect(142, 46, SPRINT_WIDTH - 284, 30);
    ctx.strokeStyle = '#19f0ff';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(142, 46, SPRINT_WIDTH - 284, 30);
    ctx.font = '900 13px "Orbitron", "Oxanium", sans-serif';
    ctx.fillStyle = '#19f0ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NEAR MISS! +100 BOOST', SPRINT_WIDTH * 0.5, 61);
    ctx.restore();
  }

  if (state.spinOutTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fillRect(140, 152, SPRINT_WIDTH - 280, 32);
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2;
    ctx.strokeRect(140, 152, SPRINT_WIDTH - 280, 32);
    ctx.font = '900 15px "Orbitron", "Oxanium", sans-serif';
    ctx.fillStyle = '#fb923c';
    ctx.textAlign = 'center';
    ctx.fillText('SPIN OUT!', SPRINT_WIDTH / 2, 173);
    ctx.restore();
  }

  ctx.restore();
}

export default function SunsetSprintGame({
  activeCarId = 'delorean',
  onSelectCar,
  soundOn = true,
  onToggleSound,
  onRecordHighScore,
  onRunRestart,
  onOpenLeaderboard,
  onBackToFeed
}) {
  const [carOverride, setCarOverride] = useState(null);
  const selectedCar = carOverride || activeCarId;
  const [radioSnap, setRadioSnap] = useState(() => getRadioState());
  const [stationToast, setStationToast] = useState('');

  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const recordedGameOverRef = useRef(false);
  const resumingRef = useRef(false);
  const restartArmedRef = useRef(false);
  const restartArmTimerRef = useRef(0);
  const togglePauseRef = useRef(null);
  const [resuming, setResuming] = useState(false);
  const [restartArmed, setRestartArmed] = useState(false);

  const inputRef = useRef({
    left: false,
    right: false,
    boost: false,
    drift: false,
    brake: false,
    moveAxis: 0,
    targetRoadX: null
  });
  const frameInputRef = useRef({
    left: false,
    right: false,
    boost: false,
    drift: false,
    brake: false,
    moveAxis: 0,
    targetRoadX: null
  });

  const [hud, setHud] = useState(() => ({
    score: 0,
    timerSeconds: 35,
    speedMph: 0,
    boostCharge: 100,
    isDrifting: false,
    stage: 1,
    stageName: getStagePalette(1).name,
    cassettesCollected: 0,
    nextCheckpointIn: 1200,
    status: 'countdown',
    bestScore: readStoredBest()
  }));

  useEffect(() => subscribeRadio(() => setRadioSnap({ ...getRadioState() })), []);

  useEffect(() => {
    if (gameRef.current) {
      gameRef.current.carId = selectedCar;
    }
  }, [selectedCar]);

  const syncHudFromState = useCallback((st) => {
    setHud((prev) => {
      const nextBest = Math.max(prev.bestScore, st.score);
      if (nextBest > prev.bestScore) writeStoredBest(nextBest);

      const timerRounded = Math.ceil(st.timerSeconds * 10) / 10;
      const mph = Math.round(st.speedMph);
      const boostCharge = Math.round(st.boostCharge ?? 100);
      const isDrifting = Boolean(st.isDrifting);
      const nextCheckpointIn = Math.max(0, Math.round(st.nextCheckpointM - st.distance));
      const stageName = st.stagePalette?.name || getStagePalette(st.stage).name;

      if (
        prev.score === st.score &&
        prev.timerSeconds === timerRounded &&
        prev.speedMph === mph &&
        prev.boostCharge === boostCharge &&
        prev.isDrifting === isDrifting &&
        prev.stage === st.stage &&
        prev.stageName === stageName &&
        prev.cassettesCollected === st.cassettesCollected &&
        prev.nextCheckpointIn === nextCheckpointIn &&
        prev.status === st.status &&
        prev.bestScore === nextBest
      ) {
        return prev;
      }

      return {
        score: st.score,
        timerSeconds: timerRounded,
        speedMph: mph,
        boostCharge,
        isDrifting,
        stage: st.stage,
        stageName,
        cassettesCollected: st.cassettesCollected,
        nextCheckpointIn,
        status: st.status,
        bestScore: nextBest
      };
    });
  }, []);

  useEffect(() => {
    if (gameRef.current === null) {
      gameRef.current = createInitialSunsetSprintState({ carId: selectedCar });
      syncHudFromState(gameRef.current);
    }
  }, [selectedCar, syncHudFromState]);

  // Localhost-only inspection hook for Playwright visual QA captures
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const host = window.location.hostname;
    if (host !== '127.0.0.1' && host !== 'localhost') return undefined;
    window.__sunsetSprintDev = {
      getState: () => gameRef.current,
      syncHud: () => {
        if (gameRef.current) syncHudFromState(gameRef.current);
      },
      getStagePalette
    };
    return () => {
      delete window.__sunsetSprintDev;
    };
  }, [syncHudFromState]);

  const handleChooseCar = (carId) => {
    setCarOverride(carId);
    if (gameRef.current) gameRef.current.carId = carId;
    onSelectCar?.(carId);
    sfx.playToggle?.();
  };

  const cancelResumeCountdown = useCallback(() => {
    resumingRef.current = false;
    setResuming(false);
  }, []);

  const disarmRestart = useCallback(() => {
    window.clearTimeout(restartArmTimerRef.current);
    restartArmedRef.current = false;
    setRestartArmed(false);
  }, []);

  useEffect(() => () => window.clearTimeout(restartArmTimerRef.current), []);

  const startResumeCountdown = useCallback(() => {
    const st = gameRef.current;
    if (!st || st.status !== 'paused' || resumingRef.current) return;
    resumingRef.current = true;
    setResuming(true);
    sfx.playToggle?.();
  }, []);

  const completeResumeCountdown = useCallback(() => {
    resumingRef.current = false;
    setResuming(false);
    const st = gameRef.current;
    if (st && st.status === 'paused') {
      st.status = st.pausedFromStatus || 'playing';
      syncHudFromState(st);
    }
  }, [syncHudFromState]);

  const executeRestartRun = useCallback(() => {
    disarmRestart();
    cancelResumeCountdown();
    onRunRestart?.('sunset');
    sfx.playToggle?.();
    recordedGameOverRef.current = false;
    inputRef.current.targetRoadX = null;
    inputRef.current.brake = false;
    const fresh = createInitialSunsetSprintState({ carId: selectedCar });
    gameRef.current = fresh;
    syncHudFromState(fresh);
  }, [cancelResumeCountdown, disarmRestart, onRunRestart, selectedCar, syncHudFromState]);

  const handleRestartRun = useCallback(() => {
    const st = gameRef.current;
    const isMidRun = Boolean(
      st && (st.status === 'playing' || st.status === 'countdown' || st.status === 'paused')
    );
    if (!isMidRun || restartArmedRef.current) {
      executeRestartRun();
      return;
    }
    restartArmedRef.current = true;
    setRestartArmed(true);
    sfx.playToggle?.();
    window.clearTimeout(restartArmTimerRef.current);
    restartArmTimerRef.current = window.setTimeout(() => {
      restartArmedRef.current = false;
      setRestartArmed(false);
    }, 3500);
  }, [executeRestartRun]);

  const handleTogglePause = useCallback(() => {
    const st = gameRef.current;
    if (!st || st.status === 'gameover') return;
    disarmRestart();
    if (st.status === 'paused') {
      if (resumingRef.current) {
        cancelResumeCountdown();
        sfx.playToggle?.();
      } else {
        startResumeCountdown();
      }
      return;
    }
    cancelResumeCountdown();
    st.pausedFromStatus = st.status === 'countdown' ? 'countdown' : 'playing';
    st.status = 'paused';
    sfx.playToggle?.();
    syncHudFromState(st);
  }, [cancelResumeCountdown, disarmRestart, startResumeCountdown, syncHudFromState]);

  useEffect(() => {
    togglePauseRef.current = handleTogglePause;
  }, [handleTogglePause]);

  // Auto-pause on tab hide / window blur
  useEffect(() => {
    const pauseIfPlaying = () => {
      cancelResumeCountdown();
      const st = gameRef.current;
      if (st && (st.status === 'playing' || st.status === 'countdown')) {
        st.pausedFromStatus = st.status;
        st.status = 'paused';
        syncHudFromState(st);
      }
    };
    const onVisibility = () => {
      if (document.hidden) pauseIfPlaying();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', pauseIfPlaying);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', pauseIfPlaying);
    };
  }, [cancelResumeCountdown, syncHudFromState]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Space'].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        inputRef.current.targetRoadX = null;
        inputRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        inputRef.current.targetRoadX = null;
        inputRef.current.right = true;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        inputRef.current.brake = true;
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (gameRef.current?.status === 'paused') {
          startResumeCountdown();
          return;
        }
        inputRef.current.boost = true;
      } else if (e.key === 'Shift') {
        inputRef.current.drift = true;
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        handleTogglePause();
      } else if (e.key === 'r' || e.key === 'R') {
        handleRestartRun();
      }
    };
    const onKeyUp = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        inputRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        inputRef.current.right = false;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        inputRef.current.brake = false;
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        inputRef.current.boost = false;
      } else if (e.key === 'Shift') {
        inputRef.current.drift = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleRestartRun, handleTogglePause, startResumeCountdown]);

  // 60fps simulation + Gamepad API polling + DPR-capped pseudo-3D rendering
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let pauseDebounce = 0;

    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      pauseDebounce = Math.max(0, pauseDebounce - dt);

      const st = gameRef.current;
      const srcInput = inputRef.current;
      const inp = frameInputRef.current;
      inp.left = srcInput.left;
      inp.right = srcInput.right;
      inp.boost = srcInput.boost;
      inp.drift = srcInput.drift;
      inp.brake = srcInput.brake;
      inp.moveAxis = srcInput.moveAxis;
      inp.targetRoadX = srcInput.targetRoadX;

      if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
        try {
          const pads = navigator.getGamepads() || [];
          for (let g = 0; g < pads.length; g += 1) {
            const pad = pads[g];
            if (!pad || !pad.connected) continue;
            const axis = Number(pad.axes?.[0] || 0);
            if (Math.abs(axis) > 0.2) inp.moveAxis = axis;
            if (pad.buttons?.[14]?.pressed) inp.left = true;
            if (pad.buttons?.[15]?.pressed) inp.right = true;
            if (pad.buttons?.[0]?.pressed || pad.buttons?.[7]?.pressed) inp.boost = true;
            if (pad.buttons?.[1]?.pressed || pad.buttons?.[6]?.pressed) inp.brake = true;
            if (pad.buttons?.[9]?.pressed && pauseDebounce <= 0 && st && st.status !== 'gameover') {
              togglePauseRef.current?.();
              pauseDebounce = 0.35;
            }
            break;
          }
        } catch {
          // ignore sandboxed gamepad access errors
        }
      }

      if (st && (st.status === 'playing' || st.status === 'countdown')) {
        stepSunsetSprintState(st, inp, dt);
        for (let e = 0; e < st.sfxEvents.length; e += 1) {
          const ev = st.sfxEvents[e];
          if (ev === 'countdownTick') {
            sfx.playHalBeep?.();
          } else if (ev === 'countdownGo') {
            sfx.playStockBell?.(true);
          } else if (ev === 'cassette') {
            sfx.playJackpot?.();
            const stations = getUnlockedStations();
            const currId = getRadioState().station;
            const next = pickNextRadioStation(stations, currId);
            if (next) {
              setRadioStation(next.id, { overrideContext: true, startIfOff: false });
              setStationToast(`📼 Switched FM -> ${next.icon} ${next.name}`);
            }
          } else if (ev === 'checkpoint') {
            sfx.playJackpot?.();
          } else if (ev === 'nearMiss') {
            // One near-miss sound per frame, even when two cars are passed at once.
            if (st.sfxEvents.indexOf('nearMiss') === e) sfx.playPop?.(2);
          } else if (ev === 'spinout') {
            sfx.playDamageGong?.();
          } else if (ev === 'crash' || ev === 'gameOver') {
            sfx.playStockBell?.(false);
          }
        }

        if (st.status === 'gameover' && !recordedGameOverRef.current) {
          recordedGameOverRef.current = true;
          if (st.score > 0 && onRecordHighScore) {
            onRecordHighScore('sunset', st.score);
          }
        }
        syncHudFromState(st);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext?.('2d');
      if (canvas && ctx && st) {
        const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
        const targetW = Math.round(SPRINT_WIDTH * dpr);
        const targetH = Math.round(SPRINT_HEIGHT * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const reduceMotion = isReducedMotionActive();
        const litePerf =
          typeof document !== 'undefined' &&
          Boolean(
            canvas.closest?.('.tm-lite-perf') ||
              document.documentElement.classList.contains('tm-lite-perf')
          );

        drawSunsetSprintFrame(ctx, st, { reduceMotion, litePerf });
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [onRecordHighScore, syncHudFromState]);

  const mapPointerToRoadX = (clientX) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return null;
    const norm = ((clientX - rect.left) / rect.width) * 2 - 1;
    return norm * 1.15;
  };

  const handleCanvasPointerDown = (e) => {
    const st = gameRef.current;
    if (st?.status === 'paused') {
      startResumeCountdown();
      return;
    }
    const rx = mapPointerToRoadX(e.clientX);
    if (rx !== null) inputRef.current.targetRoadX = rx;
  };

  const handleCanvasPointerMove = (e) => {
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    const rx = mapPointerToRoadX(e.clientX);
    if (rx !== null) inputRef.current.targetRoadX = rx;
  };

  const currentStationList = getUnlockedStations();
  const activeStationObj =
    currentStationList.find((s) => s.id === (radioSnap.activeStation || radioSnap.station)) ||
    currentStationList[0];

  return (
    <GameShell
      title="Sunset Sprint"
      eyebrow="80S ARCADE CHECKPOINT RACER • FREE TO PLAY"
      titleBadge={
        <span className="tm-gs-badge tm-gs-badge-accent">
          FREE • STAGE {hud.stage} • {hud.stageName}
        </span>
      }
      showWallet={false}
      onBack={onBackToFeed}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      sharePath="/games/sunset-sprint"
      extraBadges={
        onOpenLeaderboard ? (
          <button
            type="button"
            className="tm-gs-icon-btn"
            onClick={onOpenLeaderboard}
            data-testid="sunset-leaderboard-btn"
          >
            🏆 Leaderboard
          </button>
        ) : null
      }
      howToPlay={[
        'Wait for the 3-2-1-GO start lights (hold Nitro on the grid to rev your engine). Steer by dragging on the canvas, tapping the thumb buttons below, using Arrow keys / A-D (Down/S to brake), or plugging in a gamepad.',
        'Lean into sweeping curves against centrifugal drift and watch for oncoming cars & tall cargo trucks hidden over hill crests! Clipping a truck triggers a tyre-smoke spin-out rather than ending your run.',
        'Reach Checkpoints (+18s bonus + new scenic stage: Sunset Beach, Neon City, Desert Dusk, Night Highway) before the timer hits 0.0s.',
        'Collect floating 📼 Cassette Tapes for +250 pts, Nitro boost, and automatic THE MEMES FM radio switching. Swap any of the 4 original 1980s garage rides above.'
      ]}
    >
      <div className="tm-sunset-stage" data-testid="sunset-sprint-stage">
        <div className="tm-sunset-hud">
          <div className="tm-sunset-stat">
            <span className="tm-sunset-stat-label">Timer</span>
            <span
              className={`tm-sunset-stat-val ${hud.timerSeconds < 8 ? 'urgent' : 'gold'}`}
              data-testid="sunset-timer"
            >
              {hud.timerSeconds.toFixed(1)}s
            </span>
          </div>
          <div className="tm-sunset-stat">
            <span className="tm-sunset-stat-label">Speed</span>
            <span className="tm-sunset-stat-val orange" data-testid="sunset-speed">
              {hud.speedMph} MPH
            </span>
          </div>
          <div className="tm-sunset-stat">
            <span className="tm-sunset-stat-label">Score</span>
            <span className="tm-sunset-stat-val" data-testid="sunset-score">
              {hud.score.toLocaleString()}
            </span>
          </div>
          <div className="tm-sunset-stat">
            <span className="tm-sunset-stat-label">Best</span>
            <span className="tm-sunset-stat-val">{hud.bestScore.toLocaleString()}</span>
          </div>
          <div className="tm-sunset-stat">
            <span className="tm-sunset-stat-label">Boost</span>
            <div
              className="tm-sunset-boost-track"
              data-testid="sunset-boost-meter"
              role="progressbar"
              aria-label="Boost charge"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(Math.max(0, Math.min(100, hud.boostCharge)))}
            >
              <div
                className="tm-sunset-boost-fill"
                style={{ width: `${Math.max(0, Math.min(100, hud.boostCharge))}%` }}
              />
            </div>
          </div>
          <div className="tm-sunset-hud-actions">
            <button
              type="button"
              className="tm-btn"
              onClick={handleTogglePause}
              disabled={hud.status === 'gameover'}
              aria-label={hud.status === 'paused' && !resuming ? 'Resume' : 'Pause'}
              data-testid="sunset-pause-btn"
            >
              {hud.status === 'paused' && !resuming ? '▶' : '⏸'}
            </button>
            <button
              type="button"
              className="tm-btn"
              onClick={handleRestartRun}
              aria-label={restartArmed ? 'Confirm restart run' : 'Restart run'}
              data-restart-armed={restartArmed ? 'true' : 'false'}
              data-testid="sunset-restart-btn"
            >
              {restartArmed ? 'Confirm?' : '↻'}
            </button>
          </div>
        </div>

        <div className="tm-sunset-garage-strip" data-testid="sunset-garage-strip">
          <div className="tm-sunset-car-preview">
            <EightiesCarSvg
              carId={selectedCar}
              className="tm-sunset-car-svg"
              showFlames={hud.status === 'playing'}
              fluxActive={hud.speedMph >= 88}
            />
          </div>
          <div className="tm-sunset-car-pills">
            {EIGHTIES_CARS.map((car) => (
              <button
                key={car.id}
                type="button"
                className={`tm-sunset-car-pill ${selectedCar === car.id ? 'active' : ''}`}
                onClick={() => handleChooseCar(car.id)}
              >
                {car.shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="tm-sunset-radio-bar" data-testid="sunset-radio-bar">
          <span>
            {stationToast ||
              `📻 FM: ${activeStationObj?.icon || '📼'} ${activeStationObj?.name || 'Synthwave Drive'} • 📼 ${hud.cassettesCollected}`}
          </span>
          <button
            type="button"
            className="tm-sunset-radio-btn"
            onClick={() => toggleRadio()}
            data-testid="sunset-radio-toggle"
          >
            {radioSnap.on ? '🔊 FM ON' : '🔇 Play FM'}
          </button>
        </div>

        <div className="tm-sunset-canvas-wrap">
          <canvas
            ref={canvasRef}
            width={SPRINT_WIDTH}
            height={SPRINT_HEIGHT}
            className="tm-sunset-canvas"
            data-testid="sunset-canvas"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
          />

          <ResumeCountdown active={resuming} onComplete={completeResumeCountdown} />

          {hud.status === 'paused' && !resuming && (
            <div className="tm-sunset-overlay" data-testid="sunset-paused-overlay">
              <h3>⏸ RACE PAUSED</h3>
              <p>Next checkpoint in {hud.nextCheckpointIn}m — tap Resume when ready.</p>
              <div className="tm-sunset-overlay-actions">
                <button type="button" className="tm-btn tm-btn-primary" onClick={handleTogglePause}>
                  ▶ Resume Stage {hud.stage}
                </button>
                <button type="button" className="tm-btn" onClick={handleRestartRun}>
                  {restartArmed ? '↻ Confirm Restart' : '↻ Restart'}
                </button>
              </div>
            </div>
          )}

          {hud.status === 'gameover' && (
            <div className="tm-sunset-overlay" data-testid="sunset-gameover-overlay">
              <h3>🌅 TIME EXPIRED</h3>
              <p>
                Reached <strong>Stage {hud.stage}</strong> collecting{' '}
                <strong>{hud.cassettesCollected} 📼</strong> with{' '}
                <strong className="tm-sunset-final-score">{hud.score.toLocaleString()} pts</strong>!
              </p>
              <div className="tm-sunset-overlay-actions">
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  onClick={handleRestartRun}
                  data-testid="sunset-play-again-btn"
                >
                  🏎️ Race Again
                </button>
                {onOpenLeaderboard && (
                  <button type="button" className="tm-btn" onClick={onOpenLeaderboard}>
                    🏆 View Cabinet Board
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="tm-sunset-controls" aria-label="Steering & Nitro Controls">
          <button
            type="button"
            className="tm-sunset-pad-btn"
            data-testid="sunset-btn-left"
            onPointerDown={() => {
              inputRef.current.targetRoadX = null;
              inputRef.current.left = true;
            }}
            onPointerUp={() => {
              inputRef.current.left = false;
            }}
            onPointerLeave={() => {
              inputRef.current.left = false;
            }}
            onPointerCancel={() => {
              inputRef.current.left = false;
            }}
          >
            ◀ STEER
          </button>
          <button
            type="button"
            className={`tm-sunset-pad-btn drift ${hud.isDrifting ? 'active' : ''}`}
            data-testid="sunset-btn-drift"
            onPointerDown={() => {
              inputRef.current.drift = true;
            }}
            onPointerUp={() => {
              inputRef.current.drift = false;
            }}
            onPointerLeave={() => {
              inputRef.current.drift = false;
            }}
            onPointerCancel={() => {
              inputRef.current.drift = false;
            }}
          >
            🔥 DRIFT
          </button>
          <button
            type="button"
            className="tm-sunset-pad-btn nitro"
            data-testid="sunset-btn-boost"
            onPointerDown={() => {
              inputRef.current.boost = true;
            }}
            onPointerUp={() => {
              inputRef.current.boost = false;
            }}
            onPointerLeave={() => {
              inputRef.current.boost = false;
            }}
            onPointerCancel={() => {
              inputRef.current.boost = false;
            }}
          >
            ⚡ NITRO
          </button>
          <button
            type="button"
            className="tm-sunset-pad-btn"
            data-testid="sunset-btn-right"
            onPointerDown={() => {
              inputRef.current.targetRoadX = null;
              inputRef.current.right = true;
            }}
            onPointerUp={() => {
              inputRef.current.right = false;
            }}
            onPointerLeave={() => {
              inputRef.current.right = false;
            }}
            onPointerCancel={() => {
              inputRef.current.right = false;
            }}
          >
            STEER ▶
          </button>
        </div>
      </div>
    </GameShell>
  );
}
