// T-050: oEmbed provider (https://oembed.com). /oembed?url=<meme page link>&format=json returns the
// embed <iframe>, so blogs, forums and link-preview services can turn a pasted meme link into the meme.
// Meme pages point here with <link rel="alternate" type="application/json+oembed">.
import { SITE_ORIGIN, DEFAULT_OG_IMAGE } from '../src/data/seoRoutes.js';
import { EMBED_HEIGHT, EMBED_WIDTH, memeEmbedSnippet, memeIdFromUrl } from '../src/utils/memeEmbed.js';
import { resolvePublicMeme, toAbsoluteUrl } from './meme-og.js';

function first(value) {
  return Array.isArray(value) ? value[0] : value;
}

function sendJson(res, status, body, cacheSeconds = 300) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Cache-Control', `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${Math.min(cacheSeconds, 60)}`);
  res.end(JSON.stringify(body));
}

/** Fits the card into maxwidth/maxheight (oEmbed spec), keeping its shape. */
export function embedSize(maxwidth, maxheight) {
  let width = EMBED_WIDTH;
  let height = EMBED_HEIGHT;
  const mw = Number.parseInt(maxwidth, 10);
  const mh = Number.parseInt(maxheight, 10);
  if (Number.isFinite(mw) && mw >= 200 && mw < width) {
    height = Math.round((height * mw) / width);
    width = mw;
  }
  if (Number.isFinite(mh) && mh >= 240 && mh < height) {
    width = Math.round((width * mh) / height);
    height = mh;
  }
  return { width, height };
}

export function buildOembed(meme, size = embedSize()) {
  const author = meme.author_name || 'Anon';
  const thumb = toAbsoluteUrl(meme.media_type === 'video' ? meme.poster_url || DEFAULT_OG_IMAGE : meme.image_url);
  return {
    version: '1.0',
    type: 'rich',
    provider_name: 'THE MEMES.net',
    provider_url: `${SITE_ORIGIN}/`,
    title: meme.title || 'Meme',
    author_name: `@${author}`,
    author_url: `${SITE_ORIGIN}/u/${encodeURIComponent(String(author).toLowerCase())}`,
    html: memeEmbedSnippet(meme, size),
    width: size.width,
    height: size.height,
    thumbnail_url: thumb,
    cache_age: 300
  };
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    return res.end();
  }
  const format = String(first(req.query?.format) || 'json').toLowerCase();
  if (format !== 'json') return sendJson(res, 501, { error: 'Only format=json is supported.' }, 3600);

  const id = memeIdFromUrl(first(req.query?.url));
  if (!id) return sendJson(res, 404, { error: 'Not a THE MEMES.net meme link.' }, 3600);

  const result = await resolvePublicMeme(id);
  if (result.meme) {
    return sendJson(res, 200, buildOembed(result.meme, embedSize(first(req.query?.maxwidth), first(req.query?.maxheight))));
  }
  if (result.state === 'error') return sendJson(res, 503, { error: 'Try again soon.' }, 10);
  return sendJson(res, 404, { error: 'Meme not found.' }, 60);
}
