import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isCardSeason } from '../../src/utils/cardSeason.js';

test('Christmas card tile shows in December only', () => {
  assert.equal(isCardSeason(new Date(2026, 11, 1)), true);
  assert.equal(isCardSeason(new Date(2026, 11, 31, 23, 59)), true);
  assert.equal(isCardSeason(new Date(2026, 10, 30)), false);
  assert.equal(isCardSeason(new Date(2027, 0, 1)), false);
});

test('home hub links the tile to the cards page, gated by the season', () => {
  const hub = readFileSync(new URL('../../src/components/HomeDailyHub.jsx', import.meta.url), 'utf8');
  assert.match(hub, /isCardSeason\(\) && \(/);
  assert.match(hub, /href="\/cards\/christmas"[^>]*data-testid="home-xmas-card-tile"/);
});
