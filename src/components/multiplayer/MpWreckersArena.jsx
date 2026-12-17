import { useEffect, useMemo, useRef, useState } from 'react';
import { getSupabaseClient } from '../../supabaseClient';
import { sfx } from '../../utils/soundEngine';
import { isJuiceDisabled } from '../../utils/juice';
import { isReducedMotionActive } from '../ui/ResumeCountdown';
import { KOS_TO_WIN, NO_INPUT, createWreckersMatch, spawnBurst, stepWreckers } from '../../utils/neonWreckersEngine.js';
import { createViewState, renderWreckers } from '../../utils/neonWreckersRender.js';
import { WRECKERS_CAST, getCastMember, getPortraitDataUrl } from '../../data/neonWreckersCast.js';
import { SOUNDS, createEventPlayer } from '../../utils/neonWreckersAudio.js';
import { KEYS_1P, readPad, useCoarsePointer } from '../../utils/neonWreckersInput.js';
import {
  IDLE_SEND_MS,
  INTERP_MS,
  NET_SEND_MS,
  STALE_MS,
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
  sanitizeSnapshot
} from '../../utils/multiplayer/mpWreckersEngine.js';
import { TouchButton } from '../NeonWreckersControls.jsx';
import { GameOverPanel } from './MpBits';
import '../NeonWreckersGame.css';

const SIZES = { wide: [640, 360], tall: [400, 440] };
const GAME_CODES = new Set(Object.values(KEYS_1P).flat());
const GUEST_SLOT = 1;

function usePortraits() {
  return useMemo(() => {
    const out = {};
    for (const c of WRECKERS_CAST) out[c.id] = { normal: getPortraitDataUrl(c.id, 'normal'), win: getPortraitDataUrl(c.id, 'win') };
    return out;
  }, []);
}

