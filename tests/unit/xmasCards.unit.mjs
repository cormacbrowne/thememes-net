// T-056 + Wave 1: Meme Xmas & New Year 2027 Cardz: link encoding, stickers, 200-char message, text cleaning, bonus claims.
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARD_BONUS,
  CARD_BONUS_MAX_PER_DAY,
  CARD_LIMITS,
  CARD_PICTURES,
  CARD_WISHES,
  STICKER_IDS,
  cardBonusBlock,
  cardPath,
  cardTextProblem,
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

test('legacy v1 card links without stickers, message or theme still decode', () => {
  const legacyPayload = { v: 1, id: 'z9x8c7v6', p: 13, to: 'Alex', from: 'Sam', top: 'Ho ho ho', bottom: 'One sprout' };
  const legacyCode = Buffer.from(JSON.stringify(legacyPayload), 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const decoded = decodeCard(legacyCode);
  assert.deepEqual(decoded, legacyPayload);
});

test('stickers, 200-char personal message, and New Year theme survive round-trip', () => {
  assert.equal(CARD_LIMITS.message, 200);
  assert.equal(CARD_LIMITS.maxStickers, 8);
  assert.ok(STICKER_IDS.length >= 20 && STICKER_IDS.length <= 30);

  const nyPicIdx = CARD_PICTURES.findIndex((pic) => pic.theme === 'newyear');
  assert.ok(nyPicIdx >= 38);

  const longMsg = 'Happy New Year 2027! '.repeat(12); // > 200 chars
  const stickers = [
    { id: 'ny27', x: 18, y: 24, s: 120, r: -12 },
    { id: 'disco', x: 82, y: 20, s: 95, r: 15 },
    { id: 'cat', x: 50, y: 78, s: 140, r: 0 },
    { id: 'nome', x: 30, y: 65, s: 80, r: 10 },
    { id: 'bye26', x: 70, y: 70, s: 110, r: -5 },
    { id: 'fwpink', x: 15, y: 50, s: 100, r: 0 },
    { id: 'fwcyan', x: 85, y: 50, s: 100, r: 0 },
    { id: 'crown', x: 50, y: 12, s: 100, r: 0 },
    { id: 'snow', x: 50, y: 50, s: 100, r: 0 } // 9th sticker must be dropped
  ];

  const encoded = encodeCard({
    id: 'ny2027ab',
    p: nyPicIdx,
    theme: 'newyear',
    to: 'Chris',
    from: 'Pat',
    top: 'GOODBYE 2026',
    bottom: 'HELLO 2027',
    msg: longMsg,
    stickers
  });
  assert.ok(encoded.length > 0 && encoded.length <= 2400);

  const decoded = decodeCard(encoded);
  assert.ok(decoded);
  assert.equal(decoded.theme, 'newyear');
  assert.equal(decoded.msg.length, 200);
  assert.equal(decoded.stickers.length, 8);
  assert.deepEqual(decoded.stickers[0], { id: 'ny27', x: 18, y: 24, s: 120, r: -12 });

  // Out-of-bounds sticker coords/scale/rot and unknown ids are sanitized
  const clamped = decodeCard(
    encodeCard({
      id: 'clamp123',
      p: 0,
      to: 'A',
      from: 'B',
      top: '',
      bottom: '',
      stickers: [
        { id: 'unknown_id', x: 50, y: 50, s: 100, r: 0 },
        { id: 'snow', x: -50, y: 999, s: 500, r: 45 }
      ]
    })
  );
  assert.equal(clamped.stickers.length, 1);
  assert.deepEqual(clamped.stickers[0], { id: 'snow', x: 5, y: 95, s: 200, r: 45 });
});

test('sticker SVG definitions stay synced with STICKER_IDS', () => {
  const artData = readFileSync(new URL('../../src/components/cards/cardArtData.js', import.meta.url), 'utf8');
  for (const id of STICKER_IDS) {
    assert.ok(artData.includes(`id: '${id}'`), `Missing SVG definition for sticker ${id}`);
  }
  assert.ok(CARD_WISHES.xmas.length >= 3 && CARD_WISHES.newyear.length >= 3);
});

test('card text loses links, emails, phone numbers and markup', () => {
  assert.equal(cleanCardText('claim at www.evil.com now', 70), 'claim at now');
  assert.equal(cleanCardText('go to https://x.y/z ok', 70), 'go to ok');
  assert.equal(cleanCardText('mail me a@b.co or ring 07700 900123', 70), 'mail me or ring');
  assert.equal(cleanCardText('<script>alert(1)</script>hi', 70), 'alert(1)hi');
  assert.equal(cleanCardText('x'.repeat(100), 24).length, 24);
  assert.equal(cleanCardText('y'.repeat(250), CARD_LIMITS.message).length, 200);
});

test('broken or hostile links decode to null', () => {
  assert.equal(decodeCard(''), null);
  assert.equal(decodeCard('not valid!'), null);
  assert.equal(decodeCard('A'.repeat(2500)), null);
  assert.equal(decodeCard(encodeCard({ id: 'abcd2345', p: 999 })), null);
  assert.equal(decodeCard(encodeCard({ id: 'BAD', p: 0 })), null);
});

test('ids are 8 safe characters and every picture asset exists on disk', () => {
  assert.match(newCardId(), /^[a-z0-9]{8}$/);
  assert.ok(CARD_PICTURES.length >= 48);
  for (const p of CARD_PICTURES) {
    assert.match(p.src, /^\/seed\/(battle|card-xmas)-[a-z0-9-]+\.webp$/);
    assert.ok(existsSync(new URL(`../../public${p.src}`, import.meta.url)), p.src);
  }
});

test('card picture indexes are append-only (every sent card link stores one)', () => {
  CARD_PICTURES.forEach((p, i) => assert.equal(p.id, i));
  // Frozen: the 13 advent pictures, then the 25 B007 card-only pictures. Only ever add to the end.
  const frozen = [
    'battle-advent-house-lights', 'battle-advent-advent-hamster', 'battle-advent-tree-cat', 'battle-advent-light-dog',
    'battle-advent-sock-owl', 'battle-advent-jumper-dogs', 'battle-advent-mince-squirrel', 'battle-advent-tape-octopus',
    'battle-advent-beach-snowman', 'battle-advent-turkey-disguise', 'battle-advent-badger-dash', 'battle-advent-antler-pug',
    'battle-advent-gingerbread-heist',
    'card-xmas-sprouts-beagle', 'card-xmas-box-cat', 'card-xmas-tall-tree-bear', 'card-xmas-arcade-penguin',
    'card-xmas-bike-beaver', 'card-xmas-sheep-jumper', 'card-xmas-workshop-mice', 'card-xmas-potato-raccoons',
    'card-xmas-drizzle-pigeon', 'card-xmas-present-dog', 'card-xmas-fox-presents', 'card-xmas-cracker-hamsters',
    'card-xmas-courier-tortoise', 'card-xmas-goat-tree', 'card-xmas-robot-lights', 'card-xmas-nose-rabbit',
    'card-xmas-carol-geese', 'card-xmas-sofa-otters', 'card-xmas-duck-photo', 'card-xmas-flatpack-beaver',
    'card-xmas-two-snowmen', 'card-xmas-blanket-pets', 'card-xmas-turkey-cat', 'card-xmas-meerkat-satsuma',
    'card-xmas-jumper-alpaca'
  ];
  frozen.forEach((slug, i) => assert.equal(CARD_PICTURES[i].src, `/seed/${slug}.webp`, `index ${i} moved`));
  for (const p of CARD_PICTURES) {
    assert.ok(p.top.length <= CARD_LIMITS.line && p.bottom.length <= CARD_LIMITS.line, p.src);
    assert.ok(p.alt.length > 20, p.src);
  }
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

test('cards with blocked wording in lines or personal message never open (legal T-056 C3)', async () => {
  const bad = { id: 'cccc4444', p: 0, to: 'Sam', from: 'Jo', top: 'free robux here', bottom: '', msg: '' };
  assert.equal(cardTextProblem(bad), 'spam');
  assert.equal(decodeCard(encodeCard(bad)), null);

  const badMsg = { id: 'dddd5555', p: 38, theme: 'newyear', to: 'Sam', from: 'Jo', top: '', bottom: '', msg: 'free robux here' };
  assert.equal(cardTextProblem(badMsg), 'spam');
  assert.equal(decodeCard(encodeCard(badMsg)), null);

  assert.equal(
    cardTextProblem({ id: 'cccc4444', p: 0, to: 'Sam', from: 'Jo', top: 'Merry Christmas', bottom: '', msg: 'Happy New Year 2027!' }),
    ''
  );
});
