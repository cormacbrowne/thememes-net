import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { STARTER_MEMES, STUDIO_TEMPLATES } from '../src/data/starterMemes.js';
import { SITE_ORIGIN, DEFAULT_OG_IMAGE, CATEGORY_ID_TO_SLUG } from '../src/data/seoRoutes.js';
import { buildBreadcrumbLd, memeTrail, withGraph } from '../src/utils/breadcrumbs.js';
import { replaceRootContent, replaceRouteJsonLd, sendNotFound, sendTryLater } from './_seoShell.js';
import { memeUsesAiPicture } from '../src/utils/battleImages.js';
import { canEmbedMeme } from '../src/utils/memeEmbed.js';
import { buildMemeJsonLd, memeSeoDescription, shareCardUrl, shareCardAlt, memePath } from '../src/utils/memeSeo.js';

export function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const DEFAULT_SUPABASE_URL = 'https://otvvphmjojqyjaznjzyo.supabase.co';
// T-039: public meme files can also be served from Cloudflare R2 on our custom domain.
const R2_MEDIA_PREFIX = 'https://img.thememes.net/';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_IcrXK6kDdGaWZo9rU0GFRg_ZxtaY-wB';

function getStoragePublicPrefix() {
  const base = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, '');
  return `${base}/storage/v1/object/public/memes/`;
}

export function toAbsoluteUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return DEFAULT_OG_IMAGE;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.includes('..') || /\s/.test(trimmed)) return DEFAULT_OG_IMAGE;
  const storagePrefix = getStoragePublicPrefix();
  if (trimmed.startsWith('/seed/') && trimmed.length > '/seed/'.length) {
    return `${SITE_ORIGIN}${trimmed}`;
  }
  if (trimmed.startsWith(R2_MEDIA_PREFIX) && trimmed.length > R2_MEDIA_PREFIX.length && !trimmed.startsWith(`${R2_MEDIA_PREFIX}share-cards/`)) {
    return trimmed;
  }
  if (trimmed.startsWith(storagePrefix) && trimmed.length > storagePrefix.length) {
    return trimmed;
  }
  if (trimmed.startsWith(`${SITE_ORIGIN}/seed/`) && trimmed.length > `${SITE_ORIGIN}/seed/`.length) {
    return trimmed;
  }
  return DEFAULT_OG_IMAGE;
}

function replaceMeta(html, pattern, replacement) {
  return pattern.test(html) ? html.replace(pattern, () => replacement) : html;
}

async function loadBaseIndexHtml() {
  const candidates = [
    path.join(process.cwd(), 'dist', 'index.html'),
    path.join(process.cwd(), 'index.html')
  ];
  for (const filePath of candidates) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      if (content && content.includes('id="root"')) {
        return content;
      }
    } catch {
      // try next source
    }
  }

  // Never 302 redirect Googlebot when dist/index.html isn't mounted in Lambda:
  // fetch the static /index.html shell directly.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch(`${SITE_ORIGIN}/index.html`, {
      headers: { Accept: 'text/html' },
      signal: controller.signal
    });
    if (res.ok) {
      const text = await res.text();
      if (text && text.includes('id="root"')) {
        return text;
      }
    }
  } catch {
    // fall back to standalone semantic 200 OK HTML document below
  } finally {
    clearTimeout(timer);
  }

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>THE MEMES.net — Community Meme &amp; 80s Cyber-Arcade</title>
    <meta name="description" content="Explore funny community memes, make your own, and play 80s Cyber-Arcade games on THE MEMES.net." />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <link rel="canonical" href="${SITE_ORIGIN}/" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="THE MEMES.net" />
    <meta property="og:description" content="Community Memes &amp; 80s Cyber-Arcade" />
    <meta property="og:url" content="${SITE_ORIGIN}/" />
    <meta property="og:image" content="${DEFAULT_OG_IMAGE}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="THE MEMES.net" />
    <meta name="twitter:description" content="Community Memes &amp; 80s Cyber-Arcade" />
    <meta name="twitter:image" content="${DEFAULT_OG_IMAGE}" />
  </head>
  <body style="background:#070810;color:#f8fafc;font-family:system-ui,sans-serif;">
    <div id="root"></div>
  </body>
