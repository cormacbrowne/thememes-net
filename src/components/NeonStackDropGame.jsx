import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Share2, Trophy, Check, Pause, Play } from 'lucide-react';
import GameShell from './GameShell';
import { sfx } from '../utils/soundEngine';
import { haptic, isJuiceDisabled, punch } from '../utils/juice';
import { getLocalDateKey } from '../utils/guessTheMeme';
import {
  SLAB_HEIGHT,
  buildStackDropShareText,
  createStackDropGame,
  dropStackSlab,
  startStackDropGame,
  stepStackWorld
} from '../utils/neonStackDropEngine';
import './NeonStackDropGame.css';

const BEST_KEY = 'tm_stackdrop_best_v1';
const BEST_FLOOR_KEY = 'tm_stackdrop_best_floor_v1';
const GAME_OVER_LOCK_MS = 650;

function loadBest() {
  try {
    return Math.max(0, Number(localStorage.getItem(BEST_KEY)) || 0);
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    const s = Math.floor(Number(score) || 0);
    if (s > loadBest()) localStorage.setItem(BEST_KEY, String(s));
  } catch {
    // ignore storage errors
  }
}

function loadBestFloor() {
  try {
    return Math.max(0, Number(localStorage.getItem(BEST_FLOOR_KEY)) || 0);
  } catch {
    return 0;
  }
}

function saveBestFloor(floors) {
  try {
    const f = Math.floor(Number(floors) || 0);
    if (f > loadBestFloor()) localStorage.setItem(BEST_FLOOR_KEY, String(f));
  } catch {
    // ignore storage errors
  }
}

function isoProject(x, y, z, cx, cy, scale) {
  return {
    sx: cx + (x - z) * 0.866 * scale,
    sy: cy + (x + z) * 0.45 * scale - y * scale
  };
}

