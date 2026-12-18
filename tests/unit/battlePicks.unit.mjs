// T-050 — Caption Battle "did my pick win?" retention loop.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PICKS_KEY,
  loadPicks,
  recordBattlePick,
  getPickReveal,
  markRevealSeen,
  comeBackLine,
  crownDayWord,
  battleActivityLine
} from '../../src/utils/battlePicks.js';

function memStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

const prev = (top) => ({ id: 'b1', top });
const W = { id: 'e1', rank: 1, author_name: 'a' };
const S = { id: 'e2', rank: 2, author_name: 'b' };

test('records funny votes and removes them on un-vote', () => {
  const s = memStorage();
  recordBattlePick('b1', 'e1', true, { storage: s });
  recordBattlePick('b1', 'e2', true, { storage: s });
  recordBattlePick('b1', 'e2', false, { storage: s });
  assert.deepEqual(loadPicks(s).b1.ids, ['e1']);
});

test('reveal: won, placed, lost', () => {
  assert.equal(getPickReveal(prev([W, S]), { b1: { ids: ['e1'] } }).outcome, 'won');
  const placed = getPickReveal(prev([W, S]), { b1: { ids: ['e2'] } });
  assert.equal(placed.outcome, 'placed');
  assert.equal(placed.rank, 2);
  const lost = getPickReveal(prev([W]), { b1: { ids: ['e9'] } });
  assert.equal(lost.outcome, 'lost');
  assert.equal(lost.winner.id, 'e1');
});

test('no reveal without picks, for another battle, or once seen', () => {
  assert.equal(getPickReveal(prev([W]), {}), null);
  assert.equal(getPickReveal(prev([W]), { b2: { ids: ['e1'] } }), null);
  assert.equal(getPickReveal(null, { b1: { ids: ['e1'] } }), null);
  const s = memStorage();
  recordBattlePick('b1', 'e1', true, { storage: s });
  markRevealSeen('b1', s);
  assert.equal(getPickReveal(prev([W]), loadPicks(s)), null);
  // ...but stays up for the rest of the visit it was first shown in
  assert.equal(getPickReveal(prev([W]), loadPicks(s), new Set(['b1'])).outcome, 'won');
});

test('keeps only the 5 most recent battles', () => {
  const s = memStorage();
  for (let i = 0; i < 8; i += 1) recordBattlePick(`b${i}`, 'e', true, { storage: s, now: 1000 + i });
  const keys = Object.keys(loadPicks(s));
  assert.equal(keys.length, 5);
  assert.ok(keys.includes('b7') && !keys.includes('b0'));
});

test('bad stored JSON is ignored', () => {
  const s = memStorage();
  s.setItem(PICKS_KEY, '{oops');
  assert.deepEqual(loadPicks(s), {});
  s.setItem(PICKS_KEY, '[1,2]');
  assert.deepEqual(loadPicks(s), {});
});

test('come-back line names the crown time, and copes with a bad date', () => {
  assert.match(comeBackLine('2026-12-18T09:00:00Z', 'en-GB', new Date('2026-12-16T12:00:00Z')), /Winner crowned at \d\d:\d\d tomorrow/);
  assert.equal(comeBackLine('nope'), '🔔 Winner crowned tomorrow. Come back to see if your pick wins.');
});

test('says today before the crown time and tomorrow after it', () => {
  const ends = new Date(2026, 11, 18, 9, 0); // local 18 Dec 09:00
  assert.equal(crownDayWord(ends, new Date(2026, 11, 18, 7, 0)), 'today');
  assert.equal(crownDayWord(ends, new Date(2026, 11, 17, 22, 0)), 'tomorrow');
  assert.match(comeBackLine(ends, 'en-GB', new Date(2026, 11, 18, 7, 0)), / today\. /);
  assert.equal(crownDayWord('bad'), 'tomorrow');
});

test('T-051: only house picks gives the "house" outcome; mixed picks use the human ones', () => {
  const s = memStorage();
  recordBattlePick('b1', 'h1', true, { storage: s, isHouse: true });
  assert.equal(getPickReveal(prev([W]), loadPicks(s)).outcome, 'house');
  recordBattlePick('b1', 'e1', true, { storage: s });
  assert.equal(getPickReveal(prev([W]), loadPicks(s)).outcome, 'won');
  recordBattlePick('b1', 'h1', false, { storage: s });
  assert.deepEqual(loadPicks(s).b1.house, []);
});

test('T-051: activity line is honest about house captions and votes', () => {
  assert.equal(battleActivityLine({ entryCount: 4, houseEntryCount: 3, voteCount: 2 }), '4 captions (3 house) · 2 votes');
  assert.equal(battleActivityLine({ entryCount: 1, houseEntryCount: 0, voteCount: 1 }), '1 caption · 1 vote');
  assert.equal(battleActivityLine({ entryCount: 2, houseEntryCount: 0, voteCount: null }), '2 captions');
  assert.equal(battleActivityLine({ entryCount: 0 }), '');
});
