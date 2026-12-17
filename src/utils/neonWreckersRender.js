// Neon Wreckers '86: tiny flat-shaded 3D renderer on a 2D canvas (painter's algorithm),
// drawn at low resolution and scaled up pixelated for an '80s arcade look.
import {
  ARENA_HALF,
  CAR_R,
  JUMP_PADS,
  KOS_TO_WIN,
  OBSTACLES,
  wrapAngle
} from './neonWreckersEngine.js';
import { drawPixelText, getCastMember, getPortraitCanvas, pixelTextWidth } from '../data/neonWreckersCast.js';

const NEAR = 0.35;
const LIGHT = (() => {
  const v = [0.45, 0.8, 0.35];
  const n = Math.hypot(...v);
  return v.map((c) => c / n);
})();

const hexToRgb = (hex) => {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};

// ---------- meshes (local space; +z forward, +y up) ----------

function convex(verts, faces, tags = {}) {
  const c = [0, 0, 0];
  for (const v of verts) {
    c[0] += v[0];
    c[1] += v[1];
    c[2] += v[2];
  }
  c[0] /= verts.length;
  c[1] /= verts.length;
  c[2] /= verts.length;
  return faces.map((idx, fi) => {
    const pts = idx.map((i) => verts[i]);
    // Newell normal, flipped to point away from the part's centre.
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (let i = 0; i < pts.length; i += 1) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const fc = [0, 0, 0];
    for (const p of pts) {
      fc[0] += p[0] / pts.length;
      fc[1] += p[1] / pts.length;
      fc[2] += p[2] / pts.length;
    }
    if (nx * (fc[0] - c[0]) + ny * (fc[1] - c[1]) + nz * (fc[2] - c[2]) < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const n = Math.hypot(nx, ny, nz) || 1;
    return { pts, n: [nx / n, ny / n, nz / n], tag: tags[fi] || 'body' };
  });
}

function box(cx, cy, cz, hw, hh, hd, tag = 'body', skipBottom = true) {
  const v = [
    [cx - hw, cy - hh, cz - hd], [cx + hw, cy - hh, cz - hd], [cx + hw, cy - hh, cz + hd], [cx - hw, cy - hh, cz + hd],
    [cx - hw, cy + hh, cz - hd], [cx + hw, cy + hh, cz - hd], [cx + hw, cy + hh, cz + hd], [cx - hw, cy + hh, cz + hd]
  ];
  const faces = [[4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]];
  if (!skipBottom) faces.push([0, 3, 2, 1]);
  const tags = {};
  faces.forEach((_, i) => { tags[i] = tag; });
  return convex(v, faces, tags);
}

const CAR_MESH = (() => {
  const body = convex(
    [
      [-1.4, 0.35, 2.6], [1.4, 0.35, 2.6], [1.3, 0.85, 2.6], [-1.3, 0.85, 2.6],
      [-1.4, 0.35, -2.4], [1.4, 0.35, -2.4], [1.4, 1.3, -2.4], [-1.4, 1.3, -2.4]
    ],
    [[0, 1, 2, 3], [4, 7, 6, 5], [0, 3, 7, 4], [1, 5, 6, 2], [3, 2, 6, 7]]
  );
  const cabin = convex(
    [
      [-1.0, 1.03, 0.6], [1.0, 1.03, 0.6], [1.0, 1.23, -1.6], [-1.0, 1.23, -1.6],
      [-0.8, 1.75, -0.1], [0.8, 1.75, -0.1], [0.85, 1.8, -1.4], [-0.85, 1.8, -1.4]
    ],
    [[0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5], [4, 5, 6, 7]],
    { 0: 'glass', 2: 'glass', 3: 'glass', 4: 'roof' }
  );
  const wing = box(0, 1.95, -2.15, 1.5, 0.08, 0.32, 'accent');
  const wheels = [
    ...box(-1.45, 0.42, 1.6, 0.35, 0.42, 0.6, 'tyre'),
    ...box(1.45, 0.42, 1.6, 0.35, 0.42, 0.6, 'tyre'),
    ...box(-1.45, 0.42, -1.5, 0.35, 0.42, 0.6, 'tyre'),
    ...box(1.45, 0.42, -1.5, 0.35, 0.42, 0.6, 'tyre')
  ];
  const tail = [
    { pts: [[-1.25, 0.85, -2.42], [-0.6, 0.85, -2.42], [-0.6, 1.1, -2.42], [-1.25, 1.1, -2.42]], n: [0, 0, -1], tag: 'tail' },
    { pts: [[0.6, 0.85, -2.42], [1.25, 0.85, -2.42], [1.25, 1.1, -2.42], [0.6, 1.1, -2.42]], n: [0, 0, -1], tag: 'tail' }
  ];
  return [...wheels, ...body, ...cabin, ...wing, ...tail];
})();

const PICKUP_MESH = convex(
  [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]],
  [[0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2], [1, 4, 2], [1, 3, 4], [1, 5, 3], [1, 2, 5]]
);

