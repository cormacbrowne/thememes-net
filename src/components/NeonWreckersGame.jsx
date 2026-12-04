import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameShell from './GameShell';
import ResumeCountdown, { isReducedMotionActive } from './ui/ResumeCountdown';
import { sfx } from '../utils/soundEngine';
import { isJuiceDisabled } from '../utils/juice';
import {
  NW_BEST_SCORE_KEY,
  KOS_TO_WIN,
  createWreckersMatch,
  getRivalForStage,
  stepWreckers
} from '../utils/neonWreckersEngine.js';
import { createViewState, renderAttract, renderWreckers } from '../utils/neonWreckersRender.js';
import { WRECKERS_CAST, getCastMember, getPortraitDataUrl } from '../data/neonWreckersCast.js';
import './NeonWreckersGame.css';

const SIZES = { wide: [640, 360], tall: [400, 440] };

// Keyboard map by KeyboardEvent.code so it works on any keyboard layout.
const KEYS_1P = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  fire: ['Space', 'KeyF', 'KeyJ', 'KeyL', 'Enter'],
  nade: ['KeyG', 'KeyQ', 'KeyE', 'KeyK', 'ShiftLeft', 'ShiftRight']
};
const KEYS_2P = [
  {
    up: ['KeyW'],
    down: ['KeyS'],
    left: ['KeyA'],
    right: ['KeyD'],
    fire: ['Space', 'KeyF'],
    nade: ['KeyG', 'KeyQ', 'ShiftLeft']
  },
  {
    up: ['ArrowUp'],
    down: ['ArrowDown'],
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    fire: ['KeyL', 'Slash', 'Enter', 'Numpad0'],
    nade: ['KeyK', 'Period', 'ShiftRight', 'NumpadDecimal']
  }
];
const GAME_CODES = new Set([
  ...Object.values(KEYS_1P).flat(),
  ...KEYS_2P.flatMap((m) => Object.values(m).flat())
]);

function readBest() {
  try {
    return Math.max(0, Number(localStorage.getItem(NW_BEST_SCORE_KEY) || 0));
  } catch {
    return 0;
  }
}

function writeBest(score) {
  try {
    localStorage.setItem(NW_BEST_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // ignore storage errors
  }
}

// ---------- tiny synth sounds through the site's sound engine (after a user gesture only) ----------
function tone(freq, endFreq, dur, type = 'square', vol = 0.06, delay = 0) {
  if (!sfx.enabled) return;
  try {
    sfx.init();
    const ctx = sfx.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(sfx._getOutputNode());
    sfx._disconnectOnEnded?.(osc, [gain]);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // ignore audio errors
  }
}

function crunch(dur, vol, cutoff) {
  if (!sfx.enabled) return;
  try {
    sfx.init();
    const ctx = sfx.ctx;
    const buffer = sfx._getNoiseBuffer?.();
    if (!ctx || !buffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, t);
    filter.frequency.exponentialRampToValueAtTime(80, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfx._getOutputNode());
    sfx._disconnectOnEnded?.(src, [filter, gain]);
    src.start(t);
    src.stop(t + dur + 0.02);
  } catch {
    // ignore audio errors
  }
}

const SOUNDS = {
  shoot: () => tone(920, 380, 0.07, 'square', 0.03),
  hit: () => tone(260, 110, 0.09, 'square', 0.05),
  throw: () => tone(260, 720, 0.16, 'triangle', 0.06),
  boom: () => {
    crunch(0.5, 0.32, 1100);
    tone(110, 38, 0.4, 'sine', 0.22);
  },
  ko: (withCrunch = true) => {
    if (withCrunch) crunch(0.8, 0.38, 700);
    [523, 392, 330, 262].forEach((f, i) => tone(f, f * 0.98, 0.1, 'square', 0.05, i * 0.07));
  },
  jump: () => tone(200, 980, 0.28, 'square', 0.04),
  land: () => crunch(0.12, 0.14, 500),
  bump: () => crunch(0.07, 0.1, 380),
  pickup: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.07, 'square', 0.045, i * 0.05)),
  count: () => tone(440, 440, 0.12, 'square', 0.06),
  go: () => tone(880, 880, 0.3, 'square', 0.07),
  win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, f, 0.12, 'square', 0.05, i * 0.1)),
  lose: () => [392, 349, 311, 262].forEach((f, i) => tone(f, f * 0.97, 0.18, 'triangle', 0.06, i * 0.16))
};

