import { useCallback, useEffect, useRef, useState } from 'react';
import GameShell from './GameShell';
import { sfx } from '../utils/soundEngine';
import { haptic } from '../utils/juice';
import { FOREHEAD_DECKS } from '../data/foreheadDecks';
import {
  ROUND_DURATION_SEC,
  classifyForeheadTilt,
  createForeheadRound,
  currentForeheadCard,
  recordCardOutcome,
  stepForeheadTimer
} from '../utils/foreheadGuessEngine';
import './ForeheadGuessGame.css';

export default function ForeheadGuessGame({ onBack, soundOn = true, onToggleSound }) {
  const [selectedDeckId, setSelectedDeckId] = useState(FOREHEAD_DECKS[0].id);
  const [round, setRound] = useState(null);
  const [tiltEnabled, setTiltEnabled] = useState(false);
  const [sensorNote, setSensorNote] = useState('Use Tilt or the big Tap buttons below.');
  const [flashKind, setFlashKind] = useState('');

  const neutralGammaRef = useRef(null);
  const armedRef = useRef(true);
  const flashTimerRef = useRef(0);

  const triggerFlash = useCallback((kind) => {
    window.clearTimeout(flashTimerRef.current);
    setFlashKind(kind);
    flashTimerRef.current = window.setTimeout(() => setFlashKind(''), 240);
  }, []);

  useEffect(() => () => window.clearTimeout(flashTimerRef.current), []);

  const handleAnswer = useCallback(
    (outcome) => {
      if (outcome === 'correct') {
        sfx.playJackpot?.();
        haptic('win');
      } else {
        sfx.playPop?.(1);
        haptic('tap');
      }
      triggerFlash(outcome);
      setRound((prev) => recordCardOutcome(prev, outcome));
    },
    [triggerFlash]
  );

  const startRound = async (wantTilt) => {
    sfx.playToggle?.();
    neutralGammaRef.current = null;
    armedRef.current = true;

    if (wantTilt && typeof window !== 'undefined' && typeof window.DeviceOrientationEvent !== 'undefined') {
      try {
        if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
          const perm = await window.DeviceOrientationEvent.requestPermission();
          if (perm === 'granted') {
            setTiltEnabled(true);
            setSensorNote('Tilt active: nod DOWN for Got It, UP for Pass.');
          } else {
            setTiltEnabled(false);
            setSensorNote('Motion permission denied — using Tap buttons.');
          }
        } else {
          setTiltEnabled(true);
          setSensorNote('Tilt active: nod DOWN for Got It, UP for Pass.');
        }
      } catch {
        setTiltEnabled(false);
        setSensorNote('Motion sensor unavailable — using Tap buttons.');
      }
    } else {
      setTiltEnabled(false);
      setSensorNote('Tap Mode: friends give clues, you tap Got It or Pass.');
    }

    setRound(createForeheadRound(selectedDeckId));
  };

  // 60-second round timer. Keyed on the phase only, so the interval is not rebuilt every tick.
  const phase = round?.phase;
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const id = window.setInterval(() => {
      setRound((prev) => (prev && prev.phase === 'playing' ? stepForeheadTimer(prev, 0.25) : prev));
    }, 250);
    return () => window.clearInterval(id);
  }, [phase]);

  // End-of-round bell: a side effect, so it lives here rather than inside the state updater.
  const prevPhaseRef = useRef(phase);
  useEffect(() => {
    if (prevPhaseRef.current === 'playing' && phase === 'summary') {
      sfx.playStockBell?.(true);
      haptic('big');
    }
    prevPhaseRef.current = phase;
  }, [phase]);

  // Latest answer handler without re-binding the tilt listener on every state change.
  const handleAnswerRef = useRef(handleAnswer);
  useEffect(() => {
    handleAnswerRef.current = handleAnswer;
  }, [handleAnswer]);

  // Keyboard shortcuts during play: Space / ArrowRight = Got It, ArrowLeft / Backspace = Pass.
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        handleAnswerRef.current?.('correct');
      } else if (e.key === 'ArrowLeft' || e.key === 'Backspace') {
        e.preventDefault();
        handleAnswerRef.current?.('pass');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase]);

  // DeviceOrientation tilt listener while round is active
  useEffect(() => {
    if (!tiltEnabled || phase !== 'playing') return undefined;

    const onOrientation = (ev) => {
      const pitch = typeof ev.gamma === 'number' && Math.abs(ev.gamma) > 10 ? Math.abs(ev.gamma) : Number(ev.beta || 0);
      if (neutralGammaRef.current === null) {
        neutralGammaRef.current = pitch;
        return;
      }
      const delta = neutralGammaRef.current - pitch;
      const zone = classifyForeheadTilt(delta);
      if (zone === 'neutral') {
        armedRef.current = true;
      } else if (armedRef.current && (zone === 'correct' || zone === 'pass')) {
        armedRef.current = false;
        handleAnswerRef.current(zone);
      }
    };

    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [tiltEnabled, phase]);

  const activeDeck = FOREHEAD_DECKS.find((d) => d.id === selectedDeckId) || FOREHEAD_DECKS[0];
  const cardText = round ? currentForeheadCard(round) : '';
  const timerPct = round ? Math.max(0, Math.min(100, (round.timeLeft / ROUND_DURATION_SEC) * 100)) : 100;

  return (
    <GameShell
      gameId="forehead"
      title="Forehead Flash"
      eyebrow="60s Party Guesser"
      sharePath="/games/forehead-flash"
      showWallet={false}
      onBack={onBack}
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      howToPlay={[
        'Pick one of 5 original decks and hold the phone to your forehead facing your friends.',
        'Friends shout clues! Tilt down (or press → / Space) for Got It, tilt up (or press ←) to Pass.',
        'Get as many cards as you can in 60 seconds and review your recap at the end.'
      ]}
    >
    <div className="tm-fh-wrap" data-testid="forehead-flash-game">
      <div className="tm-fh-topbar">
        {onBack && (
          <button type="button" className="tm-fh-nav-btn" onClick={onBack}>
            ← Back
          </button>
        )}
        <div className="tm-fh-title-group">
          <span className="tm-fh-eyebrow">60s PARTY FOREHEAD GUESSER</span>
          <h2 className="tm-fh-title">FOREHEAD FLASH</h2>
        </div>
        {onToggleSound && (
          <button type="button" className="tm-fh-nav-btn" onClick={onToggleSound}>
            {soundOn ? '🔊 Sound' : '🔇 Muted'}
          </button>
        )}
      </div>

      {!round && (
        <div className="tm-fh-lobby">
          <p className="tm-fh-intro">
            Pick a deck, hold your phone to your forehead, and let friends yell clues! Tilt down for <strong>Got It</strong>, tilt up to <strong>Pass</strong> — or use the big tap buttons.
          </p>
          <div className="tm-fh-decks">
            {FOREHEAD_DECKS.map((deck) => (
              <button
                key={deck.id}
                type="button"
                className={`tm-fh-deck-card ${selectedDeckId === deck.id ? 'is-selected' : ''}`}
                onClick={() => setSelectedDeckId(deck.id)}
                aria-pressed={selectedDeckId === deck.id}
                data-testid={`fh-deck-${deck.id}`}
              >
                <span className="tm-fh-deck-name">{deck.title}</span>
                <span className="tm-fh-deck-count">{deck.cards.length} cards</span>
                <span className="tm-fh-deck-desc">{deck.description}</span>
              </button>
            ))}
          </div>
          <div className="tm-fh-start-row">
            <button
              type="button"
              className="tm-fh-start-btn is-primary"
              onClick={() => startRound(true)}
              data-testid="fh-start-tilt"
            >
              📱 Enable Tilt &amp; Start (60s)
            </button>
            <button
              type="button"
              className="tm-fh-start-btn"
              onClick={() => startRound(false)}
              data-testid="fh-start-tap"
            >
              👆 Start Tap Mode
            </button>
          </div>
        </div>
      )}

      {round?.phase === 'playing' && (
        <div className={`tm-fh-play ${flashKind ? `is-${flashKind}` : ''}`} data-testid="fh-playing">
          <div className="tm-fh-hud">
            <span>Deck: <strong>{round.deckTitle}</strong></span>
            <span className="tm-fh-timer-num" data-testid="fh-timer">{Math.ceil(round.timeLeft)}s</span>
            <span className="tm-fh-score-num" data-testid="fh-score">Score: {round.score}</span>
          </div>
          <div className="tm-fh-timer-bar">
            <div className="tm-fh-timer-fill" style={{ width: `${timerPct}%` }} />
          </div>

          <div className="tm-fh-billboard" role="region" aria-live="assertive" data-testid="fh-card-text">
            {cardText}
          </div>

          <p className="tm-fh-sensor-note">{sensorNote}</p>

          <div className="tm-fh-tap-row">
            <button
              type="button"
              className="tm-fh-act-btn is-pass"
              onClick={() => handleAnswer('pass')}
              data-testid="fh-btn-pass"
            >
              ▲ PASS
            </button>
            <button
              type="button"
              className="tm-fh-act-btn is-correct"
              onClick={() => handleAnswer('correct')}
              data-testid="fh-btn-correct"
            >
              ▼ GOT IT! (+1)
            </button>
          </div>
        </div>
      )}

      {round?.phase === 'summary' && (
        <div className="tm-fh-summary" data-testid="fh-summary">
          <h3>TIME&apos;S UP! Score: {round.score}</h3>
          <p>Deck: {activeDeck.title} • {round.history.length} cards seen</p>
          <ul className="tm-fh-recap-list">
            {round.history.map((item, idx) => (
              <li key={idx} className={item.outcome === 'correct' ? 'is-ok' : 'is-skip'}>
                <span>{item.outcome === 'correct' ? '✓' : '✕'}</span>
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
          <div className="tm-fh-start-row">
            <button type="button" className="tm-fh-start-btn is-primary" onClick={() => startRound(tiltEnabled)}>
              🔁 Play Again
            </button>
            <button type="button" className="tm-fh-start-btn" onClick={() => setRound(null)}>
              Change Deck
            </button>
          </div>
        </div>
      )}
    </div>
    </GameShell>
  );
}
