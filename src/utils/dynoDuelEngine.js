/**
 * Pure game engine for Neon Dyno Duel (solo vs CPU bot, zero M$, 100-point stat budget).
 */
import { checkTexts, wordsForm } from '../../supabase/functions/_shared/textFilter.js';
import { TEXT_MODERATION } from '../../supabase/functions/_shared/textModerationConfig.js';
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

// ---------------------------------------------------------------------------
// Share links (no server): the car travels inside the URL as ?car=<base64url>.
// Sharing uses a stricter name check than saving on-device: the House Rules filter
// plus mild swears and real car makes, models and trademarks (legal, T-072).
// The same check runs again when a link is opened, so a hand-edited link can't skip it.
// ---------------------------------------------------------------------------
export const DYNO_SHARE_PARAM = 'car';
const SHARE_VERSION = 1;
const MAX_SHARE_CODE_LENGTH = 400;

export const DYNO_SHARE_BLOCKED_TERMS = [
  // Mild swears the site-wide filter lets through on private, on-device cars.
  'fuck', 'fck', 'fuk', 'shit', 'shite', 'crap', 'piss', 'arse', 'ass', 'arsehole', 'asshole',
  'bitch', 'bastard', 'bollocks', 'bugger', 'bloody', 'damn', 'dick', 'cock', 'prick', 'twat',
  'wank', 'wanker', 'tosser', 'knob', 'bellend', 'tits', 'boobs', 'sex', 'sexy', 'porn', 'nude',
  'poo', 'poop', 'fart', 'butt', 'slag', 'slut', 'hoe', 'pussy', 'balls', 'nob', 'minge',
  'cunt', 'kunt', 'heil', 'kkk', 'isis', 'civic', 'diablo', 'dmc', 'beetle',
  'drunk', 'beer', 'vodka', 'weed', 'cocaine', 'drugs',
  // Real car makes, famous models and motoring trademarks.
  'ferrari', 'lamborghini', 'lambo', 'porsche', 'delorean', 'tesla', 'bmw', 'mercedes', 'benz',
  'audi', 'volkswagen', 'vw', 'ford', 'mustang', 'chevrolet', 'chevy', 'corvett', 'camaro',
  'dodge', 'viper', 'toyota', 'supra', 'honda', 'nissan', 'skyline', 'gtr', 'mazda', 'subaru',
  'mitsubishi', 'lancer', 'lexus', 'jaguar', 'aston', 'astonmartin', 'mclaren', 'bugatti',
  'pagani', 'koenigseg', 'maserati', 'alfa', 'alfaromeo', 'fiat', 'lotus', 'bentley',
  'rollsroyce', 'rolls', 'jeep', 'landrover', 'rangerover', 'volvo', 'saab', 'peugeot', 'renault',
  'citroen', 'vauxhall', 'opel', 'kia', 'hyundai', 'cadillac', 'buick', 'pontiac',
  'firebird', 'plymouth', 'chrysler', 'lincoln', 'hummer', 'rivian', 'polestar', 'datsun',
  'trabant', 'skoda', 'cupra', 'suzuki', 'yamaha', 'kawasaki', 'ducati', 'harley',
  'batmobile', 'kitt', 'knightrider', 'herbie', 'lightning mcqueen', 'mcqueen', 'optimus',
  'transformers', 'hotwheels', 'hot wheels', 'matchbox', 'gran turismo', 'need for speed',
  'outrun', 'mini cooper', 'seat ibiza', 'seat leon', 'formula 1', 'f1', 'nascar', 'top gear', 'fast and furious',
  ['top', 'trumps'].join(' ') // split so the name never appears in source (legal)
];

const SHARE_CONFIG = { ...TEXT_MODERATION, extraTerms: DYNO_SHARE_BLOCKED_TERMS };