const PICKUP_MESH_BIG = PICKUP_MESH.map((f) => ({ ...f, pts: f.pts.map((q) => [q[0] * 1.3, q[1] * 1.6, q[2] * 1.3]) }));

const OBSTACLE_STYLE = {
  pyramid: { edge: '#ff2e88' },
  tower: { edge: '#19f0ff' },
  wall: { edge: '#ffb800' }
};

const WORLD_FACES = (() => {
  const faces = [];
  for (const ob of OBSTACLES) {
    const edge = OBSTACLE_STYLE[ob.kind].edge;
    if (ob.kind === 'pyramid') {
      const v = [
        [ob.x - ob.hw, 0, ob.z - ob.hd], [ob.x + ob.hw, 0, ob.z - ob.hd],
        [ob.x + ob.hw, 0, ob.z + ob.hd], [ob.x - ob.hw, 0, ob.z + ob.hd], [ob.x, ob.h, ob.z]
      ];
      for (const f of convex(v, [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])) faces.push({ ...f, edge, rgb: hexToRgb(edge) });
    } else {
      for (const f of box(ob.x, ob.h / 2, ob.z, ob.hw, ob.h / 2, ob.hd)) faces.push({ ...f, edge, rgb: hexToRgb(edge) });
    }
  }
  // Perimeter fence: inward-facing panels only, in segments so depth sorting behaves.
  const seg = 20;
  const H = 3;
  const A = ARENA_HALF;
  const fenceRgb = hexToRgb('#8a3dff');
  for (let s = -A; s < A; s += seg) {
    const e = s + seg;
    faces.push({ pts: [[s, 0, A], [e, 0, A], [e, H, A], [s, H, A]], n: [0, 0, -1], edge: '#8a3dff', rgb: fenceRgb, fence: true });
    faces.push({ pts: [[s, 0, -A], [e, 0, -A], [e, H, -A], [s, H, -A]], n: [0, 0, 1], edge: '#8a3dff', rgb: fenceRgb, fence: true });
    faces.push({ pts: [[A, 0, s], [A, 0, e], [A, H, e], [A, H, s]], n: [-1, 0, 0], edge: '#8a3dff', rgb: fenceRgb, fence: true });
    faces.push({ pts: [[-A, 0, s], [-A, 0, e], [-A, H, e], [-A, H, s]], n: [1, 0, 0], edge: '#8a3dff', rgb: fenceRgb, fence: true });
  }
  return faces;
})();

const MOUNTAINS = Array.from({ length: 28 }, (_, i) => 0.025 + 0.06 * Math.abs(Math.sin(i * 2.3) * Math.cos(i * 0.7)) + (i % 3 === 0 ? 0.03 : 0));
const PICKUP_COLOURS = { nade: '#ffb800', health: '#3dff9a', turbo: '#19f0ff', triple: '#ff2e88' };
const PICKUP_ICON = { nade: 'G', health: '+', turbo: 'T', triple: '3' };

// ---------- camera ----------

function makeCam(x, y, z, yaw, pitch, f, ox, oy) {
  return { x, y, z, cyw: Math.cos(yaw), syw: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch), f, ox, oy, yaw, pitch };
}

function toCam(cam, p) {
  const dx = p[0] - cam.x;
  const dy = p[1] - cam.y;
  const dz = p[2] - cam.z;
  const rx = dx * cam.cyw - dz * cam.syw;
  const rz = dx * cam.syw + dz * cam.cyw;
  return [rx, dy * cam.cp + rz * cam.sp, rz * cam.cp - dy * cam.sp];
}

function clipNear(poly) {
  const out = [];
  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ain = a[2] >= NEAR;
    const bin = b[2] >= NEAR;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = (NEAR - a[2]) / (b[2] - a[2]);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]);
    }
  }
  return out;
}

const proj = (cam, c) => [cam.ox + (c[0] * cam.f) / c[2], cam.oy - (c[1] * cam.f) / c[2]];

function pushPoly(list, cam, worldPts, fill, edge, lineW = 1) {
  const cs = clipNear(worldPts.map((p) => toCam(cam, p)));
  if (cs.length < 3) return;
  let depth = 0;
  const sp = cs.map((c) => {
    depth += c[2];
    return proj(cam, c);
  });
  list.push({ kind: 'poly', depth: depth / cs.length, sp, fill, edge, lineW });
}

