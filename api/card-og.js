// T-056: /c/<code> (a Meme Xmas Card). Serves the app shell with a share preview for the card
// (WhatsApp, iMessage, X) and keeps every card page out of search results.
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { SITE_ORIGIN } from '../src/data/seoRoutes.js';
import { CARD_PICTURES, decodeCard } from '../src/data/xmasCards.js';
import { sendNotFound } from './_seoShell.js';

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function setMeta(html, pattern, tag) {
  return pattern.test(html) ? html.replace(pattern, () => tag) : html;
}

async function loadShell() {
  for (const p of [path.join(process.cwd(), 'dist', 'index.html'), path.join(process.cwd(), 'index.html')]) {
    try {
      const html = await fs.readFile(p, 'utf8');
      if (html.includes('id="root"')) return html;
    } catch {
      // try next
    }
  }
  return '<!doctype html><html lang="en"><head><meta charset="UTF-8" /><title>THE MEMES.net</title></head><body><div id="root"></div></body></html>';
}

export default async function handler(req, res) {
  const code = String(req.query?.code || '');
  const card = decodeCard(code);
  const shell = await loadShell();
  if (!card) return sendNotFound(res, shell);

  const pic = CARD_PICTURES[card.p];
  const isNy = card.theme === 'newyear';
  const title = `${isNy ? '🪩 A Happy New Year 2027' : '🎄 A Christmas'} meme card${card.to ? ` for ${card.to}` : ''}${card.from ? ` from ${card.from}` : ''}`;
  const desc = `${pic.aiGenerated ? 'AI-generated picture' : 'Original neon art'}. Tap to open your card. It comes with free play-money MemeDollarz for the arcade on THE MEMES.net.`;
  const url = `${SITE_ORIGIN}/c/${code}`;
  const img = pic.svgScene ? `${SITE_ORIGIN}/og-card.png` : `${SITE_ORIGIN}${pic.src}`;
  const t = escapeHtml(title);
  const d = escapeHtml(desc);
  const u = escapeHtml(url);
  const i = escapeHtml(img);

  let html = shell;
  html = setMeta(html, /<title>[\s\S]*?<\/title>/i, `<title>${t} | THE MEMES.net</title>`);
  html = setMeta(html, /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, '<meta name="robots" content="noindex" />');
  html = setMeta(html, /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${d}" />`);
  html = html.replace(/\s*<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, '');
  html = html.replace(/\s*<script[^>]*id="tm-dynamic-jsonld"[^>]*>[\s\S]*?<\/script>/i, '');
  html = setMeta(html, /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${t}" />`);
  html = setMeta(html, /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${d}" />`);
  html = setMeta(html, /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${u}" />`);
  html = setMeta(html, /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${i}" />`);
  html = setMeta(html, /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${t}" />`);
  html = setMeta(html, /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${d}" />`);
  html = setMeta(html, /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${i}" />`);

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Cache-Control', 'public, s-maxage=3600');
  res.end(html);
}
