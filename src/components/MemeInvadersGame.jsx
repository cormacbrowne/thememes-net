import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameShell from './GameShell';
import BattleLinkChip from './BattleLinkChip';
import ResumeCountdown from './ui/ResumeCountdown';
import { sfx } from '../utils/soundEngine';
import {
  INVADERS_WIDTH,
  INVADERS_HEIGHT,
  INVADER_BEST_SCORE_KEY,
  SHIELD_ROWS,
  SHIELD_COLS,
  SHIELD_CELL_W,
  SHIELD_CELL_H,
  PLAYER_WIDTH,
  PLAYER_HEIGHT,
  COMBO_STEP,
  POWERUP_TYPES,
  INVADER_ROW_TIERS,
  comboMultiplier,
  createInitialInvadersState,
  selectDailyTopApprovedMeme,
  stepInvadersState
} from '../utils/memeInvadersEngine';
import { isJuiceDisabled } from '../utils/juice';
import './MemeInvadersGame.css';

const STAR_FIELD = Array.from({ length: 56 }, (_, idx) => ({
  x: ((idx * 109) % INVADERS_WIDTH) + 4,
  y: ((idx * 173) % (INVADERS_HEIGHT - 80)) + 16,
  size: (idx % 3) + 1,
  speed: 14 + (idx % 4) * 10
}));

// 11 x 5 pixel cannon (4px cells = 44 x 20, the engine's PLAYER_WIDTH x PLAYER_HEIGHT)
const SHIP_PIXELS = ['.....X.....', '....XXX....', '.XXXXXXXXX.', 'XXXXXXXXXXX', 'XX.XXXXX.XX'];

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

const ROASTS = [
  [1000, ['The invaders thank you for your participation.', 'Bold strategy: let them win. Interesting.']],
  [5000, ['Respectable. Your mum would put this on the fridge.', 'Solid. The frogs are mildly concerned.']],
  [15000, ['Certified invader menace. They write songs about you.', 'The algorithm is scared of you now.']],
  [Infinity, ['Absolute legend. The frogs have filed a complaint.', 'Main character energy. Screenshot this.']]
];

function pickRoast(score) {
  const tier = ROASTS.find(([max]) => score < max) || ROASTS[ROASTS.length - 1];
  return tier[1][Math.floor(Math.random() * tier[1].length)];
}

function readStoredBest() {
  try {
    return Math.max(0, Number(localStorage.getItem(INVADER_BEST_SCORE_KEY) || 0));
  } catch {
    return 0;
  }
}