function shade(rgb, n, base, gain) {
  const lam = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
  const k = base + gain * lam;
  return `rgb(${Math.round(rgb[0] * k)},${Math.round(rgb[1] * k)},${Math.round(rgb[2] * k)})`;
}

function pushMesh(list, cam, mesh, x, y, z, heading, style) {
  const ch = Math.cos(heading);
  const sh = Math.sin(heading);
  for (const face of mesh) {
    const n = [face.n[0] * ch + face.n[2] * sh, face.n[1], -face.n[0] * sh + face.n[2] * ch];
    const world = face.pts.map((p) => [x + p[0] * ch + p[2] * sh, y + p[1], z - p[0] * sh + p[2] * ch]);
    const c = world[0];
    if (n[0] * (cam.x - c[0]) + n[1] * (cam.y - c[1]) + n[2] * (cam.z - c[2]) <= 0) continue;
    const look = style[face.tag] || style.body;
    pushPoly(list, cam, world, shade(look.rgb, n, look.base, look.gain), look.edge, look.lineW || 1);
  }
}

// ---------- per-frame view state (camera smoothing) ----------

export function createViewState() {
  return [null, null];
}

function updateChaseCam(view, slot, car, dt) {
  const fx = Math.sin(car.heading);
  const fz = Math.cos(car.heading);
  const tx = car.x - fx * 9.5;
  const tz = car.z - fz * 9.5;
  const ty = 4.4 + car.y * 0.55;
  let v = view[slot];
  if (!v) {
    v = { x: tx, y: ty, z: tz, yaw: car.heading };
    view[slot] = v;
  }
  if (!car.alive) {
    v.yaw += dt * 0.7;
    v.x += (car.x - Math.sin(v.yaw) * 14 - v.x) * Math.min(1, dt * 3);
    v.z += (car.z - Math.cos(v.yaw) * 14 - v.z) * Math.min(1, dt * 3);
    v.y += (7 - v.y) * Math.min(1, dt * 3);
    return v;
  }
  const k = Math.min(1, dt * 7);
  v.yaw += wrapAngle(car.heading - v.yaw) * Math.min(1, dt * 6);
  v.x += (tx - v.x) * k;
  v.z += (tz - v.z) * k;
  v.y += (ty - v.y) * k;
  return v;
}

// ---------- drawing ----------

function drawSky(ctx, cam, w, h, time) {
  const horizon = cam.oy - Math.tan(cam.pitch) * cam.f;
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, horizon));
  sky.addColorStop(0, '#07021a');
  sky.addColorStop(0.65, '#2a0845');
  sky.addColorStop(1, '#ff2e88');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, Math.max(0, horizon));

  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 40; i += 1) {
    const a = wrapAngle(i * 2.399 - cam.yaw);
    if (Math.abs(a) > 1.3) continue;
    const sx = cam.ox + Math.tan(a) * cam.f;
    const sy = ((i * 53) % 100) / 100 * horizon * 0.75;
    if ((i + Math.floor(time * 2)) % 7 !== 0) ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1);
  }

  // Striped synthwave sun, fixed in the world to the north.
  const rel = wrapAngle(0 - cam.yaw);
  if (Math.abs(rel) < 1.2) {
    const sx = cam.ox + Math.tan(rel) * cam.f;
    const r = Math.max(18, cam.f * 0.26);
    const sy = horizon - r * 0.3;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, horizon);
    ctx.clip();
    const sun = ctx.createLinearGradient(0, sy - r, 0, sy + r);
    sun.addColorStop(0, '#ffe066');
    sun.addColorStop(0.55, '#ff7a3d');
    sun.addColorStop(1, '#ff2e88');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a0845';
    for (let i = 0; i < 6; i += 1) {
      const yy = sy + r * (0.05 + i * 0.16);
      ctx.fillRect(sx - r, Math.round(yy), r * 2, Math.max(1, Math.round(1 + i * 0.6)));
    }
    ctx.restore();
  }

  // Wireframe mountains on the horizon (360°).
  ctx.fillStyle = '#12052a';
  ctx.strokeStyle = '#19f0ff';
  ctx.lineWidth = 1;
  const step = (Math.PI * 2) / MOUNTAINS.length;
  let started = false;
  ctx.beginPath();
  const pts = [];
  for (let i = 0; i <= MOUNTAINS.length * 2; i += 1) {
    const ang = i * step * 0.5;
    const a = wrapAngle(ang - cam.yaw);
    if (Math.abs(a) > 1.35) {
      if (pts.length) break;
      continue;
    }
    const hgt = i % 2 === 0 ? MOUNTAINS[(i / 2) % MOUNTAINS.length] : 0.012;
    pts.push([cam.ox + Math.tan(a) * cam.f, horizon - hgt * cam.f]);
  }
  if (pts.length > 1) {
    pts.sort((p, q) => p[0] - q[0]);
    ctx.moveTo(pts[0][0], horizon);
    for (const p of pts) ctx.lineTo(p[0], p[1]);
    ctx.lineTo(pts[pts.length - 1][0], horizon);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    for (const p of pts) {
      if (!started) {
        ctx.moveTo(p[0], p[1]);
        started = true;
      } else ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
  }
  return horizon;
}

