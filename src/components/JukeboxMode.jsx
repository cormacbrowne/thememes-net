import { useEffect, useRef, useState } from 'react';
import {
  closeJukebox,
  getRadioAnalyserData,
  getRadioState,
  getUnlockedStations,
  isTrackFavorited,
  prevRadioTrack,
  setRadioDuck,
  setRadioOn,
  setRadioStation,
  setRadioVolume,
  skipRadioTrack,
  subscribeRadio,
  toggleFavoriteCurrentTrack
} from '../utils/radioBus';
import { sfx } from '../utils/soundEngine';
import { isJuiceDisabled, shake } from '../utils/juice';
import {
  DEFAULT_FX,
  JUKEBOX_STORAGE_KEY,
  JUKEBOX_FX,
  JUKEBOX_SKINS,
  LINER_NOTES,
  STATION_ACCENTS,
  THUMP_LINES,
  analyseBands,
  djLineFor,
  hashStr,
  jukeboxCode,
  pickRandom
} from '../utils/jukebox';
import './JukeboxMode.css';

function loadPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(JUKEBOX_STORAGE_KEY) || '{}');
    const skin = JUKEBOX_SKINS.some((s) => s.id === raw.skin) ? raw.skin : 'jukebox';
    const fx = { ...DEFAULT_FX };
    if (raw.fx && typeof raw.fx === 'object') {
      for (const f of JUKEBOX_FX) if (typeof raw.fx[f.id] === 'boolean') fx[f.id] = raw.fx[f.id];
    }
    return { skin, fx };
  } catch {
    return { skin: 'jukebox', fx: { ...DEFAULT_FX } };
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(JUKEBOX_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // private mode / quota: prefs just won't stick
  }
}

function useRadioSnapshot() {
  const [snap, setSnap] = useState(getRadioState);
  useEffect(() => subscribeRadio(() => setSnap(getRadioState())), []);
  return snap;
}

const DANCERS = ['🕺', '💃', '🐸', '🤖', '🦆'];

/* ---------- Skins ---------- */

function Reels() {
  return (
    <div className="tm-jb-tape" aria-hidden="true">
      <span className="tm-jb-reel" />
      <span className="tm-jb-tape-window" />
      <span className="tm-jb-reel" />
    </div>
  );
}

function VuMeters() {
  return (
    <div className="tm-jb-vu" aria-hidden="true">
      <span className="tm-jb-vu-bar is-l" />
      <span className="tm-jb-vu-bar is-r" />
    </div>
  );
}

