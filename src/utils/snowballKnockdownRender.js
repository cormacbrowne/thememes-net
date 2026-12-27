// ==========================================
// SNOWBALL KNOCKDOWN 3D — Perspective Canvas Renderer
// Draws synthwave winter sky, wireframe peaks, elevated ice pedestal,
// rotated 3D neon blocks, parabolic aim arc, shadows, snowballs & particles.
// ==========================================

import {
  BLOCK_MATERIALS,
  DEFAULT_FLIGHT_TIME,
  GRAVITY,
  PEDESTAL_HALF_X,
  PEDESTAL_Z_MAX,
  PEDESTAL_Z_MIN,
  THROW_ORIGIN,
  WIND_ACCEL_SCALE,
  computeThrowVelocity
} from './snowballKnockdownEngine.js';

const CAM = { x: 0, y: 3.3, z: -8.6 };

const BOX_FACES = [
  [4, 5, 6, 7], // front (+z)
  [0, 1, 2, 3], // back (-z)
  [3, 2, 6, 7], // top (+y)
  [0, 1, 5, 4], // bottom (-y)
  [1, 2, 6, 5], // right (+x)
  [0, 3, 7, 4]  // left (-x)
];

function rotPoint(px, py, pz, rx, ry, rz) {
  // X
  let y = py * Math.cos(rx) - pz * Math.sin(rx);
  let z = py * Math.sin(rx) + pz * Math.cos(rx);
  let x = px;
  // Z
  const x2 = x * Math.cos(rz) - y * Math.sin(rz);
  const y2 = x * Math.sin(rz) + y * Math.cos(rz);
  x = x2;
  y = y2;
  // Y
  const x3 = x * Math.cos(ry) + z * Math.sin(ry);
  const z3 = -x * Math.sin(ry) + z * Math.cos(ry);
  return { x: x3, y, z: z3 };
}

export function projectPoint(x, y, z, w, h, shakeX = 0, shakeY = 0) {
  const relX = x - CAM.x;
  const relY = y - CAM.y;
  const relZ = z - CAM.z;
  if (relZ <= 0.4) return null;
  const fov = Math.min(w * 0.92, h * 1.18);
  const scale = fov / relZ;
  const horizonY = h * 0.56;
  return {
    x: w * 0.5 + relX * scale + shakeX,
    y: horizonY - (relY - 0.1) * scale + shakeY,
    scale,
    z: relZ
  };
}

