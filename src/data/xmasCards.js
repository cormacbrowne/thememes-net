// T-056: Meme Xmas Cardz. A card lives entirely in its link (/c/<code>): no database, no upload,
// nothing stored on our side. Pictures are the published advent battle images (batch B005,
// cleared by legal 29 Nov 2026). The M$ bonus is a fixed house amount the recipient claims in
// their own browser. It is never taken from the sender, so nothing moves between players.
import { sanitizeUserText } from '../utils/securityGuard.js';
import { CHRISTMAS_GALLERY } from './christmasGallery.js';
import { checkTexts } from '../../supabase/functions/_shared/textFilter.js';

export const CARDS_PATH = '/cards/christmas';
export const CARD_BONUS = 250; // free play-money MemeDollarz, house-funded
export const CARD_BONUS_MAX_PER_DAY = 2;
export const CARD_LIMITS = { name: 24, line: 70 };

// Takedown list (Online Safety Act): add a reported card's id here and redeploy. Blocked cards
// show the broken-link screen in the app and a 404 at /c/<code> (edge cache is 1 hour).
export const BLOCKED_CARD_IDS = Object.freeze([]);

/** '' if the card's words pass the site's text filter (slurs, threats, doxxing, spam), else the category. */
export function cardTextProblem(card) {
  const r = checkTexts([card.to, card.from, card.top, card.bottom]);
  return r.decision === 'reject' ? r.category || 'blocked' : '';
}

// The advent pictures, with a default joke each. Indexes are part of card links: append only.
// The picker shows a picture only once its battle has run (`from`), so battles aren't spoiled.
export const CARD_PICTURES = CHRISTMAS_GALLERY.map((g, i) => ({
  id: i,
  from: g.from,
  src: g.src,
  alt: g.alt,
  width: g.width,
  height: g.height,
  top: '',
  bottom: g.caption
}));

const LINK_OR_CONTACT_RE = [
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,
  /\b(?:https?:\/\/|www\.)\S+/gi,
  /\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|io|co|uk|ly|app|xyz|me|info|biz|ru|gg|link|site|online|shop|store|top|club|tk|cn|de|fr|us)\b\S*/gi,
  /\+?\d[\d\s().-]{6,}\d/g
];

/** Card text: no markup, no links, emails or phone numbers (so a card can't be used to phish). */
export function cleanCardText(input, max) {
  let s = sanitizeUserText(input, 400).replace(/[\r\n\t]+/g, ' ');
  for (const re of LINK_OR_CONTACT_RE) s = s.replace(re, '');
  return s.replace(/\s{2,}/g, ' ').trim().slice(0, max);
}

export function newCardId() {
  const abc = 'abcdefghijkmnpqrstuvwxyz23456789';
  let id = '';
  const buf = new Uint8Array(8);
  (globalThis.crypto || { getRandomValues: (a) => a.map(() => Math.floor(Math.random() * 256)) }).getRandomValues(buf);
  for (const b of buf) id += abc[b % abc.length];
  return id;
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = typeof btoa === 'function' ? btoa(bin) : globalThis.Buffer.from(bin, 'binary').toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code) {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const bin = typeof atob === 'function' ? atob(b64) : globalThis.Buffer.from(b64, 'base64').toString('binary');
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Cleans every field; returns null if the card has nothing usable. */
export function normalizeCard(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const p = Number(raw.p);
  if (!Number.isInteger(p) || !CARD_PICTURES[p]) return null;
  const id = String(raw.id || '');
  if (!/^[a-z0-9]{8}$/.test(id) || BLOCKED_CARD_IDS.includes(id)) return null;
  const card = {
    v: 1,
    id,
    p,
    to: cleanCardText(raw.to, CARD_LIMITS.name),
    from: cleanCardText(raw.from, CARD_LIMITS.name),
    top: cleanCardText(raw.top, CARD_LIMITS.line),
    bottom: cleanCardText(raw.bottom, CARD_LIMITS.line)
  };
  return cardTextProblem(card) ? null : card;
}

export function encodeCard(card) {
  const c = normalizeCard(card);
  if (!c) return '';
  return toBase64Url(JSON.stringify({ v: 1, id: c.id, p: c.p, to: c.to, from: c.from, top: c.top, bottom: c.bottom }));
}

export function decodeCard(code) {
  if (typeof code !== 'string' || code.length > 1200 || !/^[A-Za-z0-9_-]+$/.test(code)) return null;
  try {
    return normalizeCard(JSON.parse(fromBase64Url(code)));
  } catch {
    return null;
  }
}

export function cardPath(card) {
  const code = encodeCard(card);
  return code ? `/c/${code}` : '';
}

// ---- Claim rules (browser storage only, like the rest of M$) ----
const CLAIMS_KEY = 'tm_card_claims_v1';
const MADE_KEY = 'tm_cards_made_v1';

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}

