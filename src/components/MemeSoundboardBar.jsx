import { useCallback, useEffect, useMemo, useState } from 'react';
import { SOUND_PACKS, SOUNDBOARD_PADS } from '../utils/soundEngine';
import { getActiveSeasonalSkin } from '../config/seasonal';
import {
  CHAOS_MUTATORS,
  SILLY_STAMPEDES,
  ARCADE_RATE_LIMITS,
  formatWindowCountdown
} from '../data/starterMemes';

export default function MemeSoundboardBar({
  soundPack,
  onChangeSoundPack,
  soundOn,
  onToggleSound,
  onPlayPad,
  onTriggerChaosRoulette,
  onOpenRewards,
  unclaimedRewardsCount,
  onToggleBossKey,
  chaosMutator,
  onChangeChaosMutator,
  onSummonGoblin,
  goblinsLeftInWindow = ARCADE_RATE_LIMITS.GOBLINS_PER_WINDOW,
  goblinResetMs = 0,
  onLaunchStampede,
  defaultExpanded = false
}) {
  const [isExpanded, setIsExpanded] = useState(() => {
    if (defaultExpanded) return true;
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('tm_soundboard_open') === 'true';
  });
  const [activePadId, setActivePadId] = useState(null);

  const toggleExpanded = () => {
    setIsExpanded((prev) => {
      const next = !prev;
      localStorage.setItem('tm_soundboard_open', String(next));
      return next;
    });
  };

  const handlePadClick = useCallback(
    (pad, e) => {
      setActivePadId(pad.id);
      if (onPlayPad) onPlayPad(pad, e);
      setTimeout(() => setActivePadId(null), 220);
    },
    [onPlayPad]
  );

  const visiblePads = useMemo(() => {
    const search = typeof window !== 'undefined' ? window.location.search : '';
    return SOUNDBOARD_PADS.filter((pad) => {
      if (!pad.seasonal) return true;
      // Festive pads only in their season (skin flag, ?season= preview, or 1-26 Dec).
      return (
        getActiveSeasonalSkin({ search }) === pad.seasonal ||
        getActiveSeasonalSkin({ flag: 'auto', search }) === pad.seasonal
      );
    });
  }, []);

  useEffect(() => {
    if (!isExpanded || typeof window === 'undefined') return undefined;
    const onKeyDown = (e) => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (!/^[0-9]$/.test(e.key)) return;
      const idx = e.key === '0' ? 9 : Number(e.key) - 1;
      const pad = visiblePads[idx];
      if (!pad) return;
      e.preventDefault();
      handlePadClick(pad, e);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePadClick, isExpanded, visiblePads]);

  return (
    <section className="tm-soundboard-shell" aria-label="Crazy Meme Soundboard and Chaos Toys">
      <div className="tm-soundboard-header">
        <div className="tm-soundboard-title-group">
          <button
            type="button"
            className="tm-soundboard-toggle-btn"
            onClick={toggleExpanded}
            title={isExpanded ? 'Collapse Soundboard & Chaos Deck' : 'Expand 16-Pad Soundboard, Reality FX & Toys'}
          >
            🎹 <span>{isExpanded ? 'HIDE ARCADE TOYS' : '16-PAD SOUNDBOARD & TOYS'}</span>
            <span className="tm-soundboard-chevron">{isExpanded ? '▴' : '▾'}</span>
          </button>

          {isExpanded && (
            <div className="tm-pack-pills" role="group" aria-label="Sound Effect Packs">
              {SOUND_PACKS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`tm-pack-pill ${soundPack === p.id ? 'active' : ''}`}
                  onClick={(e) => onChangeSoundPack(p.id, e)}
                  title={`Switch all site sound effects to ${p.label}`}
                >
                  {p.short}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="tm-chaos-actions">
          <button
            type="button"
            className="tm-chaos-btn tm-chaos-roulette-btn"
            onClick={onTriggerChaosRoulette}
            title="Generate an unhinged random meme with deep-fried filters & goofy sounds!"
          >
            🎲 Chaos Roulette
          </button>

          {onSummonGoblin && (
            <button
              type="button"
              className="tm-chaos-btn tm-goblin-summon-btn"
              disabled={goblinsLeftInWindow <= 0}
              onClick={onSummonGoblin}
              title={
                goblinsLeftInWindow > 0
                  ? `Summon a roaming Golden Loot Goblin (${goblinsLeftInWindow}/${ARCADE_RATE_LIMITS.GOBLINS_PER_WINDOW} left in 30m window)`
                  : `Goblin window limit reached — resets in ${formatWindowCountdown(goblinResetMs)}`
              }
            >
              {goblinsLeftInWindow > 0
                ? `👾 Goblin (${goblinsLeftInWindow}/${ARCADE_RATE_LIMITS.GOBLINS_PER_WINDOW})`
                : `⏳ Goblin (${formatWindowCountdown(goblinResetMs)})`}
            </button>
          )}

          <button
            type="button"
            className="tm-chaos-btn tm-chaos-rewards-btn"
            onClick={onOpenRewards}
            title="Spin the Wheel of Chaos, play Brainrot Slots & complete Quests!"
          >
            🎰 Vault &amp; Slots
            {unclaimedRewardsCount > 0 && (
              <span className="tm-reward-alert-dot">{unclaimedRewardsCount}</span>
            )}
          </button>

          <button
            type="button"
            className="tm-chaos-btn tm-boss-key-btn"
            onClick={onToggleBossKey}
            title="Panic Button! 9 Disguises: Excel, Terminal, Video Call, Enterprise AI, OS Update, BSOD, Cracked iPhone, Cracked iPad & Secret Santa (Shortcut: Shift+B)"
          >
            💼 Boss Key (9 Tabs)
          </button>
        </div>
      </div>

      {isExpanded && (
        <>
          {/* LIVE SCREEN REALITY MUTATORS BAR */}
          <div className="tm-mutator-strip">
            <span className="tm-mutator-label">🌪️ REALITY FX:</span>
            <div className="tm-mutator-pills">
              {CHAOS_MUTATORS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`tm-mutator-pill ${chaosMutator === m.id ? 'active' : ''}`}
                  onClick={(e) => onChangeChaosMutator && onChangeChaosMutator(m.id, e)}
                  title={m.desc}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* PHASE 18: SILLY ANIMATED SCREEN STAMPEDES & DOPAMINE TOYS LAUNCHER */}
          <div className="tm-mutator-strip tm-stampede-strip">
            <span className="tm-mutator-label" style={{ color: 'var(--tm-amber)' }}>
              🎪 SILLY STAMPEDES:
            </span>
            <div className="tm-mutator-pills">
              {SILLY_STAMPEDES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="tm-mutator-pill tm-stampede-pill"
                  onClick={(e) => onLaunchStampede && onLaunchStampede(s.id, e)}
                  title={s.desc}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="tm-soundboard-pads-row">
            {!soundOn && (
              <button
                type="button"
                className="tm-ios-unlock-pill"
                onClick={onToggleSound}
              >
                🔇 Audio Muted — Tap to Unmute iPhone / iPad / Speaker SFX!
              </button>
            )}
            {visiblePads.map((pad, idx) => (
              <button
                key={pad.id}
                type="button"
                className={`tm-sound-pad ${activePadId === pad.id ? 'pressed' : ''}`}
                style={{ '--pad-color': pad.color }}
                onClick={(e) => handlePadClick(pad, e)}
                title={idx < 10 ? `${pad.label} (Key ${idx === 9 ? '0' : idx + 1})` : pad.label}
              >
                <span className="tm-sound-pad-emoji">{pad.emoji}</span>
                <span className="tm-sound-pad-label">{pad.label}</span>
                {idx < 10 && (
                  <kbd className="tm-sound-pad-key" aria-hidden="true">
                    {idx === 9 ? '0' : idx + 1}
                  </kbd>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
