const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export const HOME_BEST_MAX = 6;
const MIN_FOR_WEEK = 3;

const byScore = (a, b) =>
  (Number(b.score) || 0) - (Number(a.score) || 0) ||
  (Date.parse(b.created_at || '') || 0) - (Date.parse(a.created_at || '') || 0);

/**
 * Best memes for the Today page, from the feed rows already loaded (no extra request).
 * Says "of the week" only when this week really has enough memes; otherwise it is an honest "Best memes".
 */
export function pickHomeBest(memes = [], now = Date.now()) {
  const pool = (memes || []).filter(
    (m) => m && !m.is_spoiler && !String(m.id).startsWith('local-') && (m.image_url || m.poster_url)
  );
  const week = pool.filter((m) => now - (Date.parse(m.created_at || '') || 0) <= WEEK_MS);
  const isWeek = week.length >= MIN_FOR_WEEK;
  return {
    title: isWeek ? 'Best memes of the week' : 'Best memes',
    items: [...(isWeek ? week : pool)].sort(byScore).slice(0, HOME_BEST_MAX)
  };
}
