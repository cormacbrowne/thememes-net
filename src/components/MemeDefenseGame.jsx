import { useCallback, useEffect, useRef, useState } from 'react';
import GameShell from './GameShell';
import ResumeCountdown, { isReducedMotionActive } from './ui/ResumeCountdown';
import { sfx } from '../utils/soundEngine';
import { haptic, isJuiceDisabled, shake } from '../utils/juice';
import {
  createSeededRng,
  dailyRunNumber,
  dailySeed,
  loadDailyRun,
  randomSeed,
  recordDailyAttempt,
  startDailyAttempt
} from '../utils/dailySeed';
import { ensureShareUrlInText, nativeSharePayload } from '../utils/shareText';
import {
  DEFENSE_W,
  DEFENSE_H,
  DEFENSE_GROUND_Y,
  DEFENSE_GAME_ID,
  DEFENSE_BEST_SCORE_KEY,
  DEFENSE_MIN_TARGET_Y,
  DEFENSE_MAX_TARGET_Y,
  aliveServerCount,
  buildDefenseShareLine,
  createDefenseState,
  fireBurst,
  relayChargeForWave,
  stepDefenseState
} from '../utils/memeDefenseEngine';
import './MemeDefenseGame.css';

const SHARE_PATH = '/games/meme-defense';
const CURSOR_SPEED = 300; // px/s for keyboard and gamepad aiming
const PARTICLE_CAP = 140;
const PARTICLE_CAP_LITE = 36;

const CHAIN_COLOURS = ['#19f0ff', '#ff2e88', '#facc15', '#a78bfa', '#34d399', '#ffffff'];

function readStoredBest() {
  try {
    return Math.max(0, Number(localStorage.getItem(DEFENSE_BEST_SCORE_KEY) || 0));
  } catch {
    return 0;
  }
}