/** One online match. Seat 0's browser (the room host) runs it; seat 1 drives its own car locally. */
function LiveMatch({ roomCode, matchId, seats, mySlot, onOver, ended }) {
  const isSim = mySlot === 0;
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const keysRef = useRef(new Set());
  const touchRef = useRef({ left: false, right: false, rev: false, fire: false, nade: false, used: false });
  const onOverRef = useRef(onOver);
  const endedRef = useRef(ended);
  const [layout, setLayout] = useState('wide');
  const layoutRef = useRef('wide');
  const [waiting, setWaiting] = useState(true);
  const [netError, setNetError] = useState(() => {
    const client = getSupabaseClient();
    return !client || typeof client.channel !== 'function';
  });
  const coarse = useCoarsePointer();
  const p1 = seats[0];
  const p2 = seats[1];
  const other = seats[1 - mySlot];

  useEffect(() => {
    onOverRef.current = onOver;
    endedRef.current = ended;
  }, [onOver, ended]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const apply = () => {
      const next = el.clientWidth >= 560 ? 'wide' : 'tall';
      layoutRef.current = next;
      setLayout(next);
    };
    apply();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keyboard (one player per machine, so the full 1P map).
  useEffect(() => {
    const down = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (GAME_CODES.has(e.code)) {
        e.preventDefault();
        keysRef.current.add(e.code);
      }
    };
    const up = (e) => keysRef.current.delete(e.code);
    const clear = () => keysRef.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, []);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client || typeof client.channel !== 'function') return undefined;
    const channel = client.channel(`tm-mp:wreckers-live:${roomCode}:${matchId}`, {
      config: { broadcast: { self: false, ack: false } }
    });
    let subscribed = false;
    const send = (event, payload) => {
      if (!subscribed) return;
      try {
        channel.send({ type: 'broadcast', event, payload });
      } catch {
        // dropped packet: the next one replaces it
      }
    };

    // A fresh id per mount: if either side reloads, its packet numbers restart and the other side
    // must accept them instead of dropping them as old.
    const sid = Math.random().toString(36).slice(2, 10);
    const net = { guest: null, guestAt: 0, appliedSeq: -1, lastNc: 0, snaps: [], snapAt: 0, events: [], appliedSnap: -1 };
    if (isSim) {
      channel.on('broadcast', { event: 'in' }, ({ payload }) => {
        const pkt = sanitizeGuestPacket(payload);
        if (!pkt) return;
        if (net.guest && pkt.sid === net.guest.sid && pkt.seq <= net.guest.seq) return;
        if (net.guest && pkt.sid !== net.guest.sid) net.appliedSeq = -1;
        net.guest = pkt;
        net.guestAt = performance.now();
      });
    } else {
      channel.on('broadcast', { event: 'snap' }, ({ payload }) => {
        const snap = sanitizeSnapshot(payload);
        if (!snap) return;
        const lastSnap = net.snaps[net.snaps.length - 1];
        if (lastSnap && snap.sid === lastSnap.snap.sid && snap.seq <= lastSnap.snap.seq) return;
        if (lastSnap && snap.sid !== lastSnap.snap.sid) {
          net.snaps = [];
          net.appliedSnap = -1;
        }
        const rt = performance.now();
        net.snaps.push({ rt, snap });
        if (net.snaps.length > 12) net.snaps.shift();
        net.events.push(...snap.ev);
        if (net.events.length > 48) net.events.splice(0, net.events.length - 48);
        net.snapAt = rt;
      });
    }
    channel.subscribe((s) => {
      if (s === 'SUBSCRIBED') {
        subscribed = true;
        setNetError(false);
      }
      else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') setNetError(true);
      else if (s === 'CLOSED') subscribed = false;
    });

    const st = createWreckersMatch({ mode: '2p', p1Char: p1.charId, p2Char: p2.charId });
    st.mode = 'online';
    st.lite = isJuiceDisabled();
    st.particleCap = st.lite ? 140 : 420;
    const view = createViewState();
    const playEvents = createEventPlayer();
    const reduced = isReducedMotionActive();
    const createdAt = performance.now();
    let raf = 0;
    let last = createdAt;
    let sendAt = 0;
    let seq = 0;
    let pending = [];
    let started = false;
    let reported = false;
    let waitingShown = true;
    let nadeCount = 0;
    let nadeHeld = false;
    let fireCd = 0;
    let ctx = null;
    let endedAt = 0;

    const readInput = () => {
      const keys = keysRef.current;
      const has = (codes) => codes.some((c) => keys.has(c));
      const inp = {
        throttle: (has(KEYS_1P.up) ? 1 : 0) - (has(KEYS_1P.down) ? 1 : 0),
        steer: (has(KEYS_1P.right) ? 1 : 0) - (has(KEYS_1P.left) ? 1 : 0),
        fire: has(KEYS_1P.fire),
        nade: has(KEYS_1P.nade)
      };
      let pad;
      try {
        pad = navigator.getGamepads ? Array.from(navigator.getGamepads()).find(Boolean) : null;
      } catch {
        pad = null;
      }
      const g = readPad(pad);
      if (g) {
        if (Math.abs(g.throttle) > Math.abs(inp.throttle)) inp.throttle = g.throttle;
        inp.steer = Math.max(-1, Math.min(1, inp.steer + g.steer));
        inp.fire = inp.fire || g.fire;
        inp.nade = inp.nade || g.nade;
      }
      const t = touchRef.current;
      if (t.used) {
        if (inp.throttle === 0) inp.throttle = t.rev ? -1 : 1;
        inp.steer = Math.max(-1, Math.min(1, inp.steer + (t.right ? 1 : 0) - (t.left ? 1 : 0)));
        inp.fire = inp.fire || t.fire;
        inp.nade = inp.nade || t.nade;
      }
      return inp;
    };

    const setWaitingOnce = (v) => {
      if (v !== waitingShown) {
        waitingShown = v;
        setWaiting(v);
      }
    };

    const fxFor = (ev) => {
      const rng = Math.random;
      if (ev.type === 'boom') {
        spawnBurst(st, ev.x, 1, ev.z, ['#ffb800', '#ff6a00', '#ff2e88', '#ffffff'], st.lite ? 16 : 40, 30, rng, 1.6);
      } else if (ev.type === 'ko') {
        const c = st.cars[ev.victim];
        if (c) spawnBurst(st, c.x, c.y + 1, c.z, ['#ffb800', '#ff2e88', '#ffffff', c.color], st.lite ? 18 : 46, 26, rng, 1.4);
      } else if (ev.type === 'hit' && ev.cause === 'blaster') {
        const c = st.cars[ev.slot];
        if (c) spawnBurst(st, c.x, c.y + 1.2, c.z, [st.cars[ev.by]?.color || '#ffffff', '#ffffff', '#ffb800'], st.lite ? 3 : 7, 12, rng, 0.7);
      }
    };

    const hostFrame = (now, dt, input) => {
      const guestFresh = net.guest && now - net.guestAt < STALE_MS;
      // Start the countdown once the other machine is heard from (or give up waiting after 8s).
      if (!started && (net.guest || now - createdAt > 8000)) started = true;
      setWaitingOnce(!guestFresh);
      if (started && st.status === 'playing') {
        const guestCar = st.cars[GUEST_SLOT];
        if (net.guest && net.guest.seq !== net.appliedSeq) {
          net.appliedSeq = net.guest.seq;
          applyGuestPose(guestCar, net.guest);
        }
        const g = guestInputFrom(net.guest, net.lastNc, now, net.guestAt);
        net.lastNc = g.nc;
        const events = stepWreckers(st, [input, g.input], dt);
        if (hostTookControl(events, GUEST_SLOT)) guestCar.auth = (guestCar.auth || 0) + 1;
        markRespawns(st, events);
        playEvents(events, now);
        pending.push(...events);
        if (!reported && events.some((e) => e.type === 'matchover')) {
          reported = true;
          onOverRef.current?.({ winner: st.winner, kos: [st.cars[0].kos, st.cars[1].kos] });
        }
      }
      // Full rate only while both machines are in the match; a trickle while waiting or after the end.
      const every = started && guestFresh && !endedAt ? NET_SEND_MS : IDLE_SEND_MS;
      if (now - sendAt >= every) {
        sendAt = now;
        seq += 1;
        send('snap', { ...packSnapshot(st, pending, seq), sid });
        pending = [];
      }
    };

    const guestFrame = (now, dt, input) => {
      const latest = net.snaps[net.snaps.length - 1];
      setWaitingOnce(!latest || now - net.snapAt > STALE_MS);
      const me = st.cars[GUEST_SLOT];
      if (!latest) return;
      if (latest.snap.seq !== net.appliedSnap) {
        net.appliedSnap = latest.snap.seq;
        applySnapshotStats(st, latest.snap, GUEST_SLOT);
      }
      if (net.events.length) {
        const evs = net.events;
        net.events = [];
        evs.forEach(fxFor);
        // Our own shots, jumps and landings were already heard locally, without the delay.
        playEvents(evs, now, (ev) => ev.slot === GUEST_SLOT && (ev.type === 'shoot' || ev.type === 'jump' || ev.type === 'land' || ev.type === 'bump'));
      }

      // Drive our own car locally. The host owns bolts, grenades, pickups, damage and respawns,
      // so take those out of this local step and put the host's back afterwards.
      const respawns = st.cars.map((c) => c.respawn);
      const pickups = st.pickups;
      st.cars.forEach((c) => {
        c.respawn = 99;
      });
      st.bullets = [];
      st.nades = [];
      st.pickups = [];
      st.ramCd = 99;
      st.endTimer = 0;
      const local = stepWreckers(st, [NO_INPUT, { ...input, fire: false, nade: false }], dt);
      st.pickups = pickups;
      st.cars.forEach((c, i) => {
        c.respawn = respawns[i];
      });
      playEvents(local.filter((e) => e.slot === GUEST_SLOT && (e.type === 'jump' || e.type === 'land' || e.type === 'bump')), now);

      // Host car (and our own wreck while it tumbles) drawn slightly in the past, smoothly.
      const renderAt = now - INTERP_MS;
      const place = (slot) => {
        const p = interpolateCar(net.snaps, slot, renderAt);
        if (!p) return;
        const car = st.cars[slot];
        car.x = p.x;
        car.y = p.y;
        car.z = p.z;
        car.heading = p.h;
        car.vx = p.src.vx;
        car.vz = p.src.vz;
      };
      place(0);
      if (!me.alive) place(GUEST_SLOT);
      const proj = projectilesFromSnapshot(latest.snap, (now - latest.rt) / 1000, st.cars);
      st.bullets = proj.bullets;
      st.nades = proj.nades;

      // Instant feedback for our own trigger; the host decides what the bolts hit.
      fireCd -= dt;
      if (input.fire && me.alive && st.countdown <= 0 && fireCd <= 0) {
        fireCd = me.stats.fire;
        SOUNDS.shoot();
      }
      let sendNow = false;
      if (input.nade && !nadeHeld && me.alive && st.countdown <= 0) {
        nadeCount += 1;
        sendNow = true;
      }
      nadeHeld = input.nade;
      if (sendNow || now - sendAt >= (endedAt ? IDLE_SEND_MS : NET_SEND_MS)) {
        sendAt = now;
        seq += 1;
        send('in', { ...packGuest(me, input, nadeCount, seq), sid });
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const canvas = canvasRef.current;
      if (canvas && (!ctx || ctx.canvas !== canvas)) ctx = canvas.getContext('2d');
      const [w, h] = SIZES[layoutRef.current];
      if (canvas && (canvas.width !== w || canvas.height !== h)) {
        canvas.width = w;
        canvas.height = h;
      }
      if (endedRef.current && !endedAt) endedAt = now;
      // A few seconds after the result, stop the loop: no more frames, no more packets.
      if (endedAt && now - endedAt > 3000) return;
      raf = requestAnimationFrame(tick);
      const input = endedAt ? { ...NO_INPUT } : readInput();
      try {
        if (isSim) hostFrame(now, dt, input);
        else guestFrame(now, dt, input);
        if (ctx) renderWreckers(ctx, st, view, { width: w, height: h, layout: layoutRef.current, dt, reduced, viewerSlot: mySlot });
      } catch {
        // A bad frame must never kill the match; the next snapshot or frame carries on.
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      subscribed = false;
      try {
        client.removeChannel(channel);
      } catch {
        // ignore
      }
    };
    // Seats and drivers are fixed for a match (the component is keyed by matchId).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode, matchId, isSim, mySlot]);

  const showTouch = coarse && !ended;
  return (
    <div className="tm-nw-wrap" ref={wrapRef} data-testid="mp-wreckers-live">
      <div className="tm-nw-hud">
        <span className="tm-nw-hud-cell">
          ONLINE DUEL · YOU ARE <strong>{getCastMember(seats[mySlot].charId).name}</strong> · FIRST TO {KOS_TO_WIN}
        </span>
      </div>
      <div className={`tm-nw-stage tm-nw-stage-${layout}`}>
        <canvas
          ref={canvasRef}
          width={SIZES[layout][0]}
          height={SIZES[layout][1]}
          className="tm-nw-canvas"
          data-testid="mp-wreckers-canvas"
          tabIndex={-1}
          aria-label={`Neon Wreckers online match against ${other?.name || 'your friend'}`}
          role="img"
        />
        {!ended && (waiting || netError) && (
          <div className="tm-nw-overlay tm-nw-net-wait" role="status" data-testid="mp-wreckers-waiting">
            <p>{netError ? 'Connection trouble: trying to reach the arena…' : `Waiting for ${other?.name || 'your friend'}…`}</p>
          </div>
        )}
        {showTouch && (
          <div className="tm-nw-touch" data-testid="mp-wreckers-touch">
            <div className="tm-nw-touch-group">
              <TouchButton touchRef={touchRef} field="left" label="◀" className="tm-nw-steer" aria="Steer left" />
              <TouchButton touchRef={touchRef} field="right" label="▶" className="tm-nw-steer" aria="Steer right" />
            </div>
            <div className="tm-nw-touch-group">
              <TouchButton touchRef={touchRef} field="rev" label="REV" className="tm-nw-rev" aria="Reverse" />
              <TouchButton touchRef={touchRef} field="nade" label="BOMB" className="tm-nw-nade" aria="Throw grenade" />
              <TouchButton touchRef={touchRef} field="fire" label="FIRE" className="tm-nw-fire" aria="Fire blasters" />
            </div>
          </div>
        )}
      </div>
      <p className="tm-nw-controls">
        {coarse
          ? 'Your car drives itself forward: steer with ◀ ▶, hold FIRE, tap BOMB, REV to back up'
          : 'WASD/Arrows drive · Space/F fire · G/Q/Shift grenade · gamepads supported'}
      </p>
    </div>
  );
}

function DriverPick({ state, me, mySlot, sendAction, portraits }) {
  const mine = state.seats[mySlot];
  const theirs = state.seats[1 - mySlot];
  return (
    <div className="tm-nw-wrap tm-mp-wreckers-pick" data-testid="mp-wreckers-pick">
      <div className="tm-mp-wreckers-seats">
        {state.seats.map((s) => (
          <div key={s.id} className={`tm-mp-wreckers-seat ${s.id === me ? 'is-me' : ''}`}>
            {portraits[s.charId]?.normal ? <img src={portraits[s.charId].normal} alt="" width="48" height="48" /> : null}
            <span>
              {s.avatar} {s.name}
              {s.id === me ? ' (you)' : ''}
              <br />
              <strong style={{ color: getCastMember(s.charId).color }}>{getCastMember(s.charId).name}</strong> ·{' '}
              {s.ready ? '✓ READY' : s.away ? 'left the room' : 'picking…'}
            </span>
          </div>
        ))}
        {state.seats.length < 2 && <p className="tm-mp-waiting">Waiting for a second driver: send them the invite link.</p>}
      </div>
      {mine && (
        <>
          <div className="tm-nw-picker" role="radiogroup" aria-label="Your driver">
            <div className="tm-nw-picker-label">YOUR DRIVER</div>
            <div className="tm-nw-picker-grid">
              {WRECKERS_CAST.map((c) => {
                const taken = theirs?.charId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={mine.charId === c.id}
                    disabled={taken}
                    className={`tm-nw-driver ${mine.charId === c.id ? 'is-picked' : ''} ${taken ? 'is-taken' : ''}`}
                    style={{ '--nw-driver': c.color }}
                    data-testid={`mp-wreckers-pick-${c.id}`}
                    onClick={() => {
                      sfx.playToggle?.();
                      sendAction('pick', { charId: c.id });
                    }}
                  >
                    {portraits[c.id]?.normal ? <img src={portraits[c.id].normal} alt="" width="48" height="48" /> : null}
                    <span className="tm-nw-driver-name">{c.name}</span>
                    <span className="tm-nw-driver-perk">{taken ? 'taken' : c.perk}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            className="tm-btn tm-btn-primary tm-nw-start"
            data-testid="mp-wreckers-ready"
            disabled={state.seats.length < 2}
            onClick={() => {
              sfx.playToggle?.();
              sendAction('ready', { ready: !mine.ready });
            }}
          >
            {mine.ready ? '✋ NOT READY' : '▶ READY'}
          </button>
          <p className="tm-nw-note">The match starts when both drivers are ready. One player per device.</p>
        </>
      )}
    </div>
  );
}

export default function MpWreckersArena({ state, me, isHost, hostName, sendAction, onRematch, onLobby, canRematch, roomCode }) {
  const portraits = usePortraits();
  const mySlot = state.seats.findIndex((s) => s.id === me);
  const resultKey = state.phase === 'over' && state.result ? `${state.matchId}:${state.result.winner}` : '';
  const stingRef = useRef('');
  useEffect(() => {
    if (!resultKey || stingRef.current === resultKey || mySlot < 0) return;
    stingRef.current = resultKey;
    if (state.result.winner === mySlot) SOUNDS.win();
    else SOUNDS.lose();
  }, [resultKey, mySlot, state.result]);

  if (state.phase === 'pick') {
    if (mySlot < 0) return <p className="tm-mp-spectator">The drivers are picking their cars…</p>;
    return <DriverPick state={state} me={me} mySlot={mySlot} sendAction={sendAction} portraits={portraits} />;
  }

  const result = state.result;
  const ended = state.phase === 'over';
  let title = '';
  let sub = '';
  if (ended && result) {
    const winSeat = state.seats[result.winner];
    const winChar = getCastMember(winSeat?.charId).name;
    if (result.forfeit) {
      title = mySlot === result.winner ? 'You win: your rival left the arena' : `${winSeat?.name || 'A driver'} wins by forfeit`;
    } else {
      title = mySlot === result.winner ? 'YOU WRECKED THEM!' : mySlot >= 0 ? 'YOU GOT WRECKED' : `${winSeat?.name} wins!`;
      sub = `${winSeat?.name} (${winChar}) wins ${result.kos[result.winner]}–${result.kos[1 - result.winner]}`;
    }
  }

  return (
    <div className="tm-mp-wreckers">
      {mySlot >= 0 && state.matchId ? (
        <LiveMatch
          key={state.matchId}
          roomCode={roomCode}
          matchId={state.matchId}
          seats={state.seats}
          mySlot={mySlot}
          ended={ended}
          onOver={(r) => sendAction('over', r)}
        />
      ) : (
        <p className="tm-mp-spectator">
          {state.seats[0]?.name} vs {state.seats[1]?.name} are wrecking each other. Watching isn&apos;t available yet.
        </p>
      )}
      {ended && result && (
        <GameOverPanel
          title={title}
          sub={sub}
          canRematch={canRematch}
          hostName={hostName}
          onRematch={onRematch}
          onLobby={onLobby}
          isHost={isHost}
        />
      )}
    </div>
  );
}