function useCoarsePointer() {
  const [coarse, setCoarse] = useState(() => {
    try {
      return window.matchMedia('(pointer: coarse)').matches;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    let mq;
    try {
      mq = window.matchMedia('(pointer: coarse)');
    } catch {
      return undefined;
    }
    const onChange = () => setCoarse(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return coarse;
}

function TouchButton({ touchRef, field, label, className, aria }) {
  const set = (e, val) => {
    if (val) {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // ignore capture errors
      }
    }
    const t = touchRef.current;
    t[field] = val;
    if (val) t.used = true;
  };
  return (
    <button
      type="button"
      className={`tm-nw-touch-btn ${className}`}
      aria-label={aria}
      onPointerDown={(e) => set(e, true)}
      onPointerUp={(e) => set(e, false)}
      onPointerCancel={(e) => set(e, false)}
      onLostPointerCapture={(e) => set(e, false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
}

export default function NeonWreckersGame({ soundOn = true, onToggleSound, onRunRestart, onBackToFeed }) {
  const [screen, setScreen] = useState('title'); // title | playing | paused | over
  const [mode, setMode] = useState('1p');
  const [p1Char, setP1Char] = useState('rae');
  const [p2Char, setP2Char] = useState('chrome');
  const [difficulty, setDifficulty] = useState('normal');
  const [layout, setLayout] = useState('wide');
  const [best, setBest] = useState(() => readBest());
  const [result, setResult] = useState(null);
  const [stageInfo, setStageInfo] = useState({ stage: 1, score: 0 });
  const [resuming, setResuming] = useState(false);
  const [restartArmed, setRestartArmed] = useState(false);
  const coarse = useCoarsePointer();

  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const viewRef = useRef(createViewState());
  const keysRef = useRef(new Set());
  const touchRef = useRef({ left: false, right: false, rev: false, fire: false, nade: false, used: false });
  const screenRef = useRef('title');
  const layoutRef = useRef('wide');
  const resumingRef = useRef(false);
  const restartTimerRef = useRef(0);
  const sfxClockRef = useRef({ shoot: 0, bump: 0, hit: 0, boom: 0 });
  const padStartRef = useRef([false, false]);

  const portraits = useMemo(() => {
    const out = {};
    for (const c of WRECKERS_CAST) {
      out[c.id] = { normal: getPortraitDataUrl(c.id, 'normal'), win: getPortraitDataUrl(c.id, 'win'), ouch: getPortraitDataUrl(c.id, 'ouch') };
    }
    return out;
  }, []);

  const goScreen = useCallback((next) => {
    screenRef.current = next;
    setScreen(next);
  }, []);

  const cancelResume = useCallback(() => {
    resumingRef.current = false;
    setResuming(false);
  }, []);

  useEffect(() => () => window.clearTimeout(restartTimerRef.current), []);

  // Pick the canvas shape from the space available.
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

  const startMatch = useCallback(
    ({ nextStage = 1, carryScore = 0, nextMode = mode } = {}) => {
      cancelResume();
      window.clearTimeout(restartTimerRef.current);
      setRestartArmed(false);
      onRunRestart?.('wreckers');
      const st = createWreckersMatch({
        mode: nextMode,
        p1Char,
        p2Char,
        stage: nextStage,
        score: carryScore,
        difficulty
      });
      st.lite = isJuiceDisabled();
      st.particleCap = st.lite ? 140 : 420;
      stateRef.current = st;
      viewRef.current = createViewState();
      touchRef.current = { left: false, right: false, rev: false, fire: false, nade: false, used: false };
      setStageInfo({ stage: nextStage, score: carryScore });
      setResult(null);
      goScreen('playing');
      SOUNDS.count();
      canvasRef.current?.focus?.({ preventScroll: true });
    },
    [cancelResume, difficulty, goScreen, mode, onRunRestart, p1Char, p2Char]
  );

  const finishMatch = useCallback(
    (st) => {
      const playerWon = st.winner === 0;
      if (st.mode === '1p') {
        if (st.score > readBest()) {
          writeBest(st.score);
          setBest(st.score);
        }
        if (playerWon) SOUNDS.win();
        else SOUNDS.lose();
      } else {
        SOUNDS.win();
      }
      setResult({
        mode: st.mode,
        winner: st.winner,
        winnerChar: st.cars[st.winner]?.charId,
        loserChar: st.cars[1 - st.winner]?.charId,
        score: st.score,
        stage: st.stage,
        kos: [st.cars[0].kos, st.cars[1].kos],
        accuracy: st.stats.shots ? Math.round((100 * Math.min(st.stats.hits, st.stats.shots)) / st.stats.shots) : 0
      });
      goScreen('over');
    },
    [goScreen]
  );

  const togglePause = useCallback(() => {
    const st = stateRef.current;
    if (!st) return;
    if (screenRef.current === 'playing') {
      cancelResume();
      st.status = 'paused';
      goScreen('paused');
    } else if (screenRef.current === 'paused') {
      if (resumingRef.current) {
        cancelResume();
      } else {
        resumingRef.current = true;
        setResuming(true);
      }
    }
  }, [cancelResume, goScreen]);

  const completeResume = useCallback(() => {
    resumingRef.current = false;
    setResuming(false);
    const st = stateRef.current;
    if (st && screenRef.current === 'paused') {
      st.status = 'playing';
      goScreen('playing');
    }
  }, [goScreen]);

  const quitToTitle = useCallback(() => {
    cancelResume();
    stateRef.current = null;
    goScreen('title');
  }, [cancelResume, goScreen]);

  const handleRestart = useCallback(() => {
    if (screenRef.current === 'playing' && !restartArmed) {
      setRestartArmed(true);
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = window.setTimeout(() => setRestartArmed(false), 3500);
      return;
    }
    startMatch({ nextStage: 1, carryScore: 0 });
  }, [restartArmed, startMatch]);

  // Auto-pause when the tab is hidden or the window loses focus.
  useEffect(() => {
    const pause = () => {
      keysRef.current.clear();
      if (screenRef.current === 'playing') {
        cancelResume();
        if (stateRef.current) stateRef.current.status = 'paused';
        goScreen('paused');
      }
    };
    const onVis = () => {
      if (document.hidden) pause();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', pause);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', pause);
    };
  }, [cancelResume, goScreen]);

  // Keyboard.
  useEffect(() => {
    const down = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      const scr = screenRef.current;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (scr === 'playing' || scr === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }
      if (scr === 'playing' && GAME_CODES.has(e.code)) {
        e.preventDefault();
        keysRef.current.add(e.code);
      }
    };
    const up = (e) => keysRef.current.delete(e.code);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [togglePause]);

  // Main loop: input → simulate → draw. Also draws the attract-mode arena behind menus.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const reduced = isReducedMotionActive();
    const staticMenu = reduced || isJuiceDisabled();
    let ctxCache = null;
    let attractDrawn = false;

    const readPad = (pad) => {
      if (!pad) return null;
      const ax = pad.axes?.[0] || 0;
      const ay = pad.axes?.[1] || 0;
      const b = (i) => pad.buttons?.[i];
      const pressed = (i) => Boolean(b(i)?.pressed);
      let steer = Math.abs(ax) > 0.2 ? ax : 0;
      if (pressed(14)) steer = -1;
      if (pressed(15)) steer = 1;
      let throttle = (b(7)?.value || 0) - (b(6)?.value || 0);
      if (pressed(12) || ay < -0.45) throttle = Math.max(throttle, 1);
      if (pressed(13) || ay > 0.55) throttle = Math.min(throttle, -1);
      return { steer, throttle, fire: pressed(0) || pressed(2), nade: pressed(1) || pressed(5) || pressed(3), start: pressed(9) };
    };

    const buildInputs = (st) => {
      const keys = keysRef.current;
      const has = (codes) => codes.some((c) => keys.has(c));
      const fromKeys = (map) => ({
        throttle: (has(map.up) ? 1 : 0) - (has(map.down) ? 1 : 0),
        steer: (has(map.right) ? 1 : 0) - (has(map.left) ? 1 : 0),
        fire: has(map.fire),
        nade: has(map.nade)
      });
      const inputs = st.mode === '2p' ? [fromKeys(KEYS_2P[0]), fromKeys(KEYS_2P[1])] : [fromKeys(KEYS_1P), null];

      let pads;
      try {
        pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      } catch {
        pads = [];
      }
      const slots = st.mode === '2p' ? [pads[0], pads[1]] : [pads[0]];
      slots.forEach((pad, i) => {
        const g = readPad(pad);
        if (!g) return;
        const inp = inputs[i];
        if (Math.abs(g.throttle) > Math.abs(inp.throttle)) inp.throttle = g.throttle;
        inp.steer = Math.max(-1, Math.min(1, inp.steer + g.steer));
        inp.fire = inp.fire || g.fire;
        inp.nade = inp.nade || g.nade;
        if (g.start && !padStartRef.current[i]) togglePause();
        padStartRef.current[i] = g.start;
      });

      const t = touchRef.current;
      if (t.used) {
        const inp = inputs[0];
        const touchThrottle = t.rev ? -1 : 1;
        if (inp.throttle === 0) inp.throttle = touchThrottle;
        inp.steer = Math.max(-1, Math.min(1, inp.steer + (t.right ? 1 : 0) - (t.left ? 1 : 0)));
        inp.fire = inp.fire || t.fire;
        inp.nade = inp.nade || t.nade;
      }
      return inputs;
    };

    const playEvents = (events, now) => {
      const clock = sfxClockRef.current;
      for (const ev of events) {
        if (ev.type === 'shoot') {
          if (now - clock.shoot > 70) {
            clock.shoot = now;
            SOUNDS.shoot();
          }
        } else if (ev.type === 'bump' || ev.type === 'land') {
          if (now - clock.bump > 160) {
            clock.bump = now;
            SOUNDS[ev.type]();
          }
        } else if (ev.type === 'hit') {
          if (now - clock.hit > 60) {
            clock.hit = now;
            SOUNDS.hit();
          }
        } else if (ev.type === 'boom') {
          if (now - clock.boom > 120) {
            clock.boom = now;
            SOUNDS.boom();
          }
        } else if (ev.type === 'ko') {
          // A KO from a blast already has the boom's crunch: skip a second one to avoid clipping.
          SOUNDS.ko(!events.some((e) => e.type === 'boom'));
        } else if (SOUNDS[ev.type]) {
          SOUNDS[ev.type]();
        }
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const canvas = canvasRef.current;
      if (canvas && (!ctxCache || ctxCache.canvas !== canvas)) ctxCache = canvas.getContext('2d');
      const ctx = ctxCache;
      const st = stateRef.current;
      const [w, h] = SIZES[layoutRef.current];
      if (canvas && (canvas.width !== w || canvas.height !== h)) {
        canvas.width = w;
        canvas.height = h;
        attractDrawn = false;
      }
      const scr = screenRef.current;

      if (st && (scr === 'playing' || scr === 'paused' || scr === 'over')) {
        if (scr === 'playing') {
          const events = stepWreckers(st, buildInputs(st), dt);
          playEvents(events, now);
          if (events.some((e) => e.type === 'matchover')) finishMatch(st);
        } else if (scr === 'paused') {
          buildInputs(st); // keep the Start button edge-detect fresh
        }
        if (ctx) renderWreckers(ctx, st, viewRef.current, { width: w, height: h, layout: layoutRef.current, dt: scr === 'playing' ? dt : 0, reduced });
      } else if (ctx && (!staticMenu || !attractDrawn)) {
        renderAttract(ctx, { width: w, height: h, time: staticMenu ? 2 : now / 1000 });
        attractDrawn = true;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finishMatch, togglePause]);

  const rivalId = mode === '1p' ? getRivalForStage(p1Char, stageInfo.stage) : p2Char;
  const showTouch = coarse && (screen === 'playing' || screen === 'paused');
  const playing = screen === 'playing' || screen === 'paused';

  const driverPicker = (slotLabel, value, onPick, testPrefix) => (
    <div className="tm-nw-picker" role="radiogroup" aria-label={`${slotLabel} driver`}>
      <div className="tm-nw-picker-label">{slotLabel}</div>
      <div className="tm-nw-picker-grid">
        {WRECKERS_CAST.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={value === c.id}
            className={`tm-nw-driver ${value === c.id ? 'is-picked' : ''}`}
            style={{ '--nw-driver': c.color }}
            data-testid={`${testPrefix}-${c.id}`}
            onClick={() => {
              onPick(c.id);
              sfx.playToggle?.();
            }}
          >
            {portraits[c.id]?.normal ? <img src={portraits[c.id].normal} alt="" width="48" height="48" /> : null}
            <span className="tm-nw-driver-name">{c.name}</span>
            <span className="tm-nw-driver-perk">{c.perk}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <GameShell
      title="Neon Wreckers '86"
      eyebrow="3D Arena Car Combat · Free Cabinet"
      titleBadge="NEW"
      showWallet={false}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      onBack={onBackToFeed}
      sharePath="/games/neon-wreckers"
      howToPlay={[
        'Drive round the neon arena, blast your rival with your twin blasters and lob bouncing grenades. First to 5 K.O.s wins.',
        '1P vs CPU: WASD or arrow keys to drive, Space/F to fire, G/Q/Shift for grenades. Beat every rival to climb the stages.',
        '2P split-screen on one keyboard: P1 = WASD + Space/F fire + G/Q grenade · P2 = Arrows + L or / fire + K or . grenade. Two gamepads work too (RT gas, LT reverse, A fire, B grenade).',
        'Hit the yellow jump pads for big air, grab pickups (G grenades, + repair, T turbo, 3 triple shot) and ram at speed for bonus damage.',
        'On phones the car accelerates on its own: steer with the arrows, hold FIRE, tap BOMB. Switching tabs pauses the match.'
      ]}
    >
      <div className="tm-nw-wrap" ref={wrapRef} data-testid="neon-wreckers-cabinet">
        <div className="tm-nw-hud">
          <span className="tm-nw-hud-cell">
            {mode === '1p' ? (
              <>
                STAGE <strong>{stageInfo.stage}</strong> · BEST <strong>{best.toLocaleString()}</strong>
              </>
            ) : (
              <>2P SPLIT-SCREEN · FIRST TO {KOS_TO_WIN}</>
            )}
          </span>
          {playing && (
            <span className="tm-nw-hud-actions">
              <button
                type="button"
                className="tm-btn tm-nw-mini-btn"
                onClick={togglePause}
                aria-label={screen === 'paused' ? 'Resume match' : 'Pause match'}
                data-testid="wreckers-pause-btn"
              >
                {screen === 'paused' && !resuming ? '▶' : '⏸'}
              </button>
              <button
                type="button"
                className="tm-btn tm-nw-mini-btn"
                onClick={handleRestart}
                aria-label={restartArmed ? 'Confirm restart match' : 'Restart match'}
                data-restart-armed={restartArmed ? 'true' : 'false'}
                data-testid="wreckers-restart-btn"
              >
                {restartArmed ? 'Confirm?' : '↺'}
              </button>
            </span>
          )}
        </div>

        <div className={`tm-nw-stage tm-nw-stage-${layout}`}>
          <canvas
            ref={canvasRef}
            width={SIZES[layout][0]}
            height={SIZES[layout][1]}
            className="tm-nw-canvas"
            data-testid="wreckers-canvas"
            tabIndex={-1}
            aria-label="Neon Wreckers arena"
            role="img"
          />

          <ResumeCountdown active={resuming} onComplete={completeResume} />

          {screen === 'title' && (
            <div className="tm-nw-overlay tm-nw-title" data-testid="wreckers-title-overlay">
              <h3 className="tm-nw-logo">
                NEON WRECKERS <span>&apos;86</span>
              </h3>
              <p className="tm-nw-tagline">Drive. Blast. Lob grenades. Wreck your mates.</p>
              <div className="tm-nw-seg" role="group" aria-label="Game mode">
                <button
                  type="button"
                  className={mode === '1p' ? 'active' : ''}
                  aria-pressed={mode === '1p'}
                  data-testid="wreckers-mode-1p"
                  onClick={() => setMode('1p')}
                >
                  1P VS CPU
                </button>
                <button
                  type="button"
                  className={mode === '2p' ? 'active' : ''}
                  aria-pressed={mode === '2p'}
                  data-testid="wreckers-mode-2p"
                  onClick={() => setMode('2p')}
                >
                  2P SPLIT-SCREEN
                </button>
              </div>
              {driverPicker(mode === '2p' ? 'P1 DRIVER' : 'YOUR DRIVER', p1Char, setP1Char, 'wreckers-p1')}
              {mode === '2p' ? (
                driverPicker('P2 DRIVER', p2Char, setP2Char, 'wreckers-p2')
              ) : (
                <div className="tm-nw-seg tm-nw-seg-small" role="group" aria-label="CPU difficulty">
                  {['easy', 'normal', 'mean'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={difficulty === d ? 'active' : ''}
                      aria-pressed={difficulty === d}
                      onClick={() => setDifficulty(d)}
                    >
                      {d.toUpperCase()}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="tm-btn tm-btn-primary tm-nw-start"
                data-testid="wreckers-start-btn"
                onClick={() => startMatch({ nextStage: 1, carryScore: 0, nextMode: mode })}
              >
                ▶ START {mode === '1p' ? `VS ${getCastMember(rivalId).name}` : 'DUEL'}
              </button>
              {mode === '2p' && coarse ? (
                <p className="tm-nw-note">2P needs a keyboard or two gamepads. On a phone, try 1P vs CPU.</p>
              ) : null}
            </div>
          )}

          {screen === 'paused' && !resuming && (
            <div className="tm-nw-overlay" data-testid="wreckers-pause-overlay">
              <h3>PAUSED</h3>
              <div className="tm-nw-actions">
                <button type="button" className="tm-btn tm-btn-primary" onClick={togglePause}>
                  ▶ RESUME
                </button>
                <button type="button" className="tm-btn" onClick={quitToTitle}>
                  CHANGE DRIVERS
                </button>
              </div>
            </div>
          )}

          {screen === 'over' && result && (
            <div className="tm-nw-overlay" data-testid="wreckers-over-overlay">
              {result.mode === '1p' && result.winner === 0 ? (
                <>
                  <h3>STAGE {result.stage} CLEAR!</h3>
                  <div className="tm-nw-faceoff">
                    <img src={portraits[result.winnerChar]?.win} alt={`${getCastMember(result.winnerChar).name} celebrating`} width="72" height="72" />
                    <span>WRECKED</span>
                    <img src={portraits[result.loserChar]?.ouch} alt={`${getCastMember(result.loserChar).name} wrecked`} width="72" height="72" />
                  </div>
                  <p>
                    Score <strong>{result.score.toLocaleString()}</strong> · Accuracy {result.accuracy}%
                    <br />
                    Next up: <strong>{getCastMember(getRivalForStage(p1Char, result.stage + 1)).name}</strong>
                  </p>
                  <div className="tm-nw-actions">
                    <button
                      type="button"
                      className="tm-btn tm-btn-primary"
                      data-testid="wreckers-next-btn"
                      onClick={() => startMatch({ nextStage: result.stage + 1, carryScore: result.score, nextMode: '1p' })}
                    >
                      ▶ NEXT STAGE
                    </button>
                    <button type="button" className="tm-btn" onClick={quitToTitle}>
                      CHANGE DRIVER
                    </button>
                  </div>
                </>
              ) : result.mode === '1p' ? (
                <>
                  <h3>YOU GOT WRECKED</h3>
                  <div className="tm-nw-faceoff">
                    <img src={portraits[result.loserChar]?.ouch} alt={`${getCastMember(result.loserChar).name} wrecked`} width="72" height="72" />
                    <span>VS</span>
                    <img src={portraits[result.winnerChar]?.win} alt={`${getCastMember(result.winnerChar).name} gloating`} width="72" height="72" />
                  </div>
                  <p>
                    Final score <strong>{result.score.toLocaleString()}</strong> · Best <strong>{Math.max(best, result.score).toLocaleString()}</strong>
                    <br />
                    Reached stage {result.stage} · K.O.s {result.kos[0]}–{result.kos[1]}
                  </p>
                  <div className="tm-nw-actions">
                    <button
                      type="button"
                      className="tm-btn tm-btn-primary"
                      data-testid="wreckers-retry-btn"
                      onClick={() => startMatch({ nextStage: 1, carryScore: 0, nextMode: '1p' })}
                    >
                      ↺ TRY AGAIN
                    </button>
                    <button type="button" className="tm-btn" onClick={quitToTitle}>
                      CHANGE DRIVER
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h3>P{result.winner + 1} WINS!</h3>
                  <div className="tm-nw-faceoff">
                    <img src={portraits[result.winnerChar]?.win} alt={`${getCastMember(result.winnerChar).name} celebrating`} width="72" height="72" />
                    <span>
                      {result.kos[result.winner]}–{result.kos[1 - result.winner]}
                    </span>
                    <img src={portraits[result.loserChar]?.ouch} alt={`${getCastMember(result.loserChar).name} wrecked`} width="72" height="72" />
                  </div>
                  <p>
                    <strong>{getCastMember(result.winnerChar).name}</strong> takes the arena.
                  </p>
                  <div className="tm-nw-actions">
                    <button
                      type="button"
                      className="tm-btn tm-btn-primary"
                      data-testid="wreckers-rematch-btn"
                      onClick={() => startMatch({ nextStage: 1, carryScore: 0, nextMode: '2p' })}
                    >
                      ↺ REMATCH
                    </button>
                    <button type="button" className="tm-btn" onClick={quitToTitle}>
                      CHANGE DRIVERS
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {showTouch && (
            <div className="tm-nw-touch" data-testid="wreckers-touch-pad">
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
          {coarse && mode === '1p'
            ? 'Your car drives itself forward: steer with ◀ ▶, hold FIRE, tap BOMB, REV to back up'
            : mode === '2p'
            ? 'P1: WASD · Space/F fire · G/Q grenade — P2: Arrows · L or / fire · K or . grenade — P/Esc pause'
            : 'WASD/Arrows drive · Space/F fire · G/Q/Shift grenade · P/Esc pause · gamepads supported'}
        </p>
      </div>
    </GameShell>
  );
}
