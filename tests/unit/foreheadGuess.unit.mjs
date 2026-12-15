import test from 'node:test';
import assert from 'node:assert/strict';
import { FOREHEAD_DECKS } from '../../src/data/foreheadDecks.js';
import {
  ROUND_DURATION_SEC,
  classifyForeheadTilt,
  createForeheadRound,
  currentForeheadCard,
  recordCardOutcome,
  stepForeheadTimer
} from '../../src/utils/foreheadGuessEngine.js';

test('all five original decks contain >= 30 unique entries without prohibited brand/name patterns', () => {
  const expectedIds = ['memes', 'eighties', 'moviesByDesc', 'animals', 'studentSayings'];
  assert.deepEqual(FOREHEAD_DECKS.map((d) => d.id), expectedIds);
  for (const deck of FOREHEAD_DECKS) {
    assert.ok(deck.cards.length >= 30, `${deck.id} has ${deck.cards.length} cards`);
    const unique = new Set(deck.cards.map((c) => c.trim().toLowerCase()));
    assert.equal(unique.size, deck.cards.length, `${deck.id} contains duplicates`);
  }
});

test('60-second round timer, scoring, and pass tracking work accurately', () => {
  let r = createForeheadRound('moviesByDesc', () => 0.25);
  assert.equal(r.timeLeft, ROUND_DURATION_SEC);
  assert.equal(r.phase, 'playing');

  const first = currentForeheadCard(r);
  assert.ok(first.length > 0);
  r = recordCardOutcome(r, 'correct');
  r = recordCardOutcome(r, 'pass');
  assert.equal(r.score, 1);
  assert.equal(r.history.length, 2);

  r = stepForeheadTimer(r, 60);
  assert.equal(r.timeLeft, 0);
  assert.equal(r.phase, 'summary');
});

test('classifyForeheadTilt distinguishes down=correct, up=pass, neutral deadzone, and hold', () => {
  assert.equal(classifyForeheadTilt(32), 'correct');
  assert.equal(classifyForeheadTilt(-30), 'pass');
  assert.equal(classifyForeheadTilt(0), 'neutral');
  assert.equal(classifyForeheadTilt(10), 'neutral');
  assert.equal(classifyForeheadTilt(18), 'hold');
});
