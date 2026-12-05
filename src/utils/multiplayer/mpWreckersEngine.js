/**
 * Online Neon Wreckers '86 (2 players on 2 machines, joined by a room link).
 *
 * Two layers:
 * 1. Room state (slow, through the normal room channel): pick drivers → play → over.
 *    Seat 0 is the room host; its browser runs the authoritative match.
 * 2. Live match traffic (fast, its own Realtime channel, see MpWreckersArena):
 *    - host → guest: a snapshot ~12 times a second (cars, bolts, grenades, pickups, events).
 *    - guest → host: the guest's controls and the pose of its own car ~12 times a second.
 *    The guest drives its own car locally so it responds instantly; the host owns damage,
 *    K.O.s, pickups and respawns. When the host has to move the guest's car itself (a blast,
 *    a ram, a K.O., a respawn) it bumps that car's `auth` counter; the guest then adopts the
 *    host's motion, and the host ignores guest poses until the guest echoes the new counter.
 */

import { WRECKERS_CAST } from '../../data/neonWreckersCast.js';
import { NO_INPUT, PICKUP_TYPES, wrapAngle } from '../neonWreckersEngine.js';

export const MP_WRECKERS = { minPlayers: 2, maxPlayers: 2 };
export const NET_SEND_MS = 100; // 10 messages a second each way
export const IDLE_SEND_MS = 1000; // while waiting for the other machine, or after the match
export const INTERP_MS = 140; // how far behind live the remote car is drawn
export const STALE_MS = 1200; // no packets for this long = "waiting for …"
const SNAP_LEAD_S = 0.05; // rough one-way delay used to lead the guest's reported pose
const SNAP_DIST = 7; // corrections bigger than this snap instead of blending
const DEFAULT_CHARS = ['rae', 'chrome'];
const CAST_IDS = new Set(WRECKERS_CAST.map((c) => c.id));
const EVENT_TYPES = new Set(['shoot', 'throw', 'hit', 'ko', 'boom', 'pickup', 'count', 'go', 'jump', 'land', 'respawn']);
const MAX_EVENTS = 24;

const clone = (v) => JSON.parse(JSON.stringify(v));
const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

// ---------------------------------------------------------------- room state

export function wreckersStart(players, now = Date.now()) {
  return {
    game: 'wreckers',
    phase: 'pick',
    matchId: 0,
    startAt: 0,
    seats: players.slice(0, MP_WRECKERS.maxPlayers).map((p, i) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      charId: DEFAULT_CHARS[i],
      ready: false,
      away: false
    })),
    result: null,
    updatedAt: now
  };
}

export function wreckersReduce(prev, msg, now = Date.now()) {
  if (!prev || !msg) return null;
  const idx = prev.seats.findIndex((s) => s.id === msg.from);
  if (idx < 0) return null;
  const data = msg.data || {};
  const s = clone(prev);
  const seat = s.seats[idx];

  if (msg.type === 'pick' && s.phase === 'pick') {
    const id = String(data.charId || '');
    if (!CAST_IDS.has(id) || s.seats.some((o, i) => i !== idx && o.charId === id)) return null;
    if (seat.charId === id) return null;
    seat.charId = id;
    seat.ready = false;
  } else if (msg.type === 'ready' && s.phase === 'pick') {
    const ready = Boolean(data.ready);
    if (seat.ready === ready) return null;
    seat.ready = ready;
    if (s.seats.length === MP_WRECKERS.maxPlayers && s.seats.every((o) => o.ready && !o.away)) {
      s.phase = 'play';
      s.matchId = now;
      s.startAt = now;
    }
  } else if (msg.type === 'over' && s.phase === 'play' && idx === 0) {
    // Only the host's browser runs the match, so only it reports the result.
    const winner = num(data.winner, -1);
    if (winner !== 0 && winner !== 1) return null;
    s.phase = 'over';
    s.result = { winner, kos: [num(data.kos?.[0]), num(data.kos?.[1])], forfeit: false };
  } else {
    return null;
  }
  s.updatedAt = now;
  return s;
}

