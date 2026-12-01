// T-038: breadcrumbs on every route, FAQ markup, /reels, small share images.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SEO_ROUTES, getCanonicalPathForState, resolveRouteFromLocation } from '../../src/data/seoRoutes.js';
import { buildRoutePageJsonLd } from '../../src/utils/seoEngine.js';
import { MEME_GENERATOR_FAQ, buildTemplatesIndexJsonLd } from '../../src/utils/templateSeo.js';
import { battleTrail, buildBreadcrumbLd, creatorTrail, memeTrail, withGraph } from '../../src/utils/breadcrumbs.js';

const ORIGIN = 'https://www.thememes.net';
const ldFor = (r) => buildRoutePageJsonLd(r, `${ORIGIN}${r.path}`, r.ogImage);
const node = (ld, type) => (ld['@graph'] || [ld]).find((n) => n['@type'] === type);

test('every route except home has a valid breadcrumb ending at itself', () => {
  for (const r of SEO_ROUTES) {
    const crumbs = node(ldFor(r), 'BreadcrumbList');
    if (r.path === '/') {
      assert.equal(crumbs, undefined);
      continue;
    }
    const items = crumbs.itemListElement;
    assert.deepEqual(items.map((i) => i.position), items.map((_, i) => i + 1), r.path);
    assert.equal(items[0].item, `${ORIGIN}/`);
    assert.equal(items.at(-1).item, `${ORIGIN}${r.path}`);
    assert.ok(items.every((i) => i.name && i.name.length <= 70), r.path);
    assert.equal(items.length, /^\/(games\/|fake-)/.test(r.path) ? 3 : 2, r.path);
    const known = new Set(SEO_ROUTES.map((x) => `${ORIGIN}${x.path}`));
    assert.ok(items.every((i) => known.has(i.item)), r.path);
  }
});

test('meme, creator, battle and template-index breadcrumbs', () => {
  const names = (t) => buildBreadcrumbLd(t).itemListElement.map((i) => i.name);
  assert.deepEqual(names(memeTrail({ title: 'Cat', category: 'tech' }, '/m/a')), ['Home', 'Programming Memes', 'Cat']);
  assert.deepEqual(names(memeTrail({ title: 'Cat', category: 'x' }, '/m/a')), ['Home', 'Cat']);
  assert.deepEqual(names(memeTrail({ title: 'Cat', category: 'constructor' }, '/m/a')), ['Home', 'Cat']);
  assert.deepEqual(names(creatorTrail('bob', '/u/bob')), ['Home', '@bob']);
  assert.deepEqual(names(battleTrail('B', '/battle/1')), ['Home', 'Caption Battle Hall of Fame', 'B']);
  assert.ok(node(buildTemplatesIndexJsonLd(ORIGIN), 'BreadcrumbList'));
  assert.deepEqual(withGraph({ '@context': 'c', '@type': 'X' }), { '@context': 'c', '@type': 'X' });
});

test('FAQPage only on /meme-generator, matching the visible FAQ', () => {
  for (const r of SEO_ROUTES) {
    const faq = node(ldFor(r), 'FAQPage');
    if (r.path !== '/meme-generator') {
      assert.equal(faq, undefined, r.path);
      continue;
    }
    assert.deepEqual(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), MEME_GENERATOR_FAQ.map((f) => [f.q, f.a]));
  }
});

test('/reels resolves both ways, including the old ?mode=reels link', () => {
  assert.equal(resolveRouteFromLocation('/reels').viewMode, 'reels');
  assert.equal(resolveRouteFromLocation('/', '?mode=reels').matchedPath, '/reels');
  assert.equal(getCanonicalPathForState({ viewMode: 'reels' }), '/reels');
  assert.equal(getCanonicalPathForState({ viewMode: 'reels', showStudio: true }), '/meme-generator');
  assert.equal(getCanonicalPathForState({ viewMode: 'reels', theaterMemeId: 'x' }), '/m/x');
});

test('share images stay under 150 KB at 1200x630', () => {
  const pub = new URL('../../public/', import.meta.url);
  const files = fs.readdirSync(new URL('og/', pub)).filter((f) => f.endsWith('.png') && f !== 'share-bar.png');
  for (const f of [...files.map((x) => `og/${x}`), 'og-card.png']) {
    const buf = fs.readFileSync(new URL(f, pub));
    assert.ok(buf.length < 150 * 1024, `${f} is ${buf.length} bytes`);
    assert.equal(buf.readUInt32BE(16), 1200, f);
    assert.equal(buf.readUInt32BE(20), 630, f);
  }
});