function writeStoredBest(score) {
  try {
    localStorage.setItem(INVADER_BEST_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // ignore storage quota errors
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSpeechBubble(ctx, cx, bottomY, text) {
  ctx.font = 'bold 11px "Oxanium", "Courier New", monospace';
  const w = Math.min(200, ctx.measureText(text).width + 14);
  const h = 20;
  const x = Math.max(4, Math.min(INVADERS_WIDTH - w - 4, cx - w / 2));
  const y = Math.max(4, bottomY - h - 7);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.beginPath();
  const tx = Math.max(x + 8, Math.min(x + w - 8, cx));
  ctx.moveTo(tx - 5, y + h - 1);
  ctx.lineTo(tx + 5, y + h - 1);
  ctx.lineTo(tx, y + h + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0b1024';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
}

function drawInvadersFrame(ctx, state, bossImg, opts = {}) {
  if (!ctx || !state) return;
  const { scale = 1, juice = true, duck = false } = opts;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, INVADERS_HEIGHT);
  bg.addColorStop(0, '#05060f');
  bg.addColorStop(0.6, '#0b1024');
  bg.addColorStop(1, '#1a0830');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, INVADERS_WIDTH, INVADERS_HEIGHT);

  // Screen shake (skipped in calm / reduced-motion / lite mode)
  const shake = juice ? state.shake || 0 : 0;
  ctx.save();
  if (shake > 0) {
    const mag = Math.min(1, shake) * 9;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  const t = state.animClock || 0;
  for (let i = 0; i < STAR_FIELD.length; i += 1) {
    const star = STAR_FIELD[i];
    const sy = (star.y + t * star.speed) % (INVADERS_HEIGHT - 40);
    ctx.fillStyle = i % 5 === 0 ? 'rgba(0, 243, 255, 0.5)' : 'rgba(226, 232, 240, 0.35)';
    ctx.fillRect(star.x, sy, star.size, star.size);
  }

  // Synthwave perspective floor behind the shields
  const horizon = 430;
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.16)';
  ctx.lineWidth = 1;
  for (let i = -8; i <= 8; i += 1) {
    ctx.beginPath();
    ctx.moveTo(INVADERS_WIDTH / 2 + i * 14, horizon);
    ctx.lineTo(INVADERS_WIDTH / 2 + i * 70, INVADERS_HEIGHT);
    ctx.stroke();
  }
  const scroll = (t * 0.6) % 1;
  for (let i = 0; i < 7; i += 1) {
    const f = (i + scroll) / 7;
    const y = horizon + (INVADERS_HEIGHT - horizon) * f * f;
    ctx.globalAlpha = 0.25 * f + 0.05;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(INVADERS_WIDTH, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(0, 243, 255, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  ctx.lineTo(INVADERS_WIDTH, horizon);
  ctx.stroke();

  // Crumbling shields
  for (let s = 0; s < state.shields.length; s += 1) {
    const sh = state.shields[s];
    for (let r = 0; r < SHIELD_ROWS; r += 1) {
      for (let c = 0; c < SHIELD_COLS; c += 1) {
        if (!sh.cells[r][c]) continue;
        ctx.fillStyle = r < 2 ? '#4ade80' : '#22d3ee';
        ctx.fillRect(
          sh.x + c * SHIELD_CELL_W,
          sh.y + r * SHIELD_CELL_H,
          SHIELD_CELL_W - 1,
          SHIELD_CELL_H - 1
        );
      }
    }
  }

  // Mystery Bonus Saucer
  if (state.saucer) {
    const sx = state.saucer.x;
    const sy = state.saucer.y;
    ctx.fillStyle = 'rgba(244, 114, 182, 0.28)';
    ctx.beginPath();
    ctx.ellipse(sx + 23, sy + 12, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '24px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff'; // colour emoji inherit fillStyle alpha in Chrome
    ctx.fillText('🛸', sx + 23, sy + 12);
    ctx.font = 'bold 9px "Oxanium", "Courier New", monospace';
    ctx.fillStyle = '#f9a8d4';
    ctx.fillText('???', sx + 23, sy + 30);
  }

  // Every 5th wave Boss built from day's top approved meme thumbnail
  if (state.boss && state.boss.hp > 0) {
    const boss = state.boss;
    ctx.save();
    const rage = boss.enraged && Math.floor(t * 8) % 2 === 0;
    ctx.fillStyle = boss.hitFlash > 0 ? '#fef08a' : '#1e1b4b';
    ctx.strokeStyle = boss.hitFlash > 0 ? '#ffffff' : rage ? '#ef4444' : '#facc15';
    ctx.lineWidth = boss.enraged ? 4 : 3;
    ctx.fillRect(boss.x - 4, boss.y - 4, boss.width + 8, boss.height + 8);
    ctx.strokeRect(boss.x - 4, boss.y - 4, boss.width + 8, boss.height + 8);

    if (bossImg && bossImg.complete && bossImg.naturalWidth > 0) {
      ctx.drawImage(bossImg, boss.x, boss.y, boss.width, boss.height);
    } else {
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(boss.x, boss.y, boss.width, boss.height);
      ctx.font = '38px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👑', boss.x + boss.width / 2, boss.y + boss.height / 2);
    }
    if (boss.enraged) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.fillRect(boss.x, boss.y, boss.width, boss.height);
      ctx.font = '22px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('😡', boss.x + boss.width - 4, boss.y + 4);
    }

    // Boss HP bar
    const hpRatio = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(boss.x, boss.y - 16, boss.width, 8);
    ctx.fillStyle = hpRatio > 0.5 ? '#facc15' : '#ef4444';
    ctx.fillRect(boss.x, boss.y - 16, boss.width * hpRatio, 8);
    ctx.restore();
    if (state.taunt && state.taunt.invId === 'boss') {
      drawSpeechBubble(ctx, boss.x + boss.width / 2, boss.y - 20, state.taunt.text);
    }
  }

  // Invaders: 2-frame march wiggle, glow, golden shimmer, dive trails
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tilt = (state.marchStep || 0) % 2 === 0 ? -0.12 : 0.12;
  let talker = null;
  for (let i = 0; i < state.invaders.length; i += 1) {
    const inv = state.invaders[i];
    if (!inv.alive) continue;
    const cx = inv.x + inv.width / 2;
    const cy = inv.y + inv.height / 2;
    if (cy < -30) continue;
    if (state.taunt && state.taunt.invId === inv.id) talker = inv;
    ctx.fillStyle = inv.golden ? 'rgba(250, 204, 21, 0.35)' : `${inv.color}26`;
    ctx.beginPath();
    ctx.arc(cx, cy, inv.golden ? 20 + Math.sin(t * 9) * 3 : 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    if (inv.diving && inv.diving.phase === 'dive') {
      ctx.globalAlpha = 0.25;
      ctx.font = '22px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.fillText(duck ? '🦆' : inv.glyph, cx, cy - 16);
      ctx.globalAlpha = 1;
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(inv.diving ? Math.sin(t * 12) * 0.5 : tilt);
    ctx.font = '26px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.fillText(duck ? '🦆' : inv.glyph, 0, 1);
    ctx.restore();
    if (inv.golden && Math.floor(t * 6) % 2 === 0) {
      ctx.fillStyle = '#fff7c2';
      ctx.fillRect(cx + 11, cy - 15, 3, 3);
      ctx.fillRect(cx - 14, cy + 9, 2, 2);
    }
  }
  if (talker) drawSpeechBubble(ctx, talker.x + talker.width / 2, talker.y - 2, state.taunt.text);

  // Power-up capsules
  for (let i = 0; i < (state.pickups || []).length; i += 1) {
    const pk = state.pickups[i];
    const info = POWERUP_TYPES[pk.type];
    if (!info) continue;
    ctx.fillStyle = 'rgba(7, 9, 19, 0.85)';
    roundRect(ctx, pk.x, pk.y, pk.width, pk.height, 8);
    ctx.fill();
    ctx.strokeStyle = Math.floor(t * 8) % 2 === 0 ? info.color : '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '14px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(info.glyph, pk.x + pk.width / 2, pk.y + pk.height / 2 + 1);
  }

  // Player pixel cannon (blinks during brief post-hit invulnerability)
  const p = state.player;
  if (p.invulnTimer <= 0 || Math.floor(t * 14) % 2 === 0) {
    const body = p.rapidTimer > 0 ? '#facc15' : p.spreadTimer > 0 ? '#38bdf8' : '#00f3ff';
    ctx.fillStyle = `${body}33`;
    ctx.fillRect(p.x - 3, p.y + 6, PLAYER_WIDTH + 6, PLAYER_HEIGHT - 2);
    ctx.fillStyle = body;
    for (let r = 0; r < SHIP_PIXELS.length; r += 1) {
      for (let c = 0; c < SHIP_PIXELS[r].length; c += 1) {
        if (SHIP_PIXELS[r][c] === 'X') ctx.fillRect(p.x + c * 4, p.y + r * 4, 4, 4);
      }
    }
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(p.x + 20, p.y, 4, 6);
    // engine flicker
    ctx.fillStyle = Math.floor(t * 20) % 2 === 0 ? '#f472b6' : '#facc15';
    ctx.fillRect(p.x + 8, p.y + PLAYER_HEIGHT, 4, 3);
    ctx.fillRect(p.x + 32, p.y + PLAYER_HEIGHT, 4, 3);
    if (p.bubble) {
      ctx.strokeStyle = `rgba(34, 211, 238, ${0.55 + Math.sin(t * 6) * 0.25})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x + PLAYER_WIDTH / 2, p.y + 9, 32, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Player & Enemy Lasers (soft glow + bright core)
  const laser = p.rapidTimer > 0 ? '#facc15' : '#38bdf8';
  for (let i = 0; i < state.playerBullets.length; i += 1) {
    const b = state.playerBullets[i];
    ctx.fillStyle = `${laser}40`;
    ctx.fillRect(b.x - 3, b.y - 2, b.width + 6, b.height + 4);
    ctx.fillStyle = laser;
    ctx.fillRect(b.x, b.y, b.width, b.height);
  }
  for (let i = 0; i < state.enemyBullets.length; i += 1) {
    const eb = state.enemyBullets[i];
    const col = eb.color || '#fb7185';
    ctx.fillStyle = `${col}40`;
    ctx.fillRect(eb.x - 3, eb.y - 2, eb.width + 6, eb.height + 4);
    ctx.fillStyle = col;
    ctx.fillRect(eb.x, eb.y, eb.width, eb.height);
  }

  // Explosion particles
  for (let i = 0; i < state.particles.length; i += 1) {
    const pt = state.particles[i];
    const sz = pt.size || 4;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color || '#facc15';
    ctx.fillRect(pt.x - sz / 2, pt.y - sz / 2, sz, sz);
  }
  ctx.globalAlpha = 1;

  // Floating score popups
  for (let i = 0; i < (state.popups || []).length; i += 1) {
    const pop = state.popups[i];
    ctx.globalAlpha = Math.max(0, Math.min(1, (pop.life / pop.maxLife) * 1.6));
    ctx.font = `900 ${pop.big ? 18 : 12}px "Oxanium", "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(5, 6, 15, 0.9)';
    const px = Math.max(60, Math.min(INVADERS_WIDTH - 60, pop.x));
    ctx.strokeText(pop.text, px, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, px, pop.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Fixed HUD layer (no shake): combo meter + active power-ups
  ctx.textBaseline = 'middle';
  if ((state.combo || 0) >= 2) {
    const mult = comboMultiplier(state.combo);
    ctx.font = '900 13px "Oxanium", "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = mult > 1 ? '#f472b6' : '#e0f2fe';
    ctx.fillText(`COMBO ${state.combo}${mult > 1 ? ` · x${mult}` : ''}`, 12, 52);
    const prog = (state.combo % COMBO_STEP) / COMBO_STEP;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(12, 61, 90, 4);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(12, 61, 90 * (mult >= 5 ? 1 : prog), 4);
  }
  const chips = [];
  if (p.spreadTimer > 0) chips.push(`🔱 ${Math.ceil(p.spreadTimer)}`);
  if (state.slowTimer > 0) chips.push(`🐌 ${Math.ceil(state.slowTimer)}`);
  if (p.rapidTimer > 0) chips.push(`⚡ ${Math.ceil(p.rapidTimer)}`);
  if (p.bubble) chips.push('🫧');
  if (chips.length) {
    ctx.font = 'bold 12px "Oxanium", "Apple Color Emoji", "Segoe UI Emoji", monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText(chips.join('  '), INVADERS_WIDTH - 12, 52);
  }

  if (state.slowTimer > 0) {
    ctx.fillStyle = 'rgba(168, 85, 247, 0.08)';
    ctx.fillRect(0, 0, INVADERS_WIDTH, INVADERS_HEIGHT);
  }

  // Wave/Saucer Banner
  if (state.bannerTimer > 0 && state.bannerText && state.status !== 'ready') {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 9, 19, 0.82)';
    ctx.fillRect(16, 10, INVADERS_WIDTH - 32, 30);
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.6)';
    ctx.strokeRect(16, 10, INVADERS_WIDTH - 32, 30);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 13px "Oxanium", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.bannerText.slice(0, 52), INVADERS_WIDTH / 2, 26);
    ctx.restore();
  }

  // Big-moment flash (never in calm / reduced-motion mode)
  if (juice && state.flash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.35, state.flash * 0.7)})`;
    ctx.fillRect(0, 0, INVADERS_WIDTH, INVADERS_HEIGHT);
  }
}

export default function MemeInvadersGame({
  memes = [],
  soundOn = true,
  onToggleSound,
  onRecordHighScore,
  onOpenBattle,
  onRunRestart,
  onOpenLeaderboard,
  onBackToFeed
}) {
  const topBossMeme = useMemo(() => selectDailyTopApprovedMeme(memes), [memes]);
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const bossImageRef = useRef(null);
  const recordedGameOverRef = useRef(false);
  const resumingRef = useRef(false);
  const restartArmedRef = useRef(false);
  const restartArmTimerRef = useRef(0);
  const togglePauseRef = useRef(null);
  const startRunRef = useRef(null);
  const [resuming, setResuming] = useState(false);
  const [restartArmed, setRestartArmed] = useState(false);
  const arenaRef = useRef(null);
  const scaleRef = useRef(1);
  const duckRef = useRef(false);
  const konamiRef = useRef(0);
  const airhornAtRef = useRef(-Infinity);
  const bestAtStartRef = useRef(readStoredBest());
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [endStats, setEndStats] = useState(null);

  const inputRef = useRef({
    left: false,
    right: false,
    fire: false,
    moveAxis: 0,
    targetX: null
  });

  const [hud, setHud] = useState(() => ({
    score: 0,
    wave: 1,
    lives: 3,
    status: 'ready',
    bestScore: readStoredBest(),
    bossActive: false,
    bossHp: 0,
    bossMaxHp: 0
  }));

  // Keep today's approved Top Meme image preloaded for Wave-5 Boss battles (read-only draw)
  useEffect(() => {
    if (gameRef.current === null) {
      gameRef.current = createInitialInvadersState({ topBossMeme });
      // First visit opens on the INSERT COIN attract screen, not mid-fire
      gameRef.current.status = 'ready';
    } else {
      gameRef.current.topBossMeme = topBossMeme;
    }
    if (!topBossMeme?.imageUrl || typeof Image === 'undefined') {
      bossImageRef.current = null;
      return undefined;
    }
    const img = new Image();
    img.src = topBossMeme.imageUrl;
    bossImageRef.current = img;
    return () => {
      bossImageRef.current = null;
    };
  }, [topBossMeme]);

  const syncHudFromState = useCallback((st) => {
    setHud((prev) => {
      const nextBest = Math.max(prev.bestScore, st.score);
      if (nextBest > prev.bestScore) writeStoredBest(nextBest);
      const bossActive = Boolean(st.boss && st.boss.hp > 0);
      const bossHp = bossActive ? st.boss.hp : 0;
      const bossMaxHp = bossActive ? st.boss.maxHp : 0;
      if (
        prev.score === st.score &&
        prev.wave === st.wave &&
        prev.lives === st.lives &&
        prev.status === st.status &&
        prev.bestScore === nextBest &&
        prev.bossActive === bossActive &&
        prev.bossHp === bossHp
      ) {
        return prev;
      }
      return {
        score: st.score,
        wave: st.wave,
        lives: st.lives,
        status: st.status,
        bestScore: nextBest,
        bossActive,
        bossHp,
        bossMaxHp
      };
    });
  }, []);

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
    onRunRestart?.('invaders');
    sfx.playToggle?.();
    recordedGameOverRef.current = false;
    inputRef.current.targetX = null;
    const fresh = createInitialInvadersState({ memes });
    fresh.duckMode = duckRef.current;
    gameRef.current = fresh;
    bestAtStartRef.current = readStoredBest();
    setEndStats(null);
    syncHudFromState(fresh);
  }, [cancelResumeCountdown, disarmRestart, memes, onRunRestart, syncHudFromState]);

  // INSERT COIN: leave the attract screen and start wave 1
  const startRun = useCallback(() => {
    const st = gameRef.current;
    if (!st || st.status !== 'ready') return false;
    st.status = 'playing';
    bestAtStartRef.current = readStoredBest();
    sfx.playCoinInsert?.();
    syncHudFromState(st);
    return true;
  }, [syncHudFromState]);

  const handleRestartRun = useCallback(() => {
    const st = gameRef.current;
    if (st?.status === 'ready') {
      startRun();
      return;
    }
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
  }, [executeRestartRun, startRun]);

  const handleTogglePause = useCallback(() => {
    const st = gameRef.current;
    if (!st || st.status === 'gameover' || st.status === 'ready') return;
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

  useEffect(() => {
    startRunRef.current = startRun;
  }, [startRun]);

  // Auto-pause on tab hide / window blur per P2 spec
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

  // Keyboard controls (Arrows / A-D / Space / P / R)
  useEffect(() => {
    const onKeyDown = (e) => {
      // Secret cheat code (cosmetic only, scores unaffected): DUCK MODE
      const want = KONAMI[konamiRef.current];
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      konamiRef.current = key === want ? konamiRef.current + 1 : key === KONAMI[0] ? 1 : 0;
      if (konamiRef.current === KONAMI.length) {
        konamiRef.current = 0;
        duckRef.current = !duckRef.current;
        const st = gameRef.current;
        if (st) {
          st.duckMode = duckRef.current;
          st.bannerText = duckRef.current ? '🦆 CHEAT CODE: DUCK MODE ON' : 'DUCK MODE OFF. BORING.';
          st.bannerTimer = 2.4;
        }
        sfx.playRubberDuck?.();
      }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', ' '].includes(e.key)) {
        const tag = document.activeElement?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
        }
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        inputRef.current.targetX = null;
        inputRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        inputRef.current.targetX = null;
        inputRef.current.right = true;
      } else if (e.key === 'Enter') {
        // Enter only starts from the attract screen; it never holds the trigger down
        if (gameRef.current?.status === 'ready') startRun();
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (gameRef.current?.status === 'ready') {
          if (e.key !== 'ArrowUp') startRun();
          return;
        }
        if (gameRef.current?.status === 'paused') {
          startResumeCountdown();
          return;
        }
        inputRef.current.fire = true;
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        handleTogglePause();
      } else if (e.key === 'r' || e.key === 'R') {
        handleRestartRun();
      }
    };
    const onKeyUp = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        inputRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        inputRef.current.right = false;
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        inputRef.current.fire = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleRestartRun, handleTogglePause, startResumeCountdown, startRun]);

  // Main 60fps requestAnimationFrame loop + Gamepad API polling
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let pauseDebounce = 0;

    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      pauseDebounce = Math.max(0, pauseDebounce - dt);

      const st = gameRef.current;
      const inp = { ...inputRef.current };

      // Gamepad API polling (left stick + d-pad + A/X fire + Start pause)
      if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
        try {
          const pads = navigator.getGamepads() || [];
          for (let g = 0; g < pads.length; g += 1) {
            const pad = pads[g];
            if (!pad || !pad.connected) continue;
            const axis = Number(pad.axes?.[0] || 0);
            const dLeft = Boolean(pad.buttons?.[14]?.pressed);
            const dRight = Boolean(pad.buttons?.[15]?.pressed);
            const gpFire = Boolean(pad.buttons?.[0]?.pressed || pad.buttons?.[2]?.pressed);
            const gpPause = Boolean(pad.buttons?.[9]?.pressed);
            if (Math.abs(axis) > 0.2) inp.moveAxis = axis;
            if (dLeft) inp.left = true;
            if (dRight) inp.right = true;
            if (gpFire && st?.status === 'ready') startRunRef.current?.();
            else if (gpFire) inp.fire = true;
            if (gpPause && pauseDebounce <= 0 && st && st.status !== 'gameover') {
              togglePauseRef.current?.();
              pauseDebounce = 0.35;
            }
            break;
          }
        } catch {
          // ignore sandboxed gamepad access errors
        }
      }

      if (st && st.status === 'playing') {
        stepInvadersState(st, inp, dt);
        let hitPlayed = false;
        const flawlessNow = st.sfxEvents.includes('flawless');
        for (let e = 0; e < st.sfxEvents.length; e += 1) {
          const ev = st.sfxEvents[e];
          // Audio sign-off: a flawless clear plays only the level-up, not jackpot on top
          if (ev === 'waveClear' && flawlessNow) continue;
          if (ev === 'shoot') sfx.playPop?.(1);
          else if (ev === 'hit' && !hitPlayed) {
            hitPlayed = true;
            if (st.duckMode) sfx.playRubberDuck?.();
            else sfx.playPop?.(Math.min(9, 2 + Math.floor((st.combo || 0) / 2)));
          } else if (ev.startsWith('march')) sfx.playInvaderMarch?.(Number(ev.slice(5)));
          else if (ev === 'saucer' || ev === 'bossDefeated' || ev === 'waveClear' || ev === 'golden') {
            sfx.playJackpot?.();
          } else if (ev === 'bossAppear') sfx.playPoliceSiren?.();
          else if (ev === 'enrage') sfx.playAnimeShock?.();
          else if (ev === 'dive') sfx.playSlideWhistle?.(false);
          else if (ev === 'pickup') sfx.playPowerUpCollect?.();
          else if (ev === 'nuke') sfx.playSpecialBomb?.();
          else if (ev === 'bubblePop') sfx.playBubblePop?.(2);
          else if (ev === 'extraLife' || ev === 'flawless') sfx.playLevelUp?.();
          else if (ev === 'comboBig') {
            // Airhorn is loud: at most once every 8 s
            if (now - airhornAtRef.current > 8000) {
              airhornAtRef.current = now;
              sfx.playAirhorn?.();
            }
          }
          else if (ev === 'playerHit') sfx.playDamageGong?.();
          else if (ev === 'gameOver') sfx.playSadTrombone?.();
        }

        if (st.status === 'gameover' && !recordedGameOverRef.current) {
          recordedGameOverRef.current = true;
          setEndStats({
            accuracy: st.shotsFired > 0 ? Math.min(100, Math.round((st.shotsHit / st.shotsFired) * 100)) : 0,
            bestCombo: st.bestCombo || 0,
            kills: st.kills || 0,
            newBest: st.score > bestAtStartRef.current && st.score > 0,
            roast: pickRoast(st.score)
          });
          if (st.score > 0 && onRecordHighScore) {
            onRecordHighScore('invaders', st.score);
          }
        }
        syncHudFromState(st);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext?.('2d');
      drawInvadersFrame(ctx, st, bossImageRef.current, {
        scale: scaleRef.current,
        juice: !isJuiceDisabled(),
        duck: Boolean(st?.duckMode)
      });

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [onRecordHighScore, syncHudFromState]);

  // Fill the arena with the biggest 4:5 screen that fits, and keep the canvas pixels crisp
  useEffect(() => {
    const arena = arenaRef.current;
    if (!arena || typeof window === 'undefined') return undefined;
    const measure = () => {
      const aw = arena.clientWidth;
      const ah = arena.clientHeight;
      if (!aw || !ah) return;
      const ratio = INVADERS_WIDTH / INVADERS_HEIGHT;
      let w = Math.min(aw, ah * ratio);
      let h = w / ratio;
      w = Math.floor(w);
      h = Math.floor(h);
      setBox((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      const dpr = window.devicePixelRatio || 1;
      const k = Math.max(1, Math.min(3, (w / INVADERS_WIDTH) * dpr));
      const canvas = canvasRef.current;
      if (canvas && Math.abs(k - scaleRef.current) > 0.05) {
        scaleRef.current = k;
        canvas.width = Math.round(INVADERS_WIDTH * k);
        canvas.height = Math.round(INVADERS_HEIGHT * k);
      }
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(arena);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const mapPointerToCanvasX = (clientX) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return null;
    return ((clientX - rect.left) / rect.width) * INVADERS_WIDTH;
  };

  const handleCanvasPointerDown = (e) => {
    const st = gameRef.current;
    if (st?.status === 'ready') {
      startRun();
      return;
    }
    if (st?.status === 'paused') {
      startResumeCountdown();
      return;
    }
    const x = mapPointerToCanvasX(e.clientX);
    if (x !== null) inputRef.current.targetX = x;
    inputRef.current.fire = true;
  };

  const handleCanvasPointerMove = (e) => {
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    const x = mapPointerToCanvasX(e.clientX);
    if (x !== null) inputRef.current.targetX = x;
  };

  const handleCanvasPointerUp = () => {
    inputRef.current.fire = false;
  };

  return (
    <GameShell
      footer={<BattleLinkChip game="invaders" onOpenBattle={onOpenBattle} hint="Between waves, pick the funniest caption. One tap to vote." />}
      title="Meme Invaders '86"
      eyebrow="WAVE BLASTER CABINET • FREE TO PLAY"
      titleBadge={
        <span className="tm-gs-badge tm-gs-badge-accent">FREE • WAVE {hud.wave}</span>
      }
      showWallet={false}
      onBack={onBackToFeed}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      sharePath="/games/meme-invaders"
      extraBadges={
        onOpenLeaderboard ? (
          <button
            type="button"
            className="tm-gs-icon-btn"
            onClick={onOpenLeaderboard}
            data-testid="invaders-leaderboard-btn"
          >
            🏆 Leaderboard
          </button>
        ) : null
      }
      howToPlay={[
        'Move with Arrow keys / A-D, drag across the screen on phones, use the thumb pads, or plug in a gamepad. Space, tap or FIRE to shoot.',
        'Chain hits without missing to build a COMBO: every 5 in a row adds a score multiplier (up to x5). A miss breaks it.',
        'Catch falling power-ups: 🔱 Triple Shot, 🐌 Slo-Mo, 🫧 Bubble Shield, ☢️ Meme Nuke, ❤️ 1UP. Hit the 🛸 saucer for Rapid Laser.',
        'From wave 2, invaders dive-bomb you and a golden one may hide in the swarm (500 pts). Clear a wave without a scratch for a FLAWLESS bonus. Extra life every 10,000 pts.',
        'Every 5th wave a Giant Meme Boss arrives, built from today’s top approved meme. Hurt it enough and it gets angry.',
        'Free to play (costs zero tokens). Switching tabs pauses your run. Rumour has it a very old cheat code still works.'
      ]}
    >
      <div className="tm-invaders-stage" data-testid="meme-invaders-stage">
        <aside className="tm-invaders-hud" aria-label="Score panel">
          <div className="tm-invaders-stat">
            <span className="tm-invaders-stat-label">Score</span>
            <span className="tm-invaders-stat-val cyan" data-testid="invaders-score">
              {hud.score.toLocaleString()}
            </span>
          </div>
          <div className="tm-invaders-stat">
            <span className="tm-invaders-stat-label">Wave</span>
            <span className="tm-invaders-stat-val gold" data-testid="invaders-wave">
              {hud.wave}
            </span>
          </div>
          <div className="tm-invaders-stat">
            <span className="tm-invaders-stat-label">Lives</span>
            <span className="tm-invaders-stat-val" data-testid="invaders-lives">
              {'❤️'.repeat(Math.max(0, hud.lives)) || '💀'}
            </span>
          </div>
          <div className="tm-invaders-stat">
            <span className="tm-invaders-stat-label">Best</span>
            <span className="tm-invaders-stat-val">{hud.bestScore.toLocaleString()}</span>
          </div>
          <div className="tm-invaders-hud-btns">
            <button
              type="button"
              className="tm-btn"
              onClick={handleTogglePause}
              disabled={hud.status === 'gameover' || hud.status === 'ready'}
              aria-label={hud.status === 'paused' && !resuming ? 'Resume' : 'Pause'}
              data-testid="invaders-pause-btn"
            >
              {hud.status === 'paused' && !resuming ? '▶' : '❚❚'}
              <span className="tm-invaders-btn-word">
                {hud.status === 'paused' && !resuming ? ' Resume' : ' Pause'}
              </span>
            </button>
            <button
              type="button"
              className="tm-btn"
              onClick={handleRestartRun}
              aria-label={restartArmed ? 'Confirm restart run' : 'Restart run'}
              data-restart-armed={restartArmed ? 'true' : 'false'}
              data-testid="invaders-restart-btn"
            >
              {restartArmed ? '↻ Sure?' : '↻'}
              {!restartArmed && <span className="tm-invaders-btn-word"> New</span>}
            </button>
          </div>
        </aside>

        <aside className="tm-invaders-side" aria-label="Boss and power-ups">
          {topBossMeme && (
            <div className="tm-invaders-boss-chip" data-testid="invaders-boss-preview">
              <img
                src={topBossMeme.imageUrl}
                alt={topBossMeme.title}
                className="tm-invaders-boss-thumb"
              />
              <span className="tm-invaders-boss-text">
                <span className="tm-invaders-boss-kicker">Wave 5 Boss</span>{' '}
                <strong>{topBossMeme.title}</strong>{' '}
                <span className="tm-invaders-boss-author">(@{topBossMeme.authorName})</span>
              </span>
              {hud.bossActive && (
                <strong className="tm-invaders-boss-hp">
                  HP {hud.bossHp}/{hud.bossMaxHp}
                </strong>
              )}
            </div>
          )}
          <div className="tm-invaders-legend" aria-label="Power-ups">
            <div className="tm-invaders-legend-title">Power-ups</div>
            {Object.entries(POWERUP_TYPES).map(([id, info]) => (
              <div key={id} className="tm-invaders-legend-row">
                <span aria-hidden="true">{info.glyph}</span> {info.label}
              </div>
            ))}
            <div className="tm-invaders-legend-row">
              <span aria-hidden="true">🛸</span> RAPID LASER
            </div>
            <div className="tm-invaders-legend-tip">
              {COMBO_STEP} hits in a row = x2. Don&apos;t miss.
            </div>
          </div>
        </aside>

        <div className="tm-invaders-arena" ref={arenaRef}>
        <div
          className="tm-invaders-canvas-wrap"
          style={box.w ? { width: `${box.w}px`, height: `${box.h}px` } : undefined}
        >
          <canvas
            ref={canvasRef}
            width={INVADERS_WIDTH}
            height={INVADERS_HEIGHT}
            className="tm-invaders-canvas"
            data-testid="invaders-canvas"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            onPointerLeave={handleCanvasPointerUp}
          />

          <ResumeCountdown active={resuming} onComplete={completeResumeCountdown} />

          {hud.status === 'ready' && (
            <div
              className="tm-invaders-overlay tm-invaders-attract"
              data-testid="invaders-attract"
              onClick={startRun}
            >
              <div className="tm-invaders-attract-title">
                MEME
                <br />
                INVADERS <span>&apos;86</span>
              </div>
              <ul className="tm-invaders-score-table" aria-label="Score table">
                {INVADER_ROW_TIERS.map((tier) => (
                  <li key={tier.id}>
                    <span aria-hidden="true">{tier.glyph}</span>
                    <span className="pts">= {tier.points}</span>
                    <span className="name">{tier.label}</span>
                  </li>
                ))}
                <li>
                  <span aria-hidden="true">🛸</span>
                  <span className="pts">= ???</span>
                  <span className="name">Mystery Saucer</span>
                </li>
              </ul>
              <button
                type="button"
                className="tm-btn tm-btn-primary tm-invaders-insert"
                onClick={(e) => {
                  e.stopPropagation();
                  startRun();
                }}
                data-testid="invaders-start-btn"
              >
                🕹️ PRESS START
              </button>
              <p className="tm-invaders-blink">PRESS SPACE OR TAP TO PLAY</p>
              <p className="tm-invaders-attract-hi">
                HI-SCORE <strong>{hud.bestScore.toLocaleString()}</strong>
              </p>
            </div>
          )}

          {hud.status === 'paused' && !resuming && (
            <div className="tm-invaders-overlay" data-testid="invaders-paused-overlay">
              <h3>⏸ PAUSED</h3>
              <p>The invaders are also on a break. Union rules.</p>
              <div className="tm-invaders-overlay-actions">
                <button type="button" className="tm-btn tm-btn-primary" onClick={handleTogglePause}>
                  ▶ Resume Wave {hud.wave}
                </button>
                <button type="button" className="tm-btn" onClick={handleRestartRun}>
                  {restartArmed ? '↻ Confirm Restart' : '↻ Restart Wave 1'}
                </button>
              </div>
            </div>
          )}

          {hud.status === 'gameover' && (
            <div className="tm-invaders-overlay" data-testid="invaders-gameover-overlay">
              {endStats?.newBest && <div className="tm-invaders-newbest">★ NEW HIGH SCORE ★</div>}
              <h3>👾 GAME OVER</h3>
              <p>
                Reached <strong>Wave {hud.wave}</strong> with{' '}
                <strong style={{ color: 'var(--tm-amber)' }}>{hud.score.toLocaleString()} pts</strong>
              </p>
              {endStats && (
                <>
                  <div className="tm-invaders-endstats">
                    <div>
                      <span>{endStats.kills}</span>zapped
                    </div>
                    <div>
                      <span>{endStats.accuracy}%</span>accuracy
                    </div>
                    <div>
                      <span>{endStats.bestCombo}</span>best combo
                    </div>
                  </div>
                  <p className="tm-invaders-roast">“{endStats.roast}”</p>
                </>
              )}
              <div className="tm-invaders-overlay-actions">
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  onClick={handleRestartRun}
                  data-testid="invaders-play-again-btn"
                >
                  🕹️ Play Again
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
        </div>

        <div
          className={`tm-invaders-controls${hud.status === 'playing' ? '' : ' is-idle'}`}
          aria-label="Touch Arcade Controls"
        >
          <button
            type="button"
            className="tm-invaders-pad-btn"
            data-testid="invaders-btn-left"
            onPointerDown={() => {
              inputRef.current.targetX = null;
              inputRef.current.left = true;
            }}
            onPointerUp={() => {
              inputRef.current.left = false;
            }}
            onPointerLeave={() => {
              inputRef.current.left = false;
            }}
            onPointerCancel={() => {
              inputRef.current.left = false;
            }}
          >
            ◀ LEFT
          </button>
          <button
            type="button"
            className="tm-invaders-pad-btn fire"
            data-testid="invaders-btn-fire"
            onPointerDown={() => {
              if (startRun()) return;
              if (gameRef.current?.status === 'paused') {
                startResumeCountdown();
                return;
              }
              inputRef.current.fire = true;
            }}
            onPointerUp={() => {
              inputRef.current.fire = false;
            }}
            onPointerLeave={() => {
              inputRef.current.fire = false;
            }}
            onPointerCancel={() => {
              inputRef.current.fire = false;
            }}
          >
            🔥 FIRE LASER
          </button>
          <button
            type="button"
            className="tm-invaders-pad-btn"
            data-testid="invaders-btn-right"
            onPointerDown={() => {
              inputRef.current.targetX = null;
              inputRef.current.right = true;
            }}
            onPointerUp={() => {
              inputRef.current.right = false;
            }}
            onPointerLeave={() => {
              inputRef.current.right = false;
            }}
            onPointerCancel={() => {
              inputRef.current.right = false;
            }}
          >
            RIGHT ▶
          </button>
        </div>
      </div>
    </GameShell>
  );
}
