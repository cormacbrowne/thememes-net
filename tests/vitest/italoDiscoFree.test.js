import { test } from 'vitest';
import assert from 'node:assert/strict';
import { COSMETIC_CATALOG, isCosmeticUnlocked } from '../../src/data/cosmetics.js';

// Cormac, 15 Dec 2026: Italo Disco is the default station, so it is free (no refunds for past buyers).
test('Italo Disco station is free and unlocked for everyone', () => {
  const item = COSMETIC_CATALOG.find((c) => c.id === 'station-italodisco');
  assert.ok(item, 'station-italodisco still in the catalog');
  assert.equal(item.tokenCost, 0);
  assert.equal(item.freeDefault, true);
  assert.equal(isCosmeticUnlocked('station-italodisco', []), true);
});
