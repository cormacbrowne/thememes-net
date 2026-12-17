import { describe, expect, it } from 'vitest';
import { DYNO_SILHOUETTES } from '../../src/data/dynoDuelCards.js';
import {
  buildDynoShareUrl,
  decodeDynoShare,
  encodeDynoShare,
  looksLikeRealPlate,
  validateShareableDynoCard
} from '../../src/utils/dynoDuelEngine.js';

const car = (over = {}) => ({
  id: 'custom-x',
  name: 'Night Comet',
  plate: 'NEON-86',
  type: DYNO_SILHOUETTES[0],
  accent: 'cyan',
  stats: { boost: 22, grip: 20, drift: 20, neon: 20, chaos: 18 },
  ...over
});

function rawCode(obj) {
  return Buffer.from(JSON.stringify(obj)).toString('base64url');
}

describe('Dyno Duel share links', () => {
  it('round-trips a clean car into a fresh shared car', () => {
    const { ok, code } = encodeDynoShare(car());
    expect(ok).toBe(true);
    const res = decodeDynoShare(code);
    expect(res.ok).toBe(true);
    expect(res.card).toMatchObject({ name: 'Night Comet', plate: 'NEON-86', type: DYNO_SILHOUETTES[0], shared: true });
    expect(res.card.stats).toEqual(car().stats);
    expect(res.card.id).toMatch(/^custom-shared-/);
  });

  it('builds a /games/dyno-duel?car= URL', () => {
    const res = buildDynoShareUrl(car());
    expect(res.url).toMatch(/^https:\/\/www\.thememes\.net\/games\/dyno-duel\?car=[A-Za-z0-9_-]+$/);
  });

  it.each(['Ferrari Fury', 'L a m b o', 'F-E-R-R-A-R-I', 'Batmobile 2', 'Lightning McQueen', 'Shit Box', ['Top', 'Trumps'].join(' ')])(
    'blocks %s on share',
    (name) => {
      expect(validateShareableDynoCard(car({ name })).ok).toBe(false);
      expect(encodeDynoShare(car({ name })).ok).toBe(false);
    }
  );

  it('blocks real-looking plates and contact details', () => {
    for (const p of ['AB12 CDE', 'A123 BCD', 'ABC 123D', 'ABC 123', '191-D-123', '@bob', '07700900']) {
      expect(looksLikeRealPlate(p)).toBe(true);
    }
    for (const p of ['NEON-86', 'TURBO', 'WEDGE-84', 'DRIFT-X']) {
      expect(looksLikeRealPlate(p)).toBe(false);
    }
  });

  it('re-checks on open: a hand-made link with a brand or bad data is refused', () => {
    const base = { v: 1, n: 'Night Comet', p: 'NEON-86', t: DYNO_SILHOUETTES[0], s: [22, 20, 20, 20, 18] };
    expect(decodeDynoShare(rawCode(base)).ok).toBe(true);
    expect(decodeDynoShare(rawCode({ ...base, n: 'Porsche Pain' })).ok).toBe(false);
    expect(decodeDynoShare(rawCode({ ...base, p: 'AB12CDE' })).ok).toBe(false);
    expect(decodeDynoShare(rawCode({ ...base, t: 'Real Car' })).ok).toBe(false);
    expect(decodeDynoShare(rawCode({ ...base, s: [99, 1, 0, 0, 0] })).ok).toBe(false);
    expect(decodeDynoShare(rawCode({ ...base, s: [22, 20, 20, 20] })).ok).toBe(false);
    expect(decodeDynoShare(rawCode({ ...base, v: 2 })).ok).toBe(false);
    expect(decodeDynoShare('not base64!!').ok).toBe(false);
    expect(decodeDynoShare('x'.repeat(500)).ok).toBe(false);
    expect(decodeDynoShare('').ok).toBe(false);
  });
});

describe('Dyno Duel share links: QA bypasses (T-072)', () => {
  const base = { v: 1, n: 'Night Comet', p: 'NEON-86', t: DYNO_SILHOUETTES[0], s: [22, 20, 20, 20, 18] };
  it.each([
    ['bidi override name', { n: '‮kcuf' }],
    ['bidi override brand', { n: '‮irarref' }],
    ['bidi override plate', { p: '‮EDC21BA' }],
    ['zero-width name', { n: 'Fe​rrari' }],
    ['full-width real plate', { p: 'ＡＢ１２ＣＤＥ' }],
    ['@handle in name', { n: '@johnny_99' }],
    ['phone in name', { n: 'Ring 0871234567' }],
    ['object name', { n: { toString: 1 } }],
    ['model name', { n: 'Testarossa' }],
    ['film car', { n: 'General Lee' }],
    ['misspelt brand', { n: 'Porshe Pain' }],
    ['squashed swear', { n: 'Shitbox' }],
    ...['Cunt', 'CuntMobile', 'Kuntwagon', 'Big Cunts', 'C u n t', 'Kunt', 'Fvck', 'Phuk', 'Hitler', 'Nazi', 'Heil', 'Porsch', 'Bugati', 'Corvett', 'Koenigseg', 'Beetle', 'DMC-12', 'Civic', 'Diablo Run'].map(
      (n) => [`swear/hate/brand ${n}`, { n }]
    ),
    ['OutRun trademark', { n: 'Outrun Turbo' }],
    ['brand + model (mini)', { n: 'Mini Cooper S' }],
    ['brand + model (seat ibiza)', { n: 'Seat Ibiza GT' }],
    ['brand + model (seat leon)', { n: 'Seat Leon' }]
  ])('refuses %s', (_label, over) => {
    expect(() => decodeDynoShare(rawCode({ ...base, ...over }))).not.toThrow();
    expect(decodeDynoShare(rawCode({ ...base, ...over })).ok).toBe(false);
  });

  it.each(['Freelancer', 'Gaston', 'Dodger', 'Trolls', 'Seat Belt', 'Mini Bolt', 'Vector Ghost', 'Hector', 'Swanky Comet', 'Mad McKay', 'Supranova', 'Scunthorpe Flyer'])(
    'allows harmless name %s',
    (n) => {
      expect(decodeDynoShare(rawCode({ ...base, n })).ok).toBe(true);
    }
  );

  it('normalises full-width text that is otherwise fine', () => {
    const res = decodeDynoShare(rawCode({ ...base, n: 'Ｎｉｇｈｔ Comet' }));
    expect(res.ok).toBe(true);
    expect(res.card.name).toBe('Night Comet');
  });
});
