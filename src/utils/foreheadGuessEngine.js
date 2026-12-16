/**
 * Pure engine for Forehead Flash party game.
 */
import { FOREHEAD_DECKS } from '../data/foreheadDecks.js';

export const ROUND_DURATION_SEC = 60;
export const TILT_TRIGGER_DEG = 26;
export const TILT_NEUTRAL_DEG = 11;

export function shuffleCards(cards = [], rng = Math.random) {
  const arr = [...cards];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function createForeheadRound(deckId = 'memes', rng = Math.random) {
  const deck = FOREHEAD_DECKS.find((d) => d.id === deckId) || FOREHEAD_DECKS[0];
  const queue = shuffleCards(deck.cards, rng);
  return {
    phase: 'playing', // 'playing' | 'summary'
    deckId: deck.id,
    deckTitle: deck.title,
    timeLeft: ROUND_DURATION_SEC,
    queue,
    cursor: 0,
    score: 0,
    history: [] // { text, outcome: 'correct' | 'pass' }
  };
}

export function currentForeheadCard(state) {
  if (!state || !Array.isArray(state.queue) || state.queue.length === 0) return '';
  return state.queue[state.cursor % state.queue.length];
}

export function recordCardOutcome(prev, outcome) {
  if (!prev || prev.phase !== 'playing') return prev;
  const text = currentForeheadCard(prev);
  const isCorrect = outcome === 'correct';
  return {
    ...prev,
    score: prev.score + (isCorrect ? 1 : 0),
    cursor: prev.cursor + 1,
    history: [...prev.history, { text, outcome: isCorrect ? 'correct' : 'pass' }]
  };
}

export function stepForeheadTimer(prev, dtSec) {
  if (!prev || prev.phase !== 'playing') return prev;
  const nextLeft = Math.max(0, prev.timeLeft - Math.max(0, Number(dtSec) || 0));
  if (nextLeft <= 0) {
    return { ...prev, timeLeft: 0, phase: 'summary' };
  }
  return { ...prev, timeLeft: nextLeft };
}

/**
 * Classifies forehead pitch relative to vertical forehead hold.
 * Positive deltaDeg = tilted forward/down toward floor -> 'correct'.
 * Negative deltaDeg = tilted back/up toward ceiling -> 'pass'.
 */
export function classifyForeheadTilt(deltaDeg) {
  const d = Number(deltaDeg || 0);
  if (d >= TILT_TRIGGER_DEG) return 'correct';
  if (d <= -TILT_TRIGGER_DEG) return 'pass';
  if (Math.abs(d) <= TILT_NEUTRAL_DEG) return 'neutral';
  return 'hold';
}
