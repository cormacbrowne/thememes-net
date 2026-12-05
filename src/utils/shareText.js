// Share text and canonical URLs that phones turn into links.
// iMessage, WhatsApp, SMS and others auto-link anything that looks like a domain.
// "THE MEMES.net" is read as "MEMES.net" (wrong site), and bare "thememes.net"
// can fail to auto-link or lose the canonical www host. Always run share/invite
// copy through these helpers before handing it to navigator.share or the clipboard.

export const SITE_URL = 'https://www.thememes.net';

const BRAND_WITH_SPACE = /\bTHE\s+MEMES\.net\b/gi;
const NON_WWW_ORIGIN = /https?:\/\/thememes\.net\b/gi;
const BARE_DOMAIN = /(?<![/@\w.-])(?:www\.)?thememes\.net\b/gi;
// A homepage-only link (no path/query), e.g. "on https://www.thememes.net".
const HOMEPAGE_ONLY = /https:\/\/www\.thememes\.net\/?(?![\w/?#-]|\.\w)/gi;
// Plain brand name that phones do not auto-link.
export const BRAND_PLAIN = 'THE MEMES';

/**
 * Builds a canonical https://www.thememes.net URL from a path or existing site URL.
 */
export function canonicalShareUrl(pathOrUrl = '/') {
  const raw = String(pathOrUrl || '/').trim();
  if (!raw) return SITE_URL;
  if (/^https?:\/\//i.test(raw)) {
    return raw.replace(/^https?:\/\/(?:www\.)?thememes\.net\b/i, SITE_URL);
  }
  const cleanPath = raw.startsWith('/') ? raw : `/${raw}`;
  return `${SITE_URL}${cleanPath}`;
}

/**
 * Rewrites spaced brand names, non-www origins, and bare domain mentions
 * to the canonical https://www.thememes.net URL. Idempotent on canonical URLs.
 */
export function linkSafeShareText(text) {
  if (typeof text !== 'string' || !text) return text;
  return text
    .replace(BRAND_WITH_SPACE, SITE_URL)
    .replace(NON_WWW_ORIGIN, SITE_URL)
    .replace(BARE_DOMAIN, SITE_URL);
}

/**
 * Sanitizes share text and ensures the full canonical https://www.thememes.net/... URL
 * is present in the message body so SMS / iMessage / WhatsApp always auto-link it.
 * When the target is a deep link, brand/homepage mentions become plain "THE MEMES"
 * so the message carries exactly one link (the one that goes straight to the content).
 */
export function ensureShareUrlInText(text, url = SITE_URL) {
  const targetUrl = canonicalShareUrl(url);
  let safe = linkSafeShareText(typeof text === 'string' ? text.trim() : '');
  const isHomepage = targetUrl.replace(/\/$/, '') === SITE_URL;
  if (safe && !isHomepage) {
    safe = safe.replace(HOMEPAGE_ONLY, BRAND_PLAIN).replace(/[ \t]{2,}/g, ' ').trim();
  }
  if (!safe) return targetUrl;
  if (safe.includes(targetUrl)) return safe;
  if (isHomepage && safe.includes(SITE_URL)) return safe;
  return `${safe} ${targetUrl}`;
}

/**
 * Builds the payload for navigator.share when a `url` is passed.
 * iOS (iMessage, WhatsApp, Notes) turns the `url` field AND any URL inside
 * `text` into separate link previews, so the same card image shows twice.
 * Here the link travels only in `url`: the text and title carry no links
 * (brand/domain mentions become plain "THE MEMES"). Android appends `url`
 * to `text`, so the message still has exactly one link everywhere.
 * Use ensureShareUrlInText only for clipboard copies or text-only shares.
 */
export function nativeSharePayload({ title = '', text = '', url = SITE_URL } = {}) {
  const targetUrl = canonicalShareUrl(url);
  const unlink = (value) => {
    if (typeof value !== 'string' || !value) return '';
    return linkSafeShareText(value)
      .replace(/https?:\/\/www\.thememes\.net\S*?(?=[.,!?;:)]*(?:\s|$))/gi, (m) =>
        canonicalShareUrl(m) === targetUrl ? '' : BRAND_PLAIN
      )
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\s+([!?.,:;])/g, '$1')
      .trim();
  };
  const payload = { url: targetUrl };
  const safeTitle = unlink(title);
  const safeText = unlink(text);
  if (safeTitle) payload.title = safeTitle;
  if (safeText) payload.text = safeText;
  return payload;
}
