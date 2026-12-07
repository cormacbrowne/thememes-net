// T-050: "Embed this meme" — snippet, link parsing, embed page and oEmbed response.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SITE_ORIGIN } from '../../src/data/seoRoutes.js';
import { EMBED_ORIGIN, canEmbedMeme, memeEmbedSnippet, memeIdFromUrl } from '../../src/utils/memeEmbed.js';
import { buildEmbedHtml } from '../../api/meme-embed.js';
import { buildOembed, embedSize } from '../../api/oembed.js';
import { resolvePublicMeme } from '../../api/meme-og.js';

const vercel = JSON.parse(fs.readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'));

test('embed origin matches the site origin', () => {
  assert.equal(EMBED_ORIGIN, SITE_ORIGIN);
});

test('templates and odd ids get no embed', () => {
  assert.equal(canEmbedMeme({ id: 'seed-tech-01' }), true);
  assert.equal(canEmbedMeme({ id: '0b6f8c1e-1111-4222-8333-944455556666' }), true);
  assert.equal(canEmbedMeme({ id: 'tpl-this-is-fine' }), false);
  assert.equal(canEmbedMeme({ id: 'a"><script>' }), false);
  assert.equal(canEmbedMeme({}), false);
});

test('snippet is an escaped iframe pointing at /embed/meme/<id>', () => {
  const html = memeEmbedSnippet({ id: 'seed-tech-01', title: 'Say "hi" <b>' });
  assert.match(html, /^<iframe src="https:\/\/www\.thememes\.net\/embed\/meme\/seed-tech-01"/);
  assert.match(html, /title="Say &quot;hi&quot; &lt;b&gt; on THE MEMES.net"/);
  assert.doesNotMatch(html, /<b>/);
});

test('only thememes.net meme links resolve to an id', () => {
  assert.equal(memeIdFromUrl('https://www.thememes.net/m/seed-tech-01/deploying-friday'), 'seed-tech-01');
  assert.equal(memeIdFromUrl('https://thememes.net/m/seed-tech-01'), 'seed-tech-01');
  assert.equal(memeIdFromUrl('https://evil.example/m/seed-tech-01'), null);
  assert.equal(memeIdFromUrl('https://www.thememes.net.evil.example/m/seed-tech-01'), null);
  assert.equal(memeIdFromUrl('https://www.thememes.net/m/tpl-this-is-fine'), null);
  assert.equal(memeIdFromUrl('javascript:alert(1)'), null);
  assert.equal(memeIdFromUrl('https://www.thememes.net/games'), null);
});

test('seed memes resolve without the database; templates do not', async () => {
  const ok = await resolvePublicMeme('seed-tech-01');
  assert.equal(ok.meme?.id, 'seed-tech-01');
  assert.equal((await resolvePublicMeme('tpl-this-is-fine')).state, 'missing');
  assert.equal((await resolvePublicMeme('seed-nope-99')).state, 'missing');
});

test('embed page: no scripts, links back, labels AI pictures, has a report link', async () => {
  const { meme } = await resolvePublicMeme('seed-tech-01');
  const html = buildEmbedHtml(meme);
  assert.doesNotMatch(html, /<script/i);
  assert.match(html, /href="https:\/\/www\.thememes\.net\/m\/seed-tech-01[^"]*utm_source=embed/);
  assert.match(html, /AI-generated image/);
  assert.match(html, /\/takedown"/);
  assert.match(html, /<meta name="robots" content="noindex"/);
  assert.match(html, /rel="noopener"/);
});

test('oEmbed response follows the spec and respects maxwidth', async () => {
  const { meme } = await resolvePublicMeme('seed-tech-01');
  const o = buildOembed(meme, embedSize('320'));
  assert.equal(o.version, '1.0');
  assert.equal(o.type, 'rich');
  assert.equal(o.width, 320);
  assert.ok(o.height < 560);
  assert.match(o.html, /width="320"/);
  assert.deepEqual(embedSize('9999'), { width: 480, height: 560 });
});

test('only /embed/ may be framed by other sites', () => {
  const global = vercel.headers.find((h) => h.headers.some((x) => x.key === 'X-Frame-Options'));
  assert.equal(global.source, '/((?!embed/meme/[^/]+$).*)');
  const embed = vercel.headers.find((h) => h.source === '/embed/meme/:id');
  assert.ok(embed);
  assert.ok(!embed.headers.some((x) => x.key === 'X-Frame-Options' || x.key === 'Content-Security-Policy'));
  const rewrites = vercel.rewrites.map((r) => r.source);
  assert.ok(rewrites.indexOf('/embed/meme/:id') < rewrites.findIndex((s) => s.startsWith('/((?!_vercel')));
  assert.ok(rewrites.includes('/oembed'));
});

test('removed memes leave embeds within minutes (short stale window)', async () => {
  const { default: handler } = await import('../../api/meme-embed.js');
  const res = { h: {}, setHeader(k, v) { this.h[k] = v; }, end() {} };
  await handler({ query: { id: 'seed-tech-01' } }, res);
  const swr = Number(/stale-while-revalidate=(\d+)/.exec(res.h['Cache-Control'])[1]);
  assert.ok(swr <= 60, `stale-while-revalidate too long: ${swr}`);
  assert.match(res.h['Content-Security-Policy'], /frame-ancestors \*/);
});

test('framing is allowed on the meme card only, never on other /embed/ paths', () => {
  const sameOrigin = /^\/((?!embed\/meme\/[^/]+$).*)$/; // the global rule's pattern
  for (const p of ['/', '/embed/', '/embed/x', '/embed/meme/a/b', '/embed/meme/', '/games']) assert.match(p, sameOrigin, p);
  assert.doesNotMatch('/embed/meme/seed-tech-01', sameOrigin);
});

test('non-uuid ids are "missing" without asking the database', async () => {
  assert.equal((await resolvePublicMeme('not-a-uuid')).state, 'missing');
});
