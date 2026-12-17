/**
 * Retention loop for the Daily Caption Battle (T-050): remember which captions this
 * device voted for, then on the next visit tell the player how their pick did.
 * Device-only (localStorage); nothing extra is sent to the server.
 */

export const PICKS_KEY = 'tm_battle_picks_v1';
const MAX_BATTLES = 5;

function getStore(storage) {
  if (storage) return storage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadPicks(storage) {
  const s = getStore(storage);
  if (!s) return {};
  try {
    const parsed = JSON.parse(s.getItem(PICKS_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function savePicks(picks, storage) {
  const s = getStore(storage);
  if (!s) return;
  try {
    s.setItem(PICKS_KEY, JSON.stringify(picks));
  } catch {
    // storage full or blocked: skip
  }
}

/** Record a Funny vote (or remove it on un-vote) for a battle. Keeps the last few battles only. */
export function recordBattlePick(battleId, entryId, funny = true, storage, now = Date.now()) {
  if (!battleId || !entryId) return;
  const picks = loadPicks(storage);
  const key = String(battleId);
  const rec = picks[key] || { ids: [], at: now, seen: false };
  const id = String(entryId);
  const ids = new Set(rec.ids || []);
  if (funny) ids.add(id);
  else ids.delete(id);
  picks[key] = { ...rec, ids: [...ids], at: now };
  const trimmed = Object.entries(picks)
    .sort((a, b) => (b[1]?.at || 0) - (a[1]?.at || 0))
    .slice(0, MAX_BATTLES);
  savePicks(Object.fromEntries(trimmed), storage);
}

/**
 * How did my pick do in the previous battle? Pure: pass the battle state's `previous`
 * block and the stored picks. Returns null when there is nothing to show.
 * outcome: 'won' | 'placed' | 'lost'
 */
export function getPickReveal(previous, picks, shownThisVisit) {
  if (!previous?.id) return null;
  const rec = picks?.[String(previous.id)];
  const stillShowing = Boolean(shownThisVisit?.has?.(String(previous.id)));
  if (!rec || (rec.seen && !stillShowing) || !Array.isArray(rec.ids) || rec.ids.length === 0) return null;
  const top = Array.isArray(previous.top) ? previous.top : [];
  const winner = top[0] || null;
  const mine = new Set(rec.ids.map(String));
  const hit = top.find((e) => mine.has(String(e.id)));
  if (!hit) return { outcome: 'lost', rank: null, winner, battleId: String(previous.id) };
  const rank = Number(hit.rank) || top.indexOf(hit) + 1;
  return { outcome: rank === 1 ? 'won' : 'placed', rank, winner, battleId: String(previous.id) };
}

export function markRevealSeen(battleId, storage) {
  if (!battleId) return;
  const picks = loadPicks(storage);
  const key = String(battleId);
  if (!picks[key]) return;
  picks[key] = { ...picks[key], seen: true };
  savePicks(picks, storage);
}

/** "09:00" style local time for when the current battle's winner is crowned. */
export function crownTimeLabel(endsAt, locale) {
  const d = endsAt ? new Date(endsAt) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  try {
    return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

/** 'today' when the crown time falls on the viewer's current local date, else 'tomorrow'. */
export function crownDayWord(endsAt, now = new Date()) {
  const d = endsAt ? new Date(endsAt) : null;
  if (!d || Number.isNaN(d.getTime())) return 'tomorrow';
  return d.toDateString() === new Date(now).toDateString() ? 'today' : 'tomorrow';
}

export function comeBackLine(endsAt, locale, now = new Date()) {
  const t = crownTimeLabel(endsAt, locale);
  const day = crownDayWord(endsAt, now);
  return t
    ? `🔔 Winner crowned at ${t} ${day}. Come back to see if your pick wins.`
    : `🔔 Winner crowned ${day}. Come back to see if your pick wins.`;
}