/** Squash letters only, so 'F-E-R-R-A-R-I' and 'Lam bo' are caught inside a name. */
function squashLetters(text) {
  return wordsForm(text).replace(/ /g, '');
}
// Caught even inside other words or misspelt ('Shitbox', 'F-E-R-R-A-R-I', 'Ferari'). Only distinctive
// names go here: short or everyday words ('aston', 'dodge', 'rolls', 'lancer') would block innocent names.
const SQUASHED_BRANDS = [
  'fuck', 'phuck', 'fuk', 'fvck', 'phuk', 'shit', 'twat', 'hitler', 'nazi', 'swastika', 'bitch', 'bollock', 'bellend', 'arsehole', 'asshole',
  'ferrari', 'ferari', 'lamborghini', 'lamborgini', 'lambo', 'porsch', 'porshe', 'delorean', 'tesla',
  'mercedes', 'volkswagen', 'chevrolet', 'chevy', 'corvette', 'camaro', 'toyota',
  'nissan', 'skyline', 'mazda', 'subaru', 'mitsubishi', 'lexus', 'astonmartin', 'mclaren',
  'bugati', 'veyron', 'chiron', 'pagani', 'koenigsegg', 'maserati', 'alfaromeo', 'bentley',
  'rollsroyce', 'landrover', 'rangerover', 'peugeot', 'renault', 'citroen', 'vauxhall', 'hyundai',
  'cadillac', 'pontiac', 'firebird', 'chrysler', 'hummer', 'rivian', 'polestar', 'datsun', 'trabant',
  'kawasaki', 'ducati', 'harley', 'testarossa', 'countach', 'murcielago', 'huracan',
  'aventador', 'cybertruck', 'golfgti', 'herbie', 'batmobile', 'knightrider',
  'mcqueen', 'eleanor', 'generallee', 'ectoi', 'bumblebee', 'optimus', 'transformer',
  'hotwheels', 'matchbox', 'granturismo', 'needforspeed', 'nascar', 'topgear', 'fastandfurious',
  ['top', 'trumps'].join('')
].map(squashLetters);

/**
 * Shared text must be plain: letters, digits, spaces and a little punctuation, after NFKC
 * (so full-width 'ＡＢ１２' becomes 'AB12'). This shuts out bidi overrides, zero-width
 * characters and look-alike letters that could hide a word from the filter (QA, T-072).
 */
const WORD_START_TERMS = ['cunt', 'kunt'];