export function wreckersTick() {
  return null; // nothing timed at room level; the room heartbeat re-sends state
}

export function wreckersSyncPlayers(prev, players) {
  const present = new Map(players.map((p) => [p.id, p]));
  let changed = false;
  const s = clone(prev);
  s.seats.forEach((seat) => {
    const p = present.get(seat.id);
    const away = !p;
    if (seat.away !== away) {
      seat.away = away;
      changed = true;
    }
    if (p && (p.name !== seat.name || p.avatar !== seat.avatar)) {
      seat.name = p.name;
      seat.avatar = p.avatar;
      changed = true;
    }
  });
  // A driver who leaves mid-match forfeits; one who leaves while picking just frees the seat later.
  const awayIdx = s.seats.findIndex((x) => x.away);
  if (awayIdx >= 0 && s.phase === 'play') {
    s.phase = 'over';
    s.result = { winner: 1 - awayIdx, kos: [0, 0], forfeit: true };
    changed = true;
  }
  if (awayIdx >= 0 && s.phase === 'pick' && s.seats[awayIdx].ready) {
    s.seats[awayIdx].ready = false;
    changed = true;
  }
  return changed ? s : null;
}

// ---------------------------------------------------------------- live packets

/** Keep only the events the other side needs (sounds, sparks, banners), small and capped. */
export function packEvents(events) {
  const out = [];
  for (const ev of events) {
    if (!EVENT_TYPES.has(ev.type)) continue;
    const e = { type: ev.type };
    for (const k of ['slot', 'by', 'victim', 'owner', 'cause', 'kind', 'n', 'label']) if (ev[k] != null) e[k] = ev[k];
    if (ev.x != null) e.x = r2(ev.x);
    if (ev.z != null) e.z = r2(ev.z);
    out.push(e);
    if (out.length >= MAX_EVENTS) break;
  }
  return out;
}

function packCar(c) {
  return {
    x: r2(c.x), y: r2(c.y), z: r2(c.z),
    vx: r2(c.vx), vy: r2(c.vy), vz: r2(c.vz),
    h: r2(c.heading), sp: r2(c.speed), spin: r2(c.spin), stun: r2(c.stun),
    hp: Math.round(c.hp), al: c.alive ? 1 : 0, rs: r2(c.respawn), inv: r2(c.invuln),
    nd: c.nades, tb: r2(c.turbo), tr: r2(c.triple), ko: c.kos, hf: r2(c.hitFlash),
    md: c.mood, q: c.quip ? c.quip.text : null, qt: c.quip ? r2(c.quip.t) : 0,
    au: c.auth || 0,
    lf: c.life || 0
  };
}

/** Host → guest snapshot. */
export function packSnapshot(st, events, seq) {
  return {
    seq,
    t: r2(st.time),
    cd: r2(st.countdown),
    status: st.status,
    win: st.winner,
    end: r2(st.endTimer),
    shake: r2(st.shake),
    cars: st.cars.map(packCar),
    b: st.bullets.map((b) => [r2(b.x), r2(b.y), r2(b.z), r2(b.vx), r2(b.vz), b.owner, r2(b.life)]),
    g: st.nades.map((g) => [r2(g.x), r2(g.y), r2(g.z), r2(g.vx), r2(g.vy), r2(g.vz), r2(g.fuse), g.owner, r2(g.age)]),
    p: st.pickups.map((p) => (p.active ? p.type : 0)),
    an: st.announcements.map((a) => [a.text, a.colour, a.slot, r2(a.ttl), r2(a.max)]),
    ev: packEvents(events)
  };
}

