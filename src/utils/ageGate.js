// ==========================================
// T-030 (D-010 D2 + D3): self-declared age gates. Pure JS (storage is passed in) so it is unit
// tested in tests/unit/safetyGates.unit.mjs.
//
// - Accounts and uploads: minimum age 16 (asked at sign-up and before the first upload).
// - Vegas Room (casino-style games): 18+ self-declaration, remembered on this device.
// We never store the age or a date of birth: only yes/no answers (16+, 18+) and the time.
// A refused declaration locks the gate on this device for good (legal, T-030: safer option),
// so the person cannot simply answer again. Mistakes go through "Other" on /takedown.
// ==========================================

export const MIN_ACCOUNT_AGE = 16;
export const MIN_VEGAS_AGE = 18;
export const MAX_DECLARED_AGE = 120;
export const REFUSAL_LOCK_MS = 100 * 365 * 24 * 60 * 60 * 1000; // effectively permanent

export const AGE_KEY = 'tm_age_check_v1';
export const AGE_LOCK_KEY = 'tm_age_lock_until_v1';
export const VEGAS_KEY = 'tm_vegas_check_v1';
export const VEGAS_LOCK_KEY = 'tm_vegas_lock_until_v1';

function safeStorage(storage) {
  if (storage) return storage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function read(storage, key) {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function readJson(storage, key) {
  try {
    const v = JSON.parse(read(storage, key) || 'null');
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
}

function write(storage, key, value) {
  try {
    storage?.setItem(key, value);
  } catch {
    // Storage full or blocked: the gate simply asks again next time.
  }
}

/** Parse what the person typed. Returns a whole number of years, or null if it is not an age. */
export function parseDeclaredAge(raw) {
  const s = String(raw ?? '').trim();
  if (!/^\d{1,3}$/.test(s)) return null;
  const n = Number(s);
  if (!Number.isInteger(n) || n < 1 || n > MAX_DECLARED_AGE) return null;
  return n;
}

function lockedUntil(storage, key, now) {
  const until = Number(read(storage, key)) || 0;
  return until > now ? until : 0;
}

/**
 * Current state of the 16+ gate on this device. Stored record: { over16, over18, at } only.
 *   { status: 'ok', over18 } | { status: 'locked', until } | { status: 'ask' }
 */
export function getAgeStatus({ storage = null, now = Date.now() } = {}) {
  const s = safeStorage(storage);
  const until = lockedUntil(s, AGE_LOCK_KEY, now);
  if (until) return { status: 'locked', until };
  const rec = readJson(s, AGE_KEY);
  if (rec?.over16 === true) return { status: 'ok', over18: rec.over18 === true };
  return { status: 'ask' };
}

function recordAnswer(s, over16, over18, now) {
  if (!over16) {
    const until = now + REFUSAL_LOCK_MS;
    write(s, AGE_LOCK_KEY, String(until));
    write(s, AGE_KEY, JSON.stringify({ over16: false, over18: false, at: new Date(now).toISOString() }));
    return { status: 'refused', until };
  }
  const rec = { over16: true, at: new Date(now).toISOString() };
  if (over18 != null) rec.over18 = Boolean(over18);
  write(s, AGE_KEY, JSON.stringify(rec));
  return { status: 'ok', over18: rec.over18 === true };
}

/**
 * Record an answer to "How old are you?" (sign-up / first upload). Only yes/no answers are
 * kept (16+, 18+) plus the time, never the age itself.
 *   → { status: 'ok', over18 } | { status: 'refused', until } | { status: 'invalid' } | { status: 'locked', until }
 */
export function declareAge(raw, { storage = null, now = Date.now() } = {}) {
  const s = safeStorage(storage);
  const current = lockedUntil(s, AGE_LOCK_KEY, now);
  if (current) return { status: 'locked', until: current };
  const age = parseDeclaredAge(raw);
  if (age == null) return { status: 'invalid' };
  return recordAnswer(s, age >= MIN_ACCOUNT_AGE, age >= MIN_VEGAS_AGE, now);
}

/** First comment: a one-time "I'm 16 or over" (true) / "I'm under 16" (false) confirmation. */
export function confirmOver16(isOver16, { storage = null, now = Date.now() } = {}) {
  const s = safeStorage(storage);
  const current = lockedUntil(s, AGE_LOCK_KEY, now);
  if (current) return { status: 'locked', until: current };
  return recordAnswer(s, isOver16 === true, null, now);
}

/** True when this device has confirmed 16+ (and is not locked). */
export function hasConfirmedOver16(opts = {}) {
  return getAgeStatus(opts).status === 'ok';
}

/**
 * Vegas Room (18+) gate state on this device. Signed-out answers stay only in this browser.
 *   { status: 'ok' } | { status: 'locked', until } | { status: 'refused' } | { status: 'ask' }
 * 'refused' = this device already answered under 18 at the account gate (or is locked).
 */
export function getVegasStatus({ storage = null, now = Date.now() } = {}) {
  const s = safeStorage(storage);
  const until = lockedUntil(s, VEGAS_LOCK_KEY, now);
  if (until) return { status: 'locked', until };
  if (readJson(s, VEGAS_KEY)?.over18 === true) return { status: 'ok' };
  const acc = readJson(s, AGE_KEY);
  if (acc?.over18 === true) return { status: 'ok' };
  if (acc?.over16 === false || acc?.over18 === false || lockedUntil(s, AGE_LOCK_KEY, now)) return { status: 'refused' };
  return { status: 'ask' };
}

/** Record an answer to the 18+ question. */
export function declareVegasAge(raw, { storage = null, now = Date.now() } = {}) {
  const s = safeStorage(storage);
  const current = lockedUntil(s, VEGAS_LOCK_KEY, now);
  if (current) return { status: 'locked', until: current };
  const age = parseDeclaredAge(raw);
  if (age == null) return { status: 'invalid' };
  const at = new Date(now).toISOString();
  if (age < MIN_VEGAS_AGE) {
    const until = now + REFUSAL_LOCK_MS;
    write(s, VEGAS_LOCK_KEY, String(until));
    write(s, VEGAS_KEY, JSON.stringify({ over18: false, at }));
    return { status: 'refused', until };
  }
  write(s, VEGAS_KEY, JSON.stringify({ over18: true, at }));
  return { status: 'ok' };
}

/**
 * D1(a) + D2: may this browser session start an upload?
 *   session: Supabase session (or null). Anonymous sessions cannot upload images or video.
 *   → { ok: true } | { ok: false, reason: 'account_required' | 'age_required' | 'age_locked' }
 */
export function checkUploadGate(session, opts = {}) {
  const u = session?.user;
  if (!u?.id || u.is_anonymous) return { ok: false, reason: 'account_required' };
  const st = getAgeStatus(opts);
  if (st.status === 'locked') return { ok: false, reason: 'age_locked' };
  if (st.status !== 'ok') return { ok: false, reason: 'age_required' };
  return { ok: true };
}

/** First comment gate (anonymous commenting stays allowed, but only for 16+). */
export function checkCommentGate(opts = {}) {
  const st = getAgeStatus(opts);
  if (st.status === 'locked') return { ok: false, reason: 'age_locked' };
  if (st.status !== 'ok') return { ok: false, reason: 'age_required' };
  return { ok: true };
}

/** Short copy (legal reviews these). */
export const AGE_GATE_COPY = {
  accountTitle: 'How old are you?',
  refusedTitle: 'Thanks for being honest',
  accountBody: 'You need to be 16 or over to have an account or post memes. Browsing is open to everyone.',
  vegasTitle: 'The Vegas Room is 18+',
  vegasBody: 'These games are just for fun with pretend money, but they look like gambling, so they are for adults only.',
  label: 'Your age',
  commentTitle: 'Quick check before you comment',
  commentBody: 'You need to be 16 or over to comment. We only ask once on this device.',
  over16: "I'm 16 or over",
  under16: "I'm under 16",
  submit: 'Continue',
  cancel: 'Not now',
  invalid: 'Please type your age as a number.',
  refusedAccount:
    "Sorry, you need to be 16 or over to sign up, post or comment. You can still browse, vote and play the arcade.",
  refusedVegas:
    'Sorry, the Vegas Room is for over-18s only. There are lots of other games in the arcade for you.',
  lockedAccount: 'Sign-up, posting and comments are not available on this device. You can still browse and play. Made a mistake? Use "Other" on the takedown form.',
  lockedVegas: 'The Vegas Room is not available on this device.'
};