function drawIsoSlab(ctx, slab, cx, cy, scale, alpha = 1) {
  const hw = slab.w * 0.5;
  const hd = slab.d * 0.5;
  const y0 = slab.y;
  const y1 = slab.y + SLAB_HEIGHT;

  const top = [
    isoProject(slab.x - hw, y1, slab.z - hd, cx, cy, scale),
    isoProject(slab.x + hw, y1, slab.z - hd, cx, cy, scale),
    isoProject(slab.x + hw, y1, slab.z + hd, cx, cy, scale),
    isoProject(slab.x - hw, y1, slab.z + hd, cx, cy, scale)
  ];
  const botLeft = isoProject(slab.x - hw, y0, slab.z + hd, cx, cy, scale);
  const botFront = isoProject(slab.x + hw, y0, slab.z + hd, cx, cy, scale);
  const botRight = isoProject(slab.x + hw, y0, slab.z - hd, cx, cy, scale);

  ctx.save();
  ctx.globalAlpha = alpha;
  const h = slab.hue % 360;

  // Top face
  ctx.beginPath();
  ctx.moveTo(top[0].sx, top[0].sy);
  for (let i = 1; i < 4; i += 1) ctx.lineTo(top[i].sx, top[i].sy);
  ctx.closePath();
  ctx.fillStyle = `hsl(${h}, 92%, 68%)`;
  ctx.fill();
  ctx.strokeStyle = slab.perfect ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = slab.perfect ? 1.8 : 1;
  ctx.stroke();

  // Left-front face
  ctx.beginPath();
  ctx.moveTo(top[3].sx, top[3].sy);
  ctx.lineTo(top[2].sx, top[2].sy);
  ctx.lineTo(botFront.sx, botFront.sy);
  ctx.lineTo(botLeft.sx, botLeft.sy);
  ctx.closePath();
  ctx.fillStyle = `hsl(${h}, 86%, 46%)`;
  ctx.fill();
  ctx.strokeStyle = `hsla(${h}, 95%, 80%, 0.4)`;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Right-front face
  ctx.beginPath();
  ctx.moveTo(top[2].sx, top[2].sy);
  ctx.lineTo(top[1].sx, top[1].sy);
  ctx.lineTo(botRight.sx, botRight.sy);
  ctx.lineTo(botFront.sx, botFront.sy);
  ctx.closePath();
  ctx.fillStyle = `hsl(${h}, 82%, 34%)`;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export default function NeonStackDropGame({
  soundOn = true,
  onToggleSound,
  onRecordHighScore,
  onRunRestart,
  onOpenLeaderboard,
  onBackToFeed
}) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const scoreRef = useRef(null);
  const shakeRef = useRef(0);
  const pausedRef = useRef(false);
  const gameOverAtRef = useRef(0);

  const [mode, setMode] = useState('endless');
  const [paused, setPaused] = useState(false);
  const [bestScore, setBestScore] = useState(() => loadBest());
  const [bestFloor, setBestFloor] = useState(() => loadBestFloor());
  const [copiedShare, setCopiedShare] = useState(false);
  const [hud, setHud] = useState(() => {
    const g = createStackDropGame({ mode: 'endless', dateKey: getLocalDateKey() });
    return {
      phase: g.phase,
      floors: g.floors,
      score: g.score,
      streak: g.perfectStreak,
      bestStreak: g.bestStreak
    };
  });

  const syncHud = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    setHud({
      phase: g.phase,
      floors: g.floors,
      score: g.score,
      streak: g.perfectStreak,
      bestStreak: g.bestStreak
    });
  }, []);

  const resetRun = useCallback(
    (nextMode = mode) => {
      sfx.playToggle?.();
      haptic('tap');
      const g = createStackDropGame({ mode: nextMode, dateKey: getLocalDateKey() });
      gameRef.current = g;
      pausedRef.current = false;
      setPaused(false);
      setMode(nextMode);
      onRunRestart?.('stackdrop');
      syncHud();
    },
    [mode, onRunRestart, syncHud]
  );

  const handleTogglePause = useCallback(() => {
    const g = gameRef.current;
    if (!g || g.phase !== 'playing') return;
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    sfx.playToggle?.();
  }, []);

  const handleDrop = useCallback(() => {
    const g = gameRef.current;
    if (!g || pausedRef.current) return;
    if (g.phase === 'gameover') {
      if (performance.now() - gameOverAtRef.current < GAME_OVER_LOCK_MS) return;
      resetRun(mode);
      return;
    }
    if (g.phase === 'ready') {
      startStackDropGame(g);
      pausedRef.current = false;
      setPaused(false);
      sfx.playToggle?.();
      haptic('tap');
      syncHud();
      return;
    }

    const res = dropStackSlab(g);
    if (res.type === 'perfect') {
      sfx.playPop?.(Math.min(4, res.streak));
      haptic(res.grew ? 'big' : res.streak >= 3 ? 'win' : 'double');
      if (scoreRef.current) punch(scoreRef.current);
      if (g.floors > loadBestFloor()) {
        saveBestFloor(g.floors);
        setBestFloor(loadBestFloor());
      }
      syncHud();
    } else if (res.type === 'cut') {
      sfx.playPop?.(0);
      haptic('tap');
      if (g.floors > loadBestFloor()) {
        saveBestFloor(g.floors);
        setBestFloor(loadBestFloor());
      }
      syncHud();
    } else if (res.type === 'miss') {
      gameOverAtRef.current = performance.now();
      sfx.playToggle?.();
      haptic('fail');
      shakeRef.current = 10;
      saveBest(g.score);
      setBestScore(loadBest());
      saveBestFloor(g.floors);
      setBestFloor(loadBestFloor());
      if (g.score > 0) onRecordHighScore?.('stackdrop', g.score);
      syncHud();
    }
  }, [mode, onRecordHighScore, resetRun, syncHud]);

  const handleShare = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    const text = buildStackDropShareText(g);
    navigator.clipboard?.writeText(text).catch(() => {});
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      navigator.share({ title: 'Neon Stack Drop', text }).catch(() => {});
    }
    sfx.playPop?.(2);
    haptic('tap');
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    if (!gameRef.current) {
      gameRef.current = createStackDropGame({ mode: 'endless', dateKey: getLocalDateKey() });
    }

    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(280, Math.round(rect.width * dpr));
      canvas.height = Math.max(280, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const onVisibility = () => {
      if (document.hidden && gameRef.current?.phase === 'playing') {
        pausedRef.current = true;
        setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const g = gameRef.current;
      if (g) {
        if (!document.hidden && !pausedRef.current) stepStackWorld(g, dt);

        const rect = canvas.getBoundingClientRect();
        const w = rect.width || 560;
        const h = rect.height || 440;
        const litePerf = isJuiceDisabled();

        if (shakeRef.current > 0.1) shakeRef.current *= 0.84;
        else shakeRef.current = 0;
        const sx = litePerf ? 0 : (Math.random() - 0.5) * shakeRef.current;
        const sy = litePerf ? 0 : (Math.random() - 0.5) * shakeRef.current;

        // Dynamic sky hue shifts smoothly with tower height
        const skyHue = (248 + g.floors * 3.5) % 360;
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, `hsl(${skyHue}, 48%, 7%)`);
        grad.addColorStop(1, `hsl(${(skyHue + 28) % 360}, 52%, 14%)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Subtle starfield
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        for (let i = 0; i < (litePerf ? 12 : 28); i += 1) {
          const px = (i * 137.5) % w;
          const py = ((i * 71.3) + g.camY * 8) % h;
          ctx.fillRect(px, py, 2, 2);
        }

        const scale = Math.min(w * 0.29, h * 0.28);
        const cx = w * 0.5 + sx;
        const cy = h * 0.72 + g.camY * scale + sy;

        // Draw visible stacked slabs (bottom to top)
        const startIdx = Math.max(0, g.stack.length - 26);
        for (let i = startIdx; i < g.stack.length; i += 1) {
          drawIsoSlab(ctx, g.stack[i], cx, cy, scale, 1);
        }

        // Expanding perfect rings
        for (let i = 0; i < g.rings.length; i += 1) {
          const r = g.rings[i];
          const t = 1 - r.life / r.maxLife;
          const pad = t * 0.45;
          const hw = r.w * 0.5 + pad;
          const hd = r.d * 0.5 + pad;
          const y1 = r.y + SLAB_HEIGHT;
          const pts = [
            isoProject(r.x - hw, y1, r.z - hd, cx, cy, scale),
            isoProject(r.x + hw, y1, r.z - hd, cx, cy, scale),
            isoProject(r.x + hw, y1, r.z + hd, cx, cy, scale),
            isoProject(r.x - hw, y1, r.z + hd, cx, cy, scale)
          ];
          ctx.save();
          ctx.globalAlpha = Math.max(0, (1 - t) * 0.9);
          ctx.strokeStyle = `hsl(${r.hue}, 100%, 75%)`;
          ctx.lineWidth = 3 * (1 - t) + 1;
          ctx.beginPath();
          ctx.moveTo(pts[0].sx, pts[0].sy);
          for (let k = 1; k < 4; k += 1) ctx.lineTo(pts[k].sx, pts[k].sy);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }

        // Tumbling overhang debris
        for (let i = 0; i < g.debris.length; i += 1) {
          const d = g.debris[i];
          drawIsoSlab(ctx, d, cx, cy, scale, Math.max(0, Math.min(1, d.life)));
        }

        // Active gliding slab
        if (g.active) {
          drawIsoSlab(ctx, g.active, cx, cy, scale, 0.98);
        }

        // Floating popups
        for (let i = 0; i < g.popups.length; i += 1) {
          const pop = g.popups[i];
          const pt = isoProject(0, pop.y, 0, cx, cy, scale);
          ctx.save();
          ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
          ctx.font = '900 18px Oxanium, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#07060f';
          ctx.lineWidth = 4;
          ctx.strokeText(pop.text, pt.sx, pt.sy - 14);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, pt.sx, pt.sy - 14);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        handleTogglePause();
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault();
        handleDrop();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        resetRun(mode);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDrop, handleTogglePause, mode, resetRun]);

  return (
    <GameShell
      gameId="stackdrop"
      title="Neon Stack Drop"
      eyebrow="3D Isometric Timing"
      sharePath="/games/neon-stack-drop"
      onBack={onBackToFeed}
      showWallet={false}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      howToPlay={[
        'Tap anywhere on the tower (or press Space / Enter) to drop the moving slab.',
        'Any overhanging edge is sliced off so the tower gets narrower.',
        'Line it up cleanly for a PERFECT drop: zero shrink and rising combo points!',
        'Hit 5 Perfects in a row to expand your slab width back up.'
      ]}
      extraBadges={
        onOpenLeaderboard ? (
          <button
            type="button"
            className="tm-gs-btn"
            onClick={() => onOpenLeaderboard('stackdrop')}
            aria-label="Neon Stack Drop leaderboard"
          >
            <Trophy size={14} aria-hidden="true" />
            <span>Top 10</span>
          </button>
        ) : null
      }
    >
      <div className="tm-stack-wrap">
        <div className="tm-stack-hud">
          <div className="tm-stack-modes" role="tablist" aria-label="Mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'endless'}
              className={`tm-stack-pill ${mode === 'endless' ? 'is-active' : ''}`}
              onClick={() => resetRun('endless')}
            >
              Endless
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'daily'}
              className={`tm-stack-pill ${mode === 'daily' ? 'is-active' : ''}`}
              onClick={() => resetRun('daily')}
            >
              Daily Seed
            </button>
          </div>

          <div className="tm-stack-stats">
            <span className="tm-stack-stat is-cyan">Floor {hud.floors}</span>
            {hud.streak > 0 && (
              <span className="tm-stack-stat is-pink" title="Hit 5 Perfects in a row to grow the slab back up">
                🔥 {hud.streak}x Perfect · {hud.streak % 5 || 5}/5 Grow
              </span>
            )}
            <span ref={scoreRef} className="tm-stack-stat is-amber">
              {hud.score.toLocaleString()} pts
            </span>
            <span className="tm-stack-stat is-dim">
              Best {bestScore.toLocaleString()}{bestFloor > 0 ? ` · Floor ${bestFloor}` : ''}
            </span>
          </div>
        </div>

        <div
          className="tm-stack-stage"
          onPointerDown={(e) => {
            if (e.target.closest('button')) return;
            if (gameRef.current?.phase === 'gameover') return;
            e.preventDefault();
            handleDrop();
          }}
        >
          <canvas
            ref={canvasRef}
            className="tm-stack-canvas"
            aria-label="Neon Stack Drop 3D tower"
          />

          <div className="tm-stack-floor-badge" aria-live="polite">
            {hud.floors}
          </div>

          {hud.phase === 'playing' && (
            <div className="tm-stack-corner-actions">
              <button
                type="button"
                className="tm-stack-icon-btn"
                onClick={handleTogglePause}
                aria-label={paused ? 'Resume' : 'Pause'}
                title={paused ? 'Resume (P)' : 'Pause (P)'}
              >
                {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
              </button>
            </div>
          )}

          {paused && hud.phase === 'playing' && (
            <div className="tm-stack-overlay">
              <div className="tm-stack-card">
                <h2>Paused</h2>
                <p>Floor {hud.floors} · {hud.score.toLocaleString()} pts</p>
                <div className="tm-stack-card-actions">
                  <button
                    type="button"
                    className="tm-btn tm-btn-primary"
                    onClick={() => {
                      pausedRef.current = false;
                      setPaused(false);
                      sfx.playToggle?.();
                    }}
                  >
                    Resume
                  </button>
                </div>
              </div>
            </div>
          )}

          {hud.phase === 'ready' && (
            <div className="tm-stack-ready">
              <button type="button" className="tm-btn tm-btn-primary" onClick={handleDrop}>
                Tap to Start &amp; Stack →
              </button>
            </div>
          )}

          {hud.phase === 'gameover' && (
            <div className="tm-stack-overlay">
              <div className="tm-stack-card">
                <h2>Tower Toppled!</h2>
                <p>
                  Reached <strong>Floor {hud.floors}</strong> · Best Floor{' '}
                  <strong>{Math.max(bestFloor, hud.floors)}</strong> · Best Streak{' '}
                  <strong>{hud.bestStreak}x</strong>
                </p>
                <p className="tm-stack-final-score">{hud.score.toLocaleString()} pts</p>
                <div className="tm-stack-card-actions">
                  <button type="button" className="tm-btn tm-btn-primary" onClick={() => resetRun(mode)}>
                    <RotateCcw size={15} />
                    <span>Play Again</span>
                  </button>
                  <button type="button" className="tm-btn" onClick={handleShare}>
                    {copiedShare ? <Check size={15} /> : <Share2 size={15} />}
                    <span>{copiedShare ? 'Copied!' : 'Share'}</span>
                  </button>
                  {onOpenLeaderboard && (
                    <button
                      type="button"
                      className="tm-btn"
                      onClick={() => onOpenLeaderboard('stackdrop')}
                    >
                      <Trophy size={15} aria-hidden="true" />
                      <span>Top 10</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </GameShell>
  );
}