function drawGround(ctx, cam, w, h, horizon, time) {
  const g = ctx.createLinearGradient(0, horizon, 0, h);
  g.addColorStop(0, '#16052e');
  g.addColorStop(1, '#05010f');
  ctx.fillStyle = g;
  ctx.fillRect(0, Math.max(0, horizon), w, h - horizon);

  // Neon grid.
  ctx.strokeStyle = 'rgba(255,46,136,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  const A = ARENA_HALF;
  const line = (a, b) => {
    let ca = toCam(cam, a);
    let cb = toCam(cam, b);
    if (ca[2] < NEAR && cb[2] < NEAR) return;
    if (ca[2] < NEAR || cb[2] < NEAR) {
      const t = (NEAR - ca[2]) / (cb[2] - ca[2]);
      const m = [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, NEAR];
      if (ca[2] < NEAR) ca = m;
      else cb = m;
    }
    const pa = proj(cam, ca);
    const pb = proj(cam, cb);
    ctx.moveTo(pa[0], pa[1]);
    ctx.lineTo(pb[0], pb[1]);
  };
  for (let i = -A; i <= A; i += 10) {
    line([i, 0, -A], [i, 0, A]);
    line([-A, 0, i], [A, 0, i]);
  }
  ctx.stroke();

  // Jump pads: pulsing yellow diamonds.
  const pulse = 0.55 + 0.45 * Math.sin(time * 6);
  for (const pad of JUMP_PADS) {
    const r = pad.r;
    const poly = [[pad.x, 0.02, pad.z + r], [pad.x + r, 0.02, pad.z], [pad.x, 0.02, pad.z - r], [pad.x - r, 0.02, pad.z]];
    const cs = clipNear(poly.map((p) => toCam(cam, p)));
    if (cs.length < 3) continue;
    const sp = cs.map((c) => proj(cam, c));
    ctx.beginPath();
    sp.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = `rgba(255,184,0,${0.18 + 0.2 * pulse})`;
    ctx.fill();
    ctx.strokeStyle = '#ffe066';
    ctx.stroke();
  }

  // Distance haze so the far grid melts into the horizon.
  const haze = ctx.createLinearGradient(0, horizon, 0, horizon + (h - horizon) * 0.35);
  haze.addColorStop(0, 'rgba(42,8,69,0.95)');
  haze.addColorStop(1, 'rgba(42,8,69,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, Math.max(0, horizon), w, (h - horizon) * 0.35);
}

function carStyle(car, flash) {
  const rgb = hexToRgb(car.color);
  const edge = flash ? '#ffffff' : car.color;
  return {
    body: { rgb, base: flash ? 0.9 : 0.16, gain: flash ? 0.1 : 0.42, edge },
    roof: { rgb, base: 0.3, gain: 0.5, edge },
    accent: { rgb, base: 0.5, gain: 0.5, edge: '#ffffff' },
    glass: { rgb: [25, 240, 255], base: 0.12, gain: 0.35, edge: '#8ff8ff' },
    tyre: { rgb: [40, 40, 60], base: 0.5, gain: 0.3, edge: '#2c2c44' },
    tail: { rgb: [255, 40, 60], base: 1, gain: 0, edge: '#ff6070' }
  };
}

function buildScene(st, cam, viewerSlot, reduced) {
  const list = [];
  for (const f of WORLD_FACES) {
    const c = f.pts[0];
    if (f.n[0] * (cam.x - c[0]) + f.n[1] * (cam.y - c[1]) + f.n[2] * (cam.z - c[2]) <= 0) continue;
    pushPoly(list, cam, f.pts, shade(f.rgb, f.n, f.fence ? 0.08 : 0.1, f.fence ? 0.12 : 0.3), f.edge, 1);
  }

  for (const car of st.cars) {
    const blink = car.alive && car.invuln > 0 && Math.floor(st.time * 12) % 2 === 0;
    if (blink && !reduced) continue;
    const style = carStyle(car, car.hitFlash > 0 && !reduced);
    const y = car.y;
    pushMesh(list, cam, CAR_MESH, car.x, y, car.z, car.heading, car.alive ? style : {
      ...style,
      body: { rgb: [60, 50, 70], base: 0.3, gain: 0.3, edge: '#ff6a00' },
      roof: { rgb: [60, 50, 70], base: 0.3, gain: 0.3, edge: '#ff6a00' }
    });
    if (car.slot !== viewerSlot) {
      const c = toCam(cam, [car.x, car.y + 4.2, car.z]);
      if (c[2] > NEAR) list.push({ kind: 'tag', depth: c[2] - 0.5, car, p: proj(cam, c), scale: cam.f / c[2] });
    }
  }

  const bob = (i) => Math.sin(st.time * 3 + i) * 0.4;
  st.pickups.forEach((p, i) => {
    if (!p.active) return;
    const col = PICKUP_COLOURS[p.type];
    const rgb = hexToRgb(col);
    pushMesh(list, cam, PICKUP_MESH_BIG, p.x, 2 + bob(i), p.z, st.time * 2, {
      body: { rgb, base: 0.25, gain: 0.6, edge: '#ffffff' }
    });
    const c = toCam(cam, [p.x, 4.6 + bob(i), p.z]);
    if (c[2] > NEAR && c[2] < 60) list.push({ kind: 'icon', depth: c[2] - 0.2, p: proj(cam, c), text: PICKUP_ICON[p.type], colour: col, scale: cam.f / c[2] });
  });

  for (const b of st.bullets) {
    const a = toCam(cam, [b.x, b.y, b.z]);
    const t = toCam(cam, [b.x - b.vx * 0.03, b.y, b.z - b.vz * 0.03]);
    if (a[2] < NEAR || t[2] < NEAR) continue;
    list.push({ kind: 'bolt', depth: a[2], a: proj(cam, a), b: proj(cam, t), colour: b.colour, scale: cam.f / a[2] });
  }
  for (const g of st.nades) {
    const c = toCam(cam, [g.x, g.y, g.z]);
    if (c[2] < NEAR) continue;
    list.push({ kind: 'nade', depth: c[2], p: proj(cam, c), scale: cam.f / c[2], blink: !reduced && (g.fuse < 0.6 ? Math.floor(st.time * 20) % 2 === 0 : Math.floor(st.time * 6) % 2 === 0) });
  }
  for (const p of st.particles) {
    const c = toCam(cam, [p.x, p.y, p.z]);
    if (c[2] < NEAR) continue;
    list.push({ kind: 'spark', depth: c[2], p: proj(cam, c), size: Math.max(1, (p.size * cam.f) / c[2] * 0.25), colour: p.colour, alpha: Math.min(1, p.life * 2) });
  }

  list.sort((p, q) => q.depth - p.depth);
  return list;
}

function drawShadows(ctx, st, cam) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (const car of st.cars) {
    const s = Math.max(0.4, 1 - car.y * 0.06);
    const r = CAR_R * s;
    const ch = Math.cos(car.heading);
    const sh = Math.sin(car.heading);
    const corners = [[-1.5, 2.8], [1.5, 2.8], [1.5, -2.6], [-1.5, -2.6]].map(([lx, lz]) => [
      car.x + lx * s * ch + lz * s * sh,
      0.03,
      car.z - lx * s * sh + lz * s * ch
    ]);
    const cs = clipNear(corners.map((p) => toCam(cam, p)));
    if (cs.length < 3 || r <= 0) continue;
    ctx.beginPath();
    cs.map((c) => proj(cam, c)).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fill();
  }
}

