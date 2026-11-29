// Plan 2.9 — Seasonal configuration: festive skin switcher + "12 Days of Memes" battle series.
import { SEASONAL_SKIN } from './featureFlags.js';

export const VALID_SEASONAL_SKINS = ['off', 'christmas', 'newyear', 'auto'];

/**
 * Resolves the active site-wide seasonal skin:
 * - Optional URL override (?season=christmas|newyear|off) for preview & QA
 * - Explicit feature flag ('christmas' | 'newyear' | 'off')
 * - Automatic calendar window when flag === 'auto' (1–26 Dec = christmas, 27 Dec–5 Jan = newyear)
 */
export function getActiveSeasonalSkin({
  flag = SEASONAL_SKIN,
  search = '',
  now = new Date()
} = {}) {
  const cleanSearch = String(search || '').trim();
  if (cleanSearch) {
    try {
      const qs = new URLSearchParams(cleanSearch.startsWith('?') ? cleanSearch : `?${cleanSearch}`);
      const override = String(qs.get('season') || '').trim().toLowerCase();
      if (override === 'christmas' || override === 'newyear' || override === 'off') {
        return override;
      }
    } catch {
      // ignore malformed query strings
    }
  }

  const mode = String(flag || 'off').trim().toLowerCase();
  if (mode === 'christmas' || mode === 'newyear') return mode;
  if (mode !== 'auto') return 'off';

  const d = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  const month = d.getUTCMonth(); // 0 = Jan, 11 = Dec
  const day = d.getUTCDate();
  if (month === 11 && day >= 1 && day <= 26) return 'christmas';
  if ((month === 11 && day >= 27) || (month === 0 && day <= 5)) return 'newyear';
  return 'off';
}

// Each day uses its B004 12 Days image (assets/prompts/B004-12-days.md). Template ids stay B002 ones until the Forge templates land.
export const TWELVE_DAYS_OF_MEMES = Object.freeze([
  {
    dayNumber: 1,
    monthDay: '12-13',
    title: 'Day 1: A Partridge Under Pressure',
    theme: '12 Days of Memes',
    prompt: 'Caption the partridge who knows exactly what is about to drop',
    defaultTemplateId: 'tpl-highway-exit',
    defaultImageUrl: '/seed/battle-xmas-partridge.webp'
  },
  {
    dayNumber: 2,
    monthDay: '12-14',
    title: 'Day 2: Two Turtle Doves, Zero Personal Space',
    theme: '12 Days of Memes',
    prompt: 'That one relative who hugs for far too long. Caption the cuddle',
    defaultTemplateId: 'tpl-expanding-brain',
    defaultImageUrl: '/seed/battle-xmas-doves.webp'
  },
  {
    dayNumber: 3,
    monthDay: '12-15',
    title: 'Day 3: Three Unimpressed Hens',
    theme: '12 Days of Memes',
    prompt: 'The judging panel has seen your festive plans. What is the verdict?',
    defaultTemplateId: 'tpl-two-buttons',
    defaultImageUrl: '/seed/battle-xmas-hens.webp'
  },
  {
    dayNumber: 4,
    monthDay: '12-16',
    title: 'Day 4: Four Calling Birds, One Has Had Enough',
    theme: '12 Days of Memes',
    prompt: 'Three loud singers and one bird who is done. Caption the group chat',
    defaultTemplateId: 'tpl-distracted-choice',
    defaultImageUrl: '/seed/battle-xmas-calling-birds.webp'
  },
  {
    dayNumber: 5,
    monthDay: '12-17',
    title: 'Day 5: Five Gold Rings, One Suspect',
    theme: '12 Days of Memes',
    prompt: 'He found them. He is keeping them. Caption the heist',
    defaultTemplateId: 'tpl-this-is-fine',
    defaultImageUrl: '/seed/battle-xmas-gold-raccoon.webp'
  },
  {
    dayNumber: 6,
    monthDay: '12-18',
    title: 'Day 6: Six Geese A-Laying, One Overachiever',
    theme: '12 Days of Memes',
    prompt: 'Five normal eggs and one absolute unit. Caption the goose in shock',
    defaultTemplateId: 'tpl-change-my-mind',
    defaultImageUrl: '/seed/battle-xmas-geese.webp'
  },
  {
    dayNumber: 7,
    monthDay: '12-19',
    title: 'Day 7: Seven Swans, One Plot Twist',
    theme: '12 Days of Memes',
    prompt: 'Calm on top, chaos underneath. Caption the swan who went under',
    defaultTemplateId: 'tpl-buff-vs-smol',
    defaultImageUrl: '/seed/battle-xmas-swans.webp'
  },
  {
    dayNumber: 8,
    monthDay: '12-20',
    title: 'Day 8: Eight Suspects, One Spilt Bottle',
    theme: '12 Days of Memes',
    prompt: 'Nobody saw anything. Caption the line-up',
    defaultTemplateId: 'tpl-stonks-up',
    defaultImageUrl: '/seed/battle-xmas-milk-cats.webp'
  },
  {
    dayNumber: 9,
    monthDay: '12-21',
    title: 'Day 9: Nine Flamingos, One Show-Off',
    theme: '12 Days of Memes',
    prompt: 'Eight dance politely. One brought a scarf and chaos',
    defaultTemplateId: 'tpl-not-stonks',
    defaultImageUrl: '/seed/battle-xmas-flamingos.webp'
  },
  {
    dayNumber: 10,
    monthDay: '12-22',
    title: 'Day 10: Ten Frogs A-Leaping',
    theme: '12 Days of Memes',
    prompt: 'Ten frogs leap past. One turtle is not ready. Caption the turtle',
    defaultTemplateId: 'tpl-clown-makeup',
    defaultImageUrl: '/seed/battle-xmas-frogs.webp'
  },
  {
    dayNumber: 11,
    monthDay: '12-23',
    title: 'Day 11: Eleven Kettles Whistling',
    theme: '12 Days of Memes',
    prompt: 'Eleven kettles screaming, one dog who is done. Caption the noise',
    defaultTemplateId: 'tpl-trophy-celebration',
    defaultImageUrl: '/seed/battle-xmas-kettles.webp'
  },
  {
    dayNumber: 12,
    monthDay: '12-24',
    title: 'Day 12: Twelve Drummers Drumming',
    theme: '12 Days of Memes',
    prompt: 'Christmas Eve finale: twelve drummers, one owl who wanted a lie-in. Crown and Hall of Fame await!',
    defaultTemplateId: 'tpl-surprised-shock',
    defaultImageUrl: '/seed/battle-xmas-woodpeckers.webp'
  }
]);

