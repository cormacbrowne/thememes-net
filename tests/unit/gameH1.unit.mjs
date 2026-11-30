import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAME_VIEW_MODE_TO_PATH, casinoSafeViewMode, getGameFallbackH1 } from '../../src/data/seoRoutes.js';

test('every game route has an <h1> to show on the 18+ gate', () => {
  for (const mode of Object.keys(GAME_VIEW_MODE_TO_PATH)) {
    if (casinoSafeViewMode(mode) !== mode) continue; // casino games switched off
    assert.ok(getGameFallbackH1(mode, { gated: true }).trim(), `${mode} has no h1`);
  }
});

test('only games without their own heading get the fallback, so no page has two', () => {
  assert.ok(getGameFallbackH1('crush'));
  assert.equal(getGameFallbackH1('sunset'), '', 'GameShell already shows an h1');
  assert.equal(getGameFallbackH1('lobby'), '');
  assert.equal(getGameFallbackH1('blackjack', { inRoom: true }), '', 'multiplayer rooms show their own h1');
  assert.equal(getGameFallbackH1('feed'), '');
});