/** Guest → host: controls plus where the guest's own car is. `nc` counts grenade presses. */
export function packGuest(car, inp, nadeCount, seq) {
  return {
    seq,
    in: { t: Math.sign(num(inp.throttle)) * Math.min(1, Math.abs(num(inp.throttle))), s: Math.max(-1, Math.min(1, num(inp.steer))), f: inp.fire ? 1 : 0 },
    nc: nadeCount,
    au: car.auth || 0,
    al: car.alive ? 1 : 0,
    pose: { x: r2(car.x), y: r2(car.y), z: r2(car.z), vx: r2(car.vx), vy: r2(car.vy), vz: r2(car.vz), h: r2(car.heading), sp: r2(car.speed) }
  };
}

/** Clamp anything a remote browser sends into sane ranges (never trust the other side). */
export function sanitizeGuestPacket(raw) {
  if (!raw || typeof raw !== 'object' || !raw.pose || typeof raw.pose !== 'object') return null;
  const lim = (v, m) => Math.max(-m, Math.min(m, num(v)));
  const p = raw.pose;
  return {
    seq: Math.max(0, Math.min(1e9, Math.floor(num(raw.seq)))),
    sid: typeof raw.sid === 'string' ? raw.sid.slice(0, 16) : '',
    in: { throttle: lim(raw.in?.t, 1), steer: lim(raw.in?.s, 1), fire: Boolean(raw.in?.f), nade: false },
    nc: Math.max(0, Math.floor(num(raw.nc))),
    au: Math.max(0, Math.floor(num(raw.au))),
    al: Boolean(raw.al),
    pose: {
      x: lim(p.x, 95), y: Math.max(0, Math.min(40, num(p.y))), z: lim(p.z, 95),
      vx: lim(p.vx, 90), vy: lim(p.vy, 40), vz: lim(p.vz, 90),
      h: wrapAngle(num(p.h)), sp: lim(p.sp, 60)
    }
  };
}

const MOODS = new Set(['normal', 'ouch', 'win']);
const PICKUP_SET = new Set(PICKUP_TYPES);
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

/**
 * Guest: check a host snapshot before using it. Anything malformed is dropped or repaired so a
 * bad packet (from a buggy or hostile browser in the room) can never stop the game loop.
 */