function drawList(ctx, list) {
  for (const it of list) {
    if (it.kind === 'poly') {
      ctx.beginPath();
      const sp = it.sp;
      ctx.moveTo(sp[0][0], sp[0][1]);
      for (let i = 1; i < sp.length; i += 1) ctx.lineTo(sp[i][0], sp[i][1]);
      ctx.closePath();
      ctx.fillStyle = it.fill;
      ctx.fill();
      ctx.strokeStyle = it.edge;
      ctx.lineWidth = it.lineW;
      ctx.stroke();
    } else if (it.kind === 'bolt') {
      ctx.strokeStyle = it.colour;
      ctx.lineWidth = Math.max(1, Math.min(4, it.scale * 0.35));
      ctx.beginPath();
      ctx.moveTo(it.a[0], it.a[1]);
      ctx.lineTo(it.b[0], it.b[1]);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      const s = Math.max(1, Math.min(3, it.scale * 0.25));
      ctx.fillRect(it.a[0] - s / 2, it.a[1] - s / 2, s, s);
    } else if (it.kind === 'nade') {
      const r = Math.max(1.5, Math.min(10, it.scale * 0.55));
      ctx.fillStyle = '#1b1b2e';
      ctx.beginPath();
      ctx.arc(it.p[0], it.p[1], r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3dff9a';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (it.blink) {
        ctx.fillStyle = '#ff3355';
        ctx.fillRect(Math.round(it.p[0] - r * 0.3), Math.round(it.p[1] - r * 0.9), Math.max(1, r * 0.6), Math.max(1, r * 0.6));
      }
    } else if (it.kind === 'spark') {
      ctx.globalAlpha = it.alpha;
      ctx.fillStyle = it.colour;
      ctx.fillRect(Math.round(it.p[0] - it.size / 2), Math.round(it.p[1] - it.size / 2), Math.ceil(it.size), Math.ceil(it.size));
      ctx.globalAlpha = 1;
    } else if (it.kind === 'icon') {
      const sc = it.scale > 9 ? 2 : 1;
      drawPixelText(ctx, it.text, it.p[0], it.p[1] - 3 * sc, sc, it.colour, 'center');
    } else if (it.kind === 'tag') {
      const car = it.car;
      const size = Math.round(Math.max(10, Math.min(36, it.scale * 2.6)) / 12) * 12 || 12;
      const portrait = getPortraitCanvas(car.charId, car.alive ? car.mood : 'ouch');
      const x = Math.round(it.p[0] - size / 2);
      const y = Math.round(it.p[1] - size);
      if (portrait) {
        ctx.fillStyle = '#07070f';
        ctx.fillRect(x - 1, y - 1, size + 2, size + 2);
        ctx.drawImage(portrait, x, y, size, size);
        ctx.strokeStyle = car.color;
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 1.5, y - 1.5, size + 3, size + 3);
      }
      if (car.alive) {
        const bw = Math.max(14, size);
        ctx.fillStyle = '#07070f';
        ctx.fillRect(Math.round(it.p[0] - bw / 2), y + size + 2, bw, 3);
        ctx.fillStyle = car.hp / car.maxHp < 0.3 ? '#ff3355' : '#3dff9a';
        ctx.fillRect(Math.round(it.p[0] - bw / 2), y + size + 2, Math.round((bw * Math.max(0, car.hp)) / car.maxHp), 3);
      }
      if (car.quip && size >= 24) {
        drawPixelText(ctx, car.quip.text, it.p[0], y - 9, 1, '#ffffff', 'center');
      }
    }
  }
}

