import { useCallback, useEffect, useRef, useState } from 'react';
import GameShell from './GameShell';
import ResumeCountdown, { isReducedMotionActive } from './ui/ResumeCountdown';
import { sfx } from '../utils/soundEngine';
import { isJuiceDisabled, haptic } from '../utils/juice';
import { dailySeed, randomSeed, dailyRunNumber, loadDailyRun, recordDailyAttempt, startDailyAttempt } from '../utils/dailySeed';
import { ensureShareUrlInText, nativeSharePayload } from '../utils/shareText';
import {
  CROSSING_GAME_ID,
  CROSSING_SHARE_PATH,
  CROSSING_BEST_SCORE_KEY,
  CROSSING_COLS,
  CROSSING_VIEW_ROWS,
  CROSSING_CELL,
  CROSSING_WIDTH,
  CROSSING_HEIGHT,
  CHECKPOINT_EVERY,
  createCrossingRun,
  getLane,
  obstaclesAt,
  queueHop,
  stepCrossing,
  buildCrossingShareText
} from '../utils/memeCrossingEngine';
import './MemeCrossingGame.css';

const CELL = CROSSING_CELL;
const CAM_BEHIND = 3; // rows visible below the hopper
const CAR_COLORS = ['#ff2e88', '#19f0ff', '#facc15', '#a855f7', '#fb923c'];
const DEATH_HOLD_MS = 650;
const DEATH_LABEL = { hit: 'BONKED', drown: 'SPLASHED', wipe: 'WIPED' };
const DEATH_COPY = {
  hit: 'Traffic does not brake for robots.',
  drown: 'Hopbot is not waterproof.',
  wipe: 'The scroll wipe caught up. Keep hopping!'
};

function readStoredBest() {
  try {
    return Math.max(0, Number(localStorage.getItem(CROSSING_BEST_SCORE_KEY) || 0));
  } catch {
    return 0;
  }
}