function StationPicker({ stations, activeId, onPick, variant }) {
  return (
    <div className={`tm-jb-picks is-${variant}`} role="group" aria-label="Choose an album">
      {stations.map((s, i) => {
        const active = s.id === activeId;
        return (
          <button
            key={s.id}
            type="button"
            className={`tm-jb-pick ${active ? 'is-active' : ''}`}
            aria-pressed={active}
            onClick={() => onPick(s.id)}
          >
            {variant === 'jukebox' && <span className="tm-jb-pick-code">{jukeboxCode(i)}</span>}
            {variant === 'cardeck' && <span className="tm-jb-pick-code">{i + 1}</span>}
            <span className="tm-jb-pick-icon" aria-hidden="true">{s.icon}</span>
            <span className="tm-jb-pick-name">{s.name}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Main overlay ---------- */

export default function JukeboxMode() {
  const radio = useRadioSnapshot();
  const open = Boolean(radio.jukeboxOpen);
  const [prefs, setPrefs] = useState(loadPrefs);
  const [thumpMsg, setThumpMsg] = useState('');
  const rootRef = useRef(null);
  const machineRef = useRef(null);
  const closeRef = useRef(null);
  const thumpTimerRef = useRef(0);
  const duckTimerRef = useRef(0);
  const lastThumpRef = useRef(-Infinity);

  const still = open && isJuiceDisabled();
  const activeId = radio.activeStation || radio.station || 'synthwave';
  const stations = getUnlockedStations({ includeMixtape: radio.favorites.length > 0 });
  const station = stations.find((s) => s.id === activeId) || stations[0] || { id: 'synthwave', icon: '📼', name: 'Synthwave Drive' };
  const accent = STATION_ACCENTS[station.id] || '#00f3ff';
  const trackName = radio.on ? radio.track || station.name : '';
  const djLine = djLineFor(trackName);
  const favorited = isTrackFavorited(radio.currentTrack, radio.favorites);

  // Keyboard: Escape closes; focus lands on close when opened.
  // Focus trap: Tab cycles inside the dialog; focus returns to the launcher on close.
  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        closeJukebox();
        return;
      }
      if (e.key !== 'Tab' || !rootRef.current) return;
      const items = [...rootRef.current.querySelectorAll('button:not([disabled]), input:not([disabled])')];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !rootRef.current.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const target =
        opener && document.contains(opener) && opener.offsetParent !== null
          ? opener
          : [...document.querySelectorAll('[aria-label="Open radio station picker"], [aria-label^="More tools"]')].find(
              (el) => el.offsetParent !== null
            );
      target?.focus?.();
    };
  }, [open]);

  useEffect(
    () => () => {
      window.clearTimeout(thumpTimerRef.current);
      window.clearTimeout(duckTimerRef.current);
      setRadioDuck('thump', false);
    },
    []
  );

  // Beat loop: writes CSS variables only (no React re-renders per frame).
  useEffect(() => {
    const el = rootRef.current;
    if (!open || !el) return undefined;
    const setVars = (b, m, h, k) => {
      el.style.setProperty('--jb-bass', b.toFixed(3));
      el.style.setProperty('--jb-mid', m.toFixed(3));
      el.style.setProperty('--jb-high', h.toFixed(3));
      el.style.setProperty('--jb-kick', k.toFixed(3));
    };
    if (still) {
      setVars(0.3, 0.3, 0.3, 0);
      return undefined;
    }
    const freq = new Uint8Array(64);
    let bands = { bass: 0, mid: 0, high: 0, bassAvg: 0.2, lastKick: 0, kick: 0 };
    let raf = 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      const playing = getRadioState().on;
      if (playing && getRadioAnalyserData(freq)) {
        bands = analyseBands(freq, bands, now);
      } else {
        bands = { ...bands, bass: bands.bass * 0.9, mid: bands.mid * 0.9, high: bands.high * 0.9, kick: bands.kick * 0.86 };
      }
      setVars(bands.bass, bands.mid, bands.high, bands.kick);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [open, still]);

  if (!open) return null;

  const updatePrefs = (next) => {
    setPrefs(next);
    savePrefs(next);
  };

  const pickStation = (id) => {
    sfx.playClick();
    setRadioStation(id, { overrideContext: true, startIfOff: true });
  };

  const togglePlay = () => {
    sfx.playClick();
    setRadioOn(!radio.on);
  };

  // The classic move: thump the machine and it picks something random.
  const thump = (e) => {
    const now = e.timeStamp;
    if (now - lastThumpRef.current < 700) return;
    lastThumpRef.current = now;
    setRadioDuck('thump', true);
    window.clearTimeout(duckTimerRef.current);
    duckTimerRef.current = window.setTimeout(() => setRadioDuck('thump', false), 600);
    sfx.playVineBoom();
    if (machineRef.current) shake(machineRef.current, 3);
    const others = stations.filter((s) => s.id !== activeId && s.id !== 'mixtape');
    const pick = pickRandom(others);
    if (pick) setRadioStation(pick.id, { overrideContext: true, startIfOff: true });
    else skipRadioTrack();
    setThumpMsg(pickRandom(THUMP_LINES));
    window.clearTimeout(thumpTimerRef.current);
    thumpTimerRef.current = window.setTimeout(() => setThumpMsg(''), 1400);
  };

  const transport = (
    <div className="tm-jb-transport">
      <button type="button" className="tm-jb-key" onClick={() => { sfx.playClick(); prevRadioTrack(); }} aria-label="Previous track">⏮</button>
      <button
        type="button"
        className={`tm-jb-key is-play ${radio.on ? 'is-on' : ''}`}
        onClick={togglePlay}
        aria-label={radio.on ? 'Pause' : 'Play'}
      >
        {radio.on ? '⏸' : '▶'}
      </button>
      <button type="button" className="tm-jb-key" onClick={() => { sfx.playClick(); skipRadioTrack(); }} aria-label="Next track">⏭</button>
      <button
        type="button"
        className={`tm-jb-key ${favorited ? 'is-fav' : ''}`}
        disabled={!radio.currentTrack || activeId === 'mixtape'}
        onClick={() => { sfx.playClick(); toggleFavoriteCurrentTrack(); }}
        aria-label={favorited ? 'Remove from My Mixtape' : 'Save to My Mixtape'}
        title="Save to My Mixtape"
      >
        {favorited ? '♥' : '♡'}
      </button>
      <label className="tm-jb-vol">
        <span aria-hidden="true">🔊</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.02"
          value={radio.volume}
          aria-label="Volume"
          onChange={(e) => setRadioVolume(Number(e.target.value))}
        />
      </label>
    </div>
  );

  const nowPlaying = (
    <div className="tm-jb-now" aria-live="polite">
      <div className="tm-jb-now-label">{radio.on ? 'NOW PLAYING' : 'PAUSED'}</div>
      <div className="tm-jb-now-track">
        <span className="tm-jb-marquee">{radio.on ? trackName : `${station.icon} ${station.name}`}</span>
      </div>
    </div>
  );

  const skin = prefs.skin;

  return (
    <div
      ref={rootRef}
      className={`tm-jb-overlay is-skin-${skin} ${radio.on ? 'is-playing' : ''} ${still ? 'is-still' : ''}`}
      style={{ '--jb-accent': accent }}
      role="dialog"
      aria-modal="true"
      aria-label="Jukebox Mode"
      data-testid="jukebox-mode"
    >
      {/* Room effects */}
      <div className="tm-jb-room" aria-hidden="true">
        <div className="tm-jb-floor" />
        {prefs.fx.lasers && (
          <div className="tm-jb-lasers">
            <span /><span /><span /><span />
          </div>
        )}
        {prefs.fx.disco && (
          <div className="tm-jb-disco">
            <span className="tm-jb-disco-string" />
            <span className="tm-jb-disco-ball" />
            <span className="tm-jb-disco-specks" />
          </div>
        )}
        {prefs.fx.smoke && (
          <div className="tm-jb-smoke">
            <span /><span /><span />
          </div>
        )}
      </div>

      <header className="tm-jb-header">
        <div className="tm-jb-title">
          <span className="tm-jb-logo">JUKEBOX MODE</span>
          <span className="tm-jb-sub">Sit back. Turn it up. Pretend it&apos;s 1986.</span>
        </div>
        <button ref={closeRef} type="button" className="tm-jb-close" onClick={closeJukebox} aria-label="Exit Jukebox Mode">
          ✕ Exit
        </button>
      </header>

      <div className="tm-jb-skins" role="group" aria-label="Sound system">
        {JUKEBOX_SKINS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`tm-jb-chip ${skin === s.id ? 'is-active' : ''}`}
            aria-pressed={skin === s.id}
            onClick={() => {
              sfx.playToggle();
              updatePrefs({ ...prefs, skin: s.id });
            }}
          >
            <span aria-hidden="true">{s.icon}</span> {s.label}
          </button>
        ))}
        <span className="tm-jb-divider" aria-hidden="true" />
        {JUKEBOX_FX.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`tm-jb-chip is-fx ${prefs.fx[f.id] ? 'is-active' : ''}`}
            aria-pressed={Boolean(prefs.fx[f.id])}
            aria-label={f.label}
            title={f.label}
            onClick={() => {
              sfx.playToggle();
              updatePrefs({ ...prefs, fx: { ...prefs.fx, [f.id]: !prefs.fx[f.id] } });
            }}
          >
            <span aria-hidden="true">{f.icon}</span>
            <span className="tm-jb-chip-label">{f.label}</span>
          </button>
        ))}
      </div>

      <main className="tm-jb-stage">
        <div ref={machineRef} className={`tm-jb-machine is-${skin}`}>
          {skin === 'jukebox' && (
            <>
              <div className="tm-jb-arch" aria-hidden="true">
                <span className="tm-jb-tube is-l"><i /><i /><i /></span>
                <span className="tm-jb-tube is-r"><i /><i /><i /></span>
                <div className="tm-jb-window">
                  <div className="tm-jb-vinyl">
                    <span className="tm-jb-vinyl-label">{station.icon}</span>
                  </div>
                  <span className="tm-jb-tonearm" />
                </div>
              </div>
              {nowPlaying}
              <StationPicker stations={stations} activeId={activeId} onPick={pickStation} variant="jukebox" />
              {transport}
              <div className="tm-jb-grille" aria-hidden="true" />
            </>
          )}

          {skin === 'boombox' && (
            <>
              <span className="tm-jb-handle" aria-hidden="true" />
              <div className="tm-jb-bb-body">
                <span className="tm-jb-speaker" aria-hidden="true"><i /></span>
                <div className="tm-jb-bb-center">
                  {nowPlaying}
                  <Reels />
                  <VuMeters />
                </div>
                <span className="tm-jb-speaker" aria-hidden="true"><i /></span>
              </div>
              {transport}
              <StationPicker stations={stations} activeId={activeId} onPick={pickStation} variant="boombox" />
            </>
          )}

          {skin === 'cardeck' && (
            <>
              <div className="tm-jb-road" aria-hidden="true">
                <span className="tm-jb-sun" />
                <span className="tm-jb-lines" />
              </div>
              <div className="tm-jb-deck">
                <div className="tm-jb-lcd">
                  <span className="tm-jb-lcd-fm">FM {(88 + (hashStr(station.id) % 200) / 10).toFixed(1)}</span>
                  {nowPlaying}
                  <VuMeters />
                </div>
                <Reels />
                {transport}
              </div>
              <StationPicker stations={stations} activeId={activeId} onPick={pickStation} variant="cardeck" />
            </>
          )}

          {thumpMsg && <div className="tm-jb-thump-msg" role="status">{thumpMsg}</div>}
        </div>

        <aside className="tm-jb-notes">
          <div className="tm-jb-notes-head">
            <span aria-hidden="true">{station.icon}</span> {station.name}
          </div>
          <p className="tm-jb-liner">{LINER_NOTES[station.id] || 'Liner notes lost in a tragic cassette-eating incident.'}</p>
          <p className="tm-jb-dj">
            <span className="tm-jb-dj-tag">📞 DJ</span> {djLine}
          </p>
          <button type="button" className="tm-jb-thump" onClick={thump}>
            👊 Thump the machine
          </button>
        </aside>
      </main>

      {prefs.fx.dancers && (
        <div className="tm-jb-dancers" aria-hidden="true">
          {DANCERS.map((d, i) => (
            <span key={d} className="tm-jb-dancer" style={{ '--i': i, '--dir': i % 2 ? 1 : -1 }}>{d}</span>
          ))}
        </div>
      )}
    </div>
  );
}