export function rememberMadeCard(id) {
  const made = readJson(MADE_KEY, []);
  if (!made.includes(id)) made.push(id);
  try {
    localStorage.setItem(MADE_KEY, JSON.stringify(made.slice(-200)));
  } catch {
    // storage blocked: the card still works, it just isn't remembered
  }
}

/**
 * Why a card's bonus can't be claimed, or '' if it can.
 * 'own' = you made it, 'claimed' = already claimed here, 'daily' = daily limit reached.
 */
export function cardBonusBlock(id, today, state = { claims: readJson(CLAIMS_KEY, {}), made: readJson(MADE_KEY, []) }) {
  const claims = state.claims || {};
  if ((state.made || []).includes(id)) return 'own';
  if ((claims.ids || []).includes(id)) return 'claimed';
  if (claims.day === today && (claims.count || 0) >= CARD_BONUS_MAX_PER_DAY) return 'daily';
  return '';
}

/** Records the claim; the caller adds CARD_BONUS to the balance. Returns false if blocked. */
export function recordCardClaim(id, today) {
  if (cardBonusBlock(id, today)) return false;
  const claims = readJson(CLAIMS_KEY, {});
  const next = {
    ids: [...(claims.ids || []), id].slice(-300),
    day: today,
    count: claims.day === today ? (claims.count || 0) + 1 : 1
  };
  try {
    localStorage.setItem(CLAIMS_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export const CARDS_INTRO = [
  'Send a meme Christmas card in under a minute. Pick one of our festive pictures, like the tabby cat riding a toppling tree, the hamster who opened every advent door at once or the octopus losing a fight with the sticky tape. Write your own top and bottom text, add who it is for and who it is from, and you get a link to send on WhatsApp, iMessage, email or anywhere else. No account, no app and no sign-up needed to make one.',
  'When your friend opens the link, the card opens with a little reveal and shows your meme with their name on it. Every card also comes with a bonus of 250 MemeDollarz from the arcade. MemeDollarz are free play-money for the games on THE MEMES.net: they are never bought, have no cash value and can’t be cashed out or passed between players. The bonus comes from the arcade, not from you, so sending a card costs you nothing.',
  'You can also download your card as a picture to post or print. All the pictures are original AI-generated images made for THE MEMES.net and labelled as AI-generated, so there are no real people or famous characters in them. Cards live only in their link: we don’t save your message (like any website, our hosting may briefly log the link), and the card pages are kept out of search results.'
];

export const CARDS_FAQ = [
  { q: 'How do I send a meme Christmas card?', a: 'Pick a picture, write your top and bottom text, add the names, then tap Send to share the link or Download to save the picture. No account is needed.' },
  { q: 'What are the bonus MemeDollarz?', a: 'Each card comes with 250 MemeDollarz from the arcade, claimed once by whoever opens it. MemeDollarz are free play-money for the site’s games: never bought, no cash value, and they can’t be cashed out or passed between players.' },
  { q: 'Do you keep my message?', a: 'We don’t save your message: the card is written into its own link. Like any website, our hosting may briefly log the link. Anyone with the link can see the card, so only send it to people you want to read it.' }
];