export function sanitizeSnapshot(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cars) || raw.cars.length !== 2) return null;
  const seq = num(raw.seq, NaN);
  if (!Number.isFinite(seq)) return null;
  const cars = raw.cars.map((c) => {
    const o = c && typeof c === 'object' ? c : {};
    const out = {};
    for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'h', 'sp', 'spin', 'stun', 'hp', 'rs', 'inv', 'nd', 'tb', 'tr', 'ko', 'hf', 'qt', 'au', 'lf']) {
      out[k] = num(o[k]);
    }
    out.x = Math.max(-95, Math.min(95, out.x));
    out.z = Math.max(-95, Math.min(95, out.z));
    out.y = Math.max(0, Math.min(60, out.y));
    out.ko = Math.max(0, Math.min(99, Math.floor(out.ko)));
    out.nd = Math.max(0, Math.min(20, Math.floor(out.nd)));
    out.al = o.al ? 1 : 0;
    out.md = MOODS.has(o.md) ? o.md : 'normal';
    out.q = o.q ? str(o.q, 40) : null;
    return out;
  });
  const nums = (row, n) => (Array.isArray(row) && row.length >= n ? row.slice(0, n).map((v) => num(v)) : null);
  return {
    seq: Math.min(1e9, Math.floor(seq)),
    sid: str(raw.sid, 16),
    t: num(raw.t),
    cd: Math.max(0, Math.min(10, num(raw.cd))),
    status: raw.status === 'over' ? 'over' : 'playing',
    win: raw.win === 0 || raw.win === 1 ? raw.win : null,
    end: num(raw.end),
    shake: Math.max(0, Math.min(2, num(raw.shake))),
    cars,
    b: arr(raw.b, 120).map((r) => nums(r, 7)).filter(Boolean),
    g: arr(raw.g, 30).map((r) => nums(r, 9)).filter(Boolean),
    p: arr(raw.p, 32).map((v) => (PICKUP_SET.has(v) ? v : 0)),
    an: arr(raw.an, 6)
      .filter(Array.isArray)
      .map(([text, colour, slot, ttl, max]) => [str(text, 24), /^#[0-9a-f]{3,8}$/i.test(colour) ? colour : '#ffffff', slot === 0 || slot === 1 ? slot : 'all', num(ttl), Math.max(0.1, num(max, 1))]),
    ev: packEvents(arr(raw.ev, MAX_EVENTS).filter((e) => e && typeof e === 'object')).map((e) => ({
      ...e,
      slot: e.slot === 0 || e.slot === 1 ? e.slot : undefined,
      victim: e.victim === 0 || e.victim === 1 ? e.victim : undefined,
      by: e.by === 0 || e.by === 1 ? e.by : undefined,
      x: e.x != null ? num(e.x) : undefined,
      z: e.z != null ? num(e.z) : undefined
    }))
  };
}

/**
 * Host: pull the host's copy of the guest's car toward the pose the guest reported.
 * Skipped while the host owns that car's motion (auth mismatch) or the car is wrecked.
 */
export function applyGuestPose(car, pkt) {
  if (!pkt || !car.alive || !pkt.al || pkt.au !== (car.auth || 0)) return false;
  const p = pkt.pose;
  const tx = p.x + p.vx * SNAP_LEAD_S;
  const tz = p.z + p.vz * SNAP_LEAD_S;
  const err = Math.hypot(tx - car.x, tz - car.z);
  const k = err > SNAP_DIST ? 1 : 0.45;
  car.x += (tx - car.x) * k;
  car.z += (tz - car.z) * k;
  car.y = p.y;
  car.vx = p.vx;
  car.vy = p.vy;
  car.vz = p.vz;
  car.speed = p.sp;
  car.heading = wrapAngle(car.heading + wrapAngle(p.h - car.heading) * (err > SNAP_DIST ? 1 : 0.6));
  return true;
}

/** Host: did this step's events move the guest car on the host's authority? */
export function hostTookControl(events, slot) {
  return events.some(
    (e) =>
      (e.type === 'hit' && e.slot === slot && (e.cause === 'nade' || e.cause === 'ram')) ||
      (e.type === 'ko' && e.victim === slot) ||
      (e.type === 'respawn' && e.slot === slot)
  );
}

/** Host: count respawns per car so the guest always jumps to the exact respawn point. */
export function markRespawns(st, events) {
  for (const e of events) {
    if (e.type === 'respawn' && st.cars[e.slot]) st.cars[e.slot].life = (st.cars[e.slot].life || 0) + 1;
  }
}

/** Host's input for the guest car, from the latest packet. One grenade per new press. */
export function guestInputFrom(pkt, lastNc, now, receivedAt) {
  if (!pkt || now - receivedAt > STALE_MS) return { input: { ...NO_INPUT }, nc: lastNc };
  const nade = pkt.nc > lastNc;
  return { input: { ...pkt.in, nade }, nc: nade ? pkt.nc : lastNc };
}

const STAT_FIELDS = [
  ['hp', 'hp'], ['rs', 'respawn'], ['inv', 'invuln'], ['nd', 'nades'], ['tb', 'turbo'],
  ['tr', 'triple'], ['ko', 'kos'], ['hf', 'hitFlash'], ['md', 'mood']
];

function setPose(car, c) {
  car.x = c.x;
  car.y = c.y;
  car.z = c.z;
  car.heading = c.h;
  car.vx = c.vx;
  car.vy = c.vy;
  car.vz = c.vz;
  car.speed = c.sp;
  car.spin = c.spin;
  car.stun = c.stun;
}

/**
 * Guest: copy what the host owns from the latest snapshot into the local match.
 * Returns true when the guest's own car had to take the host's motion this time.
 */
export function applySnapshotStats(local, snap, mySlot) {
  local.countdown = snap.cd;
  local.status = snap.status === 'over' ? 'playing' : snap.status; // the room shows the result
  local.winner = snap.win;
  local.shake = Math.max(local.shake || 0, snap.shake);
  local.pickups.forEach((p, i) => {
    const v = snap.p[i];
    p.active = Boolean(v);
    if (v) p.type = v;
  });
  local.announcements = snap.an.map(([text, colour, slot, ttl, max]) => ({ text, colour, slot, ttl, max }));
  let adopted = false;
  snap.cars.forEach((c, i) => {
    const car = local.cars[i];
    const wasAlive = car.alive;
    for (const [from, to] of STAT_FIELDS) car[to] = c[from];
    car.alive = Boolean(c.al);
    if (c.q) car.quip = { text: c.q, t: c.qt };
    else car.quip = null;
    if (i === mySlot) {
      // Wrecked: the host flies the tumbling wreck. Otherwise adopt its motion on a new auth.
      const respawned = (car.life ?? -1) !== (c.lf || 0);
      if (!car.alive || respawned || (car.auth ?? -1) !== c.au) {
        if (!car.alive || !wasAlive || respawned || car.auth == null || car.auth < 0) setPose(car, c);
        else {
          // Knocked about while driving: take the push, keep our more recent position.
          car.vx = c.vx;
          car.vy = c.vy;
          car.vz = c.vz;
          car.y = Math.max(car.y, c.y);
          car.speed = c.sp;
          car.spin = c.spin;
          car.stun = c.stun;
        }
        car.auth = c.au;
        car.life = c.lf || 0;
        adopted = true;
      }
    }
  });
  return adopted;
}

/** Guest: where the host's car (or our own wreck) should be drawn now, from buffered snapshots. */
export function interpolateCar(buffer, slot, renderAt) {
  if (!buffer.length) return null;
  let a = buffer[0];
  let b = null;
  for (let i = 1; i < buffer.length; i += 1) {
    if (buffer[i].rt >= renderAt) {
      a = buffer[i - 1];
      b = buffer[i];
      break;
    }
    a = buffer[i];
  }
  const ca = a.snap.cars[slot];
  if (!b) {
    // Past the newest snapshot: extrapolate a little, then hold.
    const ahead = Math.min(0.15, Math.max(0, (renderAt - a.rt) / 1000));
    return { x: ca.x + ca.vx * ahead, y: Math.max(0, ca.y + ca.vy * ahead), z: ca.z + ca.vz * ahead, h: ca.h, src: ca };
  }
  const cb = b.snap.cars[slot];
  const span = Math.max(1, b.rt - a.rt);
  const t = Math.max(0, Math.min(1, (renderAt - a.rt) / span));
  if (Math.hypot(cb.x - ca.x, cb.z - ca.z) > 20) return { x: cb.x, y: cb.y, z: cb.z, h: cb.h, src: cb }; // respawn jump
  return {
    x: ca.x + (cb.x - ca.x) * t,
    y: ca.y + (cb.y - ca.y) * t,
    z: ca.z + (cb.z - ca.z) * t,
    h: wrapAngle(ca.h + wrapAngle(cb.h - ca.h) * t),
    src: cb
  };
}

/** Guest: bolts and grenades from the newest snapshot, moved forward by its age. */
export function projectilesFromSnapshot(snap, ageS, cars) {
  const age = Math.max(0, Math.min(0.2, ageS));
  const bullets = snap.b.map(([x, y, z, vx, vz, owner, life]) => ({
    x: x + vx * age,
    y,
    z: z + vz * age,
    px: x + vx * (age - 0.016),
    pz: z + vz * (age - 0.016),
    vx,
    vz,
    owner,
    colour: cars[owner]?.color || '#ffffff',
    life
  }));
  const nades = snap.g.map(([x, y, z, vx, vy, vz, fuse, owner, gAge]) => ({
    x: x + vx * age,
    y: Math.max(0.35, y + vy * age - 17 * age * age),
    z: z + vz * age,
    vx,
    vy,
    vz,
    fuse: fuse - age,
    owner,
    age: gAge + age
  }));
  return { bullets, nades };
}
