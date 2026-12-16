/**
 * Pure game engine for Neon Dyno Duel (solo vs CPU bot, zero M$, 100-point stat budget).
 */
import { checkTexts } from '../../supabase/functions/_shared/textFilter.js';
import { DYNO_SILHOUETTES, DYNO_STARTER_CARDS, DYNO_STATS } from '../data/dynoDuelCards.js';

export const DYNO_STAT_BUDGET = 100;
export const DYNO_STAT_MIN = 5;
export const DYNO_STAT_MAX = 35;
export const CUSTOM_GARAGE_KEY = 'tm_dyno_duel_garage_v1';

export function statTotal(stats = {}) {
  return DYNO_STATS.reduce((sum, s) => sum + (Number(stats[s.key]) || 0), 0);
}

export function validateDynoCard(card) {
  if (!card || typeof card !== 'object') return { ok: false, error: 'Missing card.' };
  const name = String(card.name || '').trim();
  const plate = String(card.plate || '').trim();
  if (name.length < 2 || name.length > 28) {
    return { ok: false, error: 'Car name must be 2–28 characters.' };
  }
  if (plate.length < 2 || plate.length > 8) {
    return { ok: false, error: 'Plate must be 2–8 characters.' };
  }
  if (!DYNO_SILHOUETTES.includes(card.type)) {
    return { ok: false, error: 'Invalid car silhouette type.' };
  }
  const textCheck = checkTexts([name, plate]);
  if (textCheck.decision === 'reject') {
    return { ok: false, error: 'That car name or plate is not allowed (House Rules).' };
  }

  for (const s of DYNO_STATS) {
    const v = card.stats?.[s.key];
    if (!Number.isInteger(v) || v < DYNO_STAT_MIN || v > DYNO_STAT_MAX) {
      return { ok: false, error: `${s.label} must be ${DYNO_STAT_MIN}–${DYNO_STAT_MAX}.` };
    }
  }
  if (statTotal(card.stats) !== DYNO_STAT_BUDGET) {
    return { ok: false, error: `Stats must add up to ${DYNO_STAT_BUDGET} points.` };
  }
  return { ok: true, error: '' };
}

function shuffled(list, rng = Math.random) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function createDynoMatch(cards = DYNO_STARTER_CARDS, rng = Math.random) {
  const valid = (cards || []).filter((c) => validateDynoCard(c).ok);
  const pool = shuffled(valid.length >= 4 ? valid : DYNO_STARTER_CARDS, rng);
  // Odd deck: drop a starter car, never one the player built.
  if (pool.length % 2) {
    const dropAt = pool.findIndex((c) => !String(c.id || '').startsWith('custom-'));
    pool.splice(dropAt >= 0 ? dropAt : pool.length - 1, 1);
  }
  const usableCount = pool.length;
  const half = usableCount / 2;
  return {
    playerDeck: pool.slice(0, half),
    botDeck: pool.slice(half, usableCount),
    pot: [],
    turn: 'player', // 'player' | 'bot'
    round: 0,
    lastRound: null,
    winner: null // 'player' | 'bot' | 'draw' | null
  };
}

export function chooseBotStat(card) {
  if (!card?.stats) return DYNO_STATS[0].key;
  let bestKey = DYNO_STATS[0].key;
  let bestVal = -Infinity;
  for (const s of DYNO_STATS) {
    const val = Number(card.stats[s.key]) || 0;
    if (val > bestVal) {
      bestVal = val;
      bestKey = s.key;
    }
  }
  return bestKey;
}

export function playDynoRound(prev, statKey) {
  if (!prev || prev.winner) return prev;
  if (!DYNO_STATS.some((s) => s.key === statKey)) return prev;
  if (!prev.playerDeck.length || !prev.botDeck.length) return prev;

  const pCard = prev.playerDeck[0];
  const bCard = prev.botDeck[0];
  const restPlayer = prev.playerDeck.slice(1);
  const restBot = prev.botDeck.slice(1);

  const pVal = Number(pCard.stats[statKey]) || 0;
  const bVal = Number(bCard.stats[statKey]) || 0;
  const round = prev.round + 1;

  let outcome = 'tie';
  let nextPlayer = restPlayer;
  let nextBot = restBot;
  let nextPot = [...prev.pot, pCard, bCard];
  let nextTurn = prev.turn;

  if (pVal > bVal) {
    outcome = 'player';
    nextPlayer = [...restPlayer, ...nextPot];
    nextPot = [];
    nextTurn = 'player';
  } else if (bVal > pVal) {
    outcome = 'bot';
    nextBot = [...restBot, ...nextPot];
    nextPot = [];
    nextTurn = 'bot';
  }

  let winner = null;
  if (nextPlayer.length === 0 && nextBot.length === 0) winner = 'draw';
  else if (nextBot.length === 0) winner = 'player';
  else if (nextPlayer.length === 0) winner = 'bot';

  return {
    playerDeck: nextPlayer,
    botDeck: nextBot,
    pot: nextPot,
    turn: nextTurn,
    round,
    lastRound: {
      round,
      statKey,
      caller: prev.turn,
      pCard,
      bCard,
      pVal,
      bVal,
      outcome,
      potClaimed: outcome === 'tie' ? 0 : prev.pot.length + 2
    },
    winner
  };
}

export function loadCustomDynoCards() {
  try {
    const raw = window.localStorage.getItem(CUSTOM_GARAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((c) => validateDynoCard(c).ok) : [];
  } catch {
    return [];
  }
}

export function deleteCustomDynoCard(id) {
  const next = loadCustomDynoCards().filter((c) => c.id !== id);
  try {
    window.localStorage.setItem(CUSTOM_GARAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage failures
  }
  return next;
}

export function saveCustomDynoCard(card) {
  const check = validateDynoCard(card);
  if (!check.ok) return { ok: false, error: check.error, cards: loadCustomDynoCards() };
  const current = loadCustomDynoCards();
  const next = [...current.filter((c) => c.id !== card.id), card].slice(-12);
  try {
    window.localStorage.setItem(CUSTOM_GARAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage failures
  }
  return { ok: true, error: '', cards: next };
}
