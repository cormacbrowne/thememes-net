import { useState, useEffect, useRef } from 'react';
import { X, Play, Pause, SkipForward, Sliders, Radio } from 'lucide-react';
import useRadio from '../hooks/useRadio';
import { useDraggableFloating } from '../hooks/useDraggableFloating';
import {
  RADIO_STATIONS,
  toggleRadio,
  setRadioStation,
  setRadioVolume,
  skipRadioTrack,
  toggleShuffleAll,
  toggleFavoriteCurrentTrack,
  isTrackFavorited,
  setRadioSleepTimer,
  setRadioAllowContextOverride,
  openFullscreenEq,
  openJukebox,
  cycleRadioStation
} from '../utils/radioBus';
import {
  loadUnlockedCosmetics,
  loadEquippedCassetteSkin,
  isCosmeticUnlocked
} from '../data/cosmetics';
import { GraphicEqPanel } from './MusicEqualizer';
import './MemesRadio.css';

/**
 * Compact 📼 top-bar toggle + ▾ station popover for THE MEMES FM (Phase 28.11 & 29.4).
 * Short tap toggles play; chevron ▾ or long-press opens station picker, skip, volume & track name.
 */
export function RadioToggleButton({ className = 'tm-btn', onOpenShop }) {
  const radio = useRadio();
  const [open, setOpen] = useState(false);
  const [unlockedIds] = useState(() => loadUnlockedCosmetics());
  const wrapRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const longPressFiredRef = useRef(false);
  const popoverDrag = useDraggableFloating('tm_drag_radio_popover_v1');

  const station = RADIO_STATIONS.find((s) => s.id === radio.activeStation) || RADIO_STATIONS[0];

  const isPopoverOpen = open && !radio.fullscreenEqOpen;

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleMainPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    longPressFiredRef.current = false;
    clearLongPress();
    longPressTimerRef.current = setTimeout(() => {
      longPressFiredRef.current = true;
      setOpen((prev) => !prev);
    }, 440);
  };

  const handleMainClick = () => {
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      return;
    }
    toggleRadio();
  };

  return (
    <div ref={wrapRef} className="tm-radio-picker-wrap">
      <div className="tm-radio-split-group">
        <button
          type="button"
          className={`${className} tm-radio-toggle ${radio.on ? 'is-on' : ''} ${!radio.engaged && !radio.on ? 'tm-radio-beacon' : ''}`}
          onPointerDown={handleMainPointerDown}
          onPointerUp={clearLongPress}
          onPointerLeave={clearLongPress}
          onPointerCancel={clearLongPress}
          onClick={handleMainClick}
          aria-pressed={radio.on}
          aria-label={radio.on ? 'Turn THE MEMES FM radio off' : 'Turn THE MEMES FM radio on'}
          title={
            radio.on
              ? `THE MEMES FM: ${station.name}${radio.track ? ` • ${radio.track}` : ''} (tap to stop)`
              : `Play THE MEMES FM (${station.name}) — tap ▾ to pick station`
          }
        >
          {radio.on ? (
            <>
              <span className="tm-radio-eq" aria-hidden="true"><i /><i /><i /></span>
              <span className="tm-radio-state-label">ON</span>
            </>
          ) : (
            <>
              <Play size={13} aria-hidden="true" />
              <span className="tm-radio-state-label">SOUND{!radio.engaged && <span className="tm-radio-label-extra"> ON</span>}</span>
            </>
          )}
        </button>

        <button
          type="button"
          className={`${className} tm-radio-chevron-btn ${isPopoverOpen ? 'is-open' : ''}`}
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={isPopoverOpen}
          aria-haspopup="true"
          aria-label="Open radio station picker"
          title="Pick THE MEMES FM station"
        >
          ▾
        </button>

        <button
          type="button"
          className={`${className} tm-radio-eq-quick-btn`}
          onClick={() => {
            setOpen(false);
            openFullscreenEq({ autoStart: true });
          }}
          aria-label="Quick Equalizer"
          title="Launch 80s Equalizer & Visualizer"
        >
          🎛️
        </button>
      </div>

      {isPopoverOpen && (
        <div
          data-drag-box="true"
          style={popoverDrag.containerStyle}
          className={`tm-radio-popover ${popoverDrag.isDragging ? 'is-dragging' : ''}`}
          role="dialog"
          aria-label="THE MEMES FM Station Picker"
        >
          <div
            className="tm-radio-pop-head tm-radio-drag-head"
            {...popoverDrag.dragHandleProps}
            title="Drag to move radio controls anywhere • Double-click to reset"
          >
            <span className="tm-radio-drag-grip" aria-hidden="true">⠿</span>
            <div className="tm-radio-pop-now">
              <span className="tm-radio-pop-kicker">
                {station.icon} {station.name}
              </span>
              <strong className="tm-radio-pop-track">
                {radio.on ? radio.track || 'Tuning THE MEMES FM…' : 'Paused — tap Play or pick a station'}
              </strong>
            </div>
            <div className="tm-radio-pop-transport">
              <button
                type="button"
                className="tm-radio-pop-icon-btn"
                onClick={toggleRadio}
                aria-label={radio.on ? 'Pause radio' : 'Play radio'}
                title={radio.on ? 'Pause (M)' : 'Play (M)'}
              >
                {radio.on ? '⏸' : '▶'}
              </button>
              <button
                type="button"
                className={`tm-radio-pop-icon-btn ${isTrackFavorited(radio.currentTrack, radio.favorites) ? 'is-faved' : ''}`}
                onClick={toggleFavoriteCurrentTrack}
                disabled={!radio.on || !radio.currentTrack || radio.currentTrack.stationId === 'mixtape'}
                aria-pressed={isTrackFavorited(radio.currentTrack, radio.favorites)}
                aria-label="Favorite current track for My Mixtape"
                title={isTrackFavorited(radio.currentTrack, radio.favorites) ? 'Remove from My Mixtape' : 'Save to ♥ My Mixtape'}
              >
                ♥
              </button>
              <button
                type="button"
                className="tm-radio-pop-icon-btn"
                onClick={skipRadioTrack}
                disabled={!radio.on}
                aria-label="Skip track"
                title="Next track (N)"
              >
                ⏭
              </button>
              <button
                type="button"
                className="tm-radio-pop-icon-btn"
                onClick={cycleRadioStation}
                aria-label="Switch to next radio station"
                title="Next station"
              >
                📻
              </button>
              <button
                type="button"
                className="tm-radio-pop-icon-btn"
                onClick={() => {
                  setOpen(false);
                  openFullscreenEq({ autoStart: true });
                }}
                aria-label="Open Fullscreen Music Equalizer"
                title="Open Fullscreen Equalizer"
              >
                🎛️
              </button>
              <button
                type="button"
                className="tm-radio-pop-icon-btn"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('tm-show-floating-radio-pill'));
                  setOpen(false);
                }}
                aria-label="Float moveable mini music bar on screen"
                title="Float moveable mini music deck on screen"
              >
                📌
              </button>
            </div>
          </div>

          <label className="tm-radio-pop-volume">
            <span aria-hidden="true">🔉</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={radio.volume}
              onChange={(e) => setRadioVolume(e.target.value)}
              aria-label="Radio volume"
            />
          </label>

          <div className="tm-radio-pop-features">
            <div className="tm-radio-feat-row">
              <button
                type="button"
                className="tm-radio-chip-btn"
                onClick={() => {
                  setOpen(false);
                  openJukebox({ autoStart: true });
                }}
                title="Jukebox Mode: boombox, jukebox & car deck"
                data-testid="radio-jukebox-btn"
              >
                🪩 Jukebox Mode
              </button>
            </div>
            <div className="tm-radio-feat-row">
              <button
                type="button"
                className={`tm-radio-chip-btn ${radio.shuffleAll ? 'is-active' : ''}`}
                onClick={toggleShuffleAll}
                aria-pressed={radio.shuffleAll}
                title="Shuffle tracks across all unlocked stations"
              >
                🔀 Shuffle All {radio.shuffleAll ? 'ON' : 'OFF'}
              </button>
              <span className="tm-radio-feat-label">💤 Sleep:</span>
              {[0, 15, 30, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  className={`tm-radio-chip-btn ${radio.sleepMinutes === mins ? 'is-active' : ''}`}
                  onClick={() => setRadioSleepTimer(mins)}
                  aria-pressed={radio.sleepMinutes === mins}
                >
                  {mins === 0 ? 'Off' : `${mins}m`}
                </button>
              ))}
            </div>
            <label className="tm-radio-toggle-row">
              <span>🎮 Games pick their own station</span>
              <input
                type="checkbox"
                checked={radio.allowContextOverride}
                onChange={(e) => setRadioAllowContextOverride(e.target.checked)}
              />
            </label>
          </div>

          <div className="tm-radio-pop-list" role="radiogroup" aria-label="Stations">
            {RADIO_STATIONS.map((s) => {
              const isLocked = Boolean(s.cosmeticId) && !isCosmeticUnlocked(s.cosmeticId, unlockedIds);
              const isActive = radio.activeStation === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  className={`tm-radio-pop-station ${isActive ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                  onClick={() => {
                    if (isLocked) {
                      setOpen(false);
                      onOpenShop?.();
                      return;
                    }
                    setRadioStation(s.id, { overrideContext: true, startIfOff: true });
                  }}
                >
                  <span>
                    <span aria-hidden="true">{isLocked ? '🔒' : s.icon}</span> {s.name}
                    {s.id === 'mixtape' && (
                      <span className="tm-radio-mix-count">({radio.favorites.length})</span>
                    )}
                  </span>
                  {isLocked ? (
                    <span className="tm-radio-lock-tag">Shop</span>
                  ) : (
                    isActive && <span className="tm-radio-pop-live">{radio.on ? 'ON' : '✓'}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/** Compact inline station selector used in InsertCoinIntro and MobileArcadeDock drawer (29.4). */
export function RadioStationStrip({ autoStart = false, compact = false }) {
  const radio = useRadio();
  const [unlockedIds] = useState(() => loadUnlockedCosmetics());
  const available = RADIO_STATIONS.filter(
    (s) => !s.cosmeticId || isCosmeticUnlocked(s.cosmeticId, unlockedIds)
  );
  const selectedStation =
    RADIO_STATIONS.find((s) => s.id === (radio.on ? radio.activeStation : radio.station)) ||
    RADIO_STATIONS[0];

  return (
    <div
      className={`tm-radio-strip ${compact ? 'is-compact' : ''}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="tm-radio-strip-head">
        <span>
          {selectedStation.icon}{' '}
          {radio.on ? radio.track || selectedStation.name : `Station: ${selectedStation.name}`}
        </span>
        {autoStart && (
          <div className="tm-radio-strip-actions">
            <button
              type="button"
              className="tm-radio-pop-icon-btn"
              onClick={toggleRadio}
              aria-label={radio.on ? 'Pause radio' : 'Play radio'}
            >
              {radio.on ? '⏸' : '▶'}
            </button>
            <button
              type="button"
              className="tm-radio-pop-icon-btn"
              onClick={skipRadioTrack}
              disabled={!radio.on}
              aria-label="Skip track"
            >
              ⏭
            </button>
          </div>
        )}
      </div>
      <div className="tm-radio-strip-pills" role="radiogroup" aria-label="Choose radio station">
        {available.map((s) => {
          const active = (radio.on ? radio.activeStation : radio.station) === s.id;
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`tm-radio-strip-pill ${active ? 'active' : ''}`}
              onClick={() =>
                setRadioStation(s.id, { overrideContext: true, startIfOff: autoStart })
              }
            >
              <span aria-hidden="true">{s.icon}</span> {s.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MobileNowPlayingInner({ radio, isGameLayout, onHide }) {
  const drag = useDraggableFloating('tm_drag_music_pill_v1');
  const station = RADIO_STATIONS.find((s) => s.id === radio.activeStation) || RADIO_STATIONS[0];
  const label = radio.on ? (radio.track || station.name) : `${station.name} (Paused)`;

  return (
    <div className={`tm-mobile-now-playing-slot ${isGameLayout ? 'in-game' : ''}`}>
      <div
        data-drag-box="true"
        style={drag.containerStyle}
        className={`tm-mobile-now-playing ${drag.isDragging ? 'is-dragging' : ''}`}
        role="region"
        aria-label="Moveable floating music controls"
      >
        <span
          className="tm-now-playing-grip"
          {...drag.dragHandleProps}
          title="Drag music controls anywhere on screen • Double-tap to reset"
          aria-label="Drag handle"
        >
          ⠿
        </span>
        <button
          type="button"
          className="tm-now-playing-label"
          onClick={() => {
            if (drag.wasDragged()) return;
            toggleRadio();
          }}
          title={radio.on ? 'Tap to pause THE MEMES FM' : 'Tap to play THE MEMES FM'}
        >
          <span aria-hidden="true">
            {radio.on ? <Pause size={13} /> : <Play size={13} />}
          </span>
          <span>{label}</span>
        </button>
        <button
          type="button"
          className="tm-now-playing-btn"
          onClick={cycleRadioStation}
          aria-label="Next radio station"
          title={`Station: ${station.name} (Tap to switch)`}
        >
          <Radio size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="tm-now-playing-btn"
          onClick={() => openFullscreenEq({ autoStart: true })}
          aria-label="Open Fullscreen Music Equalizer"
          title="Fullscreen Equalizer"
        >
          <Sliders size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="tm-now-playing-btn"
          onClick={skipRadioTrack}
          aria-label="Next track"
          title="Skip track"
        >
          <SkipForward size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="tm-now-playing-btn tm-now-playing-close"
          onClick={onHide}
          aria-label="Hide floating music bar"
          title="Hide"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** Universal draggable/moveable floating music controls (PC & iPhone). */
export function MobileNowPlayingPill({ isGameLayout = false }) {
  const radio = useRadio();
  const [dismissed, setDismissed] = useState(false);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const onShow = () => {
      setDismissed(false);
      setPinned(true);
    };
    window.addEventListener('tm-show-floating-radio-pill', onShow);
    return () => window.removeEventListener('tm-show-floating-radio-pill', onShow);
  }, []);

  if (dismissed) return null;
  if (isGameLayout && !pinned) return null;
  if (!radio.on && !pinned) return null;
  return (
    <MobileNowPlayingInner
      radio={radio}
      isGameLayout={isGameLayout}
      onHide={() => {
        setDismissed(true);
        setPinned(false);
      }}
    />
  );
}

/** Full cassette deck, shown inside the 🕹️ Extras drawer. */
export default function MemesRadio({ onOpenShop }) {
  const radio = useRadio();
  const playing = radio.on;
  const station = RADIO_STATIONS.find((s) => s.id === radio.activeStation) || RADIO_STATIONS[0];
  const overridden = playing && radio.activeStation !== radio.station;
  const [unlockedIds] = useState(() => loadUnlockedCosmetics());
  const [cassetteSkin] = useState(() => loadEquippedCassetteSkin());

  return (
    <section className={`tm-radio-deck ${playing ? 'is-playing' : ''}`} aria-label="THE MEMES FM Radio">
      <div className="tm-radio-head">
        <span className="tm-radio-brand">📻 THE MEMES FM</span>
        <span className="tm-radio-sub">100% procedural • no ads • no files</span>
      </div>

      <div className={`tm-radio-cassette tm-cassette-skin-${cassetteSkin}`} aria-hidden="true">
        <div className="tm-radio-label">
          <span className="tm-radio-label-station">
            {station.icon} {station.name}
          </span>
          <span className="tm-radio-label-track">
            {playing ? radio.track || 'Loading tape…' : 'Insert tape — press ▶'}
          </span>
        </div>
        <div className="tm-radio-reels">
          <span className="tm-radio-reel" />
          <span className="tm-radio-tape-window" />
          <span className="tm-radio-reel" />
        </div>
      </div>

      {overridden && (
        <p className="tm-radio-note">🎮 This screen picked its own station. Your pick returns when you leave.</p>
      )}

      <div className="tm-radio-controls">
        <button
          type="button"
          className="tm-radio-btn tm-radio-play"
          onClick={toggleRadio}
          aria-pressed={playing}
          title="Play / Pause (M)"
        >
          {playing ? '⏸ Stop' : '▶ Play'}
        </button>
        <button
          type="button"
          className="tm-radio-btn"
          onClick={skipRadioTrack}
          disabled={!playing}
          aria-label="Next track"
          title="Next track (N)"
        >
          ⏭ Skip
        </button>
        <button
          type="button"
          className={`tm-radio-btn ${isTrackFavorited(radio.currentTrack, radio.favorites) ? 'is-faved' : ''}`}
          onClick={toggleFavoriteCurrentTrack}
          disabled={!playing || !radio.currentTrack || radio.currentTrack.stationId === 'mixtape'}
          aria-pressed={isTrackFavorited(radio.currentTrack, radio.favorites)}
          aria-label="Favorite track for My Mixtape"
          title="Save current track to ♥ My Mixtape"
        >
          {isTrackFavorited(radio.currentTrack, radio.favorites) ? '♥ Saved' : '♡ Save'}
        </button>
        <label className="tm-radio-volume">
          <span aria-hidden="true">🔉</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={radio.volume}
            onChange={(e) => setRadioVolume(e.target.value)}
            aria-label="Radio volume"
          />
        </label>
      </div>

      <div className="tm-radio-deck-features">
        <div className="tm-radio-feat-row">
          <button
            type="button"
            className={`tm-radio-chip-btn ${radio.shuffleAll ? 'is-active' : ''}`}
            onClick={toggleShuffleAll}
            aria-pressed={radio.shuffleAll}
          >
            🔀 Shuffle All {radio.shuffleAll ? 'ON' : 'OFF'}
          </button>
          <span className="tm-radio-feat-label">💤 Sleep timer:</span>
          {[0, 15, 30, 60].map((mins) => (
            <button
              key={mins}
              type="button"
              className={`tm-radio-chip-btn ${radio.sleepMinutes === mins ? 'is-active' : ''}`}
              onClick={() => setRadioSleepTimer(mins)}
              aria-pressed={radio.sleepMinutes === mins}
            >
              {mins === 0 ? 'Off' : `${mins}m`}
            </button>
          ))}
        </div>
        <label className="tm-radio-toggle-row">
          <span>🎮 Games pick their own station</span>
          <input
            type="checkbox"
            checked={radio.allowContextOverride}
            onChange={(e) => setRadioAllowContextOverride(e.target.checked)}
          />
        </label>
      </div>

      <div className="tm-radio-stations" role="radiogroup" aria-label="Radio station">
        {RADIO_STATIONS.map((s) => {
          const isLocked = Boolean(s.cosmeticId) && !isCosmeticUnlocked(s.cosmeticId, unlockedIds);
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={radio.station === s.id}
              className={`tm-radio-station ${radio.station === s.id ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
              onClick={() => {
                if (isLocked) {
                  if (onOpenShop) onOpenShop();
                  return;
                }
                setRadioStation(s.id, { overrideContext: true });
              }}
              title={isLocked ? 'Unlock in 🛍️ Arcade Shop!' : s.name}
            >
              <span aria-hidden="true">{isLocked ? '🔒' : s.icon}</span> {s.name}
              {s.id === 'mixtape' && (
                <span className="tm-radio-mix-count">({radio.favorites.length})</span>
              )}
              {isLocked && <span className="tm-radio-lock-tag">Shop</span>}
            </button>
          );
        })}
      </div>

      {/* Live 5-Band Graphic Equaliser & Full-Screen Music Equalizer Launcher */}
      <GraphicEqPanel />
    </section>
  );
}
