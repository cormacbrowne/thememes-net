import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Share2, Trophy, Wind, Check, Pause, Play } from 'lucide-react';
import GameShell from './GameShell';
import { sfx } from '../utils/soundEngine';
import { haptic, isJuiceDisabled, punch } from '../utils/juice';
import { getLocalDateKey } from '../utils/guessTheMeme';
import {
  SERIES_SIZE,
  SNOWBALL_SERIES,
  STAGE_COUNT,
  buildSnowballShareText,
  createSnowballGame,
  getSeriesInfo,
  loadStage,
  startSeries,
  stepSnowballWorld,
  throwSnowball
} from '../utils/snowballKnockdownEngine';
import { renderSnowballScene, screenToAimCoords } from '../utils/snowballKnockdownRender';
import './SnowballKnockdownGame.css';

const BEST_SCORE_KEY = 'tm_snowball_best_v1';
const PROGRESS_KEY = 'tm_snowball_progress_v1';

function loadBestScore() {
  try {
    return Math.max(0, Number(localStorage.getItem(BEST_SCORE_KEY)) || 0);
  } catch {
    return 0;
  }
}

function saveBestScore(val) {
  try {
    const clean = Math.floor(Number(val) || 0);
    if (clean > loadBestScore()) localStorage.setItem(BEST_SCORE_KEY, String(clean));
  } catch {
    // ignore storage errors
  }
}

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
    const unlockedStage = Math.max(
      0,
      Math.min(STAGE_COUNT - 1, Math.floor(Number(raw?.unlockedStage) || 0))
    );
    const starsByStage =
      raw?.starsByStage && typeof raw.starsByStage === 'object' ? { ...raw.starsByStage } : {};
    return { unlockedStage, starsByStage };
  } catch {
    return { unlockedStage: 0, starsByStage: {} };
  }
}

function saveStageProgress(stageIdx, stars) {
  try {
    const prev = loadProgress();
    const idx = Math.max(0, Math.floor(Number(stageIdx) || 0));
    const clampedStars = Math.max(1, Math.min(3, Math.floor(Number(stars) || 0)));
    const prevStars = Number(prev.starsByStage[idx]) || 0;
    const next = {
      unlockedStage: Math.max(prev.unlockedStage, Math.min(STAGE_COUNT - 1, idx + 1)),
      starsByStage: {
        ...prev.starsByStage,
        [idx]: Math.max(prevStars, clampedStars)
      }
    };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return loadProgress();
  }
}