function drawSkyAndPeaks(ctx, w, h, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, '#070615');
  sky.addColorStop(0.55, '#130c2e');
  sky.addColorStop(1, '#2a124c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Twinkling winter stars
  ctx.fillStyle = 'rgba(226, 253, 255, 0.72)';
  for (let i = 0; i < 32; i += 1) {
    const sx = ((i * 197.3) % w);
    const sy = ((i * 73.1) % (h * 0.44));
    const r = (i % 3 === 0 ? 1.8 : 1.1) * (0.75 + 0.25 * Math.sin(t * 2 + i));
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Retro striped synthwave ice moon
  const moonR = Math.min(w, h) * 0.15;
  const moonX = w * 0.5;
  const moonY = h * 0.27;
  const moonGrad = ctx.createLinearGradient(moonX, moonY - moonR, moonX, moonY + moonR);
  moonGrad.addColorStop(0, '#e0f2fe');
  moonGrad.addColorStop(0.45, '#67e8f9');
  moonGrad.addColorStop(1, '#ff2e88');
  ctx.save();
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fillStyle = moonGrad;
  ctx.fill();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(19, 12, 46, 0.55)';
  for (let k = 0; k < 5; k += 1) {
    const stripeY = moonY + moonR * (0.1 + k * 0.18);
    ctx.fillRect(moonX - moonR, stripeY, moonR * 2, 2 + k * 1.4);
  }
  ctx.restore();

  // Wireframe mountain range
  const horizonY = h * 0.56;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  const peaks = [0, 0.1, 0.2, 0.34, 0.45, 0.56, 0.68, 0.8, 0.92, 1];
  const heights = [0.06, 0.16, 0.08, 0.2, 0.09, 0.18, 0.1, 0.22, 0.11, 0.06];
  for (let i = 0; i < peaks.length; i += 1) {
    ctx.lineTo(peaks[i] * w, horizonY - heights[i] * h);
  }
  ctx.lineTo(w, horizonY);
  ctx.closePath();
  ctx.fillStyle = '#0d0920';
  ctx.fill();
  ctx.strokeStyle = 'rgba(25, 240, 255, 0.38)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Ice floor gradient
  const floor = ctx.createLinearGradient(0, horizonY, 0, h);
  floor.addColorStop(0, '#0f102b');
  floor.addColorStop(1, '#07060f');
  ctx.fillStyle = floor;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Subtle perspective grid floor
  ctx.strokeStyle = 'rgba(25, 240, 255, 0.16)';
  ctx.lineWidth = 1;
  for (let gx = -12; gx <= 12; gx += 3) {
    const a = projectPoint(gx, -1.6, 2, w, h);
    const b = projectPoint(gx, -1.6, 26, w, h);
    if (a && b) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  for (let gz = 2; gz <= 26; gz += 3) {
    const a = projectPoint(-15, -1.6, gz, w, h);
    const b = projectPoint(15, -1.6, gz, w, h);
    if (a && b) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
}

function drawPedestal(ctx, w, h, shakeX, shakeY) {
  const x0 = -PEDESTAL_HALF_X;
  const x1 = PEDESTAL_HALF_X;
  const z0 = PEDESTAL_Z_MIN;
  const z1 = PEDESTAL_Z_MAX;
  const top = [
    projectPoint(x0, 0, z0, w, h, shakeX, shakeY),
    projectPoint(x1, 0, z0, w, h, shakeX, shakeY),
    projectPoint(x1, 0, z1, w, h, shakeX, shakeY),
    projectPoint(x0, 0, z1, w, h, shakeX, shakeY)
  ];
  const bot = [
    projectPoint(x0, -0.7, z0, w, h, shakeX, shakeY),
    projectPoint(x1, -0.7, z0, w, h, shakeX, shakeY),
    projectPoint(x1, -0.7, z1, w, h, shakeX, shakeY),
    projectPoint(x0, -0.7, z1, w, h, shakeX, shakeY)
  ];
  if (top.some((p) => !p) || bot.some((p) => !p)) return;

  // Front face skirt
  ctx.beginPath();
  ctx.moveTo(top[0].x, top[0].y);
  ctx.lineTo(top[1].x, top[1].y);
  ctx.lineTo(bot[1].x, bot[1].y);
  ctx.lineTo(bot[0].x, bot[0].y);
  ctx.closePath();
  ctx.fillStyle = '#0e1b33';
  ctx.fill();
  ctx.strokeStyle = '#19f0ff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top ice deck
  ctx.beginPath();
  ctx.moveTo(top[0].x, top[0].y);
  for (let i = 1; i < 4; i += 1) ctx.lineTo(top[i].x, top[i].y);
  ctx.closePath();
  const deckGrad = ctx.createLinearGradient(top[0].x, top[2].y, top[0].x, top[0].y);
  deckGrad.addColorStop(0, 'rgba(25, 240, 255, 0.22)');
  deckGrad.addColorStop(1, 'rgba(138, 61, 255, 0.34)');
  ctx.fillStyle = deckGrad;
  ctx.fill();
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Pedestal cross-lines
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.22)';
  ctx.lineWidth = 1;
  for (let gx = -2.5; gx <= 2.5; gx += 2.5) {
    const a = projectPoint(gx, 0.01, z0, w, h, shakeX, shakeY);
    const b = projectPoint(gx, 0.01, z1, w, h, shakeX, shakeY);
    if (a && b) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
}

function drawBlock(ctx, b, w, h, t, shakeX, shakeY) {
  if (b.exploded) return;
  const mat = BLOCK_MATERIALS[b.mat] || BLOCK_MATERIALS.ice;
  const hw = b.w * 0.5;
  const hh = b.h * 0.5;
  const hd = b.d * 0.5;

  const localVerts = [
    [-hw, -hh, -hd], [hw, -hh, -hd], [hw, hh, -hd], [-hw, hh, -hd],
    [-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]
  ];

  const worldVerts = localVerts.map(([lx, ly, lz]) => {
    const r = rotPoint(lx, ly, lz, b.rx, b.ry, b.rz);
    return { x: b.x + r.x, y: b.y + r.y, z: b.z + r.z };
  });

  // Soft shadow on pedestal
  if (b.y > -0.2 && Math.abs(b.x) <= PEDESTAL_HALF_X + 0.3 && b.z >= PEDESTAL_Z_MIN - 0.3 && b.z <= PEDESTAL_Z_MAX + 0.3) {
    const sh = projectPoint(b.x, 0.02, b.z, w, h, shakeX, shakeY);
    if (sh) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(sh.x, sh.y, Math.max(4, hw * sh.scale * 1.15), Math.max(2, hd * sh.scale * 0.36), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const proj = worldVerts.map((v) => projectPoint(v.x, v.y, v.z, w, h, shakeX, shakeY));
  if (proj.some((p) => !p)) return;

  const faces = BOX_FACES.map((idxs, fi) => {
    const avgZ = idxs.reduce((sum, idx) => sum + worldVerts[idx].z, 0) / 4;
    return { idxs, fi, avgZ };
  }).sort((a, bFace) => bFace.avgZ - a.avgZ);

  const pulse = b.explosive ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
  ctx.save();
  ctx.globalAlpha = mat.alpha || 1;
  for (let i = 0; i < faces.length; i += 1) {
    const { idxs, fi } = faces[i];
    ctx.beginPath();
    ctx.moveTo(proj[idxs[0]].x, proj[idxs[0]].y);
    for (let k = 1; k < 4; k += 1) ctx.lineTo(proj[idxs[k]].x, proj[idxs[k]].y);
    ctx.closePath();

    if (b.hitFlash > 0) {
      ctx.fillStyle = '#ffffff';
    } else if (fi === 2) {
      ctx.fillStyle = mat.top;
    } else if (fi === 1) {
      ctx.fillStyle = b.explosive ? `rgba(25, 240, 255, ${0.72 + pulse * 0.28})` : mat.fill;
    } else {
      ctx.fillStyle = mat.shade;
    }
    ctx.fill();
    ctx.strokeStyle = b.gold ? '#fef08a' : b.explosive ? '#ffffff' : mat.edge;
    ctx.lineWidth = b.gold || b.explosive ? 2.1 : 1.4;
    ctx.stroke();
  }

  // Neon patrol rail beneath moving shield obstacles
  if (b.obstacle && b.patrol) {
    const railL = projectPoint(b.patrol.minX, 0.03, b.z, w, h, shakeX, shakeY);
    const railR = projectPoint(b.patrol.maxX, 0.03, b.z, w, h, shakeX, shakeY);
    if (railL && railR) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 46, 136, 0.52)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(railL.x, railL.y);
      ctx.lineTo(railR.x, railR.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ff2e88';
      ctx.beginPath();
      ctx.arc(railL.x, railL.y, 4, 0, Math.PI * 2);
      ctx.arc(railR.x, railR.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Iconic emblems for Cryo Core, Gold Target & Patrol Shield
  const center = projectPoint(b.x, b.y, b.z - hd * 0.55, w, h, shakeX, shakeY);
  if (center && b.obstacle) {
    const size = Math.max(10, Math.min(24, center.scale * Math.min(b.w, b.h) * 0.34));
    ctx.font = `900 ${Math.round(size)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff2e88';
    ctx.fillText('⛔', center.x, center.y);
  } else if (center && (b.explosive || b.gold)) {
    const size = Math.max(8, Math.min(26, center.scale * Math.min(b.w, b.h) * 0.42));
    ctx.font = `900 ${Math.round(size)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#07060f';
    ctx.fillText(b.explosive ? '❄' : '★', center.x, center.y);
  }
  ctx.restore();
}

function drawAimArc(ctx, state, power, w, h, shakeX, shakeY) {
  if (state.phase !== 'aiming' || state.snowballsLeft <= 0) return;
  const vel = computeThrowVelocity(state.aimX, state.aimY, state.aimZ, power);
  const steps = 14;
  const maxT = vel.flightTime || DEFAULT_FLIGHT_TIME;
  const previewFrac = Math.abs(state.wind) > 0.1 || (state.seriesIndex || 0) >= 1 ? 0.58 : 0.78;
  const chargeFrac = Math.max(0, Math.min(1, (power - 0.88) / (1.42 - 0.88)));

  ctx.save();
  for (let i = 1; i <= steps; i += 1) {
    const tFrac = i / steps;
    const f = tFrac * maxT * previewFrac;
    const x = THROW_ORIGIN.x + vel.vx * f + 0.5 * state.wind * WIND_ACCEL_SCALE * f * f;
    const y = THROW_ORIGIN.y + vel.vy * f - 0.5 * GRAVITY * f * f;
    const z = THROW_ORIGIN.z + vel.vz * f;
    const p = projectPoint(x, y, z, w, h, shakeX, shakeY);
    if (!p) continue;
    const fadeOut = 1 - Math.max(0, (tFrac - 0.65) / 0.35);
    const alpha = (0.28 + 0.62 * tFrac) * Math.max(0.08, fadeOut);
    const rad = Math.max(2.0, 6.2 - tFrac * 3.0);
    ctx.fillStyle = chargeFrac > 0.55 ? `rgba(255, 46, 136, ${alpha})` : `rgba(25, 240, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Target reticle ring + circular power charge gauge
  const tgt = projectPoint(state.aimX, state.aimY, state.aimZ, w, h, shakeX, shakeY);
  if (tgt) {
    const rr = 14 + chargeFrac * 9;
    ctx.strokeStyle = chargeFrac > 0.55 ? '#ff2e88' : '#19f0ff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(tgt.x, tgt.y, rr, 0, Math.PI * 2);
    ctx.stroke();

    if (chargeFrac > 0.04) {
      ctx.strokeStyle = chargeFrac > 0.72 ? '#ffb800' : '#ff2e88';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(tgt.x, tgt.y, rr + 5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * chargeFrac);
      ctx.stroke();
    }

    ctx.strokeStyle = chargeFrac > 0.55 ? '#ff2e88' : '#19f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tgt.x - rr - 6, tgt.y);
    ctx.lineTo(tgt.x - rr + 4, tgt.y);
    ctx.moveTo(tgt.x + rr - 4, tgt.y);
    ctx.lineTo(tgt.x + rr + 6, tgt.y);
    ctx.moveTo(tgt.x, tgt.y - rr - 6);
    ctx.lineTo(tgt.x, tgt.y - rr + 4);
    ctx.moveTo(tgt.x, tgt.y + rr - 4);
    ctx.lineTo(tgt.x, tgt.y + rr + 6);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSnowball(ctx, ball, w, h, shakeX, shakeY) {
  // Trail
  for (let i = 0; i < ball.trail.length; i += 1) {
    const tp = projectPoint(ball.trail[i].x, ball.trail[i].y, ball.trail[i].z, w, h, shakeX, shakeY);
    if (!tp) continue;
    const f = (i + 1) / ball.trail.length;
    ctx.fillStyle = `rgba(207, 250, 254, ${f * 0.42})`;
    ctx.beginPath();
    ctx.arc(tp.x, tp.y, Math.max(2, ball.r * tp.scale * f * 0.85), 0, Math.PI * 2);
    ctx.fill();
  }

  // Shadow
  const sh = projectPoint(ball.x, 0.03, ball.z, w, h, shakeX, shakeY);
  if (sh && Math.abs(ball.x) <= PEDESTAL_HALF_X + 0.5 && ball.z >= PEDESTAL_Z_MIN - 0.5 && ball.z <= PEDESTAL_Z_MAX + 0.5) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(sh.x, sh.y, Math.max(4, ball.r * sh.scale * 0.9), Math.max(2, ball.r * sh.scale * 0.3), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const p = projectPoint(ball.x, ball.y, ball.z, w, h, shakeX, shakeY);
  if (!p) return;
  const r = Math.max(5, ball.r * p.scale);
  const grad = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.12, p.x, p.y, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.6, '#cffafe');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function renderSnowballScene(ctx, w, h, state, { power = 1, shakeX = 0, shakeY = 0, litePerf = false } = {}) {
  drawSkyAndPeaks(ctx, w, h, state.elapsedTime);

  // Ambient falling snow slanted by real crosswind
  const snowCount = litePerf ? 12 : 34;
  ctx.fillStyle = 'rgba(226, 253, 255, 0.55)';
  ctx.strokeStyle = 'rgba(226, 253, 255, 0.4)';
  ctx.lineWidth = 1.2;
  const windSlant = state.wind * 2.2;
  for (let i = 0; i < snowCount; i += 1) {
    const rawSx = (i * 91.7 + state.elapsedTime * (14 + state.wind * 26)) % (w + 40) - 20;
    const sx = rawSx < 0 ? rawSx + w + 40 : rawSx;
    const sy = (i * 53.3 + state.elapsedTime * (34 + (i % 5) * 8)) % h;
    if (Math.abs(state.wind) > 1.2 && !litePerf) {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - windSlant, sy - 4);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, 1.3 + (i % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPedestal(ctx, w, h, shakeX, shakeY);

  // Sort blocks back-to-front by z (then lower y first so upper layers render neatly on top)
  const sortedBlocks = [...state.blocks].sort((a, b) => {
    if (Math.abs(b.z - a.z) > 0.25) return b.z - a.z;
    return a.y - b.y;
  });
  for (let i = 0; i < sortedBlocks.length; i += 1) {
    drawBlock(ctx, sortedBlocks[i], w, h, state.elapsedTime, shakeX, shakeY);
  }

  // Shockwaves
  for (let i = 0; i < state.shockwaves.length; i += 1) {
    const sw = state.shockwaves[i];
    const p = projectPoint(sw.x, sw.y, sw.z, w, h, shakeX, shakeY);
    if (!p) continue;
    const alpha = Math.max(0, sw.life / sw.maxLife);
    ctx.strokeStyle = `rgba(25, 240, 255, ${alpha})`;
    ctx.lineWidth = 4 * alpha + 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, sw.r * p.scale * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Aim arc & reticle
  drawAimArc(ctx, state, power, w, h, shakeX, shakeY);

  // Flying snowballs
  for (let i = 0; i < state.snowballs.length; i += 1) {
    drawSnowball(ctx, state.snowballs[i], w, h, shakeX, shakeY);
  }

  // Particles
  for (let i = 0; i < state.particles.length; i += 1) {
    const pt = state.particles[i];
    const p = projectPoint(pt.x, pt.y, pt.z, w, h, shakeX, shakeY);
    if (!p) continue;
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = alpha;
    const r = Math.max(1.8, pt.size * p.scale);
    ctx.fillRect(p.x - r * 0.5, p.y - r * 0.5, r, r);
  }
  ctx.globalAlpha = 1;

  // Floating popups
  for (let i = 0; i < state.popups.length; i += 1) {
    const pop = state.popups[i];
    const p = projectPoint(pop.x, pop.y, pop.z, w, h, shakeX, shakeY);
    if (!p) continue;
    const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '900 18px Oxanium, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#07060f';
    ctx.lineWidth = 4;
    ctx.strokeText(pop.text, p.x, p.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, p.x, p.y);
    ctx.restore();
  }

  // On-canvas wind banner pill when crosswind is active
  if (Math.abs(state.wind) > 0.1) {
    const label = state.wind > 0 ? `WIND → ${state.wind.toFixed(1)}` : `← ${Math.abs(state.wind).toFixed(1)} WIND`;
    const pillW = 112;
    const pillH = 26;
    const px = 10;
    const py = 10;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 6, 15, 0.78)';
    ctx.strokeStyle = 'rgba(255, 46, 136, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect?.(px, py, pillW, pillH, 13);
    if (!ctx.roundRect) ctx.rect(px, py, pillW, pillH);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff7eb6';
    ctx.font = '800 12px Oxanium, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, px + pillW * 0.5, py + pillH * 0.5);
    ctx.restore();
  }
}

export function screenToAimCoords(clientX, clientY, rect) {
  const nx = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
  const ny = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
  return {
    aimX: (nx - 0.5) * 7.8,
    aimY: Math.max(0.35, Math.min(5.2, (0.76 - ny) * 6.8)),
    aimZ: 8.4
  };
}