export function buildTwelveDaysSchedule(year = new Date().getUTCFullYear()) {
  const y = Number.isInteger(Number(year)) ? Number(year) : new Date().getUTCFullYear();
  return TWELVE_DAYS_OF_MEMES.map((item) => ({
    ...item,
    battleDay: `${y}-${item.monthDay}`
  }));
}

/**
 * Sleighwave FM (MemesRadio) window: 13-24 Dec inclusive, Europe/London calendar date.
 * Pure: pass `now` (Date) and optional `search` (location.search) for tests and previews.
 * Preview before 13 Dec with `?sleighwave=1` (or force it off with `?sleighwave=0`).
 */
export const SLEIGHWAVE_WINDOW = Object.freeze({ month: 12, startDay: 13, endDay: 24 });

export function getLondonMonthDay(now = new Date()) {
  const d = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London',
      month: 'numeric',
      day: 'numeric'
    }).formatToParts(d);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    if (month && day) return { month, day };
  } catch {
    // Intl without tz data: fall back to UTC (London is UTC in December)
  }
  return { month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

export function isSleighwaveSeason(now = new Date(), search = '') {
  const cleanSearch = String(search || '').trim();
  if (cleanSearch) {
    try {
      const qs = new URLSearchParams(cleanSearch.startsWith('?') ? cleanSearch : `?${cleanSearch}`);
      const flag = qs.get('sleighwave');
      if (flag === '1') return true;
      if (flag === '0') return false;
    } catch {
      // ignore malformed query strings
    }
  }
  const { month, day } = getLondonMonthDay(now);
  return (
    month === SLEIGHWAVE_WINDOW.month &&
    day >= SLEIGHWAVE_WINDOW.startDay &&
    day <= SLEIGHWAVE_WINDOW.endDay
  );
}