const SHARE_NAME_RE = /^[A-Za-z0-9 '!?&.-]+$/;
const SHARE_PLATE_RE = /^[A-Z0-9 -]+$/;

export function normaliseShareText(text) {
  return String(text ?? '').normalize('NFKC').trim();
}

/** Contact details anywhere in shared text: @handles, e-mail, or 6+ digits (a phone number). */
function hasContactDetails(text) {
  return /@/.test(text) || (String(text).match(/[0-9]/g) || []).length >= 6;
}

/**
 * True when a plate could be a real UK or Irish registration, or contact details (legal, T-072):
 * a real plate can point at a real car and its owner, so shared plates must be clearly made up.
 */
export function looksLikeRealPlate(plate) {
  const raw = normaliseShareText(plate).toUpperCase();
  if (/@/.test(raw)) return true;
  const p = raw.replace(/[^A-Z0-9]/g, '');
  if ((p.match(/[0-9]/g) || []).length >= 6) return true; // phone-number-like
  return [
    /^[A-Z]{2}[0-9]{2}[A-Z]{3}$/, // current GB: AB12CDE
    /^[A-Z][0-9]{1,3}[A-Z]{3}$/, // prefix: A123BCD
    /^[A-Z]{3}[0-9]{1,3}[A-Z]$/, // suffix: ABC123D
    /^[A-Z]{1,3}[0-9]{1,4}$/, // dateless / NI: ABC1234
    /^[0-9]{1,4}[A-Z]{1,3}$/, // dateless reversed: 1234AB
    /^[0-9]{2,3}[A-Z]{1,2}[0-9]{1,6}$/ // Ireland: 191D12345
  ].some((re) => re.test(p));
}

/** validateDynoCard + the stricter share check. Returns { ok, error }. */
export function validateShareableDynoCard(card) {
  const base = validateDynoCard(card);
  if (!base.ok) return base;
  if (typeof card.name !== 'string' || typeof card.plate !== 'string') {
    return { ok: false, error: 'Missing car name or plate.' };
  }
  const texts = [normaliseShareText(card.name), normaliseShareText(card.plate)];
  if (!SHARE_NAME_RE.test(texts[0]) || !SHARE_PLATE_RE.test(texts[1].toUpperCase())) {
    return {
      ok: false,
      error: 'Shared cars can only use plain letters, numbers, spaces and - \' ! ? & . in the name and plate.'
    };
  }
  if (texts.some(hasContactDetails)) {
    return { ok: false, error: 'Shared cars can\'t include @handles, emails or phone numbers.' };
  }
  const strict = checkTexts(texts, SHARE_CONFIG);
  const squashed = texts.map(squashLetters).join(' ');
  // Word-start match for terms that hide inside innocent words mid-word ('Scunthorpe' passes,
  // 'CuntMobile' does not).
  const startsBad = texts
    .flatMap((t) => t.split(/[^A-Za-z]+|(?=[A-Z][a-z])/))
    .map((w) => wordsForm(w).replace(/ /g, ''))
    .some((w) => WORD_START_TERMS.some((b) => w.startsWith(b)));
  if (strict.decision === 'reject' || startsBad || SQUASHED_BRANDS.some((b) => squashed.includes(b))) {
    return {
      ok: false,
      error: 'Shared cars need a made-up name and plate: no swears and no real car brands or models.'
    };
  }
  if (looksLikeRealPlate(card.plate)) {
    return {
      ok: false,
      error: 'Shared cars need a made-up plate that can\'t be a real registration (try NEON-86 or TURBO).'
    };
  }
  return { ok: true, error: '' };
}

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code) {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** Car → share code. Throws nothing; returns { ok, code, error }. */
export function encodeDynoShare(card) {
  const check = validateShareableDynoCard(card);
  if (!check.ok) return { ok: false, code: '', error: check.error };
  const payload = {
    v: SHARE_VERSION,
    n: normaliseShareText(card.name),
    p: normaliseShareText(card.plate).toUpperCase(),
    t: card.type,
    s: DYNO_STATS.map((s) => card.stats[s.key])
  };
  return { ok: true, code: toBase64Url(JSON.stringify(payload)), error: '' };
}

/** Share code → a fresh, checked car (new id), or { ok: false }. Never trusts the link. */
export function decodeDynoShare(code) {
  const fail = { ok: false, card: null, error: 'This car link is broken or not allowed.' };
  if (typeof code !== 'string' || !code || code.length > MAX_SHARE_CODE_LENGTH) return fail;
  if (!/^[A-Za-z0-9_-]+$/.test(code)) return fail;
  let data;
  try {
    data = JSON.parse(fromBase64Url(code));
  } catch {
    return fail;
  }
  if (!data || data.v !== SHARE_VERSION || !Array.isArray(data.s) || data.s.length !== DYNO_STATS.length) {
    return fail;
  }
  const card = {
    id: `custom-shared-${Date.now()}`,
    name: typeof data.n === 'string' ? normaliseShareText(data.n) : '',
    plate: typeof data.p === 'string' ? normaliseShareText(data.p).toUpperCase() : '',
    type: data.t,
    accent: 'pink',
    shared: true,
    stats: Object.fromEntries(DYNO_STATS.map((s, i) => [s.key, data.s[i]]))
  };
  const check = validateShareableDynoCard(card);
  if (!check.ok) return { ...fail, error: check.error };
  return { ok: true, card, error: '' };
}

/** Full share URL for a car on this site. */
export function buildDynoShareUrl(card, origin = 'https://www.thememes.net') {
  const res = encodeDynoShare(card);
  if (!res.ok) return res;
  return { ok: true, url: `${origin}/games/dyno-duel?${DYNO_SHARE_PARAM}=${res.code}`, error: '' };
}
