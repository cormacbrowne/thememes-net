import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isCardSeason, isNewYearCardSeason } from '../../src/utils/cardSeason.js';

test('card tile shows from Dec 1 through Jan 7 (Christmas & New Year week)', () => {
  assert.equal(isCardSeason(new Date(2026, 11, 1)), true);
  assert.equal(isCardSeason(new Date(2026, 11, 31, 23, 59)), true);
  assert.equal(isCardSeason(new Date(2027, 0, 1)), true);
  assert.equal(isCardSeason(new Date(2027, 0, 7)), true);
  assert.equal(isCardSeason(new Date(2026, 10, 30)), false);
  assert.equal(isCardSeason(new Date(2027, 0, 8)), false);
});

test('New Year 2027 card copy & theme activate from Dec 26 through Jan 7', () => {
  assert.equal(isNewYearCardSeason(new Date(2026, 11, 25)), false);
  assert.equal(isNewYearCardSeason(new Date(2026, 11, 26)), true);
  assert.equal(isNewYearCardSeason(new Date(2027, 0, 1)), true);
  assert.equal(isNewYearCardSeason(new Date(2027, 0, 7)), true);
  assert.equal(isNewYearCardSeason(new Date(2027, 0, 8)), false);
});

test('home hub links the tile to the cards page, gated by the season', () => {
  const hub = readFileSync(new URL('../../src/components/HomeDailyHub.jsx', import.meta.url), 'utf8');
  assert.match(hub, /isCardSeason\(\) && \(/);
  assert.match(hub, /href="\/cards\/christmas"[^>]*data-testid="home-xmas-card-tile"/);
});
