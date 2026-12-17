// T-050: "Embed this meme". One place builds the embed URL and the copy-paste <iframe> snippet,
// so the share sheet (browser) and /oembed (server) always hand out the same code.
// Kept free of imports so the share sheet does not pull the SEO data into the app bundle.
// EMBED_ORIGIN must equal SITE_ORIGIN in src/data/seoRoutes.js (tests/unit/memeEmbed.unit.mjs checks).

export const EMBED_ORIGIN = 'https://www.thememes.net';
export const EMBED_WIDTH = 480;
export const EMBED_HEIGHT = 560;

const MEME_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

function escapeAttr(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

/** Template pages (tpl-*) are blank backgrounds, not memes: they get no embed. */
export function canEmbedMeme(meme) {
  const id = String(meme?.id ?? '');
  return MEME_ID_RE.test(id) && !/^tpl-/i.test(id);
}

export function memeEmbedUrl(id) {
  return `${EMBED_ORIGIN}/embed/meme/${encodeURIComponent(String(id))}`;
}

export function memeEmbedSnippet(meme, { width = EMBED_WIDTH, height = EMBED_HEIGHT } = {}) {
  const title = escapeAttr(`${meme?.title || 'Meme'} on THE MEMES.net`);
  return `<iframe src="${memeEmbedUrl(meme.id)}" width="${width}" height="${height}" style="border:0;max-width:100%;" loading="lazy" title="${title}"></iframe>`;
}

/** Meme id from a pasted meme page link (thememes.net/m/<id>/<slug>), else null. */
export function memeIdFromUrl(rawUrl) {
  let url;
  try {
    url = new URL(String(rawUrl || ''));
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (!/^(?:www\.)?thememes\.net$/i.test(url.hostname)) return null;
  const match = url.pathname.match(/^\/m\/([^/]+)(?:\/[^/]*)?\/?$/);
  if (!match) return null;
  let id;
  try {
    id = decodeURIComponent(match[1]);
  } catch {
    return null;
  }
  return canEmbedMeme({ id }) ? id : null;
}
