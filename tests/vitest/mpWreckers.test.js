import { describe, expect, test } from 'vitest';
import { NO_INPUT, createWreckersMatch, stepWreckers } from '../../src/utils/neonWreckersEngine';
import {
  applyGuestPose,
  applySnapshotStats,
  guestInputFrom,
  hostTookControl,
  interpolateCar,
  markRespawns,
  packGuest,
  packSnapshot,
  projectilesFromSnapshot,
  sanitizeGuestPacket,
  sanitizeSnapshot,
  wreckersReduce,
  wreckersStart,
  wreckersSyncPlayers
} from '../../src/utils/multiplayer/mpWreckersEngine';
import { MP_GAMES, getMpGameForViewMode } from '../../src/utils/multiplayer/mpGames';

const players = [
  { id: 'host', name: 'Hosty', avatar: '😎' },
  { id: 'guest', name: 'Guesty', avatar: '🐸' }
];
const act = (s, from, type, data = {}) => wreckersReduce(s, { from, type, data }, 1000) || s;

function seeded(seed = 7) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

describe('online Wreckers room flow', () => {
  test('is registered as a 2-player room game on the Wreckers page', () => {
    expect(MP_GAMES.wreckers.maxPlayers).toBe(2);
    expect(getMpGameForViewMode('wreckers')?.id).toBe('wreckers');
  });

  test('drivers pick different cars; both ready starts the match', () => {
    let s = wreckersStart(players, 1);
    expect(s.phase).toBe('pick');
    expect(s.seats.map((x) => x.charId)).toEqual(['rae', 'chrome']);
    expect(wreckersReduce(s, { from: 'guest', type: 'pick', data: { charId: 'rae' } })).toBeNull(); // taken
    expect(wreckersReduce(s, { from: 'guest', type: 'pick', data: { charId: 'nope' } })).toBeNull();
    expect(wreckersReduce(s, { from: 'stranger', type: 'ready', data: { ready: true } })).toBeNull();
    s = act(s, 'guest', 'pick', { charId: 'granny' });
    s = act(s, 'host', 'ready', { ready: true });
    expect(s.phase).toBe('pick');
    s = act(s, 'guest', 'ready', { ready: true });
    expect(s.phase).toBe('play');
    expect(s.matchId).toBeGreaterThan(0);
  });

  test('only the host reports the result, and leaving mid-match forfeits', () => {
    let s = wreckersStart(players, 1);
    s = act(s, 'host', 'ready', { ready: true });
    s = act(s, 'guest', 'ready', { ready: true });
    expect(wreckersReduce(s, { from: 'guest', type: 'over', data: { winner: 1, kos: [0, 5] } })).toBeNull();
    const over = act(s, 'host', 'over', { winner: 1, kos: [2, 5] });
    expect(over.phase).toBe('over');
    expect(over.result).toEqual({ winner: 1, kos: [2, 5], forfeit: false });

    const left = wreckersSyncPlayers(s, [players[0]]);
    expect(left.phase).toBe('over');
    expect(left.result).toMatchObject({ winner: 0, forfeit: true });
  });
});