export default function SnowballKnockdownGame({
  soundOn = true,
  onToggleSound,
  onRecordHighScore,
  onRunRestart,
  onOpenLeaderboard,
  onBackToFeed
}) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const scoreHudRef = useRef(null);
  const chargingRef = useRef(false);
  const chargePowerRef = useRef(0.88);
  const shakeRef = useRef(0);
  const pausedRef = useRef(false);

  const [mode, setMode] = useState('campaign');
  const [paused, setPaused] = useState(false);
  const [bestScore, setBestScore] = useState(() => loadBestScore());
  const [progress, setProgress] = useState(() => loadProgress());
  const [copiedShare, setCopiedShare] = useState(false);
  const [hud, setHud] = useState(() => {
    const g = createSnowballGame({ mode: 'campaign', dateKey: getLocalDateKey() });
    return {
      stageIndex: g.stageIndex,
      stageName: g.stageName,
      seriesIndex: g.seriesIndex,
      seriesName: g.seriesName,
      seriesSlot: g.seriesSlot,
      seriesStars: [],
      seriesRetries: 0,
      lastSeriesBonus: 0,
      par: g.par,
      wind: g.wind,
      tip: g.tip,
      ballsLeft: g.snowballsLeft,
      totalBalls: g.totalBallsAtStart,
      throwsUsed: g.throwsUsedThisStage,
      score: g.score,
      remainingBlocks: g.blocks.filter((b) => !b.down && !b.obstacle).length,
      phase: g.phase,
      lastStageStars: 0,
      lastUnusedBonus: 0,
      dailyStars: []
    };
  });

  const syncHud = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    setHud({
      stageIndex: g.stageIndex,
      stageName: g.stageName,
      seriesIndex: g.seriesIndex,
      seriesName: g.seriesName,
      seriesSlot: g.seriesSlot,
      seriesStars: [...(g.seriesStars || [])],
      seriesRetries: g.seriesRetries || 0,
      lastSeriesBonus: g.lastSeriesBonus || 0,
      par: g.par,
      wind: g.wind,
      tip: g.tip,
      ballsLeft: g.snowballsLeft,
      totalBalls: g.totalBallsAtStart,
      throwsUsed: g.throwsUsedThisStage,
      score: g.score,
      remainingBlocks: g.blocks.filter((b) => !b.down && !b.obstacle).length,
      phase: g.phase,
      lastStageStars: g.lastStageStars,
      lastUnusedBonus: g.lastUnusedBonus,
      dailyStars: [...(g.dailyStars || [])]
    });
  }, []);

  const switchMode = useCallback(
    (nextMode) => {
      sfx.playToggle?.();
      haptic('tap');
      const g = createSnowballGame({ mode: nextMode, dateKey: getLocalDateKey() });
      gameRef.current = g;
      pausedRef.current = false;
      setPaused(false);
      setMode(nextMode);
      onRunRestart?.('snowball');
      syncHud();
    },
    [onRunRestart, syncHud]
  );

  const handleRestartStage = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    sfx.playToggle?.();
    haptic('tap');
    g.score = g.stageStartScore;
    if (g.phase === 'stage_fail') {
      g.seriesRetries = (g.seriesRetries || 0) + 1;
    }
    loadStage(g, g.stageIndex);
    pausedRef.current = false;
    setPaused(false);
    syncHud();
  }, [syncHud]);

  const handleSelectSeries = useCallback(
    (seriesIdx) => {
      const g = gameRef.current;
      if (!g || mode !== 'campaign') return;
      if (seriesIdx < 0 || seriesIdx * SERIES_SIZE > progress.unlockedStage) return;
      sfx.playToggle?.();
      haptic('tap');
      startSeries(g, seriesIdx);
      pausedRef.current = false;
      setPaused(false);
      onRunRestart?.('snowball');
      syncHud();
    },
    [mode, onRunRestart, progress.unlockedStage, syncHud]
  );

  const handleNextStage = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    sfx.playPop?.(2);
    haptic('tap');
    loadStage(g, g.stageIndex + 1);
    syncHud();
  }, [syncHud]);

  const handleStartNextSeries = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    sfx.playPop?.(2);
    haptic('tap');
    startSeries(g, (g.seriesIndex || 0) + 1);
    pausedRef.current = false;
    setPaused(false);
    onRunRestart?.('snowball');
    syncHud();
  }, [onRunRestart, syncHud]);

  const handleRestartSeries = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    sfx.playToggle?.();
    haptic('tap');
    startSeries(g, g.seriesIndex || 0);
    pausedRef.current = false;
    setPaused(false);
    onRunRestart?.('snowball');
    syncHud();
  }, [onRunRestart, syncHud]);

  const handleShare = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    const text = buildSnowballShareText(g);
    navigator.clipboard?.writeText(text).catch(() => {});
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      navigator.share({ title: 'Snowball Knockdown 3D', text }).catch(() => {});
    }
    sfx.playPop?.(2);
    haptic('tap');
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  }, []);

  const fireSnowball = useCallback(
    (power = 1.05) => {
      const g = gameRef.current;
      if (!g || pausedRef.current || g.phase !== 'aiming' || g.snowballsLeft <= 0) return;
      const b = throwSnowball(g, { aimX: g.aimX, aimY: g.aimY, aimZ: g.aimZ, power });
      if (b) {
        sfx.playPop?.(1);
        haptic('tap');
        syncHud();
      }
    },
    [syncHud]
  );

  // Main 60fps animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    if (!gameRef.current) {
      gameRef.current = createSnowballGame({ mode: 'campaign', dateKey: getLocalDateKey() });
    }

    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(300, Math.round(rect.width * dpr));
      canvas.height = Math.max(220, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const onVisibility = () => {
      if (document.hidden && gameRef.current?.phase === 'aiming') {
        pausedRef.current = true;
        setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const frame = (now) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const g = gameRef.current;
      if (g) {
        if (chargingRef.current && !pausedRef.current) {
          chargePowerRef.current = Math.min(1.42, chargePowerRef.current + rawDt * 0.78);
        }

        if (!pausedRef.current) {
          const events = stepSnowballWorld(g, rawDt);
          for (let i = 0; i < events.length; i += 1) {
            const ev = events[i];
            if (ev.type === 'hit') {
              sfx.playPop?.(ev.blocked || ev.mat === 'chrome' ? 0 : 2);
              haptic('thunk');
              shakeRef.current = Math.max(shakeRef.current, ev.blocked ? 7 : ev.mat === 'chrome' ? 4 : 6);
            } else if (ev.type === 'cryoBlast') {
              sfx.playJackpot?.();
              haptic('big');
              shakeRef.current = 12;
            } else if (ev.type === 'knock') {
              sfx.playPop?.(Math.min(4, 1 + ev.chain));
              haptic(ev.gold ? 'win' : 'tap');
              if (scoreHudRef.current) punch(scoreHudRef.current);
            } else if (ev.type === 'stageClear') {
              sfx.playJackpot?.();
              haptic('big');
              if (g.mode === 'campaign') {
                setProgress(saveStageProgress(g.stageIndex, ev.stars));
              }
              if (ev.isSeriesEnd && g.score > 0) {
                saveBestScore(g.score);
                setBestScore(loadBestScore());
                onRecordHighScore?.('snowball', g.score);
              }
              syncHud();
            } else if (ev.type === 'stageFail') {
              haptic('fail');
              syncHud();
            }
          }
        }

        hudTimer += rawDt;
        if (hudTimer > 0.14) {
          hudTimer = 0;
          syncHud();
        }

        const litePerf = isJuiceDisabled();
        if (shakeRef.current > 0.1) shakeRef.current *= 0.84;
        else shakeRef.current = 0;
        const sx = litePerf ? 0 : (Math.random() - 0.5) * shakeRef.current * 1.4;
        const sy = litePerf ? 0 : (Math.random() - 0.5) * shakeRef.current * 1.4;

        const rect = canvas.getBoundingClientRect();
        renderSnowballScene(ctx, rect.width || 640, rect.height || 420, g, {
          power: chargingRef.current ? chargePowerRef.current : 0.88,
          shakeX: sx,
          shakeY: sy,
          litePerf
        });
      }

      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [onRecordHighScore, syncHud]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e) => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const g = gameRef.current;
      if (!g) return;

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRestartStage();
        return;
      }
      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        pausedRef.current = !pausedRef.current;
        setPaused(pausedRef.current);
        return;
      }
      if (g.phase === 'stage_clear' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        handleNextStage();
        return;
      }
      if (g.phase === 'series_complete' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        handleStartNextSeries();
        return;
      }
      if (g.phase !== 'aiming' || pausedRef.current) return;

      const step = 0.36;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        g.aimX = Math.max(-3.6, g.aimX - step);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        g.aimX = Math.min(3.6, g.aimX + step);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        g.aimY = Math.min(4.9, g.aimY + step);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        g.aimY = Math.max(0.4, g.aimY - step);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        fireSnowball(e.shiftKey ? 1.34 : 1.08);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fireSnowball, handleNextStage, handleRestartStage, handleStartNextSeries]);

  const handlePointerMove = (e) => {
    const g = gameRef.current;
    const canvas = canvasRef.current;
    if (!g || !canvas || g.phase !== 'aiming') return;
    const coords = screenToAimCoords(e.clientX, e.clientY, canvas.getBoundingClientRect());
    g.aimX = coords.aimX;
    g.aimY = coords.aimY;
    g.aimZ = coords.aimZ;
  };

  const handlePointerDown = (e) => {
    const g = gameRef.current;
    const canvas = canvasRef.current;
    if (!g || !canvas || g.phase !== 'aiming' || pausedRef.current) return;
    const coords = screenToAimCoords(e.clientX, e.clientY, canvas.getBoundingClientRect());
    g.aimX = coords.aimX;
    g.aimY = coords.aimY;
    g.aimZ = coords.aimZ;
    chargingRef.current = true;
    chargePowerRef.current = 0.88;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerUp = () => {
    if (!chargingRef.current) return;
    chargingRef.current = false;
    const pwr = chargePowerRef.current;
    chargePowerRef.current = 0.88;
    fireSnowball(pwr);
  };

  const starsText = (n) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
  const totalCampaignStars = Object.values(progress.starsByStage).reduce(
    (sum, s) => sum + (Number(s) || 0),
    0
  );
  const availableSeriesCount =
    progress.unlockedStage >= STAGE_COUNT
      ? Math.max(SNOWBALL_SERIES.length + 1, Math.floor(progress.unlockedStage / SERIES_SIZE) + 1)
      : SNOWBALL_SERIES.length;
  const seriesCards = Array.from({ length: availableSeriesCount }, (_, sIdx) => {
    const info = getSeriesInfo(sIdx * SERIES_SIZE);
    const starsSum = [0, 1, 2].reduce(
      (sum, offset) => sum + (Number(progress.starsByStage[sIdx * SERIES_SIZE + offset]) || 0),
      0
    );
    return { ...info, starsSum, locked: sIdx * SERIES_SIZE > progress.unlockedStage };
  });
  const totalSeriesStars = (hud.seriesStars || []).reduce((a, b) => a + (Number(b) || 0), 0);

  return (
    <GameShell
      gameId="snowball"
      title="Snowball Knockdown 3D"
      eyebrow="3D Physics Arcade"
      sharePath="/games/snowball-knockdown"
      onBack={onBackToFeed}
      showWallet={false}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      howToPlay={[
        'Structures are grouped into 3-stage Series — your leaderboard score posts once at the end of each Series!',
        'Quick tap for a soft lob over shields; hold briefly to charge a fast power drive.',
        'Watch for real crosswinds — aim into the breeze to bend your snowball into the structure.',
        'Time your throw past moving magenta patrol shields (⛔) and hit glowing Cryo Cores (❄) for chain blasts.',
        'Clear a Series with zero retries for a +500 bonus, or earn all 9★ for a +1,000 perfection bonus!',
        'Keyboard: Arrows/WASD to aim, Space/Enter to throw (Shift+Space for power), R to retry, P to pause.'
      ]}
      extraBadges={
        onOpenLeaderboard ? (
          <button
            type="button"
            className="tm-gs-btn"
            onClick={() => onOpenLeaderboard('snowball')}
            aria-label="Snowball Knockdown leaderboard"
          >
            <Trophy size={14} aria-hidden="true" />
            <span>Top 10</span>
          </button>
        ) : null
      }
    >
      <div className="tm-snow-wrap">
        <div className="tm-snow-hud">
          <div className="tm-snow-modes" role="tablist" aria-label="Game mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'campaign'}
              className={`tm-snow-pill ${mode === 'campaign' ? 'is-active' : ''}`}
              onClick={() => switchMode('campaign')}
            >
              Campaign ({STAGE_COUNT}+)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'daily'}
              className={`tm-snow-pill ${mode === 'daily' ? 'is-active' : ''}`}
              onClick={() => switchMode('daily')}
            >
              Daily 3-Stage
            </button>
          </div>

          <div className="tm-snow-stats">
            <span className="tm-snow-stat is-cyan" title="Series progress">
              {mode === 'daily'
                ? `Daily ${hud.stageIndex + 1}/3`
                : `S${hud.seriesIndex + 1} · ${hud.seriesSlot + 1}/${SERIES_SIZE}`}
            </span>
            <span className="tm-snow-stat" title="Current structure">
              {hud.stageName}
            </span>
            <span className="tm-snow-stat is-cyan" title="Par throws for 3 stars">
              Par {hud.par}
            </span>
            {Math.abs(hud.wind) > 0.1 && (
              <span className="tm-snow-stat is-warn" title="Crosswind">
                <Wind size={13} aria-hidden="true" />
                {hud.wind > 0 ? `→ ${hud.wind.toFixed(1)}` : `← ${Math.abs(hud.wind).toFixed(1)}`}
              </span>
            )}
            <span ref={scoreHudRef} className="tm-snow-stat is-amber">
              {hud.score.toLocaleString()} pts
            </span>
            <span className="tm-snow-stat is-dim">Best {bestScore.toLocaleString()}</span>
          </div>
        </div>

        {mode === 'campaign' && (
          <div className="tm-snow-stages" role="group" aria-label="Campaign series selector">
            <span className="tm-snow-stars-total" title="Total campaign stars earned">
              {totalCampaignStars}/{STAGE_COUNT * 3} ★
            </span>
            <div className="tm-snow-stages-scroll">
              {seriesCards.map((s) => {
                const active = hud.seriesIndex === s.index;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={s.locked}
                    aria-current={active ? 'step' : undefined}
                    aria-label={
                      s.locked
                        ? `Series ${s.index + 1} ${s.name} locked`
                        : `Series ${s.index + 1} ${s.name}, ${s.starsSum} of 9 stars`
                    }
                    className={`tm-snow-series-btn ${active ? 'is-active' : ''} ${s.starsSum > 0 ? 'is-cleared' : ''} ${s.locked ? 'is-locked' : ''}`}
                    onClick={() => handleSelectSeries(s.index)}
                  >
                    <span className="tm-snow-stage-num">{s.shortName}</span>
                    <span className="tm-snow-stage-stars" aria-hidden="true">
                      {s.locked ? '🔒' : `${s.starsSum}/9 ★`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="tm-snow-stage">
          <canvas
            ref={canvasRef}
            className="tm-snow-canvas"
            aria-label="Snowball Knockdown 3D playfield"
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />

          <div className="tm-snow-ammo-bar" aria-live="polite">
            <span className="tm-snow-ammo-label">Snowballs</span>
            <div className="tm-snow-orbs">
              {Array.from({ length: hud.totalBalls }, (_, i) => (
                <span
                  key={i}
                  className={`tm-snow-orb ${i < hud.ballsLeft ? 'is-ready' : 'is-spent'}`}
                  aria-hidden="true"
                />
              ))}
            </div>
            <span className="tm-snow-left-count">{hud.remainingBlocks} left</span>
          </div>

          <div className="tm-snow-corner-actions">
            <button
              type="button"
              className="tm-snow-icon-btn"
              onClick={handleRestartStage}
              aria-label="Restart stage"
              title="Restart stage (R)"
            >
              <RotateCcw size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="tm-snow-icon-btn"
              onClick={() => {
                pausedRef.current = !pausedRef.current;
                setPaused(pausedRef.current);
              }}
              aria-label={paused ? 'Resume' : 'Pause'}
              title={paused ? 'Resume (P)' : 'Pause (P)'}
            >
              {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
            </button>
          </div>

          {paused && hud.phase === 'aiming' && (
            <div className="tm-snow-overlay">
              <div className="tm-snow-card">
                <h2>Paused</h2>
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  onClick={() => {
                    pausedRef.current = false;
                    setPaused(false);
                  }}
                >
                  Resume
                </button>
              </div>
            </div>
          )}

          {hud.phase === 'stage_clear' && (
            <div className="tm-snow-overlay">
              <div className="tm-snow-card">
                <div className="tm-snow-stars">{starsText(hud.lastStageStars)}</div>
                <h2>
                  {mode === 'daily'
                    ? `Daily ${hud.stageIndex + 1}/3 Cleared!`
                    : `Knockdown ${hud.seriesSlot + 1}/${SERIES_SIZE} Cleared!`}
                </h2>
                <p>
                  {hud.throwsUsed} throw{hud.throwsUsed === 1 ? '' : 's'} (Par {hud.par}) · Bonus{' '}
                  <strong>+{hud.lastUnusedBonus.toLocaleString()}</strong>
                </p>
                <div className="tm-snow-series-pips" aria-label="Series progress">
                  {Array.from({ length: SERIES_SIZE }, (_, slotIdx) => {
                    const earned = Number(hud.seriesStars[slotIdx]) || 0;
                    const done = slotIdx <= hud.seriesSlot;
                    return (
                      <span
                        key={slotIdx}
                        className={`tm-snow-series-pip ${done ? 'is-done' : ''}`}
                      >
                        {slotIdx + 1}/{SERIES_SIZE} {done ? '★'.repeat(earned) : '···'}
                      </span>
                    );
                  })}
                </div>
                <div className="tm-snow-card-actions">
                  <button type="button" className="tm-btn tm-btn-primary" onClick={handleNextStage}>
                    {hud.seriesSlot === SERIES_SIZE - 2
                      ? `Final Structure (${SERIES_SIZE}/${SERIES_SIZE}) →`
                      : `Next Structure (${hud.seriesSlot + 2}/${SERIES_SIZE}) →`}
                  </button>
                  <button type="button" className="tm-btn" onClick={handleRestartStage}>
                    Replay
                  </button>
                </div>
              </div>
            </div>
          )}

          {hud.phase === 'series_complete' && (
            <div className="tm-snow-overlay">
              <div className="tm-snow-card">
                <div className="tm-snow-stars">{totalSeriesStars}/9 ★</div>
                <h2>Series {hud.seriesIndex + 1} Complete!</h2>
                <p className="tm-snow-series-breakdown">
                  {hud.seriesName} · Series Bonus{' '}
                  <strong>+{hud.lastSeriesBonus.toLocaleString()}</strong>
                  {hud.seriesRetries === 0 ? ' (No-Retry!)' : ''}
                </p>
                <div className="tm-snow-series-pips" aria-label="Series breakdown">
                  {Array.from({ length: SERIES_SIZE }, (_, slotIdx) => {
                    const earned = Number(hud.seriesStars[slotIdx]) || 0;
                    return (
                      <span key={slotIdx} className="tm-snow-series-pip is-done">
                        {slotIdx + 1}/{SERIES_SIZE} {starsText(earned)}
                      </span>
                    );
                  })}
                </div>
                <p>
                  Series Score: <strong>{hud.score.toLocaleString()} pts</strong>
                </p>
                <div className="tm-snow-card-actions">
                  <button
                    type="button"
                    className="tm-btn tm-btn-primary"
                    onClick={handleStartNextSeries}
                  >
                    Next Series →
                  </button>
                  <button type="button" className="tm-btn" onClick={handleRestartSeries}>
                    Replay Series
                  </button>
                  <button type="button" className="tm-btn" onClick={handleShare}>
                    {copiedShare ? <Check size={15} /> : <Share2 size={15} />}
                    <span>{copiedShare ? 'Copied!' : 'Share'}</span>
                  </button>
                  {onOpenLeaderboard && (
                    <button
                      type="button"
                      className="tm-btn"
                      onClick={() => onOpenLeaderboard('snowball')}
                    >
                      <Trophy size={15} aria-hidden="true" />
                      <span>Top 10</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {hud.phase === 'stage_fail' && (
            <div className="tm-snow-overlay">
              <div className="tm-snow-card">
                <h2>{hud.remainingBlocks} Block{hud.remainingBlocks === 1 ? '' : 's'} Left Standing</h2>
                <p>Aim lower at the supports, lead into the wind, or hit the Cryo Core (❄).</p>
                <div className="tm-snow-card-actions">
                  {mode === 'daily' ? (
                    <button
                      type="button"
                      className="tm-btn tm-btn-primary"
                      onClick={() => {
                        const g = gameRef.current;
                        if (g && g.stageIndex >= g.dailyStages.length - 1) {
                          g.phase = 'daily_complete';
                          if (g.score > 0) {
                            saveBestScore(g.score);
                            setBestScore(loadBestScore());
                            onRecordHighScore?.('snowball', g.score);
                          }
                          syncHud();
                        } else {
                          handleNextStage();
                        }
                      }}
                    >
                      {hud.stageIndex >= 2 ? 'See Daily Series Score' : 'Next Daily Structure →'}
                    </button>
                  ) : (
                    <>
                      <button type="button" className="tm-btn tm-btn-primary" onClick={handleRestartStage}>
                        Retry Structure
                      </button>
                      <button type="button" className="tm-btn" onClick={handleRestartSeries}>
                        Restart Series
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {hud.phase === 'daily_complete' && (
            <div className="tm-snow-overlay">
              <div className="tm-snow-card">
                <div className="tm-snow-stars">
                  {hud.dailyStars.reduce((a, b) => a + b, 0)}/9 ★
                </div>
                <h2>Daily Challenge Complete!</h2>
                <p>Total Score: <strong>{hud.score.toLocaleString()} pts</strong></p>
                <div className="tm-snow-card-actions">
                  <button type="button" className="tm-btn tm-btn-primary" onClick={handleShare}>
                    {copiedShare ? <Check size={15} /> : <Share2 size={15} />}
                    <span>{copiedShare ? 'Copied!' : 'Share Score'}</span>
                  </button>
                  <button type="button" className="tm-btn" onClick={() => switchMode('campaign')}>
                    Play Campaign
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <p className="tm-snow-tip">{hud.tip}</p>
      </div>
    </GameShell>
  );
}