function drawRadar(ctx, st, viewerSlot, x, y, size) {
  ctx.fillStyle = 'rgba(7,7,15,0.75)';
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = '#8a3dff';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  const sc = (size - 6) / (ARENA_HALF * 2);
  // Rotate so the viewer's car always points up.
  const me = st.cars[viewerSlot];
  const ang = me.heading;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const map = (wx, wz) => {
    const dx = wx - me.x;
    const dz = wz - me.z;
    const rx = dx * ca - dz * sa;
    const rz = dx * sa + dz * ca;
    return [x + size / 2 + rx * sc, y + size / 2 - rz * sc];
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 1, y + 1, size - 2, size - 2);
  ctx.clip();
  ctx.fillStyle = '#ff2e88';
  for (const ob of OBSTACLES) {
    const p = map(ob.x, ob.z);
    ctx.fillRect(Math.round(p[0] - 1), Math.round(p[1] - 1), 2, 2);
  }
  for (const p of st.pickups) {
    if (!p.active) continue;
    const q = map(p.x, p.z);
    ctx.fillStyle = PICKUP_COLOURS[p.type];
    ctx.fillRect(Math.round(q[0]), Math.round(q[1]), 1, 1);
  }
  for (const car of st.cars) {
    if (!car.alive) continue;
    const q = map(car.x, car.z);
    ctx.fillStyle = car.color;
    ctx.fillRect(Math.round(q[0] - 1), Math.round(q[1] - 1), 3, 3);
  }
  ctx.restore();
}

