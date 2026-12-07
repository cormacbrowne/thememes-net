import { useCallback, useEffect, useRef, useState } from 'react';
import GameShell from './GameShell';
import ResumeCountdown, { isReducedMotionActive } from './ui/ResumeCountdown';
import { sfx } from '../utils/soundEngine';
import { isJuiceDisabled, haptic } from '../utils/juice';
import { dailySeed, randomSeed, dailyRunNumber, loadDailyRun, recordDailyAttempt, startDailyAttempt } from '../utils/dailySeed';
import { ensureShareUrlInText, nativeSharePayload } from '../utils/shareText';
import {
  GHOSTLAP_GAME_ID,
  GHOSTLAP_SHARE_PATH,
  GHOSTLAP_BEST_SCORE_KEY,
  GHOSTLAP_WIDTH as W,
  GHOSTLAP_HEIGHT as H,
  GHOSTLAP_TICK,
  createGhostLapRun,
  stepGhostLap,
  autoPilot,
  ghostIndex,
  buildGhostLapShareText
} from '../utils/ghostLapEngine';
import './GhostLapGame.css';

const PLAYER_COLOR = '#ff2e88';
const GHOST_COLOR = '#19f0ff';
const DEATH_HOLD_MS = 700;
const MAX_STEPS_PER_FRAME = 5;
const SPRITE = 40; // logical px, car drawn centred

const DEATH_LABEL = { ghost: 'GHOSTED', timeout: 'LAP TIMED OUT' };
const DEATH_COPY = {
  ghost: 'You crashed into an old you.',
  timeout: 'A lap took longer than 45 seconds. Keep it moving!'
};

function readStoredBest() {
  try {
    return Math.max(0, Number(localStorage.getItem(GHOSTLAP_BEST_SCORE_KEY) || 0));
  } catch {
    return 0;
  }
}