</html>`;
}

// Returned when the database could not answer (timeout / error), as opposed to "no such meme".
export const FETCH_FAILED = Symbol('fetch_failed');

export async function fetchLiveMeme(memeId) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey || !memeId) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1600);
  try {
    const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/memes?id=eq.${encodeURIComponent(
      String(memeId)
    )}&status=eq.approved&select=id,title,image_url,poster_url,media_type,category,author_name,score,created_at&limit=1`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Accept: 'application/json'
      },
      signal: controller.signal
    });
    if (!res.ok) return FETCH_FAILED;
    const rows = await res.json();
    return Array.isArray(rows) && rows[0] ? rows[0] : null;
  } catch {
    return FETCH_FAILED;
  } finally {
    clearTimeout(timer);
  }
}

// Task 33.5: 'approved' | 'gone' (removed or rejected) | 'missing' (unknown or still pending).
export async function fetchMemePublicState(memeId) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(memeId)) return 'missing';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1600);
  try {
    const res = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/meme_public_state`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({ p_id: memeId }),
      signal: controller.signal
    });
    if (!res.ok) return 'error';
    const state = await res.json();
    return typeof state === 'string' ? state : 'missing';
  } catch {
    return 'error';
  } finally {
    clearTimeout(timer);
  }
}

// T-050: shared by /embed/meme/:id and /oembed. Template pages (tpl-*) are not memes.
// Returns { meme } | { state: 'gone' | 'missing' | 'error' }.
export async function resolvePublicMeme(memeId) {
  const id = String(memeId || '').trim().slice(0, 128);
  if (!id || /^tpl-/i.test(id)) return { state: 'missing' };
  const starter = STARTER_MEMES.find((m) => String(m.id) === id);
  if (starter) return { meme: starter };
  if (/^seed-/i.test(id)) return { state: 'missing' };
  // Database ids are uuids; anything else is simply not a meme (no lookup, no 503).
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return { state: 'missing' };
  const live = await fetchLiveMeme(id);
  if (live && live !== FETCH_FAILED) return { meme: live };
  const state = await fetchMemePublicState(id);
  if (state === 'gone') return { state: 'gone' };
  if (live === FETCH_FAILED || state === 'error') return { state: 'error' };
  return { state: 'missing' };
}

function goneHtml() {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>This meme has been removed | THE MEMES.net</title>
    <meta name="robots" content="noindex" />
  </head>
  <body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#070810;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;text-align:center;padding:24px;box-sizing:border-box;">
    <main style="max-width:420px;">
      <div style="font-size:56px;">🧹</div>
      <h1 style="font-size:24px;margin:8px 0;">This meme has left the building</h1>
      <p style="color:#94a3b8;line-height:1.5;">It was removed because it broke the House Rules. Plenty more where that came from.</p>
      <a href="/" style="display:inline-block;margin-top:12px;padding:12px 20px;border-radius:12px;background:#ff2d78;color:#fff;text-decoration:none;font-weight:700;">Back to the feed</a>
    </main>
  </body>
</html>`;
}

// Neutral public names that describe the format shown on each studio template image.
const TEMPLATE_PAGE_TITLES = Object.freeze({
  'tpl-drake-compare': 'Nope / Yes',
  'tpl-expanding-brain': 'Four Levels of Enlightenment',
  'tpl-two-buttons': 'Two Button Panic',
  'tpl-distracted-choice': 'Distracted by Something Shiny',
  'tpl-this-is-fine': 'Calm in the Chaos',
  'tpl-change-my-mind': 'Hot Take Booth',
  'tpl-buff-vs-smol': 'Buff vs Smol',
  'tpl-stonks-up': 'Line Goes Up',
  'tpl-not-stonks': 'Line Goes Down',
  'tpl-woman-yelling-cat': 'Yelling vs Unbothered',
  'tpl-gigachad-verdict': 'Unbothered Verdict',
  'tpl-clown-makeup': '4-Step Clown Protocol',
  'tpl-always-has-been': 'It Was Always This Way',
  'tpl-brain-at-3am': 'Brain At 3 AM',
  'tpl-surprised-shock': 'Surprised Face',
  'tpl-trade-offer': 'Dodgy Deal',
  'tpl-bell-curve-iq': 'Bell Curve',
  'tpl-highway-exit': 'Last-Second Exit',
  'tpl-spiderman-point': 'Pointing at Each Other',
  'tpl-trophy-celebration': 'Over-Celebrating 3rd Place'
});