function drawHud(ctx, st, slot, w, h, reduced) {
  const me = st.cars[slot];
  const foe = st.cars[1 - slot];
  const big = w >= 360 ? 2 : 1;
  const s = w >= 300 ? 2 : 1;
  const pad = 4;

  // Portrait + name + HP + grenades.
  const pSize = 12 * (s + 1);
  const portrait = getPortraitCanvas(me.charId, me.alive ? me.mood : 'ouch');
  ctx.fillStyle = 'rgba(7,7,15,0.8)';
  ctx.fillRect(pad - 1, pad - 1, pSize + 2, pSize + 2);
  if (portrait) ctx.drawImage(portrait, pad, pad, pSize, pSize);
  ctx.strokeStyle = me.color;
  ctx.lineWidth = 1;
  ctx.strokeRect(pad - 1.5, pad - 1.5, pSize + 3, pSize + 3);
  const tx = pad + pSize + 4;
  drawPixelText(ctx, getCastMember(me.charId).name, tx, pad, s, me.color);
  const barY = pad + 6 * s + 2;
  const bw = Math.min(110, w * 0.32);
  ctx.fillStyle = '#07070f';
  ctx.fillRect(tx, barY, bw, 3 + s * 2);
  const frac = Math.max(0, me.hp) / me.maxHp;
  ctx.fillStyle = frac < 0.3 ? (Math.floor(st.time * 6) % 2 === 0 || reduced ? '#ff3355' : '#7a1020') : frac < 0.6 ? '#ffb800' : '#3dff9a';
  ctx.fillRect(tx, barY, Math.round(bw * frac), 3 + s * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(tx - 0.5, barY - 0.5, bw + 1, 4 + s * 2);
  const nadeY = barY + 5 + s * 2;
  for (let i = 0; i < Math.max(me.nades, me.maxNades); i += 1) {
    ctx.fillStyle = i < me.nades ? '#3dff9a' : '#2c2c44';
    ctx.fillRect(tx + i * (3 + s * 3), nadeY, 2 + s * 2, 2 + s * 2);
  }
  let extraY = nadeY + 4 + s * 3;
  if (me.turbo > 0) {
    drawPixelText(ctx, `TURBO ${Math.ceil(me.turbo)}`, tx, extraY, s, '#19f0ff');
    extraY += 6 * s + 1;
  }
  if (me.triple > 0) drawPixelText(ctx, `TRIPLE ${Math.ceil(me.triple)}`, tx, extraY, s, '#ff2e88');

  // K.O. tally: mine (top row) vs theirs, top right.
  const pip = h > w ? 8 : 2 + s * 2;
  const gap = pip + 2;
  const pips = (kos, colour, yy) => {
    for (let i = 0; i < KOS_TO_WIN; i += 1) {
      ctx.fillStyle = i < kos ? colour : '#2c2c44';
      ctx.fillRect(w - pad - (KOS_TO_WIN - i) * gap, yy, pip, pip);
    }
  };
  drawPixelText(ctx, 'KO', w - pad - KOS_TO_WIN * gap - 4, pad + 1, s, '#ffffff', 'right');
  pips(me.kos, me.color, pad);
  pips(foe.kos, foe.color, pad + gap);
  if (st.mode === '1p' && slot === 0) {
    drawPixelText(ctx, String(st.score), w - pad, pad + gap * 2 + 3, s, '#ffe066', 'right');
  }

  // Quip bubble.
  if (me.quip) {
    const qs = w >= 300 ? 2 : 1;
    const qy = pad + pSize + 6;
    const qw = pixelTextWidth(me.quip.text, qs) + 4 + qs * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(pad, qy, qw, 5 * qs + 6);
    ctx.fillRect(pad + 4, qy - 2, 3, 2);
    drawPixelText(ctx, me.quip.text, pad + 2 + qs, qy + 3, qs, '#07070f', 'left', null);
  }

  // Centre messages.
  if (st.countdown > 0) {
    const n = Math.ceil(st.countdown);
    drawPixelText(ctx, n > 3 ? '3' : String(n), w / 2, h * 0.32, big * 4, '#ffe066', 'center');
  }
  const msgs = st.announcements.filter((a) => a.slot === 'all' || a.slot === slot);
  msgs.slice(-2).forEach((a, i) => {
    const t = 1 - a.ttl / a.max;
    const sc = big * 2 + (t < 0.12 && !reduced ? 1 : 0);
    drawPixelText(ctx, a.text, w / 2, h * 0.24 + i * (sc * 7 + 4), sc, a.colour, 'center');
  });
  if (!me.alive && st.endTimer <= 0) {
    drawPixelText(ctx, `RESPAWN IN ${Math.max(1, Math.ceil(me.respawn))}`, w / 2, h * 0.62, big, '#ffffff', 'center');
  }
  if (me.alive && me.hp / me.maxHp < 0.3 && Math.floor(st.time * 3) % 2 === 0) {
    drawPixelText(ctx, 'LOW HP!', w / 2, h > w ? h * 0.7 : h - 14 * big, big, '#ff3355', 'center');
  }

  // Radar.
  const rs = Math.round(Math.min(64, Math.max(40, w * 0.16)));
  // Tall screens keep the bottom clear for touch buttons, so the radar sits top-right.
  if (h > w) drawRadar(ctx, st, slot, w - rs - pad, pad + 40, rs);
  else drawRadar(ctx, st, slot, w - rs - pad, h - rs - pad, rs);

  // Damage vignette.
  if (me.hitFlash > 0 && !reduced) {
    ctx.strokeStyle = `rgba(255,51,85,${me.hitFlash * 3})`;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  }
}

function drawReticle(ctx, cam, car) {
  if (!car.alive) return;
  const fx = Math.sin(car.heading);
  const fz = Math.cos(car.heading);
  const c = toCam(cam, [car.x + fx * 32, car.y + 1.1, car.z + fz * 32]);
  if (c[2] < NEAR) return;
  const [x, y] = proj(cam, c).map(Math.round);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(x - 5, y, 3, 1);
  ctx.fillRect(x + 3, y, 3, 1);
  ctx.fillRect(x, y - 5, 1, 3);
  ctx.fillRect(x, y + 3, 1, 3);
}

/**
 * Draws one player's view into the rectangle (vx, vy, vw, vh) of the canvas.
 */
function drawViewport(ctx, st, view, slot, vx, vy, vw, vh, dt, reduced) {
  const car = st.cars[slot];
  const v = updateChaseCam(view, slot, car, dt);
  const f = Math.min(vw * 0.62, vh * 1.1);
  let ox = vw / 2;
  let oy = vh / 2;
  if (!reduced && st.shake > 0) {
    ox += (Math.random() * 2 - 1) * st.shake * 3;
    oy += (Math.random() * 2 - 1) * st.shake * 3;
  }
  const cam = makeCam(v.x, v.y, v.z, v.yaw, 0.2, f, ox, oy);
  ctx.save();
  ctx.beginPath();
  ctx.rect(vx, vy, vw, vh);
  ctx.clip();
  ctx.translate(vx, vy);
  const horizon = drawSky(ctx, cam, vw, vh, st.time);
  drawGround(ctx, cam, vw, vh, horizon, st.time);
  drawShadows(ctx, st, cam);
  drawList(ctx, buildScene(st, cam, slot, reduced));
  drawReticle(ctx, cam, car);
  drawHud(ctx, st, slot, vw, vh, reduced);
  ctx.restore();
}

/**
 * Renders a whole frame. layout: 'wide' (split left/right) or 'tall' (split top/bottom).
 */
export function renderWreckers(ctx, st, view, { width, height, layout = 'wide', dt = 1 / 60, reduced = false, viewerSlot = 0 } = {}) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#05010f';
  ctx.fillRect(0, 0, width, height);
  if (!st) return;
  if (st.mode === '2p') {
    if (layout === 'tall') {
      const hh = Math.floor(height / 2);
      drawViewport(ctx, st, view, 0, 0, 0, width, hh - 1, dt, reduced);
      drawViewport(ctx, st, view, 1, 0, hh + 1, width, height - hh - 1, dt, reduced);
      ctx.fillStyle = '#ffb800';
      ctx.fillRect(0, hh - 1, width, 2);
    } else {
      const hw = Math.floor(width / 2);
      drawViewport(ctx, st, view, 0, 0, 0, hw - 1, height, dt, reduced);
      drawViewport(ctx, st, view, 1, hw + 1, 0, width - hw - 1, height, dt, reduced);
      ctx.fillStyle = '#ffb800';
      ctx.fillRect(hw - 1, 0, 2, height);
    }
  } else {
    drawViewport(ctx, st, view, viewerSlot, 0, 0, width, height, dt, reduced);
  }
}

/** Attract-mode backdrop for the title screen: slow orbit around the arena. */
export function renderAttract(ctx, { width, height, time }) {
  ctx.imageSmoothingEnabled = false;
  const yaw = time * 0.12;
  const cam = makeCam(Math.sin(yaw) * -70, 18, Math.cos(yaw) * -70, yaw, 0.22, Math.min(width * 0.62, height * 1.1), width / 2, height / 2);
  ctx.fillStyle = '#05010f';
  ctx.fillRect(0, 0, width, height);
  const horizon = drawSky(ctx, cam, width, height, time);
  drawGround(ctx, cam, width, height, horizon, time);
  const fake = { cars: [], pickups: [], bullets: [], nades: [], particles: [], time };
  drawList(ctx, buildScene(fake, cam, -1, true));
}
