// T-056: Meme Xmas Cardz: link encoding, text cleaning and bonus claim rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARD_BONUS,
  CARD_BONUS_MAX_PER_DAY,
  CARD_PICTURES,
  cardBonusBlock,
  cardPath,
  cleanCardText,
  decodeCard,
  encodeCard,
  newCardId
} from '../../src/data/xmasCards.js';

test('a card survives the round trip through its link, unicode included', () => {
  const card = { id: 'abcd2345', p: 2, to: 'Nan 🎄', from: 'Seán', top: 'One more mince pie', bottom: 'Stop now' };
  const back = decodeCard(encodeCard(card));
  assert.deepEqual(back, { v: 1, ...card });
  assert.match(cardPath(card), /^\/c\/[A-Za-z0-9_-]+$/);
});

test('card text loses links, emails, phone numbers and markup', () => {
  assert.equal(cleanCardText('claim at www.evil.com now', 70), 'claim at now');
  assert.equal(cleanCardText('go to https://x.y/z ok', 70), 'go to ok');
  assert.equal(cleanCardText('mail me a@b.co or ring 07700 900123', 70), 'mail me or ring');
  assert.equal(cleanCardText('<script>alert(1)</script>hi', 70), 'alert(1)hi');
  assert.equal(cleanCardText('x'.repeat(100), 24).length, 24);
});

test('broken or hostile links decode to null', () => {
  assert.equal(decodeCard(''), null);
  assert.equal(decodeCard('not valid!'), null);
  assert.equal(decodeCard('A'.repeat(2000)), null);
  assert.equal(decodeCard(encodeCard({ id: 'abcd2345', p: 999 })), null);
  assert.equal(decodeCard(encodeCard({ id: 'BAD', p: 0 })), null);
});

test('ids are 8 safe characters and every picture is a published AI seed image', () => {
  assert.match(newCardId(), /^[a-z0-9]{8}$/);
  assert.ok(CARD_PICTURES.length >= 12);
  for (const p of CARD_PICTURES) assert.match(p.src, /^\/seed\/battle-advent-[a-z-]+\.webp$/);
});

test('bonus: fixed house amount, once per card, daily cap, never on your own card', () => {
  assert.equal(CARD_BONUS, 250);
  const today = '2026-12-11';
  assert.equal(cardBonusBlock('aaaa2222', today, { claims: {}, made: [] }), '');
  assert.equal(cardBonusBlock('aaaa2222', today, { claims: {}, made: ['aaaa2222'] }), 'own');
  assert.equal(cardBonusBlock('aaaa2222', today, { claims: { ids: ['aaaa2222'] }, made: [] }), 'claimed');
  const full = { ids: ['x'], day: today, count: CARD_BONUS_MAX_PER_DAY };
  assert.equal(cardBonusBlock('bbbb3333', today, { claims: full, made: [] }), 'daily');
  assert.equal(cardBonusBlock('bbbb3333', '2026-12-12', { claims: full, made: [] }), '');
});

test('cards with blocked wording never open, and the maker is told why (legal T-056 C3)', async () => {
  const { cardTextProblem } = await import('../../src/data/xmasCards.js');
  const bad = { id: 'cccc4444', p: 0, to: 'Sam', from: 'Jo', top: 'free robux here', bottom: '' };
  assert.equal(cardTextProblem(bad), 'spam');
  assert.equal(decodeCard(encodeCard(bad)), null);
  assert.equal(cardTextProblem({ id: 'cccc4444', p: 0, to: 'Sam', from: 'Jo', top: 'Merry Christmas', bottom: '' }), '');
});