function writeStoredBest(score) {
  try {
    localStorage.setItem(CROSSING_BEST_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // ignore storage quota errors
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawVehicle(ctx, lane, ob, sy, colorIdx) {
  const x = ob.x * CELL;
  const w = ob.w * CELL;
  const color = CAR_COLORS[colorIdx % CAR_COLORS.length];
  const inset = ob.kind === 'bike' ? 11 : 6;
  // underglow (cheap: a translucent slab instead of shadowBlur)
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.22;
  ctx.fillRect(x + 2, sy + inset - 3, w - 4, CELL - inset * 2 + 6);
  ctx.globalAlpha = 1;
  // chrome body
  const body = ctx.createLinearGradient(0, sy + inset, 0, sy + CELL - inset);
  body.addColorStop(0, '#e2e8f0');
  body.addColorStop(0.5, '#64748b');
  body.addColorStop(1, '#1e293b');
  ctx.fillStyle = body;
  roundRect(ctx, x + 4, sy + inset, w - 8, CELL - inset * 2, 6);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  // windshield + lights, facing travel direction
  const front = lane.dir > 0 ? x + w - 8 : x + 8;
  ctx.fillStyle = 'rgba(25, 240, 255, 0.75)';
  const wsX = lane.dir > 0 ? front - 10 : front + 2;
  if (ob.kind !== 'bike') ctx.fillRect(wsX, sy + inset + 4, 8, CELL - inset * 2 - 8);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(front - 1, sy + inset + 2, 2, 4);
  ctx.fillRect(front - 1, sy + CELL - inset - 6, 2, 4);
}

function drawPlatform(ctx, ob, sy) {
  const x = ob.x * CELL;
  const w = ob.w * CELL;
  if (ob.kind === 'pad') {
    // hex hover-pad
    const cx = x + w / 2;
    const cy = sy + CELL / 2;
    ctx.fillStyle = 'rgba(57, 255, 136, 0.16)';
    ctx.strokeStyle = '#39ff88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i;
      const hx = cx + Math.cos(a) * 15;
      const hy = cy + Math.sin(a) * 13;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#39ff88';
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
    return;
  }
  // floating data-slab
  ctx.fillStyle = '#2a1145';
  roundRect(ctx, x + 3, sy + 7, w - 6, CELL - 14, 8);
  ctx.fill();
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < ob.w * 2; i += 1) {
    const lx = x + i * (CELL / 2) + 0.5;
    ctx.moveTo(lx, sy + 11);
    ctx.lineTo(lx, sy + CELL - 11);
  }
  ctx.stroke();
}

function drawHopbot(ctx, st, cam, opts) {
  const p = st.player;
  const px = p.x * CELL + CELL / 2;
  const baseY = CROSSING_HEIGHT - (p.y - cam + 1) * CELL + CELL / 2;
  const t = Math.min(1, p.hopT);
  const lift = opts.reduce ? 0 : Math.sin(t * Math.PI) * 8;
  const squash = opts.reduce ? 1 : 1 + Math.sin(t * Math.PI) * 0.12;
  const cy = baseY - lift;
  ctx.save();
  ctx.translate(px, cy);
  // shadow on the ground
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 14 + lift, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(1 / squash, squash);
  if (!opts.lite) {
    ctx.shadowColor = '#39ff88';
    ctx.shadowBlur = 12;
  }
  // legs
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(-12, 6, 7, 7);
  ctx.fillRect(5, 6, 7, 7);
  // body: a squat chrome-green dome
  const body = ctx.createLinearGradient(0, -14, 0, 10);
  body.addColorStop(0, '#bbf7d0');
  body.addColorStop(0.55, '#39ff88');
  body.addColorStop(1, '#15803d');
  ctx.fillStyle = body;
  roundRect(ctx, -13, -12, 26, 22, 9);
  ctx.fill();
  ctx.shadowBlur = 0;
  // visor
  ctx.fillStyle = '#0b1024';
  roundRect(ctx, -10, -8, 20, 9, 4);
  ctx.fill();
  const look = p.facing === 'LEFT' ? -2 : p.facing === 'RIGHT' ? 2 : 0;
  ctx.fillStyle = '#ff2e88';
  ctx.fillRect(-7 + look, -6, 5, 5);
  ctx.fillRect(2 + look, -6, 5, 5);
  // antenna
  ctx.strokeStyle = '#bbf7d0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(0, -18);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-2, -21, 4, 4);
  ctx.restore();
}

function drawFrame(ctx, st, cam, fx, opts) {
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, CROSSING_WIDTH, CROSSING_HEIGHT);

  ctx.save();
  if (fx.shake > 0 && opts.juice) {
    const mag = fx.shake * 8;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  const firstRow = Math.floor(cam) - 1;
  const lastRow = Math.ceil(cam + CROSSING_VIEW_ROWS);
  const t = st.time;

  for (let row = firstRow; row <= lastRow; row += 1) {
    if (row < 0) {
      const sy = CROSSING_HEIGHT - (row - cam + 1) * CELL;
      ctx.fillStyle = '#0a0716';
      ctx.fillRect(0, sy, CROSSING_WIDTH, CELL);
      continue;
    }
    const lane = getLane(st, row);
    const sy = CROSSING_HEIGHT - (row - cam + 1) * CELL;
    if (lane.type === 'safe') {
      ctx.fillStyle = '#140b26';
      ctx.fillRect(0, sy, CROSSING_WIDTH, CELL);
      ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
      for (let c = 0; c < CROSSING_COLS; c += 1) ctx.fillRect(c * CELL + 18, sy + 18, 3, 3);
    } else if (lane.type === 'checkpoint') {
      ctx.fillStyle = '#1a0b2e';
      ctx.fillRect(0, sy, CROSSING_WIDTH, CELL);
      for (let c = 0; c < CROSSING_COLS * 2; c += 1) {
        ctx.fillStyle = c % 2 === 0 ? 'rgba(255, 46, 136, 0.35)' : 'rgba(25, 240, 255, 0.3)';
        ctx.fillRect(c * (CELL / 2), sy, CELL / 2, 4);
        ctx.fillRect(c * (CELL / 2), sy + CELL - 4, CELL / 2, 4);
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`CHECKPOINT ${row / CHECKPOINT_EVERY}`, CROSSING_WIDTH / 2, sy + CELL / 2);
    } else if (lane.type === 'road') {
      ctx.fillStyle = '#0b0d18';
      ctx.fillRect(0, sy, CROSSING_WIDTH, CELL);
      const above = getLane(st, row + 1);
      if (above.type === 'road') {
        ctx.fillStyle = 'rgba(255, 46, 136, 0.55)';
        for (let c = 0; c < CROSSING_COLS; c += 1) ctx.fillRect(c * CELL + 8, sy - 1, 22, 2);
      } else {
        ctx.fillStyle = 'rgba(25, 240, 255, 0.55)';
        ctx.fillRect(0, sy, CROSSING_WIDTH, 2);
      }
      const obs = obstaclesAt(lane, t);
      for (let i = 0; i < obs.length; i += 1) drawVehicle(ctx, lane, obs[i], sy, row + i);
    } else if (lane.type === 'river') {
      ctx.fillStyle = '#061a33';
      ctx.fillRect(0, sy, CROSSING_WIDTH, CELL);
      // synthwave grid reflection
      ctx.strokeStyle = 'rgba(25, 240, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const drift = opts.reduce ? 0 : ((t * lane.speed * lane.dir * CELL) % CELL + CELL) % CELL;
      for (let c = -1; c <= CROSSING_COLS; c += 1) {
        const lx = c * CELL + drift + 0.5;
        ctx.moveTo(lx, sy);
        ctx.lineTo(lx, sy + CELL);
      }
      ctx.moveTo(0, sy + CELL / 2 + 0.5);
      ctx.lineTo(CROSSING_WIDTH, sy + CELL / 2 + 0.5);
      ctx.stroke();
      const obs = obstaclesAt(lane, t);
      for (let i = 0; i < obs.length; i += 1) drawPlatform(ctx, obs[i], sy);
    }
  }

  if (st.status !== 'title') {
    if (st.death?.cause !== 'drown') drawHopbot(ctx, st, cam, opts);
  }

  // scroll wipe: a static-noise band rising from below
  const wipeSy = CROSSING_HEIGHT - (st.wipeY - cam + 1) * CELL + CELL;
  if (wipeSy < CROSSING_HEIGHT + 2 && st.status !== 'title') {
    const top = Math.max(0, wipeSy - 18);
    const g = ctx.createLinearGradient(0, top, 0, wipeSy + 30);
    g.addColorStop(0, 'rgba(255, 46, 136, 0)');
    g.addColorStop(0.4, 'rgba(255, 46, 136, 0.45)');
    g.addColorStop(1, 'rgba(10, 2, 18, 0.95)');
    ctx.fillStyle = g;
    ctx.fillRect(0, top, CROSSING_WIDTH, CROSSING_HEIGHT - top);
    ctx.fillStyle = '#ff2e88';
    ctx.fillRect(0, wipeSy, CROSSING_WIDTH, 2);
  }

  // particles
  for (let i = 0; i < fx.particles.length; i += 1) {
    const pt = fx.particles[i];
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (fx.flash > 0 && opts.juice) {
    ctx.fillStyle = `rgba(255, 255, 255, ${fx.flash * 0.35})`;
    ctx.fillRect(0, 0, CROSSING_WIDTH, CROSSING_HEIGHT);
  }
}

export default function MemeCrossingGame({
  soundOn = true,
  onToggleSound,
  onRecordHighScore,
  onRunRestart,
  onOpenLeaderboard,
  onBackToFeed
}) {
  const [bestScore, setBestScore] = useState(() => readStoredBest());
  const [mode, setMode] = useState('endless');
  const [daily, setDaily] = useState(() => loadDailyRun(CROSSING_GAME_ID));
  const [runNumber] = useState(() => dailyRunNumber());
  const [resuming, setResuming] = useState(false);
  const [restartArmed, setRestartArmed] = useState(false);
  const [shareMsg, setShareMsg] = useState('');
  const [hud, setHud] = useState({
    status: 'title',
    mode: 'endless',
    lanes: 0,
    score: 0,
    checkpoints: 0,
    cause: null
  });

  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const camRef = useRef(-CAM_BEHIND);
  const fxRef = useRef({ shake: 0, flash: 0, particles: [] });
  const swipeRef = useRef(null);
  const lastGpDirRef = useRef(null);
  const recordedRef = useRef(false);
  const deathAtRef = useRef(0);
  const resumingRef = useRef(false);
  const restartArmedRef = useRef(false);
  const restartArmTimerRef = useRef(0);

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

  const syncHud = useCallback((st) => {
    // Hold the game-over card back briefly so the crash / splash reads first.
    const dying = st.status === 'over' && performance.now() - deathAtRef.current < DEATH_HOLD_MS;
    setHud({
      status: dying ? 'dying' : st.status,
      mode: st.mode,
      lanes: st.maxRow,
      score: st.score,
      checkpoints: st.checkpoints,
      cause: st.death?.cause || null
    });
    if (st.score > readStoredBest()) {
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
        setDaily(recordDailyAttempt(CROSSING_GAME_ID, st.score));
      } else if (st.score > 0) {
        onRecordHighScore?.(CROSSING_GAME_ID, st.score);
      }
    },
    [onRecordHighScore]
  );

  const startRun = useCallback(
    (nextMode) => {
      disarmRestart();
      cancelResumeCountdown();
      const prev = stateRef.current;
      if (prev && (prev.status === 'playing' || prev.status === 'paused')) finishRun(prev);
      if (nextMode === 'daily') {
        const info = loadDailyRun(CROSSING_GAME_ID);
        setDaily(info);
        if (info.left <= 0) {
          setMode('daily');
          stateRef.current = createCrossingRun({ seed: dailySeed(CROSSING_GAME_ID), mode: 'daily', status: 'title' });
          camRef.current = -CAM_BEHIND;
          syncHud(stateRef.current);
          return;
        }
        startDailyAttempt(CROSSING_GAME_ID); // counts now: a reload mid-run can't refund it
      }
      onRunRestart?.(CROSSING_GAME_ID);
      recordedRef.current = false;
      setShareMsg('');
      fxRef.current = { shake: 0, flash: 0, particles: [] };
      const seed = nextMode === 'daily' ? dailySeed(CROSSING_GAME_ID) : randomSeed();
      stateRef.current = createCrossingRun({ seed, mode: nextMode, bestScore: readStoredBest() });
      camRef.current = -CAM_BEHIND;
      setMode(nextMode);
      syncHud(stateRef.current);
      sfx.playCoinInsert?.();
    },
    [cancelResumeCountdown, disarmRestart, finishRun, onRunRestart, syncHud]
  );

  const handleRestart = useCallback(() => {
    const st = stateRef.current;
    const midRun = Boolean(st && (st.status === 'playing' || st.status === 'paused'));
    if (!midRun || restartArmedRef.current) {
      startRun(st?.mode || mode);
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
  }, [mode, startRun]);

  const selectMode = useCallback(
    (nextMode) => {
      const st = stateRef.current;
      if (st && (st.status === 'playing' || st.status === 'paused')) return;
      setMode(nextMode);
      setDaily(loadDailyRun(CROSSING_GAME_ID));
      sfx.playToggle?.();
    },
    []
  );

  const togglePause = useCallback(() => {
    const st = stateRef.current;
    if (!st) return;
    disarmRestart();
    if (st.status === 'playing') {
      cancelResumeCountdown();
      st.status = 'paused';
      syncHud(st);
    } else if (st.status === 'paused') {
      if (resumingRef.current) {
        cancelResumeCountdown();
      } else {
        resumingRef.current = true;
        setResuming(true);
      }
      sfx.playToggle?.();
    }
  }, [cancelResumeCountdown, disarmRestart, syncHud]);

  const completeResume = useCallback(() => {
    resumingRef.current = false;
    setResuming(false);
    const st = stateRef.current;
    if (st && st.status === 'paused') {
      st.status = 'playing';
      syncHud(st);
    }
  }, [syncHud]);

  const hop = useCallback((dir) => {
    const st = stateRef.current;
    if (!st || st.status !== 'playing') return;
    queueHop(st, dir);
  }, []);

  // Auto-pause on tab hide or window blur
  useEffect(() => {
    const pauseIfPlaying = () => {
      cancelResumeCountdown();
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
  }, [cancelResumeCountdown, syncHud]);

  // An abandoned Daily run still uses its attempt.
  useEffect(
    () => () => {
      const st = stateRef.current;
      if (st && (st.status === 'playing' || st.status === 'paused')) finishRun(st);
    },
    [finishRun]
  );

  // Keyboard: arrows / WASD hop, Space/Enter start or hop, P/Esc pause, R restart
  useEffect(() => {
    const keyDirs = {
      ArrowUp: 'UP',
      ArrowDown: 'DOWN',
      ArrowLeft: 'LEFT',
      ArrowRight: 'RIGHT',
      w: 'UP',
      s: 'DOWN',
      a: 'LEFT',
      d: 'RIGHT'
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
        if (st.status === 'title' || st.status === 'over') {
          if (tag === 'BUTTON') return; // let the focused button handle it
          e.preventDefault();
          startRun(mode);
          return;
        }
        if (st.status === 'playing' && key === ' ') {
          e.preventDefault();
          hop('UP');
        }
        return;
      }
      const dir = keyDirs[lower];
      if (dir && st.status === 'playing') {
        e.preventDefault();
        if (!e.repeat) hop(dir);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRestart, hop, mode, startRun, togglePause]);

  // Main loop: simulation, gamepad, camera, juice, draw
  useEffect(() => {
    if (!stateRef.current) {
      stateRef.current = createCrossingRun({ seed: dailySeed(CROSSING_GAME_ID), status: 'title' });
    }
    let rafId = 0;
    let lastTs = performance.now();
    let hudClock = 0;
    let flagClock = 1;
    let juice = true;
    let reduce = false;

    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const st = stateRef.current;
      flagClock += dt;
      if (flagClock >= 0.5) {
        // Calm mode, reduced motion and lite mode are re-read twice a second, not every frame.
        flagClock = 0;
        juice = !isJuiceDisabled();
        reduce = isReducedMotionActive();
      }

      if (st && st.status === 'playing' && typeof navigator !== 'undefined' && navigator.getGamepads) {
        try {
          const pad = navigator.getGamepads()?.[0];
          if (pad) {
            const ax = pad.axes?.[0] || 0;
            const ay = pad.axes?.[1] || 0;
            let dir = null;
            if (pad.buttons?.[12]?.pressed || pad.buttons?.[0]?.pressed || ay < -0.55) dir = 'UP';
            else if (pad.buttons?.[13]?.pressed || ay > 0.55) dir = 'DOWN';
            else if (pad.buttons?.[14]?.pressed || ax < -0.55) dir = 'LEFT';
            else if (pad.buttons?.[15]?.pressed || ax > 0.55) dir = 'RIGHT';
            if (dir && dir !== lastGpDirRef.current) queueHop(st, dir);
            lastGpDirRef.current = dir;
          }
        } catch {
          // ignore sandboxed gamepad access errors
        }
      }

      if (st) {
        const { events } = stepCrossing(st, dt);
        const fx = fxRef.current;
        for (const ev of events) {
          if (ev.type === 'hop') sfx.playClick?.();
          else if (ev.type === 'checkpoint') {
            sfx.playLevelUp?.();
            haptic('double');
            if (juice) fx.flash = 1;
          } else if (ev.type === 'death') {
            deathAtRef.current = performance.now();
            if (ev.cause === 'drown') sfx.playBubblePop?.();
            else if (ev.cause === 'wipe') sfx.playSlideWhistle?.(false);
            else sfx.playDamageGong?.();
            haptic('fail');
            if (juice) {
              fx.shake = ev.cause === 'hit' ? 1 : 0.5;
              const cx = st.player.x * CELL + CELL / 2;
              const cy = CROSSING_HEIGHT - (st.player.y - camRef.current + 1) * CELL + CELL / 2;
              const color = ev.cause === 'drown' ? '#19f0ff' : ev.cause === 'wipe' ? '#ff2e88' : '#39ff88';
              for (let i = 0; i < 16; i += 1) {
                const a = (i / 16) * Math.PI * 2;
                const sp = 60 + (i % 4) * 30;
                fx.particles.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, color });
              }
            }
            finishRun(st);
          }
        }

        // camera follows the hopper, never below the start
        const target = Math.max(-CAM_BEHIND + 1, st.player.y - CAM_BEHIND);
        camRef.current =
          reduce || st.status === 'title'
            ? target
            : camRef.current + (target - camRef.current) * Math.min(1, dt * 10);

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

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext?.('2d');
        if (canvas && ctx) {
          const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
          const w = Math.round(CROSSING_WIDTH * dpr);
          const h = Math.round(CROSSING_HEIGHT * dpr);
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const lite =
            typeof document !== 'undefined' &&
            Boolean(
              canvas.closest?.('.tm-lite-perf') || document.documentElement.classList.contains('tm-lite-perf')
            );
          drawFrame(ctx, st, camRef.current, fx, { juice, reduce, lite });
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

  // Tap = hop forward, swipe = hop that way
  const onPointerDown = (e) => {
    swipeRef.current = { x: e.clientX, y: e.clientY, used: false };
  };
  const onPointerMove = (e) => {
    const s = swipeRef.current;
    if (!s || s.used) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.hypot(dx, dy) < 24) return;
    s.used = true;
    hop(Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : dy > 0 ? 'DOWN' : 'UP');
  };
  const onPointerUp = () => {
    const s = swipeRef.current;
    swipeRef.current = null;
    if (s && !s.used) hop('UP');
  };
  const onPointerCancel = () => {
    swipeRef.current = null;
  };

  const handleShare = async () => {
    const text = buildCrossingShareText({
      mode: hud.mode,
      runNumber,
      lanes: hud.lanes,
      checkpoints: hud.checkpoints,
      cause: hud.cause || 'hit',
      score: hud.score
    });
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share(nativeSharePayload({ title: 'Meme Crossing', text, url: CROSSING_SHARE_PATH }));
        return;
      }
      await navigator.clipboard.writeText(ensureShareUrlInText(text, CROSSING_SHARE_PATH));
      setShareMsg('Copied! Paste it anywhere.');
    } catch (err) {
      if (err?.name !== 'AbortError') setShareMsg('Could not share. Try again.');
    }
  };

  const playing = hud.status === 'playing' || hud.status === 'paused';
  const dailyOut = mode === 'daily' && daily.left <= 0;

  return (
    <GameShell
      title="🤖 MEME CROSSING"
      eyebrow="Neon Lane Hopper · Free Cabinet"
      titleBadge="FREE"
      showWallet={false}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      onBack={onBackToFeed}
      sharePath={CROSSING_SHARE_PATH}
      extraBadges={
        onOpenLeaderboard ? (
          <button
            type="button"
            className="tm-shell-badge tm-shell-badge-free tm-crossing-lb-badge"
            onClick={onOpenLeaderboard}
            title="Open Meme Crossing leaderboard"
            data-testid="crossing-leaderboard-btn"
          >
            🏆 Leaderboard
          </button>
        ) : null
      }
      howToPlay={[
        'Hop Hopbot up through neon traffic and across the glowing river. Every lane you clear scores 10, every 10th lane is a checkpoint worth 50 more.',
        'Tap the course to hop forward, swipe to hop any way. Keyboard: arrows or WASD. Gamepads work too.',
        'Ride the floating slabs and pads across the river; missing one is a splash. Do not dawdle: the scroll wipe climbs up behind you.',
        'Endless gives you a fresh course every run. Daily Run is the same course for everyone today: 3 attempts, best one counts.'
      ]}
    >
      <div className="tm-crossing-wrap" data-testid="meme-crossing-cabinet">
        <div className="tm-crossing-mode-bar" role="group" aria-label="Meme Crossing mode">
          <button
            type="button"
            className={`tm-crossing-mode-btn ${mode === 'endless' ? 'active' : ''}`}
            aria-pressed={mode === 'endless'}
            disabled={playing}
            data-testid="crossing-mode-endless"
            onClick={() => selectMode('endless')}
          >
            ♾️ ENDLESS
          </button>
          <button
            type="button"
            className={`tm-crossing-mode-btn ${mode === 'daily' ? 'active' : ''}`}
            aria-pressed={mode === 'daily'}
            disabled={playing}
            data-testid="crossing-mode-daily"
            onClick={() => selectMode('daily')}
          >
            📅 DAILY #{runNumber} · {daily.left} LEFT
          </button>
        </div>

        <div className="tm-crossing-hud">
          <span>
            LANES <strong>{hud.lanes}</strong>
          </span>
          <span>
            SCORE <strong>{hud.score.toLocaleString()}</strong>
          </span>
          <span>
            {mode === 'daily' ? 'TODAY' : 'BEST'}{' '}
            <strong>{(mode === 'daily' ? daily.best : Math.max(bestScore, hud.score)).toLocaleString()}</strong>
          </span>
          {playing && (
            <span className="tm-crossing-hud-btns">
              <button
                type="button"
                className="tm-btn tm-crossing-mini-btn"
                onClick={togglePause}
                aria-label={hud.status === 'paused' ? 'Resume' : 'Pause'}
                data-testid="crossing-pause-btn"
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
                className="tm-btn tm-crossing-mini-btn"
                onClick={handleRestart}
                aria-label={restartArmed ? 'Confirm restart' : 'Restart run'}
                data-restart-armed={restartArmed ? 'true' : 'false'}
                data-testid="crossing-restart-btn"
              >
                {restartArmed ? 'Sure?' : '↺'}
              </button>
            </span>
          )}
        </div>

        <div className="tm-crossing-stage">
          <canvas
            ref={canvasRef}
            width={CROSSING_WIDTH}
            height={CROSSING_HEIGHT}
            className="tm-crossing-canvas"
            data-testid="meme-crossing-canvas"
            aria-label="Meme Crossing course. Tap to hop forward, swipe to hop sideways or back."
            role="img"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
          />

          {hud.status === 'title' && (
            <div className="tm-crossing-overlay is-title" data-testid="crossing-title-overlay">
              <h3>MEME CROSSING</h3>
              <p>
                Hop <strong>Hopbot</strong> through neon traffic and over the glowing river.
                <br />
                Tap to hop · Swipe to sidestep · Arrows / WASD
              </p>
              {dailyOut ? (
                <p className="tm-crossing-note" data-testid="crossing-daily-done">
                  Daily Run #{runNumber} done. Best today: <strong>{daily.best}</strong>. New course at 00:00 UTC.
                </p>
              ) : (
                <button
                  type="button"
                  className="tm-btn tm-btn-primary tm-crossing-start"
                  data-testid="crossing-start-btn"
                  onClick={() => startRun(mode)}
                >
                  {mode === 'daily' ? `▶ DAILY RUN #${runNumber} (${daily.left} left)` : '▶ TAP TO HOP'}
                </button>
              )}
            </div>
          )}

          <ResumeCountdown active={resuming} onComplete={completeResume} />

          {hud.status === 'paused' && !resuming && (
            <div className="tm-crossing-overlay" data-testid="crossing-pause-overlay">
              <h3>PAUSED</h3>
              <p>Traffic on hold. Ready?</p>
              <div className="tm-crossing-actions">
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
            <div className="tm-crossing-overlay" data-testid="crossing-gameover-overlay">
              <h3>{DEATH_LABEL[hud.cause] || 'GAME OVER'}</h3>
              <p>
                {DEATH_COPY[hud.cause] || ''}
                <br />
                <strong>{hud.lanes}</strong> {hud.lanes === 1 ? 'lane' : 'lanes'} · <strong>{hud.score.toLocaleString()}</strong> pts
                {hud.mode === 'daily' && (
                  <>
                    <br />
                    Daily #{runNumber}: best <strong>{daily.best}</strong> · {daily.left} attempt
                    {daily.left === 1 ? '' : 's'} left
                  </>
                )}
              </p>
              <div className="tm-crossing-actions">
                {hud.mode === 'daily' && daily.left <= 0 ? (
                  <button
                    type="button"
                    className="tm-btn tm-btn-primary"
                    data-testid="crossing-retry-btn"
                    onClick={() => startRun('endless')}
                  >
                    ▶ PLAY ENDLESS
                  </button>
                ) : (
                  <button
                    type="button"
                    className="tm-btn tm-btn-primary"
                    data-testid="crossing-retry-btn"
                    onClick={() => startRun(hud.mode)}
                  >
                    ▶ HOP AGAIN
                  </button>
                )}
                <button type="button" className="tm-btn" data-testid="crossing-share-btn" onClick={handleShare}>
                  📤 SHARE
                </button>
                {onOpenLeaderboard && hud.mode === 'endless' && (
                  <button type="button" className="tm-btn" onClick={onOpenLeaderboard}>
                    🏆 SCORES
                  </button>
                )}
              </div>
              {shareMsg && (
                <p className="tm-crossing-note" role="status">
                  {shareMsg}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="tm-crossing-pad" role="group" aria-label="Hop controls">
          {[
            ['LEFT', '◀', 'Hop left'],
            ['UP', '▲', 'Hop forward'],
            ['DOWN', '▼', 'Hop back'],
            ['RIGHT', '▶', 'Hop right']
          ].map(([dir, glyph, label]) => (
            <button
              key={dir}
              type="button"
              className={`tm-crossing-pad-btn ${dir === 'UP' ? 'is-up' : ''}`}
              aria-label={label}
              data-testid={`crossing-pad-${dir.toLowerCase()}`}
              onPointerDown={(e) => {
                e.preventDefault();
                hop(dir);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') hop(dir);
              }}
            >
              {glyph}
            </button>
          ))}
        </div>

        <p className="tm-crossing-controls-note">
          Tap · Swipe · Arrows / WASD · Gamepad
          {mode === 'daily' ? ' · Best of 3 counts' : ''}
        </p>
      </div>
    </GameShell>
  );
}
