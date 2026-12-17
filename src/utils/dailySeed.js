// Shared daily seed for "Daily Run" modes (Meme Crossing, Meme Defense, Ghost Lap, 33.28).
// Everyone gets the same course on the same UTC day. Pure and deterministic: no storage,
// no network. Daily results stay client-side (attempts/best in localStorage, per game).

const EPOCH_UTC = Date.UTC(2026, 11, 1); // Day #1 = 1 Dec 2026 (UTC)
const DAY_MS = 86400000;

/** 'YYYY-MM-DD' for the UTC day of `date`. */
export function utcDayKey(date = new Date()) {
  return new Date(date).toISOString().slice(0, 10);
}

/** Puzzle-style day number (#1 = 1 Dec 2026, UTC). */
export function dailyRunNumber(date = new Date()) {
  const t = new Date(date).getTime();
  return Math.max(1, Math.floor((t - EPOCH_UTC) / DAY_MS) + 1);
}

/** 32-bit FNV-1a hash of a string. */
export function hashString(str) {
  let h = 2166136261;
  const s = String(str);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: returns rng() in [0, 1). Same seed → same sequence. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seeded rng from any string, e.g. createSeededRng('crossing:2026-12-07'). */
export function createSeededRng(seedStr) {
  return mulberry32(hashString(seedStr));
}

/** The day's seed for one game: same for every player on that UTC day. */
export function dailySeed(gameId, date = new Date()) {
  return hashString(`${gameId}:${utcDayKey(date)}`);
}

/** A fresh random seed for Endless mode. */
export function randomSeed() {
  return (Math.random() * 4294967296) >>> 0;
}

/**
 * Per-game Daily Run attempts (3 per UTC day, best counts), stored on this device.
 * Returns { day, attempts, best, left }. Safe when storage is blocked (memory fallback).
 */
const memDaily = new Map();
export const DAILY_ATTEMPTS = 3;

function dailyKey(gameId) {
  return `tm_daily_run_${gameId}_v1`;
}

export function loadDailyRun(gameId, date = new Date()) {
  const day = utcDayKey(date);
  let rec;
  try {
    rec = JSON.parse(localStorage.getItem(dailyKey(gameId)) || 'null');
  } catch {
    rec = null;
  }
  if (!rec) rec = memDaily.get(gameId) || null;
  if (!rec || rec.day !== day) rec = { day, attempts: 0, best: 0 };
  return { ...rec, left: Math.max(0, DAILY_ATTEMPTS - rec.attempts) };
}

function saveDaily(gameId, next) {
  memDaily.set(gameId, next);
  try {
    localStorage.setItem(dailyKey(gameId), JSON.stringify(next));
  } catch {
    // storage blocked: memory fallback keeps the limit for this tab
  }
  return { ...next, left: Math.max(0, DAILY_ATTEMPTS - next.attempts) };
}

/**
 * Call when a Daily Run starts: the attempt counts straight away, so reloading or
 * closing the tab mid-run can't give extra attempts. The end-of-run
 * recordDailyAttempt() then only saves the score.
 */
export function startDailyAttempt(gameId, date = new Date()) {
  const cur = loadDailyRun(gameId, date);
  return saveDaily(gameId, {
    day: cur.day,
    attempts: Math.min(DAILY_ATTEMPTS, cur.attempts + 1),
    best: cur.best,
    pending: true
  });
}

/** Call when a Daily Run ends. Counts the attempt only if startDailyAttempt() didn't. */
export function recordDailyAttempt(gameId, score, date = new Date()) {
  const cur = loadDailyRun(gameId, date);
  return saveDaily(gameId, {
    day: cur.day,
    attempts: cur.pending ? cur.attempts : Math.min(DAILY_ATTEMPTS, cur.attempts + 1),
    best: Math.max(cur.best, Math.floor(Number(score) || 0)),
    pending: false
  });
}