describe('online Wreckers net packets', () => {
  test('guest packets are clamped and grenades fire once per press', () => {
    const pkt = sanitizeGuestPacket({ seq: 3, in: { t: 9, s: -9, f: 1 }, nc: 2, au: 0, al: 1, pose: { x: 900, y: -5, z: 'x', vx: 1e9, vy: 0, vz: 0, h: 99, sp: 500 } });
    expect(pkt.in.throttle).toBe(1);
    expect(pkt.in.steer).toBe(-1);
    expect(pkt.pose.x).toBe(95);
    expect(pkt.pose.y).toBe(0);
    expect(pkt.pose.z).toBe(0);
    expect(pkt.pose.vx).toBe(90);
    expect(Math.abs(pkt.pose.h)).toBeLessThanOrEqual(Math.PI);
    expect(sanitizeGuestPacket({ seq: 1 })).toBeNull();

    const a = guestInputFrom(pkt, 0, 100, 100);
    expect(a.input.nade).toBe(true);
    const b = guestInputFrom(pkt, a.nc, 120, 100);
    expect(b.input.nade).toBe(false);
    expect(guestInputFrom(pkt, 0, 5000, 100).input).toEqual({ ...NO_INPUT }); // stale = hands off
  });

  test('malformed or hostile snapshots are dropped or repaired, never thrown on', () => {
    expect(sanitizeSnapshot(null)).toBeNull();
    expect(sanitizeSnapshot({ seq: 1, cars: [{}] })).toBeNull();
    expect(sanitizeSnapshot({ seq: 'x', cars: [{}, {}] })).toBeNull();
    const snap = sanitizeSnapshot({
      seq: 1e15,
      cars: [{ x: 1e9, ko: 'lots', md: '<b>', q: 'x'.repeat(500) }, null],
      b: 'nope',
      g: [[1, 2], [1, 2, 3, 4, 5, 6, 7, 0, 1]],
      p: ['turbo', '__proto__', 7],
      an: [['HI', 'red;', 'all', 1, 1], 'junk'],
      ev: [{ type: '__proto__' }, { type: 'boom', x: 'a', z: 3 }, null]
    });
    expect(snap.seq).toBe(1e9);
    expect(snap.cars[0].x).toBe(95);
    expect(snap.cars[0].ko).toBe(0);
    expect(snap.cars[0].md).toBe('normal');
    expect(snap.cars[0].q.length).toBe(40);
    expect(snap.b).toEqual([]);
    expect(snap.g).toHaveLength(1);
    expect(snap.p).toEqual(['turbo', 0, 0]);
    expect(snap.an).toEqual([['HI', '#ffffff', 'all', 1, 1]]);
    expect(snap.ev.map((e) => e.type)).toEqual(['boom']);
    // and it still applies cleanly to a local match
    const local = createWreckersMatch({ mode: '2p', p1Char: 'rae', p2Char: 'chrome', rng: seeded(1) });
    expect(() => applySnapshotStats(local, snap, 1)).not.toThrow();
    expect(() => projectilesFromSnapshot(snap, 0.05, local.cars)).not.toThrow();
  });

  test('host ignores guest poses while it owns the car after a blast', () => {
    const rng = seeded(3);
    const st = createWreckersMatch({ mode: '2p', p1Char: 'rae', p2Char: 'chrome', rng });
    st.countdown = 0;
    const guest = st.cars[1];
    guest.invuln = 0;
    st.nades.push({ x: guest.x + 2, y: 1, z: guest.z, vx: 0, vy: 0, vz: 0, owner: 0, fuse: 0.001, age: 1 });
    const events = stepWreckers(st, [], 1 / 60, rng);
    expect(hostTookControl(events, 1)).toBe(true);
    guest.auth = 1;
    const stale = sanitizeGuestPacket(packGuest({ ...guest, auth: 0, x: guest.x + 5, alive: true }, NO_INPUT, 0, 1));
    const before = guest.x;
    expect(applyGuestPose(guest, stale)).toBe(false);
    expect(guest.x).toBe(before);
    const fresh = sanitizeGuestPacket(packGuest({ ...guest, auth: 1, x: guest.x + 2, alive: true }, NO_INPUT, 0, 2));
    expect(applyGuestPose(guest, fresh)).toBe(true);
    expect(guest.x).toBeGreaterThan(before);
  });

  test('a snapshot carries scores and pickups and the guest adopts host motion on a new auth', () => {
    const rng = seeded(5);
    const host = createWreckersMatch({ mode: '2p', p1Char: 'rae', p2Char: 'chrome', rng });
    const guest = createWreckersMatch({ mode: '2p', p1Char: 'rae', p2Char: 'chrome', rng: seeded(99) });
    host.cars[0].kos = 3;
    host.cars[1].hp = 41;
    host.pickups[0].active = false;
    const snap = JSON.parse(JSON.stringify(packSnapshot(host, [{ type: 'shoot', slot: 0 }, { type: 'particle-noise' }], 1)));
    expect(snap.ev).toEqual([{ type: 'shoot', slot: 0 }]);
    expect(JSON.stringify(snap).length).toBeLessThan(4000);
    expect(applySnapshotStats(guest, snap, 1)).toBe(true); // first snapshot: take the spawn
    expect(guest.cars[1].x).toBeCloseTo(host.cars[1].x, 1);
    expect(guest.cars[0].kos).toBe(3);
    expect(guest.cars[1].hp).toBe(41);
    expect(guest.pickups[0].active).toBe(false);
    expect(applySnapshotStats(guest, snap, 1)).toBe(false); // same auth: keep driving locally
  });

  test('remote cars interpolate between snapshots and bolts move forward with age', () => {
    const mk = (x, seq) => ({ seq, cars: [{ x, y: 0, z: 0, vx: 10, vy: 0, vz: 0, h: 0 }, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: 0 }], b: [[0, 1, 0, 100, 0, 0, 1]], g: [] });
    const buf = [
      { rt: 1000, snap: mk(0, 1) },
      { rt: 1080, snap: mk(1, 2) }
    ];
    expect(interpolateCar(buf, 0, 1040).x).toBeCloseTo(0.5, 5);
    expect(interpolateCar(buf, 0, 1180).x).toBeCloseTo(2, 5); // capped extrapolation
    const { bullets } = projectilesFromSnapshot(buf[1].snap, 0.05, [{ color: '#fff' }, { color: '#000' }]);
    expect(bullets[0].x).toBeCloseTo(5, 5);
  });

  test('a lagged two-machine match stays in sync through K.O.s and respawns', () => {
    // Host and guest exchange packets through 60 ms queues; the guest drives in circles and shoots.
    const rng = seeded(11);
    const host = createWreckersMatch({ mode: '2p', p1Char: 'rae', p2Char: 'chrome', rng });
    const guest = createWreckersMatch({ mode: '2p', p1Char: 'rae', p2Char: 'chrome', rng: seeded(12) });
    const toGuest = [];
    const toHost = [];
    let lastPkt = null;
    let lastNc = 0;
    let seq = 0;
    let maxDrift = 0;
    const dt = 1 / 60;
    for (let f = 0; f < 60 * 90 && host.status === 'playing'; f += 1) {
      if (f % 360 === 180 && host.cars[1].alive) {
        // A grenade lands on the guest: the host flings it (new auth) and it's a K.O.
        const c = host.cars[1];
        c.hp = 1;
        c.invuln = 0;
        host.nades.push({ x: c.x + 2, y: 1, z: c.z, vx: 0, vy: 0, vz: 0, owner: 0, fuse: 0.001, age: 1 });
      }
      const now = f * dt * 1000;
      // deliver
      while (toHost.length && toHost[0].at <= now) lastPkt = sanitizeGuestPacket(toHost.shift().p);
      while (toGuest.length && toGuest[0].at <= now) applySnapshotStats(guest, toGuest.shift().p, 1);
      // guest drives locally
      const gin = { throttle: 1, steer: 0.4, fire: true, nade: f % 90 === 0 };
      guest.bullets = [];
      guest.nades = [];
      const pk = guest.pickups;
      guest.pickups = [];
      guest.ramCd = 99;
      guest.endTimer = 0;
      const rs = guest.cars.map((c) => c.respawn);
      guest.cars.forEach((c) => {
        c.respawn = 99;
      });
      stepWreckers(guest, [NO_INPUT, { ...gin, fire: false, nade: false }], dt, rng);
      guest.cars.forEach((c, i) => {
        c.respawn = rs[i];
      });
      guest.pickups = pk;
      if (f % 6 === 0) toHost.push({ at: now + 60, p: JSON.parse(JSON.stringify(packGuest(guest.cars[1], gin, Math.floor(f / 90) + 1, (seq += 1)))) });
      // host simulates; its own car is a CPU-free sitting duck that fires back
      if (lastPkt) applyGuestPose(host.cars[1], lastPkt);
      const g = guestInputFrom(lastPkt, lastNc, now, now);
      lastNc = g.nc;
      host.cars[1].invuln = Math.min(host.cars[1].invuln, 0.2);
      const ev = stepWreckers(host, [{ throttle: 0.6, steer: -0.3, fire: true, nade: f % 120 === 0 }, g.input], dt, rng);
      if (hostTookControl(ev, 1)) host.cars[1].auth = (host.cars[1].auth || 0) + 1;
      markRespawns(host, ev);
      if (f % 6 === 0) toGuest.push({ at: now + 60, p: sanitizeSnapshot(JSON.parse(JSON.stringify(packSnapshot(host, ev, f)))) });
      if (host.cars[1].alive && guest.cars[1].alive && guest.cars[1].auth === host.cars[1].auth) {
        const d = Math.hypot(host.cars[1].x - guest.cars[1].x, host.cars[1].z - guest.cars[1].z);
        maxDrift = Math.max(maxDrift, d);
      }
    }
    while (toGuest.length) applySnapshotStats(guest, toGuest.shift().p, 1);
    expect(host.cars[0].kos).toBeGreaterThanOrEqual(2);
    expect(host.cars[1].life).toBeGreaterThanOrEqual(1);
    expect(guest.cars.map((c) => c.kos)).toEqual(host.cars.map((c) => c.kos));
    // The host's copy of the guest car stays close to where the guest drew it, respawns included.
    expect(maxDrift).toBeLessThan(8);
    for (const c of [...host.cars, ...guest.cars]) expect(Number.isFinite(c.x) && Number.isFinite(c.z)).toBe(true);
  });
});