function writeStoredBest(score) {
  try {
    localStorage.setItem(GHOSTLAP_BEST_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // ignore storage quota errors
  }
}

// Wedge hover-racer pointing along +x: notched tail, cockpit slit, twin hover pads.
function traceWedge(ctx) {
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5.5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
}

function makeCarSprite(kind, glow) {
  if (typeof document === 'undefined') return null;
  const scale = 3;
  const c = document.createElement('canvas');
  c.width = SPRITE * scale;
  c.height = SPRITE * scale;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.scale(scale, scale);
  ctx.translate(SPRITE / 2, SPRITE / 2);
  const color = kind === 'player' ? PLAYER_COLOR : GHOST_COLOR;
  // hover pads
  ctx.fillStyle = kind === 'player' ? 'rgba(255, 46, 136, 0.45)' : 'rgba(25, 240, 255, 0.3)';
  ctx.beginPath();
  ctx.ellipse(-8, -6, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-8, 6, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = kind === 'player' ? 9 : 7;
  }
  traceWedge(ctx);
  if (kind === 'player') {
    const g = ctx.createLinearGradient(-10, 0, 14, 0);
    g.addColorStop(0, '#8a0f4a');
    g.addColorStop(1, PLAYER_COLOR);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = 'rgba(25, 240, 255, 0.28)';
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = kind === 'player' ? '#ffd1e6' : 'rgba(160, 250, 255, 0.85)';
  ctx.stroke();
  // cockpit slit
  ctx.fillStyle = kind === 'player' ? '#fef3f8' : 'rgba(220, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-1.5, -2.6);
  ctx.lineTo(-1.5, 2.6);
  ctx.closePath();
  ctx.fill();
  return c;
}

function trackPath(track) {
  const path = new Path2D();
  for (let i = 0; i < track.M; i += 1) {
    const x = track.pts[i * 2];
    const y = track.pts[i * 2 + 1];
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  path.closePath();
  return path;
}

function renderTrack(track, dpr, lite) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = Math.round(W * dpr);
  c.height = Math.round(H * dpr);
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, W, H);
  // faint room grid
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 24) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
  }
  for (let y = 0; y <= H; y += 24) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
  }
  ctx.stroke();

  const path = trackPath(track);
  const hw = track.halfWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // neon edges: a wide cyan stroke with the dark deck laid over it
  if (!lite) {
    ctx.shadowColor = GHOST_COLOR;
    ctx.shadowBlur = 10;
  }
  ctx.strokeStyle = 'rgba(25, 240, 255, 0.85)';
  ctx.lineWidth = hw * 2 + 4;
  ctx.stroke(path);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#0a0c1d';
  ctx.lineWidth = hw * 2;
  ctx.stroke(path);

  // the deck grid, masked to the track band
  const g = document.createElement('canvas');
  g.width = c.width;
  g.height = c.height;
  const gx = g.getContext('2d');
  if (gx) {
    gx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gx.strokeStyle = 'rgba(25, 240, 255, 0.11)';
    gx.lineWidth = 1;
    gx.beginPath();
    for (let x = 0; x <= W; x += 12) {
      gx.moveTo(x + 0.5, 0);
      gx.lineTo(x + 0.5, H);
    }
    for (let y = 0; y <= H; y += 12) {
      gx.moveTo(0, y + 0.5);
      gx.lineTo(W, y + 0.5);
    }
    gx.stroke();
    gx.globalCompositeOperation = 'destination-in';
    gx.lineJoin = 'round';
    gx.strokeStyle = '#000';
    gx.lineWidth = hw * 2 - 2;
    gx.stroke(path);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(g, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // centre dashes
  ctx.setLineDash([6, 10]);
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke(path);
  ctx.setLineDash([]);

  // flip gate: magenta/white checker across the track at sample 0
  const a = track.ang[0];
  const nx = -Math.sin(a);
  const ny = Math.cos(a);
  const tx = Math.cos(a);
  const ty = Math.sin(a);
  const cx = track.pts[0];
  const cy = track.pts[1];
  const cells = 8;
  const cell = (hw * 2) / cells;
  for (let r = 0; r < 2; r += 1) {
    for (let k = 0; k < cells; k += 1) {
      ctx.fillStyle = (k + r) % 2 === 0 ? 'rgba(255, 46, 136, 0.85)' : 'rgba(255, 255, 255, 0.75)';
      const off = -hw + k * cell;
      const along = (r - 1) * 4;
      ctx.beginPath();
      ctx.moveTo(cx + nx * off + tx * along, cy + ny * off + ty * along);
      ctx.lineTo(cx + nx * (off + cell) + tx * along, cy + ny * (off + cell) + ty * along);
      ctx.lineTo(cx + nx * (off + cell) + tx * (along + 4), cy + ny * (off + cell) + ty * (along + 4));
      ctx.lineTo(cx + nx * off + tx * (along + 4), cy + ny * off + ty * (along + 4));
      ctx.closePath();
      ctx.fill();
    }
  }
  return c;
}

function drawSprite(ctx, sprite, x, y, a, base) {
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  ctx.setTransform(base.s * cos, base.s * sin, -base.s * sin, base.s * cos, base.s * (x + base.ox), base.s * (y + base.oy));
  ctx.drawImage(sprite, -SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);
}

function drawFrame(ctx, view) {
  const { st, track, sprites, fx, opts, alpha, dpr, label } = view;
  const base = { s: dpr, ox: 0, oy: 0 };
  if (fx.shake > 0 && opts.juice && !opts.reduce) {
    const mag = fx.shake * 7;
    base.ox = (Math.random() - 0.5) * mag;
    base.oy = (Math.random() - 0.5) * mag;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (track) ctx.drawImage(track, base.ox * dpr, base.oy * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, base.ox * dpr, base.oy * dpr);

  // direction chevrons at the gate show which way this lap runs
  const tr = st.track;
  if (st.status !== 'over') {
    const blink = opts.reduce ? 1 : 0.55 + 0.45 * Math.sin(performance.now() / 160);
    ctx.fillStyle = `rgba(255, 46, 136, ${0.85 * blink})`;
    for (let k = 1; k <= 3; k += 1) {
      const i = (((st.dir * k * 6) % tr.M) + tr.M) % tr.M;
      const a = tr.ang[i] + (st.dir < 0 ? Math.PI : 0);
      const x = tr.pts[i * 2];
      const y = tr.pts[i * 2 + 1];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.lineTo(-3, -7);
      ctx.lineTo(-1, 0);
      ctx.lineTo(-3, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // chip
  const chip = st.chip;
  if (chip && !chip.taken && st.status !== 'title') {
    const pulse = opts.reduce ? 1 : 1 + 0.15 * Math.sin(performance.now() / 130);
    ctx.save();
    ctx.translate(chip.x, chip.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.fillRect(-8 * pulse, -8 * pulse, 16 * pulse, 16 * pulse);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }

  // ghosts: one sprite blit each (+ a short trail when not in lite / reduced motion)
  const trails = !opts.lite && !opts.reduce;
  const ghostSprite = opts.lite ? sprites.ghostLite : sprites.ghost;
  for (let gi = 0; gi < st.ghosts.length; gi += 1) {
    const g = st.ghosts[gi];
    const idx = ghostIndex(st, g);
    const o = idx * 3;
    let x = g.data[o];
    let y = g.data[o + 1];
    if (idx > 0 && alpha > 0) {
      // the next tick's pose, for smooth motion on high-refresh screens
      const n = ((idx + 1) % g.len) * 3;
      const nx = g.data[n];
      const ny = g.data[n + 1];
      if (Math.abs(nx - x) + Math.abs(ny - y) < 12) {
        x += (nx - x) * alpha;
        y += (ny - y) * alpha;
      }
    }
    if (trails) {
      ctx.setTransform(dpr, 0, 0, dpr, base.ox * dpr, base.oy * dpr);
      for (let k = 1; k <= 3; k += 1) {
        const ti = idx - k * 5;
        if (ti < 0) break;
        ctx.fillStyle = `rgba(25, 240, 255, ${0.22 - k * 0.06})`;
        ctx.fillRect(g.data[ti * 3] - 1.5, g.data[ti * 3 + 1] - 1.5, 3, 3);
      }
    }
    ctx.globalAlpha = g.armed ? 1 : 0.35;
    if (ghostSprite) drawSprite(ctx, ghostSprite, x, y, g.data[o + 2], base);
    ctx.globalAlpha = 1;
  }

  // player
  const p = st.player;
  if (st.status !== 'over' || !opts.juice) {
    const x = p.px + (p.x - p.px) * alpha;
    const y = p.py + (p.y - p.py) * alpha;
    if (trails && st.recLen > 0) {
      ctx.setTransform(dpr, 0, 0, dpr, base.ox * dpr, base.oy * dpr);
      for (let k = 1; k <= 4; k += 1) {
        const ti = st.recLen - 1 - k * 3;
        if (ti < 0) break;
        ctx.fillStyle = `rgba(255, 46, 136, ${0.35 - k * 0.07})`;
        ctx.fillRect(st.rec[ti * 3] - 1.5, st.rec[ti * 3 + 1] - 1.5, 3, 3);
      }
    }
    const shielded = st.shield > 0 && !opts.reduce && Math.floor(st.shield / 6) % 2 === 0;
    ctx.globalAlpha = shielded ? 0.45 : 1;
    const sprite = opts.lite ? sprites.playerLite : sprites.player;
    if (sprite) drawSprite(ctx, sprite, x, y, p.a, base);
    ctx.globalAlpha = 1;
  }

  ctx.setTransform(dpr, 0, 0, dpr, base.ox * dpr, base.oy * dpr);
  // particles
  for (let i = 0; i < fx.particles.length; i += 1) {
    const pt = fx.particles[i];
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
  }
  // floating labels (+5, FLIP!)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < fx.texts.length; i += 1) {
    const t = fx.texts[i];
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life * 1.5));
    ctx.fillStyle = t.color;
    ctx.font = `900 ${t.size}px monospace`;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  if (label) {
    ctx.font = '900 15px monospace';
    ctx.fillStyle = '#facc15';
    ctx.fillText(label, W / 2, H / 2);
  }

  if (fx.flash > 0 && opts.juice && !opts.reduce) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(255, 46, 136, ${fx.flash * 0.22})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
}

function burst(fx, x, y, colors, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const sp = speed * (0.6 + (i % 3) * 0.3);
    fx.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, color: colors[i % colors.length] });
  }
}

export default function GhostLapGame({
  soundOn = true,
  onToggleSound,
  onRecordHighScore,
  onRunRestart,
  onOpenLeaderboard,
  onBackToFeed
}) {
  const [bestScore, setBestScore] = useState(() => readStoredBest());
  const [daily, setDaily] = useState(() => loadDailyRun(GHOSTLAP_GAME_ID));
  const [runNumber] = useState(() => dailyRunNumber());
  const [resuming, setResuming] = useState(false);
  const [restartArmed, setRestartArmed] = useState(false);
  const [shareMsg, setShareMsg] = useState('');
  const [hud, setHud] = useState({ status: 'title', mode: 'endless', laps: 0, score: 0, nearMisses: 0, cause: null });

  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const demoRef = useRef(null);
  const fxRef = useRef({ shake: 0, flash: 0, particles: [], texts: [] });
  const keysRef = useRef({ left: false, right: false });
  const pointersRef = useRef(new Map());
  const padRef = useRef({ left: false, right: false });
  const recordedRef = useRef(false);
  const deathAtRef = useRef(0);
  const resumingRef = useRef(false);
  const restartArmedRef = useRef(false);
  const restartArmTimerRef = useRef(0);
  const modeRef = useRef('endless');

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

  const releaseSteer = useCallback(() => {
    keysRef.current = { left: false, right: false };
    padRef.current = { left: false, right: false };
    pointersRef.current.clear();
  }, []);

  const syncHud = useCallback((st) => {
    const dying = st.status === 'over' && performance.now() - deathAtRef.current < DEATH_HOLD_MS;
    setHud({
      status: dying ? 'dying' : st.status,
      mode: st.mode,
      laps: st.laps,
      score: st.score,
      nearMisses: st.nearMisses,
      cause: st.death?.cause || null
    });
    if (st.mode === 'endless' && st.score > readStoredBest()) {
      writeStoredBest(st.score);
      setBestScore(st.score);
    }
  }, []);

  // Records the finished (or abandoned) run once: Daily attempt locally, Endless to the leaderboard.
  const finishRun = useCallback(
    (st) => {
      if (!st || recordedRef.current || st.status === 'title') return;
      recordedRef.current = true;
      if (st.mode === 'daily') {
        setDaily(recordDailyAttempt(GHOSTLAP_GAME_ID, st.score));
      } else if (st.score > 0) {
        onRecordHighScore?.(GHOSTLAP_GAME_ID, st.score);
      }
    },
    [onRecordHighScore]
  );

  const startRun = useCallback(
    (nextMode) => {
      disarmRestart();
      cancelResumeCountdown();
      releaseSteer();
      const prev = stateRef.current;
      if (prev && (prev.status === 'playing' || prev.status === 'paused')) finishRun(prev);
      if (nextMode === 'daily') {
        const info = loadDailyRun(GHOSTLAP_GAME_ID);
        setDaily(info);
        if (info.left <= 0) return;
        startDailyAttempt(GHOSTLAP_GAME_ID); // counts now: a reload mid-run can't refund it
      }
      onRunRestart?.(GHOSTLAP_GAME_ID);
      recordedRef.current = false;
      setShareMsg('');
      fxRef.current = { shake: 0, flash: 0, particles: [], texts: [] };
      const seed = nextMode === 'daily' ? dailySeed(GHOSTLAP_GAME_ID) : randomSeed();
      const reuse = prev && prev.seed === seed >>> 0 ? prev.track : undefined;
      stateRef.current = createGhostLapRun({ seed, mode: nextMode, track: reuse });
      demoRef.current = null;
      modeRef.current = nextMode;
      syncHud(stateRef.current);
      sfx.playCoinInsert?.();
    },
    [cancelResumeCountdown, disarmRestart, finishRun, onRunRestart, releaseSteer, syncHud]
  );

  const handleRestart = useCallback(() => {
    const st = stateRef.current;
    const midRun = Boolean(st && (st.status === 'playing' || st.status === 'paused'));
    if (!midRun || restartArmedRef.current) {
      startRun(st?.mode && st.status !== 'title' ? st.mode : modeRef.current);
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
  }, [startRun]);

  const togglePause = useCallback(() => {
    const st = stateRef.current;
    if (!st) return;
    disarmRestart();
    if (st.status === 'playing') {
      cancelResumeCountdown();
      releaseSteer();
      st.status = 'paused';
      syncHud(st);
    } else if (st.status === 'paused') {
      if (resumingRef.current) cancelResumeCountdown();
      else {
        resumingRef.current = true;
        setResuming(true);
      }
      sfx.playToggle?.();
    }
  }, [cancelResumeCountdown, disarmRestart, releaseSteer, syncHud]);

  const completeResume = useCallback(() => {
    resumingRef.current = false;
    setResuming(false);
    const st = stateRef.current;
    if (st && st.status === 'paused') {
      st.status = 'playing';
      syncHud(st);
    }
  }, [syncHud]);

  // Auto-pause on tab hide or window blur
  useEffect(() => {
    const pauseIfPlaying = () => {
      cancelResumeCountdown();
      releaseSteer();
      const st = stateRef.current;
      if (st && st.status === 'playing') {
        st.status = 'paused';
        syncHud(st);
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
  }, [cancelResumeCountdown, releaseSteer, syncHud]);

  // An abandoned Daily run still uses its attempt.
  useEffect(
    () => () => {
      const st = stateRef.current;
      if (st && (st.status === 'playing' || st.status === 'paused')) finishRun(st);
    },
    [finishRun]
  );

  // Keyboard: arrows / A-D steer (hold), Space/Enter start, P/Esc pause, R restart
  useEffect(() => {
    const steerKey = (key) => {
      const lower = key.length === 1 ? key.toLowerCase() : key;
      if (lower === 'ArrowLeft' || lower === 'a') return 'left';
      if (lower === 'ArrowRight' || lower === 'd') return 'right';
      return null;
    };
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const st = stateRef.current;
      if (!st) return;
      const key = e.key;
      const lower = key.length === 1 ? key.toLowerCase() : key;
      if (lower === 'p' || key === 'Escape') {
        if (st.status === 'playing' || st.status === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }
      if (lower === 'r' && st.status !== 'title') {
        e.preventDefault();
        handleRestart();
        return;
      }
      if (key === ' ' || key === 'Enter') {
        if ((st.status === 'title' || st.status === 'over') && tag !== 'BUTTON') {
          e.preventDefault();
          startRun(st.status === 'over' ? st.mode : modeRef.current);
        }
        return;
      }
      const side = steerKey(key);
      if (side && st.status === 'playing') {
        e.preventDefault();
        keysRef.current[side] = true;
      }
    };
    const onKeyUp = (e) => {
      const side = steerKey(e.key);
      if (side) keysRef.current[side] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleRestart, startRun, togglePause]);

  // Main loop: fixed-tick simulation, input, juice, draw
  useEffect(() => {
    if (!stateRef.current) {
      stateRef.current = createGhostLapRun({ seed: dailySeed(GHOSTLAP_GAME_ID), status: 'title' });
    }
    let rafId = 0;
    let lastTs = performance.now();
    let acc = 0;
    let demoAcc = 0;
    let hudClock = 0;
    let flagClock = 1;
    let juice = true;
    let reduce = false;
    let lite = false;
    let cache = { seed: -1, dpr: 0, lite: null, canvas: null };
    let sprites = null;

    const readSteer = () => {
      let s = 0;
      if (keysRef.current.left) s -= 1;
      if (keysRef.current.right) s += 1;
      if (padRef.current.left) s -= 1;
      if (padRef.current.right) s += 1;
      pointersRef.current.forEach((side) => {
        s += side;
      });
      if (typeof navigator !== 'undefined' && navigator.getGamepads) {
        try {
          const pad = navigator.getGamepads()?.[0];
          if (pad) {
            const ax = pad.axes?.[0] || 0;
            if (Math.abs(ax) > 0.2) s += ax;
            if (pad.buttons?.[14]?.pressed) s -= 1;
            if (pad.buttons?.[15]?.pressed) s += 1;
          }
        } catch {
          // ignore sandboxed gamepad access errors
        }
      }
      return Math.max(-1, Math.min(1, s));
    };

    const frame = (now) => {
      const dt = Math.min(0.1, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const st = stateRef.current;
      const canvas = canvasRef.current;
      flagClock += dt;
      if (flagClock >= 0.5) {
        // Calm mode, reduced motion and lite mode are re-read twice a second, not every frame.
        flagClock = 0;
        juice = !isJuiceDisabled();
        reduce = isReducedMotionActive();
        lite =
          typeof document !== 'undefined' &&
          Boolean(canvas?.closest?.('.tm-lite-perf') || document.documentElement.classList.contains('tm-lite-perf'));
      }
      const fx = fxRef.current;

      if (st) {
        let events = [];
        if (st.status === 'playing') {
          acc += dt;
          const steer = readSteer();
          let steps = 0;
          while (acc >= GHOSTLAP_TICK && steps < MAX_STEPS_PER_FRAME && st.status === 'playing') {
            const r = stepGhostLap(st, steer);
            if (r.events.length) events = events.concat(r.events);
            acc -= GHOSTLAP_TICK;
            steps += 1;
          }
          if (steps >= MAX_STEPS_PER_FRAME) acc = 0;
        } else {
          acc = 0;
        }

        for (const ev of events) {
          if (ev.type === 'lap') {
            sfx.playLevelUp?.();
            haptic('double');
            if (juice) {
              fx.flash = 1;
              fx.texts.push({ text: `LAP ${ev.laps} · FLIP!`, x: W / 2, y: H / 2 - 20, life: 1.2, vy: -18, color: '#ff2e88', size: 18 });
              fx.texts.push({ text: `+1 GHOST`, x: W / 2, y: H / 2 + 6, life: 1.2, vy: -18, color: '#19f0ff', size: 13 });
            }
          } else if (ev.type === 'near') {
            sfx.playPop?.();
            if (juice) fx.texts.push({ text: '+5 CLOSE!', x: ev.x, y: ev.y - 14, life: 0.9, vy: -30, color: '#19f0ff', size: 11 });
          } else if (ev.type === 'chip') {
            sfx.playPowerUpCollect?.();
            haptic('tap');
            if (juice) {
              burst(fx, ev.x, ev.y, ['#facc15', '#fef08a'], 10, 70);
              fx.texts.push({ text: '+20', x: ev.x, y: ev.y - 12, life: 0.9, vy: -30, color: '#facc15', size: 12 });
            }
          } else if (ev.type === 'scrape') {
            if (juice && !lite) burst(fx, ev.x, ev.y, ['#19f0ff', '#ffffff'], 4, 50);
          } else if (ev.type === 'death') {
            deathAtRef.current = performance.now();
            if (ev.cause === 'timeout') sfx.playSadTrombone?.();
            else sfx.playDamageGong?.();
            haptic('fail');
            if (juice) {
              fx.shake = 1;
              burst(fx, st.player.x, st.player.y, ['#ff2e88', '#19f0ff', '#ffffff'], lite ? 12 : 24, 110);
            }
            finishRun(st);
          }
        }

        // title attract demo: an autopilot lap with its own ghosts
        let view = st;
        if (st.status === 'title' && !reduce) {
          if (!demoRef.current || demoRef.current.status !== 'playing' || demoRef.current.laps >= 4) {
            demoRef.current = createGhostLapRun({ seed: st.seed, mode: 'demo', track: st.track });
          }
          const demo = demoRef.current;
          demoAcc += dt;
          while (demoAcc >= GHOSTLAP_TICK && demo.status === 'playing') {
            stepGhostLap(demo, autoPilot(demo, demo.laps % 2 === 0 ? 10 : -10));
            demoAcc -= GHOSTLAP_TICK;
          }
          demoAcc = Math.min(demoAcc, GHOSTLAP_TICK);
          view = demo;
        }

        fx.shake = Math.max(0, fx.shake - dt * 2.5);
        fx.flash = Math.max(0, fx.flash - dt * 3);
        if (fx.particles.length) {
          for (const pt of fx.particles) {
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.life -= dt * 1.6;
          }
          fx.particles = fx.particles.filter((pt) => pt.life > 0);
        }
        if (fx.texts.length) {
          for (const t of fx.texts) {
            t.y += t.vy * dt;
            t.life -= dt;
          }
          fx.texts = fx.texts.filter((t) => t.life > 0);
        }

        const ctx = canvas?.getContext?.('2d');
        if (canvas && ctx) {
          const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
          const w = Math.round(W * dpr);
          const h = Math.round(H * dpr);
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          if (cache.seed !== st.seed || cache.dpr !== dpr || cache.lite !== lite) {
            cache = { seed: st.seed, dpr, lite, canvas: renderTrack(st.track, dpr, lite) };
          }
          if (!sprites) {
            sprites = {
              player: makeCarSprite('player', true),
              playerLite: makeCarSprite('player', false),
              ghost: makeCarSprite('ghost', true),
              ghostLite: makeCarSprite('ghost', false)
            };
          }
          const alpha = view.status === 'playing' ? Math.min(1, (view === st ? acc : demoAcc) / GHOSTLAP_TICK) : 0;
          const label = st.status === 'playing' && st.wrongWay ? 'WRONG WAY ↻' : '';
          drawFrame(ctx, { st: view, track: cache.canvas, sprites, fx, opts: { juice, reduce, lite }, alpha, dpr, label });
        }

        hudClock += dt;
        if (events.length > 0 || hudClock >= 0.1) {
          hudClock = 0;
          if (st.status !== 'title') syncHud(st);
        }
      }
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [finishRun, syncHud]);

  // Touch: hold the left or right half of the track to steer (multi-touch safe)
  const sideOf = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return e.clientX < rect.left + rect.width / 2 ? -1 : 1;
  };
  const onPointerDown = (e) => {
    const st = stateRef.current;
    if (!st || st.status !== 'playing') return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // capture is optional
    }
    pointersRef.current.set(e.pointerId, sideOf(e));
  };
  const onPointerMove = (e) => {
    if (pointersRef.current.has(e.pointerId)) pointersRef.current.set(e.pointerId, sideOf(e));
  };
  const onPointerEnd = (e) => {
    pointersRef.current.delete(e.pointerId);
  };

  const padHandlers = (side) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      padRef.current[side] = true;
    },
    onPointerUp: () => {
      padRef.current[side] = false;
    },
    onPointerLeave: () => {
      padRef.current[side] = false;
    },
    onPointerCancel: () => {
      padRef.current[side] = false;
    },
    onContextMenu: (e) => e.preventDefault()
  });

  const handleShare = async () => {
    const text = buildGhostLapShareText({ mode: hud.mode, runNumber, laps: hud.laps, score: hud.score });
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share(nativeSharePayload({ title: 'Ghost Lap', text, url: GHOSTLAP_SHARE_PATH }));
        return;
      }
      await navigator.clipboard.writeText(ensureShareUrlInText(text, GHOSTLAP_SHARE_PATH));
      setShareMsg('Copied! Paste it anywhere.');
    } catch (err) {
      if (err?.name !== 'AbortError') setShareMsg('Could not share. Try again.');
    }
  };

  const playing = hud.status === 'playing' || hud.status === 'paused';
  const dailyOut = daily.left <= 0;

  const startButtons = (
    <div className="tm-ghostlap-actions">
      <button
        type="button"
        className="tm-btn tm-btn-primary tm-ghostlap-start"
        data-testid="ghostlap-start-endless-btn"
        onClick={() => startRun('endless')}
      >
        ▶ ENDLESS
      </button>
      <button
        type="button"
        className="tm-btn"
        data-testid="ghostlap-start-daily-btn"
        disabled={dailyOut}
        onClick={() => startRun('daily')}
      >
        {dailyOut ? `📅 DAILY #${runNumber} DONE` : `📅 DAILY #${runNumber} · ${daily.left} LEFT`}
      </button>
    </div>
  );

  return (
    <GameShell
      title="👻 GHOST LAP"
      eyebrow="Neon Loop Racer · Free Cabinet"
      titleBadge="FREE"
      showWallet={false}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      onBack={onBackToFeed}
      sharePath={GHOSTLAP_SHARE_PATH}
      extraBadges={
        onOpenLeaderboard ? (
          <button
            type="button"
            className="tm-shell-badge tm-shell-badge-free tm-ghostlap-lb-badge"
            onClick={onOpenLeaderboard}
            title="Open Ghost Lap leaderboard"
            data-testid="ghostlap-leaderboard-btn"
          >
            🏆 Leaderboard
          </button>
        ) : null
      }
      howToPlay={[
        'Race your wedge hover-racer round the neon loop. Every time you cross the checkered gate you bank a lap, flip round and drive the next lap the other way.',
        'Each lap you finish comes back as a cyan ghost that replays exactly what you drove. Touch a solid ghost and the run is over. Faded ghosts are harmless until they pull away from you, and you phase through everything for a moment after each flip.',
        'Laps score 100. Brushing past a ghost scores 5, and the gold chip on each lap scores 20. You get a little faster every lap.',
        'Hold the left or right side of the track (or the arrow pads) to steer. Steering is from the driver’s seat. Keyboard: arrows or A / D. Gamepads work too.',
        'Endless builds a fresh track every run. Daily Run is the same track for everyone today: 3 attempts, best one counts.'
      ]}
    >
      <div className="tm-ghostlap-wrap" data-testid="ghost-lap-cabinet">
        <div className="tm-ghostlap-hud">
          <span>
            LAP <strong>{hud.status === 'title' ? 0 : hud.laps + (hud.status === 'over' ? 0 : 1)}</strong>
          </span>
          <span>
            👻 <strong>{hud.laps}</strong>
          </span>
          <span>
            SCORE <strong>{hud.score.toLocaleString()}</strong>
          </span>
          <span>
            {hud.mode === 'daily' ? 'TODAY' : 'BEST'}{' '}
            <strong>{(hud.mode === 'daily' ? daily.best : Math.max(bestScore, hud.mode === 'endless' ? hud.score : 0)).toLocaleString()}</strong>
          </span>
          {playing && (
            <span className="tm-ghostlap-hud-btns">
              <button
                type="button"
                className="tm-btn tm-ghostlap-mini-btn"
                onClick={togglePause}
                aria-label={hud.status === 'paused' ? 'Resume' : 'Pause'}
                data-testid="ghostlap-pause-btn"
              >
                {hud.status === 'paused' && !resuming ? (
                  '▶'
                ) : (
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
                    <rect x="2" y="1" width="3.5" height="12" rx="1" fill="currentColor" />
                    <rect x="8.5" y="1" width="3.5" height="12" rx="1" fill="currentColor" />
                  </svg>
                )}
              </button>
              <button
                type="button"
                className="tm-btn tm-ghostlap-mini-btn"
                onClick={handleRestart}
                aria-label={restartArmed ? 'Confirm restart' : 'Restart run'}
                data-restart-armed={restartArmed ? 'true' : 'false'}
                data-testid="ghostlap-restart-btn"
              >
                {restartArmed ? 'Sure?' : '↺'}
              </button>
            </span>
          )}
        </div>

        <div className="tm-ghostlap-stage">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            className="tm-ghostlap-canvas"
            data-testid="ghost-lap-canvas"
            aria-label="Ghost Lap track. Hold the left or right half to steer."
            role="img"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onLostPointerCapture={onPointerEnd}
            onContextMenu={(e) => e.preventDefault()}
          />

          {hud.status === 'title' && (
            <div className="tm-ghostlap-overlay is-title" data-testid="ghostlap-title-overlay">
              <h3>GHOST LAP</h3>
              <p>
                Every lap you drive comes back as a <strong className="is-ghost">ghost</strong>.
                <br />
                Don&apos;t touch any of them. How many of you can you survive?
              </p>
              {startButtons}
              {dailyOut && (
                <p className="tm-ghostlap-note" data-testid="ghostlap-daily-done">
                  Daily #{runNumber} done. Best today: <strong>{daily.best}</strong>. New track at 00:00 UTC.
                </p>
              )}
            </div>
          )}

          <ResumeCountdown active={resuming} onComplete={completeResume} />

          {hud.status === 'paused' && !resuming && (
            <div className="tm-ghostlap-overlay" data-testid="ghostlap-pause-overlay">
              <h3>PAUSED</h3>
              <p>Your ghosts are waiting. Ready?</p>
              <div className="tm-ghostlap-actions">
                <button type="button" className="tm-btn tm-btn-primary" onClick={togglePause}>
                  ▶ RESUME
                </button>
                <button type="button" className="tm-btn" onClick={handleRestart}>
                  {restartArmed ? '↺ CONFIRM RESTART' : '↺ RESTART'}
                </button>
              </div>
            </div>
          )}

          {hud.status === 'over' && (
            <div className="tm-ghostlap-overlay" data-testid="ghostlap-gameover-overlay">
              <h3>{DEATH_LABEL[hud.cause] || 'GAME OVER'}</h3>
              <p>
                {DEATH_COPY[hud.cause] || ''}
                <br />
                You survived <strong>{hud.laps}</strong> of you · <strong>{hud.score.toLocaleString()}</strong> pts
                {hud.mode === 'daily' && (
                  <>
                    <br />
                    Daily #{runNumber}: best <strong>{daily.best}</strong> · {daily.left} attempt
                    {daily.left === 1 ? '' : 's'} left
                  </>
                )}
              </p>
              {startButtons}
              <div className="tm-ghostlap-actions">
                <button type="button" className="tm-btn" data-testid="ghostlap-share-btn" onClick={handleShare}>
                  📤 SHARE
                </button>
                {onOpenLeaderboard && hud.mode === 'endless' && (
                  <button type="button" className="tm-btn" onClick={onOpenLeaderboard}>
                    🏆 SCORES
                  </button>
                )}
              </div>
              {shareMsg && (
                <p className="tm-ghostlap-note" role="status">
                  {shareMsg}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="tm-ghostlap-pad" role="group" aria-label="Steering">
          <button
            type="button"
            className="tm-ghostlap-pad-btn"
            aria-label="Steer left"
            data-testid="ghostlap-pad-left"
            {...padHandlers('left')}
          >
            ↺ LEFT
          </button>
          <button
            type="button"
            className="tm-ghostlap-pad-btn"
            aria-label="Steer right"
            data-testid="ghostlap-pad-right"
            {...padHandlers('right')}
          >
            RIGHT ↻
          </button>
        </div>

        <p className="tm-ghostlap-controls-note">
          Hold left / right half · Arrows / A-D · Gamepad
          {hud.mode === 'daily' ? ' · Best of 3 counts' : ''}
        </p>
      </div>
    </GameShell>
  );
}
