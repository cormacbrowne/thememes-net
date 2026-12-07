import test from 'node:test';
import assert from 'node:assert/strict';
import { ARCADE_ECONOMY_RULES, dailyRefillAmount } from '../../src/utils/tokenEconomy.js';

test('new players start with 200 MemeDollarz', () => {
  assert.equal(ARCADE_ECONOMY_RULES.STARTER_WELCOME_TOKENS, 200);
});

test('daily top-up brings a broke player back to 50, once a day', () => {
  assert.equal(dailyRefillAmount(0, '', '2026-12-07'), 50);
  assert.equal(dailyRefillAmount(4, '2026-12-06', '2026-12-07'), 46);
  assert.equal(dailyRefillAmount(3, '2026-12-07', '2026-12-07'), 0, 'already topped up today');
  assert.equal(dailyRefillAmount(5, '', '2026-12-07'), 0, 'not broke');
  assert.equal(dailyRefillAmount(120, '', '2026-12-07'), 0);
});
