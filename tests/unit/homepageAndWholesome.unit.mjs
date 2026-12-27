// Unit tests for Phase 2.7 homepage redesign & Wholesome category.
// Run: node --test tests/unit/homepageAndWholesome.unit.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  CATEGORY_SLUG_TO_ID,
  CATEGORY_ID_TO_SLUG,
  resolveRouteFromLocation,
  getCanonicalPathForState
} from '../../src/data/seoRoutes.js';
import { pickHomeBest } from '../../src/utils/homeBest.js';

test('Wholesome category and homepage featured category order are wired consistently', () => {
  const catSrc = fs.readFileSync(new URL('../../src/data/memeCategories.js', import.meta.url), 'utf8');
  assert.match(catSrc, /\{\s*id:\s*'wholesome',\s*label:\s*'Wholesome'/);
  assert.match(
    catSrc,
    /export const HOMEPAGE_FEATURED_CATEGORY_IDS\s*=\s*\[\s*'wholesome',\s*'dank',\s*'tech',\s*'gaming',\s*'relatable'\s*\]/
  );
  assert.match(catSrc, /export const HOMEPAGE_FEATURED_LABELS\s*=\s*\{\s*tech:\s*'Programming'/);
  assert.equal(CATEGORY_SLUG_TO_ID.wholesome, 'wholesome');
  assert.equal(CATEGORY_ID_TO_SLUG.wholesome, 'wholesome');

  const route = resolveRouteFromLocation('/memes/wholesome', '');
  assert.equal(route.viewMode, 'feed');
  assert.equal(route.category, 'wholesome');
  assert.equal(getCanonicalPathForState({ viewMode: 'feed', category: 'wholesome' }), '/memes/wholesome');
});

test('Home is the caption battle only; the feed lives on Browse and the extras on Play', () => {
  const read = (rel) => fs.readFileSync(new URL(`../../src/${rel}`, import.meta.url), 'utf8');
  const app = read('App.jsx');
  const today = app.slice(app.indexOf('{isToday && ('), app.indexOf('{isFeedView && ('));
  assert.ok(today.includes('<HomeDailyHub'));
  assert.ok(!today.includes('tm-memes-feed-start'));
  assert.ok(app.indexOf('id="tm-memes-feed-start"') > app.indexOf('{isFeedView && ('));
  const hub = read('components/HomeDailyHub.jsx');
  for (const gone of ['WeeklyBountyCard', 'HomeFunExtras', 'LazyCompanionRow', 'snowball']) {
    assert.ok(!hub.includes(gone), `${gone} is back on the home page`);
  }
  const play = read('components/PlayExtras.jsx');
  for (const kept of ['<WeeklyBountyCard', '<HomeFunExtras', '<LazyCompanionRow']) assert.ok(play.includes(kept));
});

test('/browse resolves both ways and topics keep their own addresses', () => {
  assert.equal(resolveRouteFromLocation('/browse').viewMode, 'browse');
  assert.equal(getCanonicalPathForState({ viewMode: 'browse' }), '/browse');
  assert.equal(getCanonicalPathForState({ viewMode: 'browse', category: 'tech' }), '/memes/programming');
  assert.equal(getCanonicalPathForState({ viewMode: 'feed' }), '/');
});

test('home best memes only claims "of the week" when the week has enough', () => {
  const now = Date.parse('2026-12-27T12:00:00Z');
  const m = (id, days, score, extra = {}) => ({
    id, score, image_url: '/x.webp', created_at: new Date(now - days * 864e5).toISOString(), ...extra
  });
  const week = pickHomeBest([m('a', 1, 1), m('b', 2, 5), m('c', 3, 2), m('old', 40, 99)], now);
  assert.equal(week.title, 'Best memes of the week');
  assert.deepEqual(week.items.map((x) => x.id), ['b', 'c', 'a']);
  const quiet = pickHomeBest([m('a', 1, 1), m('old', 40, 99), m('spicy', 40, 100, { is_spoiler: true })], now);
  assert.equal(quiet.title, 'Best memes');
  assert.deepEqual(quiet.items.map((x) => x.id), ['old', 'a']);
});