function writeStoredBest(score) {
  try {
    localStorage.setItem(DEFENSE_BEST_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // ignore storage quota errors
  }
}

function isLitePerf(el) {
  if (typeof document === 'undefined') return false;
  return Boolean(
    el?.closest?.('.tm-lite-perf') ||
      document.documentElement.classList.contains('tm-lite-perf') ||
      document.body?.classList?.contains('tm-lite-perf')
  );
}

// ---------- static backdrop (drawn once, then blitted) ----------

function buildBackdrop() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = DEFENSE_W;
  c.height = DEFENSE_H;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = createSeededRng('meme-defense-backdrop');

  const sky = ctx.createLinearGradient(0, 0, 0, DEFENSE_GROUND_Y);
  sky.addColorStop(0, '#03020b');
  sky.addColorStop(0.7, '#0a0620');
  sky.addColorStop(1, '#1a0b2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, DEFENSE_W, DEFENSE_H);

  ctx.fillStyle = 'rgba(220, 230, 255, 0.55)';
  for (let i = 0; i < 46; i += 1) {
    const s = rng() < 0.85 ? 1 : 2;
    ctx.fillRect(Math.floor(rng() * DEFENSE_W), Math.floor(rng() * 330), s, s);
  }

  // Low synth sun behind the skyline (dim: the bursts are the neon sign here)
  const sunY = DEFENSE_GROUND_Y - 44;
  const sun = ctx.createLinearGradient(0, sunY - 46, 0, sunY + 10);
  sun.addColorStop(0, 'rgba(255, 46, 136, 0.34)');
  sun.addColorStop(1, 'rgba(250, 204, 21, 0.12)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(DEFENSE_W / 2, sunY, 46, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#0d0722';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(DEFENSE_W / 2 - 50, sunY - 20 + i * 6, 100, 1.5 + i * 0.6);

  // Skyline silhouette
  ctx.fillStyle = '#0b0718';
  let x = 0;
  while (x < DEFENSE_W) {
    const w = 10 + Math.floor(rng() * 18);
    const h = 18 + Math.floor(rng() * 54);
    ctx.fillRect(x, DEFENSE_GROUND_Y - h, w, h);
    ctx.fillStyle = 'rgba(167, 139, 250, 0.18)';
    for (let wy = DEFENSE_GROUND_Y - h + 5; wy < DEFENSE_GROUND_Y - 6; wy += 7) {
      for (let wx = x + 3; wx < x + w - 3; wx += 5) if (rng() < 0.22) ctx.fillRect(wx, wy, 2, 2);
    }
    ctx.fillStyle = '#0b0718';
    x += w + 1;
  }

  // Grid floor
  ctx.fillStyle = '#05030c';
  ctx.fillRect(0, DEFENSE_GROUND_Y, DEFENSE_W, DEFENSE_H - DEFENSE_GROUND_Y);
  ctx.strokeStyle = 'rgba(255, 46, 136, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const y = DEFENSE_GROUND_Y + 4 + i * i * 1.6;
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(DEFENSE_W, y + 0.5);
  }
  for (let i = -8; i <= 8; i += 1) {
    ctx.moveTo(DEFENSE_W / 2 + i * 14, DEFENSE_GROUND_Y);
    ctx.lineTo(DEFENSE_W / 2 + i * 60, DEFENSE_H);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(25, 240, 255, 0.4)';
  ctx.beginPath();
  ctx.moveTo(0, DEFENSE_GROUND_Y + 0.5);
  ctx.lineTo(DEFENSE_W, DEFENSE_GROUND_Y + 0.5);
  ctx.stroke();
  return c;
}

// ---------- glyphs (all original, drawn in code) ----------

function drawCringeBlob(ctx, x, y, r, clock, colour = '#ff2e88') {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i <= 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const rr = r * (1 + Math.sin(a * 3 + clock * 7) * 0.09);
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.fill();
  // awkward face: dot eyes, wobbly grimace
  ctx.fillStyle = '#12051a';
  ctx.fillRect(x - r * 0.45, y - r * 0.3, Math.max(1.5, r * 0.22), Math.max(1.5, r * 0.22));
  ctx.fillRect(x + r * 0.25, y - r * 0.3, Math.max(1.5, r * 0.22), Math.max(1.5, r * 0.22));
  ctx.strokeStyle = '#12051a';
  ctx.lineWidth = Math.max(1, r * 0.14);
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y + r * 0.3);
  ctx.lineTo(x - r * 0.15, y + r * 0.18);
  ctx.lineTo(x + r * 0.15, y + r * 0.36);
  ctx.lineTo(x + r * 0.45, y + r * 0.22);
  ctx.stroke();
}

function drawSpamEnvelope(ctx, x, y, r) {
  const w = r * 2.2;
  const h = r * 1.5;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.strokeStyle = '#1a1205';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h / 2);
  ctx.lineTo(x, y + h * 0.1);
  ctx.lineTo(x + w / 2, y - h / 2);
  ctx.stroke();
  ctx.fillStyle = '#ff2e88';
  ctx.beginPath();
  ctx.arc(x + w / 2, y - h / 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawBotCube(ctx, x, y, r, clock) {
  const s = r * 1.6;
  ctx.fillStyle = '#34d399';
  ctx.fillRect(x - s / 2, y - s / 2, s, s);
  ctx.fillStyle = '#04140d';
  const blink = Math.sin(clock * 5 + x) > 0.92;
  ctx.fillRect(x - s * 0.32, y - s * 0.16, s * 0.2, blink ? 1 : s * 0.2);
  ctx.fillRect(x + s * 0.12, y - s * 0.16, s * 0.2, blink ? 1 : s * 0.2);
  ctx.fillRect(x - s * 0.28, y + s * 0.2, s * 0.56, 1.4);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(x - 0.75, y - s / 2 - 4, 1.5, 4);
}

function drawThreat(ctx, th, clock) {
  // short fading tail (not a full contrail)
  const len = Math.hypot(th.vx, th.vy) || 1;
  const tx = th.x - (th.vx / len) * 18;
  const ty = th.y - (th.vy / len) * 18;
  const tail = ctx.createLinearGradient(tx, ty, th.x, th.y);
  tail.addColorStop(0, 'rgba(255, 46, 136, 0)');
  tail.addColorStop(1, 'rgba(255, 46, 136, 0.45)');
  ctx.strokeStyle = tail;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(th.x, th.y);
  ctx.stroke();

  if (th.type === 'splitter') drawSpamEnvelope(ctx, th.x, th.y, th.radius);
  else if (th.type === 'swarm') drawBotCube(ctx, th.x, th.y, th.radius, clock);
  else if (th.type === 'mega') {
    drawCringeBlob(ctx, th.x, th.y, th.radius, clock, th.hp > 1 ? '#c026d3' : '#ff2e88');
    // hit pips: shape + label, not colour only
    ctx.strokeStyle = '#f5d0fe';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(th.x, th.y, th.radius + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (th.hp / 2));
    ctx.stroke();
  } else drawCringeBlob(ctx, th.x, th.y, th.radius, clock);
}

function drawServer(ctx, server, clock, idx) {
  const w = 24;
  const h = 32;
  const x = server.x - w / 2;
  const y = DEFENSE_GROUND_Y - h;
  if (!server.alive) {
    ctx.fillStyle = '#1b1426';
    ctx.beginPath();
    ctx.moveTo(x, DEFENSE_GROUND_Y);
    ctx.lineTo(x + 4, DEFENSE_GROUND_Y - 9);
    ctx.lineTo(x + 11, DEFENSE_GROUND_Y - 5);
    ctx.lineTo(x + 17, DEFENSE_GROUND_Y - 12);
    ctx.lineTo(x + w, DEFENSE_GROUND_Y);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('×', server.x, DEFENSE_GROUND_Y - 2);
    return;
  }
  ctx.fillStyle = '#0f1a2e';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(25, 240, 255, 0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  for (let row = 0; row < 4; row += 1) {
    const ry = y + 4 + row * 7;
    ctx.fillStyle = 'rgba(25, 240, 255, 0.16)';
    ctx.fillRect(x + 3, ry, w - 6, 4);
    const on = Math.sin(clock * 3 + idx * 1.7 + row * 2.1) > -0.2;
    ctx.fillStyle = on ? '#19f0ff' : '#0b3b44';
    ctx.fillRect(x + w - 7, ry + 1, 2, 2);
    ctx.fillStyle = row % 2 ? '#34d399' : '#19f0ff';
    if (on) ctx.fillRect(x + w - 11, ry + 1, 2, 2);
  }
}

function drawRelay(ctx, relay, maxCharge, active) {
  const baseY = DEFENSE_GROUND_Y;
  const hasCharge = relay.charge > 0;
  ctx.fillStyle = hasCharge ? '#2a1a05' : '#141018';
  ctx.beginPath();
  ctx.moveTo(relay.x - 12, baseY);
  ctx.lineTo(relay.x - 4, baseY - 22);
  ctx.lineTo(relay.x + 4, baseY - 22);
  ctx.lineTo(relay.x + 12, baseY);
  ctx.fill();
  ctx.strokeStyle = hasCharge ? '#facc15' : '#4b4458';
  ctx.lineWidth = active ? 2 : 1.2;
  ctx.stroke();
  ctx.fillStyle = hasCharge ? '#fde047' : '#4b4458';
  ctx.beginPath();
  ctx.arc(relay.x, baseY - 25, 3, 0, Math.PI * 2);
  ctx.fill();
  // charge pips (two rows under the relay)
  const per = Math.ceil(maxCharge / 2);
  for (let i = 0; i < maxCharge; i += 1) {
    const col = i % per;
    const row = Math.floor(i / per);
    ctx.fillStyle = i < relay.charge ? '#facc15' : 'rgba(250, 204, 21, 0.14)';
    ctx.fillRect(relay.x - per * 1.5 + col * 3, baseY + 6 + row * 4, 2, 2.5);
  }
  if (!hasCharge) {
    ctx.fillStyle = '#9ca3af';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EMPTY', relay.x, baseY + 22);
  }
}

function drawReticle(ctx, x, y, clock, reduceMotion) {
  const r = 9 + (reduceMotion ? 0 : Math.sin(clock * 6) * 1.2);
  ctx.strokeStyle = 'rgba(25, 240, 255, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(25, 240, 255, 0.85)';
  ctx.fillRect(x - 1, y - 1, 2, 2);
}

function drawFrame(ctx, st, fx, opts) {
  const { backdrop, reduceMotion, lite, cursor, showCursor } = opts;
  const clock = st.animClock;
  if (backdrop) ctx.drawImage(backdrop, 0, 0);
  else {
    ctx.fillStyle = '#05030c';
    ctx.fillRect(0, 0, DEFENSE_W, DEFENSE_H);
  }

  const maxCharge = relayChargeForWave(st.wave);
  st.relays.forEach((relay) => drawRelay(ctx, relay, maxCharge, false));
  st.servers.forEach((server, i) => drawServer(ctx, server, clock, i));

  // Shots: thin beam from relay + diamond target marker
  for (const shot of st.shots) {
    ctx.strokeStyle = 'rgba(25, 240, 255, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(shot.sx, shot.sy);
    ctx.lineTo(shot.x, shot.y);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(shot.x - 1.5, shot.y - 1.5, 3, 3);
    ctx.strokeStyle = 'rgba(25, 240, 255, 0.5)';
    ctx.beginPath();
    ctx.moveTo(shot.tx, shot.ty - 4);
    ctx.lineTo(shot.tx + 4, shot.ty);
    ctx.lineTo(shot.tx, shot.ty + 4);
    ctx.lineTo(shot.tx - 4, shot.ty);
    ctx.closePath();
    ctx.stroke();
  }

  for (const th of st.threats) drawThreat(ctx, th, clock);

  // Bursts: additive neon rings
  ctx.save();
  if (!lite) ctx.globalCompositeOperation = 'lighter';
  for (const b of st.bursts) {
    if (b.r <= 0.5) continue;
    const colour = CHAIN_COLOURS[Math.min(b.depth, CHAIN_COLOURS.length - 1)];
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Particles
  for (const p of fx.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  }
  ctx.globalAlpha = 1;

  // Floating score/combos
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of fx.texts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life / 0.4));
    ctx.font = t.big ? 'bold 16px monospace' : 'bold 10px monospace';
    ctx.fillStyle = t.colour;
    const rise = reduceMotion ? 0 : (t.maxLife - t.life) * 22;
    ctx.fillText(t.text, t.x, t.y - rise);
  }
  ctx.globalAlpha = 1;

  // Banner messages
  if (st.status === 'playing') {
    let banner = null;
    let sub = null;
    if (st.intermission > 0 && st.lastWaveBonus) {
      banner = `WAVE ${st.lastWaveBonus.wave} CLEAR`;
      sub = `+${(st.lastWaveBonus.serverBonus + st.lastWaveBonus.chargeBonus).toLocaleString('en-GB')} bonus${
        st.lastWaveBonus.rebooted >= 0 ? ' · server rebooted' : ''
      }`;
    } else if (st.waveClock < 2) {
      banner = `WAVE ${st.wave}`;
      sub = st.wave === 1 ? 'TAP TO DEFEND' : null;
    }
    if (banner) {
      ctx.font = 'bold 22px monospace';
      ctx.fillStyle = '#19f0ff';
      ctx.fillText(banner, DEFENSE_W / 2, 190);
      if (sub) {
        ctx.font = 'bold 11px monospace';
        ctx.fillStyle = '#facc15';
        ctx.fillText(sub, DEFENSE_W / 2, 214);
      }
    }
  }

  if (showCursor && st.status === 'playing') drawReticle(ctx, cursor.x, cursor.y, clock, reduceMotion);
}

// ---------- component ----------

export default function MemeDefenseGame({
  soundOn = true,
  onToggleSound,
  onRecordHighScore,
  onRunRestart,
  onOpenLeaderboard,
  onBackToFeed
}) {
  const [bestScore, setBestScore] = useState(() => readStoredBest());
  const [daily, setDaily] = useState(() => loadDailyRun(DEFENSE_GAME_ID));
  const [resuming, setResuming] = useState(false);
  const [restartArmed, setRestartArmed] = useState(false);
  const [shareMsg, setShareMsg] = useState('');
  const [announce, setAnnounce] = useState('');
  const [hud, setHud] = useState({
    status: 'title',
    mode: 'endless',
    wave: 1,
    score: 0,
    alive: 6,
    charges: [0, 0, 0],
    shareLine: ''
  });

  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const stateRef = useRef(null);
  const backdropRef = useRef(null);
  const fxRef = useRef({ particles: [], texts: [] });
  const cursorRef = useRef({ x: DEFENSE_W / 2, y: 220 });
  const showCursorRef = useRef(false);
  const keysRef = useRef(new Set());
  const padPrevRef = useRef({});
  const resumingRef = useRef(false);
  const restartArmedRef = useRef(false);
  const restartArmTimerRef = useRef(0);
  const recordedRunRef = useRef(false);
  const dailyOpenRef = useRef(false); // a daily attempt is running and not yet recorded
  const dayNumberRef = useRef(dailyRunNumber());
  const [dayNumber, setDayNumber] = useState(() => dailyRunNumber());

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
    setHud({
      status: st.status,
      mode: st.mode,
      wave: st.wave,
      score: st.score,
      alive: aliveServerCount(st),
      charges: st.relays.map((r) => r.charge),
      shareLine:
        st.status === 'gameover'
          ? buildDefenseShareLine({
              mode: st.mode,
              dayNumber: dayNumberRef.current,
              wave: st.wave,
              servers: st.waveStartServers || st.servers,
              score: st.score
            })
          : ''
    });
    if (st.bestScore > readStoredBest()) {
      writeStoredBest(st.bestScore);
      setBestScore(st.bestScore);
    }
  }, []);

  // Closes an open daily attempt (game over, restart, leaving the page).
  const closeDailyAttempt = useCallback((st) => {
    if (!dailyOpenRef.current || !st || st.mode !== 'daily') return;
    dailyOpenRef.current = false;
    setDaily(recordDailyAttempt(DEFENSE_GAME_ID, st.score));
  }, []);

  const recordRunIfNeeded = useCallback(
    (st) => {
      if (st.mode === 'daily') {
        closeDailyAttempt(st);
        return;
      }
      if (recordedRunRef.current || st.score <= 0) return;
      recordedRunRef.current = true;
      onRecordHighScore?.(DEFENSE_GAME_ID, st.score);
    },
    [closeDailyAttempt, onRecordHighScore]
  );

  const startRun = useCallback(
    (mode) => {
      const prev = stateRef.current;
      if (prev && (prev.status === 'playing' || prev.status === 'paused')) closeDailyAttempt(prev);
      disarmRestart();
      cancelResumeCountdown();
      setShareMsg('');
      let seed;
      if (mode === 'daily') {
        const today = loadDailyRun(DEFENSE_GAME_ID);
        setDaily(today);
        if (today.left <= 0) return;
        startDailyAttempt(DEFENSE_GAME_ID); // counts now: a reload mid-run can't refund it
        dayNumberRef.current = dailyRunNumber();
        setDayNumber(dayNumberRef.current);
        seed = dailySeed(DEFENSE_GAME_ID);
        dailyOpenRef.current = true;
      } else {
        seed = randomSeed();
      }
      onRunRestart?.(DEFENSE_GAME_ID);
      recordedRunRef.current = false;
      fxRef.current = { particles: [], texts: [] };
      const next = createDefenseState({
        seed,
        mode,
        bestScore: Math.max(bestScore, readStoredBest()),
        status: 'playing'
      });
      stateRef.current = next;
      syncHud(next);
      setAnnounce(mode === 'daily' ? `Daily Run ${dayNumberRef.current} started. Wave 1.` : 'Endless run started. Wave 1.');
      sfx.playCoinInsert?.();
    },
    [bestScore, cancelResumeCountdown, closeDailyAttempt, disarmRestart, onRunRestart, syncHud]
  );

  const handleRestartRun = useCallback(() => {
    const st = stateRef.current;
    const isMidRun = Boolean(st && (st.status === 'playing' || st.status === 'paused'));
    if (!isMidRun || restartArmedRef.current) {
      startRun(st?.mode || 'endless');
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

  const completeResumeCountdown = useCallback(() => {
    resumingRef.current = false;
    setResuming(false);
    const st = stateRef.current;
    if (st && st.status === 'paused') {
      st.status = 'playing';
      syncHud(st);
    }
  }, [syncHud]);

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

  const backToTitle = useCallback(() => {
    const st = stateRef.current;
    if (st && (st.status === 'playing' || st.status === 'paused')) closeDailyAttempt(st);
    disarmRestart();
    cancelResumeCountdown();
    if (st) {
      st.status = 'title';
      syncHud(st);
    }
    setDaily(loadDailyRun(DEFENSE_GAME_ID));
  }, [cancelResumeCountdown, closeDailyAttempt, disarmRestart, syncHud]);

  const tryFire = useCallback((x, y, relayIdx = null) => {
    const st = stateRef.current;
    if (!st || st.status !== 'playing' || resumingRef.current) return;
    const shot = fireBurst(st, x, y, relayIdx);
    if (shot) {
      sfx.playClick?.();
      haptic('tick');
    } else {
      sfx.playToggle?.();
    }
  }, []);

  // Leaving the page mid-daily still uses up that attempt.
  useEffect(() => () => closeDailyAttempt(stateRef.current), [closeDailyAttempt]);

  // Auto-pause on tab hide or window blur
  useEffect(() => {
    const pauseIfPlaying = () => {
      cancelResumeCountdown();
      keysRef.current.clear();
      const st = stateRef.current;
      if (st && st.status === 'playing') {
        st.status = 'paused';
        syncHud(st);
      }
    };
    const handleVisibility = () => {
      if (document.hidden) pauseIfPlaying();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', pauseIfPlaying);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', pauseIfPlaying);
    };
  }, [cancelResumeCountdown, syncHud]);

  // Keyboard: arrows/WASD aim, Space/Enter/F fire (nearest relay), Z/X/C fire from left/middle/right relay
  useEffect(() => {
    const AIM_KEYS = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'];
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const st = stateRef.current;
      if (!st) return;
      const key = e.key;
      const lower = key.toLowerCase();

      if (lower === 'p' || key === 'Escape') {
        if (st.status === 'playing' || st.status === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }
      if (lower === 'r' && st.status !== 'title') {
        e.preventDefault();
        handleRestartRun();
        return;
      }
      if ((key === 'Enter' || key === ' ') && (st.status === 'title' || st.status === 'gameover')) {
        // let focused buttons handle their own activation
        if (tag === 'BUTTON') return;
        e.preventDefault();
        startRun(st.mode || 'endless');
        return;
      }
      if (st.status !== 'playing') return;
      if (AIM_KEYS.includes(lower)) {
        e.preventDefault();
        keysRef.current.add(lower);
        showCursorRef.current = true;
        return;
      }
      if (e.repeat) return;
      if (key === ' ' || key === 'Enter' || lower === 'f') {
        e.preventDefault();
        showCursorRef.current = true;
        tryFire(cursorRef.current.x, cursorRef.current.y);
      } else if (lower === 'z' || lower === 'x' || lower === 'c') {
        e.preventDefault();
        showCursorRef.current = true;
        tryFire(cursorRef.current.x, cursorRef.current.y, { z: 0, x: 1, c: 2 }[lower]);
      }
    };
    const handleKeyUp = (e) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleRestartRun, startRun, togglePause, tryFire]);

  // Main loop: simulation, gamepad, particles, draw
  useEffect(() => {
    if (!stateRef.current) {
      stateRef.current = createDefenseState({ seed: 1, mode: 'endless', status: 'title', bestScore: readStoredBest() });
    }
    if (!backdropRef.current) backdropRef.current = buildBackdrop();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const dpr = Math.min(2, Math.max(1, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1));
    if (canvas) {
      canvas.width = Math.round(DEFENSE_W * dpr);
      canvas.height = Math.round(DEFENSE_H * dpr);
    }

    let rafId = 0;
    let lastTs = performance.now();
    let hudClock = 0;
    let modeClock = 1;
    let reduceMotion = false;
    let lite = false;

    const spawnParticles = (x, y, colour, n) => {
      const fx = fxRef.current;
      const cap = lite ? PARTICLE_CAP_LITE : PARTICLE_CAP;
      const count = reduceMotion ? Math.ceil(n / 2) : n;
      for (let i = 0; i < count && fx.particles.length < cap; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const sp = 30 + Math.random() * 90;
        fx.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5, maxLife: 0.5, colour });
      }
    };
    const addText = (text, x, y, colour, big = false) => {
      const fx = fxRef.current;
      if (fx.texts.length > 10) fx.texts.shift();
      fx.texts.push({ text, x, y, colour, big, life: big ? 1.2 : 0.7, maxLife: big ? 1.2 : 0.7 });
    };

    const pollGamepad = (st, dt) => {
      if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
      let pad = null;
      try {
        pad = navigator.getGamepads()?.[0];
      } catch {
        return;
      }
      if (!pad) return;
      const prev = padPrevRef.current;
      const pressed = (i) => Boolean(pad.buttons?.[i]?.pressed);
      const edge = (i) => pressed(i) && !prev[i];
      if (edge(9) && (st.status === 'playing' || st.status === 'paused')) togglePause();
      if (st.status === 'playing') {
        let ax = pad.axes?.[0] || 0;
        let ay = pad.axes?.[1] || 0;
        if (pressed(14)) ax = -1;
        if (pressed(15)) ax = 1;
        if (pressed(12)) ay = -1;
        if (pressed(13)) ay = 1;
        if (Math.abs(ax) > 0.2 || Math.abs(ay) > 0.2) {
          showCursorRef.current = true;
          const c = cursorRef.current;
          c.x = Math.max(6, Math.min(DEFENSE_W - 6, c.x + ax * CURSOR_SPEED * 1.2 * dt));
          c.y = Math.max(DEFENSE_MIN_TARGET_Y, Math.min(DEFENSE_MAX_TARGET_Y, c.y + ay * CURSOR_SPEED * 1.2 * dt));
        }
        if (edge(0)) tryFire(cursorRef.current.x, cursorRef.current.y);
        if (edge(2)) tryFire(cursorRef.current.x, cursorRef.current.y, 0);
        if (edge(3)) tryFire(cursorRef.current.x, cursorRef.current.y, 1);
        if (edge(1)) tryFire(cursorRef.current.x, cursorRef.current.y, 2);
      }
      const next = {};
      for (const i of [0, 1, 2, 3, 9]) next[i] = pressed(i);
      padPrevRef.current = next;
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const st = stateRef.current;

      modeClock += dt;
      if (modeClock >= 1) {
        modeClock = 0;
        reduceMotion = isReducedMotionActive() || isJuiceDisabled();
        lite = isLitePerf(canvas);
      }

      if (st) {
        pollGamepad(st, dt);

        if (st.status === 'playing' && !resumingRef.current) {
          const keys = keysRef.current;
          if (keys.size > 0) {
            const c = cursorRef.current;
            const dx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
            const dy = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0);
            c.x = Math.max(6, Math.min(DEFENSE_W - 6, c.x + dx * CURSOR_SPEED * dt));
            c.y = Math.max(DEFENSE_MIN_TARGET_Y, Math.min(DEFENSE_MAX_TARGET_Y, c.y + dy * CURSOR_SPEED * dt));
          }
        }

        const { events } = resumingRef.current ? { events: [] } : stepDefenseState(st, dt);
        let chainSoundsThisFrame = 0;
        for (const ev of events) {
          if (ev.type === 'burst') {
            spawnParticles(ev.x, ev.y, '#19f0ff', 6);
          } else if (ev.type === 'pop') {
            spawnParticles(ev.x, ev.y, CHAIN_COLOURS[Math.min(ev.depth, CHAIN_COLOURS.length - 1)], 8);
            addText(`+${ev.points}${ev.chainMult > 1 ? ` ×${ev.chainMult}` : ''}`, ev.x, ev.y - 10, '#fef08a');
            if (chainSoundsThisFrame < 2) {
              chainSoundsThisFrame += 1;
              sfx.playBubblePop?.(ev.depth - 1);
            }
          } else if (ev.type === 'hit') {
            spawnParticles(ev.x, ev.y, '#f5d0fe', 4);
            addText('CRACK', ev.x, ev.y - 14, '#f5d0fe');
          } else if (ev.type === 'combo') {
            if (ev.count === 3 || ev.count === 5 || ev.count >= 7) {
              addText(ev.count >= 5 ? `MEGA COMBO ×${ev.count}` : `COMBO ×${ev.count}`, DEFENSE_W / 2, 150, '#ff2e88', true);
              if (ev.count >= 5) haptic('double');
            }
          } else if (ev.type === 'split') {
            spawnParticles(ev.x, ev.y, '#facc15', 5);
            addText('REPLY-ALL!', ev.x, ev.y - 12, '#facc15');
          } else if (ev.type === 'server_lost') {
            spawnParticles(ev.x, ev.y - 14, '#ef4444', 16);
            addText('SERVER DOWN', ev.x, ev.y - 44, '#ef4444');
            sfx.playDamageGong?.();
            haptic('fail');
            if (!reduceMotion && !lite) shake(stageRef.current, 3);
            setAnnounce(`Server down. ${aliveServerCount(st)} left.`);
          } else if (ev.type === 'ground_hit') {
            spawnParticles(ev.x, ev.y - 4, '#9ca3af', 5);
          } else if (ev.type === 'wave_clear') {
            sfx.playLevelUp?.();
            haptic('win');
            setAnnounce(`Wave ${ev.wave} clear. ${ev.alive} servers left.`);
          } else if (ev.type === 'wave_start') {
            setAnnounce(`Wave ${ev.wave}.`);
          } else if (ev.type === 'gameover') {
            sfx.playSadTrombone?.();
            recordRunIfNeeded(st);
            setAnnounce(`Feed overrun on wave ${ev.wave}. Score ${ev.score.toLocaleString('en-GB')}.`);
          }
        }

        // particles + texts
        const fx = fxRef.current;
        for (let i = fx.particles.length - 1; i >= 0; i -= 1) {
          const p = fx.particles[i];
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 120 * dt;
          if (p.life <= 0) fx.particles.splice(i, 1);
        }
        for (let i = fx.texts.length - 1; i >= 0; i -= 1) {
          fx.texts[i].life -= dt;
          if (fx.texts[i].life <= 0) fx.texts.splice(i, 1);
        }

        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawFrame(ctx, st, fx, {
            backdrop: backdropRef.current,
            reduceMotion,
            lite,
            cursor: cursorRef.current,
            showCursor: showCursorRef.current
          });
        }

        hudClock += dt;
        if (events.length > 0 || hudClock >= 0.15) {
          hudClock = 0;
          syncHud(st);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [recordRunIfNeeded, syncHud, togglePause, tryFire]);

  const toLogical = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * DEFENSE_W,
      y: ((e.clientY - rect.top) / rect.height) * DEFENSE_H
    };
  };

  const handlePointerDown = (e) => {
    const pt = toLogical(e);
    if (!pt) return;
    e.preventDefault();
    cursorRef.current = { x: pt.x, y: Math.max(DEFENSE_MIN_TARGET_Y, Math.min(DEFENSE_MAX_TARGET_Y, pt.y)) };
    showCursorRef.current = e.pointerType !== 'touch';
    tryFire(pt.x, pt.y);
  };

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    const pt = toLogical(e);
    if (!pt) return;
    cursorRef.current = { x: pt.x, y: Math.max(DEFENSE_MIN_TARGET_Y, Math.min(DEFENSE_MAX_TARGET_Y, pt.y)) };
    showCursorRef.current = true;
  };

  const handleShare = async () => {
    const text = hud.shareLine;
    if (!text) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share(nativeSharePayload({ title: 'Meme Defense', text, url: SHARE_PATH }));
        setShareMsg('Shared!');
        return;
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard?.writeText(ensureShareUrlInText(text, SHARE_PATH));
      setShareMsg('Copied!');
    } catch {
      setShareMsg('Copy failed');
    }
  };

  const isRun = hud.status === 'playing' || hud.status === 'paused';
  const best = Math.max(bestScore, hud.score);

  return (
    <GameShell
      title="🛡️ MEME DEFENSE"
      eyebrow="Feed Defense · Free Cabinet"
      titleBadge="FREE"
      showWallet={false}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      onBack={onBackToFeed}
      sharePath={SHARE_PATH}
      extraBadges={
        onOpenLeaderboard ? (
          <button
            type="button"
            className="tm-shell-badge tm-shell-badge-free"
            style={{ cursor: 'pointer', borderColor: 'rgba(250, 204, 21, 0.5)', color: 'var(--tm-amber)' }}
            onClick={onOpenLeaderboard}
            title="Open Meme Defense Leaderboard"
            data-testid="defense-leaderboard-btn"
          >
            🏆 Leaderboard
          </button>
        ) : null
      }
      howToPlay={[
        'Cringe is falling on the meme feed. Tap the sky to send a neon burst up from the nearest relay. Anything inside the ring pops.',
        'Popped threats burst too, so line them up for chain reactions. Each link in a chain scores more (up to ×6).',
        'Spam envelopes split into three part-way down, bot cubes zig-zag, and mega-cringe needs two bursts.',
        'Each relay has limited charge per wave. Surviving servers and spare charge pay a bonus. Every 4th wave reboots a server.',
        'Keyboard: arrows/WASD aim, Space fires, Z/X/C pick a relay, P pauses. Gamepad: stick aims, A fires.',
        'Daily Run: the same waves for everyone today, 3 attempts, best counts. Endless saves your best score on this device.'
      ]}
    >
      <div className="tm-defense-wrap" data-testid="meme-defense-cabinet">
        <div className="tm-defense-hud" aria-label="Meme Defense status">
          <div className="tm-defense-hud-cell">
            <span className="tm-defense-label">SCORE</span>
            <strong data-testid="defense-score">{hud.score.toLocaleString('en-GB')}</strong>
          </div>
          <div className="tm-defense-hud-cell">
            <span className="tm-defense-label">WAVE</span>
            <strong>{hud.wave}</strong>
          </div>
          <div className="tm-defense-hud-cell">
            <span className="tm-defense-label">SERVERS</span>
            <strong>{hud.alive}/6</strong>
          </div>
          <div className="tm-defense-hud-cell tm-defense-hud-actions">
            {isRun && (
              <button
                type="button"
                className="tm-btn tm-defense-mini-btn"
                onClick={togglePause}
                aria-label={hud.status === 'paused' ? 'Resume' : 'Pause'}
                data-testid="defense-pause-btn"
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
            )}
            {hud.status !== 'title' && (
              <button
                type="button"
                className="tm-btn tm-defense-mini-btn"
                onClick={handleRestartRun}
                aria-label={restartArmed ? 'Confirm restart' : 'Restart run'}
                data-restart-armed={restartArmed ? 'true' : 'false'}
                data-testid="defense-restart-btn"
              >
                {restartArmed ? 'Confirm?' : '↺'}
              </button>
            )}
          </div>
        </div>

        <div className="tm-defense-stage" ref={stageRef}>
          <canvas
            ref={canvasRef}
            width={DEFENSE_W}
            height={DEFENSE_H}
            className="tm-defense-canvas"
            data-testid="meme-defense-canvas"
            aria-label="Meme Defense playfield. Tap to fire a burst."
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onContextMenu={(e) => e.preventDefault()}
          />

          {hud.status === 'title' && (
            <div className="tm-defense-overlay" data-testid="defense-title-overlay">
              <h3>MEME DEFENSE</h3>
              <p>
                Cringe is raining on the feed. Tap the sky to pop neon bursts and chain them before
                they hit your servers.
              </p>
              <div className="tm-defense-overlay-actions">
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  data-testid="defense-start-endless-btn"
                  onClick={() => startRun('endless')}
                >
                  ▶ ENDLESS
                </button>
                <button
                  type="button"
                  className="tm-btn"
                  data-testid="defense-start-daily-btn"
                  onClick={() => startRun('daily')}
                  disabled={daily.left <= 0}
                >
                  📅 DAILY RUN #{dayNumber}
                </button>
              </div>
              <p className="tm-defense-small">
                Daily: {daily.left}/3 attempts left · best {daily.best.toLocaleString('en-GB')}
                <br />
                Endless best {best.toLocaleString('en-GB')}
              </p>
            </div>
          )}

          <ResumeCountdown active={resuming} onComplete={completeResumeCountdown} />

          {hud.status === 'paused' && !resuming && (
            <div className="tm-defense-overlay" data-testid="defense-pause-overlay">
              <h3>PAUSED</h3>
              <div className="tm-defense-overlay-actions">
                <button type="button" className="tm-btn tm-btn-primary" onClick={togglePause}>
                  ▶ RESUME
                </button>
                <button type="button" className="tm-btn" onClick={handleRestartRun}>
                  {restartArmed ? '↺ CONFIRM RESTART' : '↺ RESTART'}
                </button>
                <button type="button" className="tm-btn" onClick={backToTitle}>
                  ☰ MENU
                </button>
              </div>
              {hud.mode === 'daily' && (
                <p className="tm-defense-small">Restarting or leaving uses up this daily attempt.</p>
              )}
            </div>
          )}

          {hud.status === 'gameover' && (
            <div className="tm-defense-overlay" data-testid="defense-gameover-overlay">
              <h3>FEED OVERRUN</h3>
              <p>
                Wave <strong>{hud.wave}</strong> · <strong>{hud.score.toLocaleString('en-GB')}</strong> pts
                {hud.mode === 'daily' ? (
                  <>
                    <br />
                    Daily #{dayNumber} best {daily.best.toLocaleString('en-GB')} · {daily.left}/3 left
                  </>
                ) : (
                  <>
                    <br />
                    Best {best.toLocaleString('en-GB')}
                  </>
                )}
              </p>
              <div className="tm-defense-share-line" data-testid="defense-share-line">
                {hud.shareLine}
              </div>
              <div className="tm-defense-overlay-actions">
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  data-testid="defense-retry-btn"
                  onClick={() => startRun(hud.mode === 'daily' && daily.left > 0 ? 'daily' : 'endless')}
                >
                  ▶ {hud.mode === 'daily' && daily.left > 0 ? 'TRY AGAIN' : 'PLAY ENDLESS'}
                </button>
                <button type="button" className="tm-btn" data-testid="defense-share-btn" onClick={handleShare}>
                  {shareMsg || '📤 SHARE'}
                </button>
                {onOpenLeaderboard && (
                  <button type="button" className="tm-btn" onClick={onOpenLeaderboard}>
                    🏆 SCORES
                  </button>
                )}
                <button type="button" className="tm-btn" onClick={backToTitle}>
                  ☰ MENU
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="tm-defense-relays" aria-label="Relay charge">
          {['L', 'M', 'R'].map((name, i) => (
            <span key={name} className={hud.charges[i] > 0 ? '' : 'empty'}>
              {name} ⚡{hud.charges[i]}
            </span>
          ))}
        </div>

        <p className="tm-defense-controls-note">
          Free Cabinet · Tap to burst · Arrows + Space · Z/X/C relays · Gamepad
        </p>
        <div className="tm-defense-sr" aria-live="polite" role="status">
          {announce}
        </div>
      </div>
    </GameShell>
  );
}