function studioTemplatePage(id) {
  const template = STUDIO_TEMPLATES.find((t) => t.id === id);
  const title = template && TEMPLATE_PAGE_TITLES[id];
  if (!title) return null;
  return {
    id,
    title: `${title} meme template`,
    author_name: 'TheMemesHQ',
    score: 1,
    media_type: 'image',
    category: template.category,
    image_url: template.src
  };
}

export default async function handler(req, res) {
  const rawId = Array.isArray(req.query?.id) ? req.query.id[0] : req.query?.id;
  const memeId = String(rawId || '').trim().slice(0, 128);

  let html = await loadBaseIndexHtml();

  let meme = STARTER_MEMES.find((m) => String(m.id) === memeId) || null;
  let lookupFailed = false;
  // House ids are never database rows (memes.id is a uuid), so asking Supabase would only error into a 503.
  const isHouseId = /^(?:seed|tpl)-/i.test(memeId);
  const templatePage = !meme && isHouseId ? studioTemplatePage(memeId) : null;
  const isTemplatePage = Boolean(templatePage);
  if (templatePage) meme = templatePage;
  if (!meme && memeId && !isHouseId) {
    const live = await fetchLiveMeme(memeId);
    if (live === FETCH_FAILED) lookupFailed = true;
    else meme = live;
    if (!meme) {
      const state = await fetchMemePublicState(memeId);
      if (state === 'gone') {
        res.statusCode = 410;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
        res.setHeader('X-Robots-Tag', 'noindex');
        res.end(goneHtml());
        return;
      }
      if (state === 'error') lookupFailed = true;
    }
  }

  if (meme) {
    const titleText = `${meme.title || 'Funny Meme'} — @${meme.author_name || 'Anon'} | THE MEMES.net`;
    const descText = memeSeoDescription(meme);
    const canonicalUrl = `${SITE_ORIGIN}${memePath(meme)}`;
    const rawImg = meme.media_type === 'video' ? meme.poster_url || DEFAULT_OG_IMAGE : meme.image_url;
    const ogImg = toAbsoluteUrl(rawImg);

    const safeTitle = escapeHtml(titleText);
    const safeDesc = escapeHtml(descText);
    const safeUrl = escapeHtml(canonicalUrl);
    const safeImg = escapeHtml(ogImg);
    // Link previews get the 1200×630 JPEG share card (meme + "make your own" bar); the page
    // itself and the structured data keep the original meme picture.
    const cardUrl = shareCardUrl(meme.id);
    const safePreview = escapeHtml(cardUrl || ogImg);
    const safeAlt = escapeHtml(shareCardAlt(meme));

    html = replaceMeta(html, /<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
    html = replaceMeta(
      html,
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    );
    html = replaceMeta(
      html,
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${safeUrl}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${safeUrl}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${safePreview}" />${
        cardUrl ? '\n    <meta property="og:image:type" content="image/jpeg" />' : ''
      }`
    );
    if (cardUrl) {
      html = replaceMeta(html, /<meta\s+property="og:image:width"\s+content="[^"]*"\s*\/?>/i, '<meta property="og:image:width" content="1200" />');
      html = replaceMeta(html, /<meta\s+property="og:image:height"\s+content="[^"]*"\s*\/?>/i, '<meta property="og:image:height" content="630" />');
    } else {
      // Unknown size: drop the homepage card's 1200×630 claim rather than lie about it.
      html = html.replace(/\s*<meta\s+property="og:image:(?:width|height)"\s+content="[^"]*"\s*\/?>/gi, '');
    }
    html = replaceMeta(html, /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image:alt" content="${safeAlt}" />`);
    html = replaceMeta(html, /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image:alt" content="${safeAlt}" />`);
    html = replaceMeta(
      html,
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${safePreview}" />`
    );

    const catSlug = CATEGORY_ID_TO_SLUG[String(meme.category || '').toLowerCase()] || '';
    const isVideoMeme = meme.media_type === 'video';
    const videoSrc = isVideoMeme ? toAbsoluteUrl(meme.image_url) : '';
    const hasSafeVideo = isVideoMeme && videoSrc && videoSrc !== DEFAULT_OG_IMAGE;
    const mediaMarkup = hasSafeVideo
      ? `<video controls playsinline preload="metadata" poster="${safeImg}" style="max-width:100%;height:auto;border-radius:12px;display:block;margin-bottom:16px;"><source src="${escapeHtml(videoSrc)}" type="video/mp4" /></video>`
      : `<img src="${safeImg}" alt="${escapeHtml(/^seed-/i.test(String(meme.id)) || memeUsesAiPicture(meme) ? `${meme.title || 'Meme'} (AI-generated image)` : meme.title || 'Meme')}" style="max-width:100%;height:auto;border-radius:12px;display:block;margin-bottom:16px;" />`;
    const articleMarkup = `<main class="tm-seo-prerender" data-meme-id="${escapeHtml(String(meme.id))}" style="min-height:100vh;background:#070810;color:#f8fafc;padding:32px 18px 64px;font-family:system-ui,-apple-system,sans-serif;"><article style="max-width:720px;margin:0 auto;"><h1 style="margin:0 0 12px;font-size:28px;">${escapeHtml(meme.title || 'Meme')}</h1><p style="color:#94a3b8;margin:0 0 16px;">By <a href="/u/${escapeHtml(encodeURIComponent(String(meme.author_name || 'Anon').toLowerCase()))}" style="color:#00f5ff;">@${escapeHtml(meme.author_name || 'Anon')}</a> · ${
      catSlug
        ? `<a href="/memes/${catSlug}" style="color:#00f5ff;">#${escapeHtml(meme.category)} memes</a>`
        : `#${escapeHtml(meme.category || 'meme')}`
    } · Score ${Number(meme.score || 1)}${
      meme.created_at ? ` · <time datetime="${escapeHtml(meme.created_at)}">${escapeHtml(String(meme.created_at).slice(0, 10))}</time>` : ''
    }</p>${mediaMarkup}${
      /^seed-/i.test(String(meme.id)) || memeUsesAiPicture(meme)
        ? '<p style="margin:-10px 0 16px;color:#94a3b8;font-size:12px;">AI-generated image</p>'
        : ''
    }<p style="line-height:1.6;color:#cbd5e1;">${safeDesc}</p><nav style="display:flex;gap:16px;flex-wrap:wrap;"><a href="/" style="color:#00f5ff;">🔥 More funny memes</a><a href="/meme-generator" style="color:#ffb800;">Make your own meme</a><a href="/games" style="color:#ffb800;">Play arcade games</a></nav></article></main>`;
    html = replaceRootContent(html, articleMarkup);

    // T-050: oEmbed discovery, so a pasted meme link turns into an embedded meme on blogs and forums.
    if (!isTemplatePage && canEmbedMeme(meme)) {
      const oembedHref = escapeHtml(`${SITE_ORIGIN}/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`);
      html = html.replace(
        /<\/head>/i,
        () => `  <link rel="alternate" type="application/json+oembed" href="${oembedHref}" title="${safeTitle}" />\n  </head>`
      );
    }

    // Per-meme structured data (replaces the copied route JSON-LD of the home shell).
    if (isTemplatePage) {
      html = html
        .replace(/\s*<script[^>]*id="tm-dynamic-jsonld"[^>]*>[\s\S]*?<\/script>/i, '')
        .replace(/\s*<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, '')
        .replace(/<\/head>/i, '  <meta name="robots" content="noindex" />\n  </head>');
      res.setHeader('X-Robots-Tag', 'noindex');
    } else {
      html = replaceRouteJsonLd(
        html,
        withGraph(buildMemeJsonLd(meme, canonicalUrl, ogImg), buildBreadcrumbLd(memeTrail(meme, memePath(meme))))
      );
    }
  } else if (lookupFailed) {
    return sendTryLater(res, html);
  } else {
    return sendNotFound(res, html);
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
  res.end(html);
}
