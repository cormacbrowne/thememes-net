// Schema.org BreadcrumbList for every public page (T-038).
// Used by the prerender, the live /m, /u and /battle functions and seoEngine.js, so they agree.
// Pure JS: no browser or Node APIs, and no data-catalogue imports (keeps the functions small).

const ORIGIN = 'https://www.thememes.net';

/** Short crumb names where the page's <h1> is too long to be one. */
const CRUMB_NAMES = {
  '/meme-generator': 'Meme Generator',
  '/gif-meme-maker': 'GIF Meme Maker',
  '/meme-soundboard': 'Meme Soundboard',
  '/browse': 'Browse Memes',
  '/reels': 'Meme Reels',
  '/games': 'Games',
  '/prank-screens': 'Prank Screens',
  '/templates': 'Meme Templates',
  '/memes/dank': 'Dank Memes',
  '/memes/programming': 'Programming Memes',
  '/memes/gaming': 'Gaming Memes',
  '/memes/relatable': 'Relatable Memes',
  '/memes/wholesome': 'Wholesome Memes',
  '/memes/christmas': 'Christmas Memes',
  '/hall-of-fame': 'Caption Battle Hall of Fame'
};

const CATEGORY_PATHS = {
  dank: '/memes/dank',
  tech: '/memes/programming',
  programming: '/memes/programming',
  gaming: '/memes/gaming',
  relatable: '/memes/relatable',
  wholesome: '/memes/wholesome'
};

const crumb = (path) => ({ name: CRUMB_NAMES[path], path });

/** trail: [{ name, path }] below Home. Returns null for an empty trail (the home page). */
export function buildBreadcrumbLd(trail = []) {
  if (!trail.length) return null;
  const items = [{ name: 'Home', path: '/' }, ...trail];
  const pageUrl = `${ORIGIN}${items[items.length - 1].path}`;
  return {
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
    itemListElement: items.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: String(c.name).slice(0, 110),
      item: `${ORIGIN}${c.path}`
    }))
  };
}

/** Crumbs for a route in SEO_ROUTES. */
export function routeTrail(route = {}) {
  const path = route.path || '/';
  if (path === '/') return [];
  const name = CRUMB_NAMES[path] || String(route.h1 || route.title || '').split(/ — | \| /)[0].trim();
  const self = { name, path };
  if (path.startsWith('/games/')) return [crumb('/games'), self];
  if (path.startsWith('/fake-')) return [crumb('/prank-screens'), self];
  return [self];
}

export function memeTrail(meme = {}, path) {
  const key = String(meme.category || '').toLowerCase();
  const parent = Object.hasOwn(CATEGORY_PATHS, key) ? CATEGORY_PATHS[key] : null;
  return [...(parent ? [crumb(parent)] : []), { name: meme.title || 'Meme', path }];
}

export function creatorTrail(handle, path) {
  return [{ name: `@${handle}`, path }];
}

export function battleTrail(name, path) {
  return [crumb('/hall-of-fame'), { name: name || 'Daily Caption Battle', path }];
}

/** Join page JSON-LD with extra nodes (breadcrumb, FAQ) into one @graph; empty extras are dropped. */
export function withGraph(pageLd, ...extras) {
  const nodes = extras.filter(Boolean);
  if (!nodes.length) return pageLd;
  const { '@context': context, ...page } = pageLd;
  return {
    '@context': context || 'https://schema.org',
    '@graph': [...(page['@graph'] || [page]), ...nodes]
  };
}

export function buildFaqLd(faq = []) {
  if (!faq.length) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a }
    }))
  };
}
