import { useCallback, useEffect, useRef, useState } from 'react';
import GameShell from './GameShell';
import ResumeCountdown from './ui/ResumeCountdown';
import { sfx } from '../utils/soundEngine';
import {
  VOID_WIDTH,
  VOID_HEIGHT,
  VOID_BEST_SCORE_KEY,
  createInitialVectorVoidState,
  stepVectorVoidState
} from '../utils/vectorVoidEngine';
import './VectorVoidGame.css';

function readStoredBest() {
  try {
    return Math.max(0, Number(localStorage.getItem(VOID_BEST_SCORE_KEY) || 0));
  } catch {
    return 0;
  }
}

function writeStoredBest(score) {
  try {
    localStorage.setItem(VOID_BEST_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // ignore storage quota errors
  }
}

// Read at most once a second: this runs inside the game loop, and matchMedia + class lookups
// every frame are wasted work. A setting change still applies within a second.
let perfCache = null;
let perfCacheAt = -Infinity;
function isPerfReduced() {
  if (typeof document === 'undefined') return { litePerf: false, reduceMotion: false };
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (perfCache && now - perfCacheAt < 1000) return perfCache;
  perfCacheAt = now;
  perfCache = readPerfFlags();
  return perfCache;
}

function readPerfFlags() {
  const el = document.documentElement;
  const litePerf = Boolean(document.body?.classList?.contains('tm-lite-perf') || el.classList.contains('tm-lite-perf'));
  const calm = Boolean(document.body?.classList?.contains('tm-calm') || el.classList.contains('tm-calm'));
  const attrReduced = el.getAttribute('data-reduced-motion') === 'on';
  const mediaReduced = Boolean(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  return { litePerf, reduceMotion: calm || attrReduced || mediaReduced };
}

function drawVectorVoidFrame(ctx, state, opts = {}) {
  if (!ctx || !state) return;
  const useGlow = !opts.litePerf;
  const allowShake = !opts.litePerf && !opts.reduceMotion && state.shakeTimer > 0;

  ctx.save();
  if (allowShake) {
    const mag = (state.shakeIntensity || 4) * Math.min(1, state.shakeTimer * 4);
    const sx = Math.sin(state.animClock * 95) * mag;
    const sy = Math.cos(state.animClock * 112) * mag;
    ctx.translate(sx, sy);
  }

  // Deep phosphor CRT backdrop
  ctx.fillStyle = '#040610';
  ctx.fillRect(0, 0, VOID_WIDTH, VOID_HEIGHT);

  // Subtle vector grid reticle
  ctx.strokeStyle = 'rgba(25, 240, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let p = 48; p < VOID_WIDTH; p += 48) {
    ctx.moveTo(p, 0);
    ctx.lineTo(p, VOID_HEIGHT);
    ctx.moveTo(0, p);
    ctx.lineTo(VOID_WIDTH, p);
  }
  ctx.stroke();

  // Thruster trails
  const trails = state.trails || [];
  for (let i = 0; i < trails.length; i += 1) {
    const tr = trails[i];
    const ratio = Math.max(0, tr.life / tr.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio * 0.65;
    ctx.fillStyle = tr.color || '#19f0ff';
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, 1.5 + ratio * 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Shockwave rings
  const rings = state.rings || [];
  for (let i = 0; i < rings.length; i += 1) {
    const rg = rings[i];
    const prog = 1 - Math.max(0, rg.life / rg.maxLife);
    const radius = 8 + prog * (rg.maxRadius || 44);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - prog) * 0.75;
    ctx.strokeStyle = rg.color || '#19f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rg.x, rg.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Power-up capsules
  const powerUps = state.powerUps || [];
  for (let i = 0; i < powerUps.length; i += 1) {
    const pu = powerUps[i];
    const pulse = 1 + Math.sin(state.animClock * 7 + i) * 0.12;
    ctx.save();
    ctx.translate(pu.x, pu.y);
    ctx.strokeStyle = pu.color;
    if (useGlow) {
      ctx.shadowColor = pu.color;
      ctx.shadowBlur = 12;
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, pu.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(4, 6, 16, 0.85)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = pu.color;
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pu.label, 0, 0.5);
    ctx.restore();
  }

  // Splitting vector asteroids + Boss cores + meme fragments
  for (let i = 0; i < state.rocks.length; i += 1) {
    const rk = state.rocks[i];
    ctx.save();
    ctx.translate(rk.x, rk.y);
    ctx.save();
    ctx.rotate(rk.angle);
    ctx.strokeStyle = rk.color;
    if (useGlow) {
      ctx.shadowColor = rk.color;
      ctx.shadowBlur = rk.isBoss ? 16 : 10;
    }
    ctx.lineWidth = rk.isBoss ? 2.8 : 2;
    ctx.beginPath();
    for (let v = 0; v < rk.vertices.length; v += 1) {
      const pt = rk.vertices[v];
      if (v === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    if (rk.isBoss && rk.maxHp > 1) {
      const hpRatio = Math.max(0, rk.hp / rk.maxHp);
      ctx.strokeStyle = '#ff3ea5';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, rk.radius + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpRatio);
      ctx.stroke();
    }

    if (rk.tag) {
      ctx.fillStyle = rk.isBoss ? '#fce7f3' : '#19f0ff';
      ctx.font = rk.isBoss ? 'bold 10px monospace' : 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rk.tag, 0, 0);
    }
    ctx.restore();
  }

  // Vector laser bolts
  ctx.save();
  for (let i = 0; i < state.bullets.length; i += 1) {
    const b = state.bullets[i];
    const col = b.color || '#19f0ff';
    ctx.fillStyle = col;
    if (useGlow) {
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
    }
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Vector ship with blink during post-respawn invulnerability & shield ring
  const ship = state.ship;
  // Respawn blink at 2.5 Hz (photosensitivity: 3 flashes/s max); none under reduced motion.
  const hideBlink = !opts.reduceMotion && ship.invulnTimer > 0 && Math.floor(state.animClock * 5) % 2 === 0;
  if (!hideBlink && state.status !== 'gameover') {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    if (ship.shieldHits > 0) {
      ctx.strokeStyle = '#39ff88';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, ship.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.rotate(ship.aimAngle);
    const shipColor = ship.hyperTimer > 0 ? '#ff3ea5' : (ship.invulnTimer > 0 ? '#19f0ff' : '#39ff88');
    ctx.strokeStyle = shipColor;
    if (useGlow) {
      ctx.shadowColor = shipColor;
      ctx.shadowBlur = 12;
    }
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-12, -10);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.stroke();

    if (ship.thrusting) {
      ctx.strokeStyle = ship.hyperTimer > 0 ? '#ff3ea5' : '#19f0ff';
      ctx.beginPath();
      ctx.moveTo(-9, -4);
      ctx.lineTo(-18 - (state.animClock * 30) % 6, 0);
      ctx.lineTo(-9, 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Glowing vector explosion sparks
  for (let i = 0; i < state.sparks.length; i += 1) {
    const sp = state.sparks[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
    ctx.strokeStyle = sp.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y);
    ctx.lineTo(sp.x - sp.vx * 0.04, sp.y - sp.vy * 0.04);
    ctx.stroke();
    ctx.restore();
  }

  // Score & powerup popups
  const popups = state.popups || [];
  for (let i = 0; i < popups.length; i += 1) {
    const pop = popups[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.fillStyle = pop.color || '#19f0ff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }
  ctx.restore();
}

export default function VectorVoidGame({
  soundOn = true,
  onToggleSound,
  onRecordHighScore,
  onRunRestart,
  onOpenLeaderboard,
  onBackToFeed
}) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const recordedGameOverRef = useRef(false);
  const lastShootSfxRef = useRef(-Infinity);
  const leftPadRef = useRef(null);
  const rightPadRef = useRef(null);
  const resumingRef = useRef(false);
  const restartArmedRef = useRef(false);
  const restartArmTimerRef = useRef(0);
  const togglePauseRef = useRef(null);
  const [resuming, setResuming] = useState(false);
  const [restartArmed, setRestartArmed] = useState(false);

  const inputRef = useRef({
    wasd: { up: false, down: false, left: false, right: false },
    arrows: { up: false, down: false, left: false, right: false },
    canvasAim: null, // { x, y }
    canvasFire: false,
    spaceFire: false,
    stickMove: { x: 0, y: 0, pointerId: null },
    stickAim: { x: 0, y: 0, pointerId: null }
  });

  const [leftKnob, setLeftKnob] = useState({ x: 0, y: 0 });
  const [rightKnob, setRightKnob] = useState({ x: 0, y: 0 });
  const [controlMode, setControlMode] = useState('twin');
  const controlModeRef = useRef('twin');

  useEffect(() => {
    controlModeRef.current = controlMode;
  }, [controlMode]);

  const [hud, setHud] = useState(() => ({
    score: 0,
    wave: 1,
    lives: 3,
    rocksLeft: 4,
    comboMultiplier: 1,
    spreadActive: false,
    hyperActive: false,
    shieldActive: false,
    status: 'playing',
    bestScore: readStoredBest()
  }));

  const syncHudFromState = useCallback((st) => {
    setHud((prev) => {
      const nextBest = Math.max(prev.bestScore, st.score);
      if (nextBest > prev.bestScore) writeStoredBest(nextBest);
      const rocksLeft = st.rocks.length;
      const comboMultiplier = st.comboMultiplier || 1;
      const spreadActive = (st.ship?.spreadTimer || 0) > 0;
      const hyperActive = (st.ship?.hyperTimer || 0) > 0;
      const shieldActive = (st.ship?.shieldHits || 0) > 0;

      if (
        prev.score === st.score &&
        prev.wave === st.wave &&
        prev.lives === st.lives &&
        prev.rocksLeft === rocksLeft &&
        prev.comboMultiplier === comboMultiplier &&
        prev.spreadActive === spreadActive &&
        prev.hyperActive === hyperActive &&
        prev.shieldActive === shieldActive &&
        prev.status === st.status &&
        prev.bestScore === nextBest
      ) {
        return prev;
      }

      return {
        score: st.score,
        wave: st.wave,
        lives: st.lives,
        rocksLeft,
        comboMultiplier,
        spreadActive,
        hyperActive,
        shieldActive,
        status: st.status,
        bestScore: nextBest
      };
    });
  }, []);

  useEffect(() => {
    if (gameRef.current === null) {
      gameRef.current = createInitialVectorVoidState();
      syncHudFromState(gameRef.current);
    }
  }, [syncHudFromState]);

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
      st.status = 'playing';
      syncHudFromState(st);
    }
  }, [syncHudFromState]);

  const executeRestartRun = useCallback(() => {
    disarmRestart();
    cancelResumeCountdown();
    onRunRestart?.('void');
    sfx.playToggle?.();
    recordedGameOverRef.current = false;
    const fresh = createInitialVectorVoidState();
    gameRef.current = fresh;
    syncHudFromState(fresh);
  }, [cancelResumeCountdown, disarmRestart, onRunRestart, syncHudFromState]);

  const handleRestartRun = useCallback(() => {
    const st = gameRef.current;
    const isMidRun = Boolean(st && (st.status === 'playing' || st.status === 'paused'));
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
      if (st && st.status === 'playing') {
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

  // Keyboard twin-stick controls (WASD move, Arrow keys aim+fire, Space fire, P pause, R restart)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Space'].includes(e.key)) {
        e.preventDefault();
      }
      const w = inputRef.current.wasd;
      const a = inputRef.current.arrows;
      if (e.key === 'w' || e.key === 'W') w.up = true;
      else if (e.key === 's' || e.key === 'S') w.down = true;
      else if (e.key === 'a' || e.key === 'A') w.left = true;
      else if (e.key === 'd' || e.key === 'D') w.right = true;
      else if (e.key === 'ArrowUp') a.up = true;
      else if (e.key === 'ArrowDown') a.down = true;
      else if (e.key === 'ArrowLeft') a.left = true;
      else if (e.key === 'ArrowRight') a.right = true;
      else if (e.key === ' ') inputRef.current.spaceFire = true;
      else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') handleTogglePause();
      else if (e.key === 'r' || e.key === 'R') handleRestartRun();
    };
    const onKeyUp = (e) => {
      const w = inputRef.current.wasd;
      const a = inputRef.current.arrows;
      if (e.key === 'w' || e.key === 'W') w.up = false;
      else if (e.key === 's' || e.key === 'S') w.down = false;
      else if (e.key === 'a' || e.key === 'A') w.left = false;
      else if (e.key === 'd' || e.key === 'D') w.right = false;
      else if (e.key === 'ArrowUp') a.up = false;
      else if (e.key === 'ArrowDown') a.down = false;
      else if (e.key === 'ArrowLeft') a.left = false;
      else if (e.key === 'ArrowRight') a.right = false;
      else if (e.key === ' ') inputRef.current.spaceFire = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleRestartRun, handleTogglePause]);

  // 60fps requestAnimationFrame loop + dual-stick Gamepad API polling
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let pauseDebounce = 0;

    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      pauseDebounce = Math.max(0, pauseDebounce - dt);

      const st = gameRef.current;
      const inpState = inputRef.current;
      let moveX = (inpState.wasd.right ? 1 : 0) - (inpState.wasd.left ? 1 : 0) + inpState.stickMove.x;
      let moveY = (inpState.wasd.down ? 1 : 0) - (inpState.wasd.up ? 1 : 0) + inpState.stickMove.y;
      let aimX = (inpState.arrows.right ? 1 : 0) - (inpState.arrows.left ? 1 : 0) + inpState.stickAim.x;
      let aimY = (inpState.arrows.down ? 1 : 0) - (inpState.arrows.up ? 1 : 0) + inpState.stickAim.y;
      let fire = inpState.spaceFire || inpState.canvasFire;

      if (inpState.canvasFire && inpState.canvasAim && st) {
        aimX = inpState.canvasAim.x - st.ship.x;
        aimY = inpState.canvasAim.y - st.ship.y;
        if (controlModeRef.current === 'tap') {
          const dist = Math.hypot(aimX, aimY);
          if (dist > 26) {
            moveX = aimX / dist;
            moveY = aimY / dist;
          }
        }
      }

      if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
        try {
          const pads = navigator.getGamepads() || [];
          for (let g = 0; g < pads.length; g += 1) {
            const pad = pads[g];
            if (!pad || !pad.connected) continue;
            const lx = Number(pad.axes?.[0] || 0);
            const ly = Number(pad.axes?.[1] || 0);
            const rx = Number(pad.axes?.[2] || 0);
            const ry = Number(pad.axes?.[3] || 0);
            if (Math.hypot(lx, ly) > 0.22) {
              moveX = lx;
              moveY = ly;
            }
            if (Math.hypot(rx, ry) > 0.24) {
              aimX = rx;
              aimY = ry;
              fire = true;
            }
            if (pad.buttons?.[0]?.pressed || pad.buttons?.[7]?.pressed) fire = true;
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

      const perfFlags = isPerfReduced();
      if (st && st.status === 'playing') {
        stepVectorVoidState(st, { moveX, moveY, aimX, aimY, fire, litePerf: perfFlags.litePerf }, dt);
        // Voice caps: each sound at most once per frame, shots at most every 120ms
        // (hyper fire is ~12/s), and one jackpot when a boss and the wave clear together.
        const evs = st.sfxEvents;
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (evs.includes('shoot') && nowMs - lastShootSfxRef.current >= 120) {
          lastShootSfxRef.current = nowMs;
          sfx.playPop?.(1);
        }
        if (evs.includes('split') || evs.includes('shatter') || evs.includes('bossHit')) sfx.playPop?.(2);
        if (evs.includes('powerUp') || evs.includes('shieldHit')) sfx.playToggle?.();
        if (evs.includes('waveClear') || evs.includes('bossClear')) sfx.playJackpot?.();
        if (evs.includes('shipHit') || evs.includes('gameOver')) sfx.playStockBell?.(false);

        if (st.status === 'gameover' && !recordedGameOverRef.current) {
          recordedGameOverRef.current = true;
          if (st.score > 0 && onRecordHighScore) {
            onRecordHighScore('void', st.score);
          }
        }
        syncHudFromState(st);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext?.('2d');
      drawVectorVoidFrame(ctx, st, perfFlags);

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [onRecordHighScore, syncHudFromState]);

  const computeStickOffset = (el, clientX, clientY) => {
    if (!el) return { nx: 0, ny: 0, px: 0, py: 0 };
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.34;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const px = Math.cos(angle) * clampedDist;
    const py = Math.sin(angle) * clampedDist;
    return {
      nx: maxR > 0 ? px / maxR : 0,
      ny: maxR > 0 ? py / maxR : 0,
      px,
      py
    };
  };

  const handleStickDown = (which, e) => {
    const st = gameRef.current;
    if (st?.status === 'paused') {
      startResumeCountdown();
      return;
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const padEl = which === 'left' ? leftPadRef.current : rightPadRef.current;
    const vec = computeStickOffset(padEl, e.clientX, e.clientY);
    if (which === 'left') {
      inputRef.current.stickMove = { x: vec.nx, y: vec.ny, pointerId: e.pointerId };
      setLeftKnob({ x: vec.px, y: vec.py });
    } else {
      inputRef.current.stickAim = { x: vec.nx, y: vec.ny, pointerId: e.pointerId };
      setRightKnob({ x: vec.px, y: vec.py });
    }
  };

  const handleStickMove = (which, e) => {
    const targetStick = which === 'left' ? inputRef.current.stickMove : inputRef.current.stickAim;
    if (targetStick.pointerId !== e.pointerId && e.buttons === 0) return;
    const padEl = which === 'left' ? leftPadRef.current : rightPadRef.current;
    const vec = computeStickOffset(padEl, e.clientX, e.clientY);
    if (which === 'left') {
      inputRef.current.stickMove.x = vec.nx;
      inputRef.current.stickMove.y = vec.ny;
      setLeftKnob({ x: vec.px, y: vec.py });
    } else {
      inputRef.current.stickAim.x = vec.nx;
      inputRef.current.stickAim.y = vec.ny;
      setRightKnob({ x: vec.px, y: vec.py });
    }
  };

  const handleStickUp = (which) => {
    if (which === 'left') {
      inputRef.current.stickMove = { x: 0, y: 0, pointerId: null };
      setLeftKnob({ x: 0, y: 0 });
    } else {
      inputRef.current.stickAim = { x: 0, y: 0, pointerId: null };
      setRightKnob({ x: 0, y: 0 });
    }
  };

  const updateCanvasAim = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    inputRef.current.canvasAim = {
      x: ((e.clientX - rect.left) / rect.width) * VOID_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * VOID_HEIGHT
    };
  };

  return (
    <GameShell
      title="Vector Void"
      eyebrow="TWIN-STICK VECTOR SPACE SHOOTER • FREE TO PLAY"
      titleBadge={
        <span className="tm-gs-badge tm-gs-badge-accent">FREE • SECTOR {hud.wave}</span>
      }
      showWallet={false}
      onBack={onBackToFeed}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      sharePath="/games/vector-void"
      extraBadges={
        onOpenLeaderboard ? (
          <button
            type="button"
            className="tm-gs-icon-btn"
            onClick={onOpenLeaderboard}
            data-testid="void-leaderboard-btn"
          >
            🏆 Leaderboard
          </button>
        ) : null
      }
      howToPlay={[
        'Twin-Stick on Phones & Tablets: use the Left Stick to thrust across the wrap-around space grid and the Right Stick to aim 360° & auto-fire.',
        'On Desktop: move with W/A/S/D, aim & fire with Arrow keys or Mouse cursor, or plug in a dual-stick USB/Bluetooth gamepad.',
        'Shatter glowing vector rocks: Large rocks split into 2 Mediums, Mediums split into 2 Smalls. Everything wraps seamlessly around screen edges.',
        'Free to play (costs zero tokens). Tab switching automatically pauses your run.'
      ]}
    >
      <div className="tm-void-stage" data-testid="vector-void-stage">
        <div className="tm-void-hud">
          <div className="tm-void-stat">
            <span className="tm-void-stat-label">Score</span>
            <span className="tm-void-stat-val cyan" data-testid="void-score">
              {hud.score.toLocaleString()}
            </span>
          </div>
          <div className="tm-void-stat">
            <span className="tm-void-stat-label">Combo</span>
            <span
              className={`tm-void-stat-val ${hud.comboMultiplier > 1 ? 'pink' : ''}`}
              data-testid="void-combo"
            >
              {hud.comboMultiplier}×
            </span>
          </div>
          <div className="tm-void-stat">
            <span className="tm-void-stat-label">Sector</span>
            <span className="tm-void-stat-val cyan" data-testid="void-wave">
              {hud.wave}
            </span>
          </div>
          <div className="tm-void-stat">
            <span className="tm-void-stat-label">Ships</span>
            <span className="tm-void-stat-val" data-testid="void-lives">
              {'🛸'.repeat(Math.max(0, hud.lives)) || '💀'}
            </span>
          </div>
          <div className="tm-void-stat">
            <span className="tm-void-stat-label">Best</span>
            <span className="tm-void-stat-val">{hud.bestScore.toLocaleString()}</span>
          </div>
          <div className="tm-void-hud-actions">
            <button
              type="button"
              className="tm-btn"
              onClick={handleTogglePause}
              disabled={hud.status === 'gameover'}
              data-testid="void-pause-btn"
            >
              {hud.status === 'paused' && !resuming ? '▶' : '⏸'}
            </button>
            <button
              type="button"
              className="tm-btn"
              onClick={handleRestartRun}
              aria-label={restartArmed ? 'Confirm restart run' : 'Restart run'}
              data-restart-armed={restartArmed ? 'true' : 'false'}
              data-testid="void-restart-btn"
            >
              {restartArmed ? 'Confirm?' : '↻'}
            </button>
          </div>
        </div>

        <div className="tm-void-canvas-wrap">
          <canvas
            ref={canvasRef}
            width={VOID_WIDTH}
            height={VOID_HEIGHT}
            className="tm-void-canvas"
            data-testid="void-canvas"
            onPointerDown={(e) => {
              if (gameRef.current?.status === 'paused') {
                startResumeCountdown();
                return;
              }
              updateCanvasAim(e);
              inputRef.current.canvasFire = true;
            }}
            onPointerMove={updateCanvasAim}
            onPointerUp={() => {
              inputRef.current.canvasFire = false;
            }}
            onPointerCancel={() => {
              inputRef.current.canvasFire = false;
            }}
          />

          <ResumeCountdown active={resuming} onComplete={completeResumeCountdown} />

          {hud.status === 'paused' && !resuming && (
            <div className="tm-void-overlay" data-testid="void-paused-overlay">
              <h3>⏸ SECTOR PAUSED</h3>
              <p>{hud.rocksLeft} vector fragments drifting across the wrap-around void.</p>
              <div className="tm-void-overlay-actions">
                <button type="button" className="tm-btn tm-btn-primary" onClick={handleTogglePause}>
                  ▶ Resume Sector {hud.wave}
                </button>
                <button type="button" className="tm-btn" onClick={handleRestartRun}>
                  {restartArmed ? '↻ Confirm Restart' : '↻ Restart'}
                </button>
              </div>
            </div>
          )}

          {hud.status === 'gameover' && (
            <div className="tm-void-overlay" data-testid="void-gameover-overlay">
              <h3>💥 HULL SHATTERED</h3>
              <p>
                Cleared up to <strong>Sector {hud.wave}</strong> with{' '}
                <strong className="tm-void-final-pts">{hud.score.toLocaleString()} pts</strong>!
              </p>
              <div className="tm-void-overlay-actions">
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  onClick={handleRestartRun}
                  data-testid="void-play-again-btn"
                >
                  🚀 Launch Again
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

        {(hud.spreadActive || hud.hyperActive || hud.shieldActive) && (
          <div className="tm-void-power-bar" data-testid="void-power-bar">
            {hud.spreadActive && <span className="tm-void-pill cyan">SPREAD 3×</span>}
            {hud.shieldActive && <span className="tm-void-pill ok">SHIELD READY</span>}
            {hud.hyperActive && <span className="tm-void-pill pink">HYPERDRIVE</span>}
          </div>
        )}

        <div className="tm-void-mode-row">
          <button
            type="button"
            className={`tm-void-mode-btn ${controlMode === 'twin' ? 'is-active' : ''}`}
            onClick={() => setControlMode('twin')}
            data-testid="void-mode-twin"
          >
            Twin-Stick
          </button>
          <button
            type="button"
            className={`tm-void-mode-btn ${controlMode === 'tap' ? 'is-active' : ''}`}
            onClick={() => setControlMode('tap')}
            data-testid="void-mode-tap"
          >
            Tap-to-Aim
          </button>
        </div>

        {controlMode === 'twin' ? (
          <div className="tm-void-twinstick" aria-label="Twin-Stick Virtual Touch Controls">
            <div className="tm-void-stick-box">
              <span className="tm-void-stick-label">◀ Left Stick: Move</span>
              <div
                ref={leftPadRef}
                className="tm-void-stick-pad"
                data-testid="void-left-stick"
                onPointerDown={(e) => handleStickDown('left', e)}
                onPointerMove={(e) => handleStickMove('left', e)}
                onPointerUp={() => handleStickUp('left')}
                onPointerCancel={() => handleStickUp('left')}
              >
                <div
                  className="tm-void-stick-knob"
                  style={{ transform: `translate(${leftKnob.x}px, ${leftKnob.y}px)` }}
                />
              </div>
            </div>

            <div className="tm-void-stick-box">
              <span className="tm-void-stick-label">Right Stick: Aim &amp; Fire ▶</span>
              <div
                ref={rightPadRef}
                className="tm-void-stick-pad aim"
                data-testid="void-right-stick"
                onPointerDown={(e) => handleStickDown('right', e)}
                onPointerMove={(e) => handleStickMove('right', e)}
                onPointerUp={() => handleStickUp('right')}
                onPointerCancel={() => handleStickUp('right')}
              >
                <div
                  className="tm-void-stick-knob"
                  style={{ transform: `translate(${rightKnob.x}px, ${rightKnob.y}px)` }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="tm-void-tap-hint" data-testid="void-tap-hint">
            Tap or drag anywhere on the void arena to thrust, aim &amp; auto-fire.
          </div>
        )}
      </div>
    </GameShell>
  );
}
