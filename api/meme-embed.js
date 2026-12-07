// T-050: /embed/meme/:id — the small meme card other sites put in an <iframe>.
// No scripts, no cookies, no tracking: a picture, a title and links back to the meme page.
// It is the only page that may be framed by other sites (frame-ancestors *); vercel.json keeps the
// site-wide SAMEORIGIN headers off /embed/ so this function's own headers apply.
import { SITE_ORIGIN, DEFAULT_OG_IMAGE } from '../src/data/seoRoutes.js';
import { memePath } from '../src/utils/memeSeo.js';
import { memeUsesAiPicture } from '../src/utils/battleImages.js';
import { escapeHtml, resolvePublicMeme, toAbsoluteUrl } from './meme-og.js';

const EMBED_CSP =
  "default-src 'none'; img-src 'self' data: https://otvvphmjojqyjaznjzyo.supabase.co https://img.thememes.net; style-src 'unsafe-inline'; frame-ancestors *; base-uri 'none'; form-action 'none'";

const STYLE = `*{box-sizing:border-box}html,body{margin:0;height:100%;background:#07060f;color:#f4f1ff;font:14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif}
.c{display:flex;flex-direction:column;height:100%;border:1px solid #2c2452;border-radius:12px;overflow:hidden;background:#110d22}
.t{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-bottom:1px solid #2c2452}
.b{color:#19f0ff;font-weight:800;letter-spacing:.04em;text-decoration:none;white-space:nowrap}
.mk{color:#ffb800;font-weight:700;text-decoration:none;white-space:nowrap;font-size:13px}
.m{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;background:#000}
.m img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;display:block}
.p{position:absolute;inset:auto auto 12px 12px;background:rgba(7,6,15,.85);border:1px solid #19f0ff;color:#19f0ff;border-radius:999px;padding:4px 10px;font-weight:700;font-size:12px}
.f{padding:8px 12px 10px;border-top:1px solid #2c2452}
.h{margin:0 0 2px;font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.h a{color:#f4f1ff;text-decoration:none}
.s{display:flex;justify-content:space-between;gap:8px;color:#d2cceb;font-size:12px}
.s a{color:#d2cceb;padding:6px 4px;margin:-6px -4px}
a:focus-visible{outline:2px solid #19f0ff;outline-offset:2px}`;

function page({ title, body, canonical }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<meta name="referrer" content="strict-origin-when-cross-origin" />
<meta http-equiv="Content-Security-Policy" content="${EMBED_CSP.replace("; frame-ancestors *", '')}" />
<title>${title}</title>
${canonical ? `<link rel="canonical" href="${canonical}" />` : ''}
<style>${STYLE}</style>
</head>
<body>${body}</body>
</html>`;
}

function messageCard(text) {
  return page({
    title: 'THE MEMES.net',
    body: `<div class="c"><div class="t"><a class="b" href="${SITE_ORIGIN}/" target="_blank" rel="noopener">THE MEMES.net</a></div><div class="m" style="background:#110d22"><p style="color:#d2cceb;padding:16px;text-align:center">${text}</p></div></div>`
  });
}

export function buildEmbedHtml(meme) {
  const isVideo = meme.media_type === 'video';
  const rawImg = isVideo ? meme.poster_url || DEFAULT_OG_IMAGE : meme.image_url;
  const img = escapeHtml(toAbsoluteUrl(rawImg));
  const memeUrl = `${SITE_ORIGIN}${memePath(meme)}`;
  const link = escapeHtml(`${memeUrl}?utm_source=embed&utm_medium=iframe`);
  const title = escapeHtml(meme.title || 'Meme');
  const author = escapeHtml(meme.author_name || 'Anon');
  const isAi = /^seed-/i.test(String(meme.id)) || memeUsesAiPicture(meme);
  const alt = escapeHtml(`${meme.title || 'Meme'}${isAi ? ' (AI-generated image)' : ''}`);
  const make = escapeHtml(`${SITE_ORIGIN}/meme-generator?utm_source=embed&utm_medium=iframe`);
  const home = escapeHtml(`${SITE_ORIGIN}/?utm_source=embed&utm_medium=iframe`);

  const body = `<div class="c">
<div class="t"><a class="b" href="${home}" target="_blank" rel="noopener">THE MEMES.net</a><a class="mk" href="${make}" target="_blank" rel="noopener">Make your own ↗</a></div>
<a class="m" href="${link}" target="_blank" rel="noopener" aria-label="${title}: open on THE MEMES.net"><img src="${img}" alt="${alt}" decoding="async" />${isVideo ? '<span class="p">▶ Play</span>' : ''}</a>
<div class="f"><p class="h"><a href="${link}" target="_blank" rel="noopener">${title}</a></p>
<div class="s"><span>@${author}${isAi ? ' · AI-generated image' : ''}</span><a href="${escapeHtml(`${SITE_ORIGIN}/takedown`)}" target="_blank" rel="noopener">Report</a></div></div>
</div>`;
  return page({ title: `${title} | THE MEMES.net`, body, canonical: escapeHtml(memeUrl) });
}

function send(res, status, html, cacheSeconds) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Security-Policy', EMBED_CSP);
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${Math.min(cacheSeconds, 60)}`);
  res.end(html);
}

export default async function handler(req, res) {
  const rawId = Array.isArray(req.query?.id) ? req.query.id[0] : req.query?.id;
  const result = await resolvePublicMeme(rawId);
  // Removed memes disappear from every embed within the 5-minute cache window.
  if (result.meme) return send(res, 200, buildEmbedHtml(result.meme), 300);
  if (result.state === 'gone') return send(res, 410, messageCard('This meme was removed.'), 300);
  if (result.state === 'error') return send(res, 503, messageCard('Could not load this meme. Try again soon.'), 10);
  return send(res, 404, messageCard('Meme not found.'), 60);
}
