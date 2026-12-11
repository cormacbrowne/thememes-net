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

// Card pictures. Each picture's index is stored in every card link, so this list is append-only:
// never reorder, remove or insert. Indexes 0-12 are the 13 advent pictures (batch B005), frozen here
// so later additions to the /memes/christmas gallery can't shift them. 13+ are card-only pictures.
// The picker shows a picture only once its date (`from`) has passed, so advent battles aren't spoiled.
export const ADVENT_CARD_COUNT = 13;

// T-058: card-only pictures, batch B007 (assets/image-log.md), cleared by legal 11 Dec 2026.
const CARD_ONLY_FROM = '2026-12-11';
const CARD_ONLY = [
  { slug: 'sprouts-beagle', top: "", bottom: "Mum said I have to eat one sprout. ONE.", alt: "A beagle in a paper crown holds a single speared sprout at arm's length in front of a full plate of sprouts" },
  { slug: 'box-cat', top: "", bottom: "Spent a fortune on her present. She chose the box.", alt: "A grey cat squeezed blissfully into a small cardboard box next to an ignored fluffy cat bed" },
  { slug: 'tall-tree-bear', top: "", bottom: "It looked smaller in the shop", alt: "A proud bear beside a Christmas tree so tall its top is bent flat along the living-room ceiling" },
  { slug: 'arcade-penguin', top: "", bottom: "Christmas morning. Presents can wait. High score cannot.", alt: "A wide-eyed penguin in a bobble hat plays a glowing arcade machine while wrapped presents sit untouched behind it" },
  { slug: 'bike-beaver', top: "", bottom: "I wonder what it could be", alt: "A grinning beaver holds out a present wrapped so tightly it is obviously a bicycle" },
  { slug: 'sheep-jumper', top: "", bottom: "Wait. Is this jumper made of Gary?", alt: "A sheep in a knitted Christmas jumper looks down at it uneasily" },
  { slug: 'workshop-mice', top: "", bottom: "Wrapped it myself. You'll need scissors. And a day off.", alt: "A proud mouse at a workbench holds up a lumpy present smothered in sticky tape" },
  { slug: 'potato-raccoons', top: "", bottom: "One roast potato left. Nobody move.", alt: "A raccoon family in paper crowns all lunge their forks at the last roast potato on the dish" },
  { slug: 'drizzle-pigeon', top: "", bottom: "Dreaming of a white Christmas. Got drizzle.", alt: "A pigeon in a bobble hat and scarf with a tiny sledge stares up at grey drizzle on a wet street" },
  { slug: 'present-dog', top: "", bottom: "Opened everyone's presents for you. You're welcome.", alt: "A proud terrier with a bow on its head sits on a mountain of shredded wrapping paper" },
  { slug: 'fox-presents', top: "Christmas Eve, 5.59pm", bottom: "Totally under control", alt: "A fox in a scarf sprints along a snowy path at night with a wobbling tower of presents, one flying off the top" },
  { slug: 'cracker-hamsters', top: "", bottom: "Cracker hats are one size fits all. Apparently.", alt: "A clay hamster swallowed by a giant paper cracker crown, only its feet showing, while a second hamster laughs" },
  { slug: 'courier-tortoise', top: "", bottom: "Your present is on its way. ETA: March.", alt: "A tortoise in a courier cap carries a wrapped present on its shell through a snowy lane, a snail following" },
  { slug: 'goat-tree', top: "", bottom: "We're going minimalist this year", alt: "A goat with tinsel on its horns chews calmly beside a Christmas tree eaten down to a bare trunk" },
  { slug: 'robot-lights', top: "Untangling the fairy lights", bottom: "Hour four. Send help.", alt: "A small tin robot hopelessly knotted in a giant tangle of fairy lights, only its flickering eyes peeping out" },
  { slug: 'nose-rabbit', top: "", bottom: "He said he'd only have a nibble", alt: "A felted snowman looks down cross-eyed in horror as a rabbit eats its carrot nose" },
  { slug: 'carol-geese', top: "", bottom: "They know one verse. They've sung it eleven times.", alt: "Three geese in scarves honk carols at a front door as a suffering cat peeks out through the letterbox" },
  { slug: 'sofa-otters', top: "", bottom: "They're all asleep. The remote is mine now.", alt: "A heap of sleeping otters in paper crowns on a sofa, one wide awake guarding the remote" },
  { slug: 'duck-photo', top: "", bottom: "The family Christmas photo. Attempt 47.", alt: "A family of ducks in matching jumpers poses for a photo while one duckling faces the wrong way squawking" },
  { slug: 'flatpack-beaver', top: "", bottom: "Christmas Eve, 1am. Why is there a spare bit?", alt: "A tired beaver in pyjamas holds up a mystery spare part beside a half-built toy kitchen" },
  { slug: 'two-snowmen', top: "", bottom: "The neighbour's snowman vs. mine", alt: "A perfect neat snowman next to a lumpy, collapsing snowman with a sock for a scarf" },
  { slug: 'blanket-pets', top: "", bottom: "We're sharing the blanket. I'm sharing it with me.", alt: "A cat rolled up in a whole tartan blanket by the fire while a dog shivers under one tiny corner" },
  { slug: 'turkey-cat', top: "", bottom: "Turkey? What turkey? Ask the dog.", alt: "A black cat licks its lips by an empty roasting tin while a labrador with gravy on its nose takes the blame" },
  { slug: 'meerkat-satsuma', top: "Office gift swap: £10 limit", bottom: "Got a satsuma", alt: "A meerkat in a paper crown stares flatly at its gift, a single satsuma with a big bow, while colleagues hold huge parcels" },
  { slug: 'jumper-alpaca', top: "", bottom: "Dress code said festive. I took it seriously.", alt: "An alpaca in a blazing light-up Christmas jumper while two other alpacas shield their eyes" },
];

export const CARD_PICTURES = [
  ...CHRISTMAS_GALLERY.slice(0, ADVENT_CARD_COUNT).map((g) => ({
    from: g.from,
    src: g.src,
    alt: g.alt,
    width: g.width,
    height: g.height,
    top: '',
    bottom: g.caption
  })),
  ...CARD_ONLY.map((c) => ({
    from: CARD_ONLY_FROM,
    src: `/seed/card-xmas-${c.slug}.webp`,
    alt: c.alt,
    width: 1080,
    height: 960,
    top: c.top,
    bottom: c.bottom
  }))
].map((pic, id) => ({ id, ...pic }));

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
