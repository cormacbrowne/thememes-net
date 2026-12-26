// ==========================================
// SEO for the Meme Template Library: page meta + Schema.org JSON-LD.
// Shared by the live app (seoEngine.js) and the static prerenderer (scripts/prerender-seo.mjs)
// so search engines see exactly the same data either way.
// ==========================================
import { buildBreadcrumbLd, routeTrail, withGraph } from './breadcrumbs.js';
import { MEME_TEMPLATES, TEMPLATES_INDEX_PATH, getTemplateBySlug } from '../data/memeTemplates.js';

/** The meme generator is the hub: template pages and /templates link here (T-027). */
export const MEME_GENERATOR_PATH = '/meme-generator';
export const MEME_GENERATOR_LINK_TEXT = 'Open the meme generator';

export const TEMPLATES_INDEX_META = {
  path: TEMPLATES_INDEX_PATH,
  title: `Blank Meme Templates: ${MEME_TEMPLATES.length} to Caption Online | THE MEMES.net`,
  description:
    `Browse ${MEME_TEMPLATES.length} high-quality meme templates: Two Buttons, Expanding Brain, IQ Bell Curve, Trade Offer and more. Caption them online, let AI write the joke, and share.`,
  h1: 'Meme Templates',
  intro:
    'Pick a meme template, type your text (or let the AI Caption Writer suggest a joke), then download or share it in seconds. Every template here is a new AI-generated image of a classic meme format, not the original photo, and you can caption, download and share it. No sign-up needed to make one.'
};

/** Templates the /meme-generator hub links to first (popular formats in search). */
const HUB_TEMPLATE_SLUGS = [
  // Active, legally cleared templates surfaced from /meme-generator for internal linking.
  'two-buttons',
  'expanding-brain',
  'trade-offer',
  'bell-curve',
  'clown-makeup',
  'stonks',
  'epic-handshake',
  'always-has-been',
  'lonely-waiting',
  'side-eye-monkey',
  'absolute-cinema',
  'yes-chad',
  'draw-25',
  'surprised-face'
];
export const MEME_GENERATOR_HUB_TEMPLATES = HUB_TEMPLATE_SLUGS.map((s) => getTemplateBySlug(s)).filter(Boolean);

/**
 * /meme-generator FAQ (T-027). Every answer was checked against the code on 28 Nov 2026:
 * Random Text (forge/ForgeToolPanel.jsx), GIF captions burned into every frame in the browser
 * (forgeEngine.js burnInAnimatedGif, gifuct-js + gifenc), watermark on exports
 * (exportMemeWithWatermark), AI quota 3/month anonymous and 25/month signed in
 * (migration 20261119000001_ai_caption_quota.sql), guest session for posting
 * (serverWrites.js ensureWriteSession), 8 MB GIF posting limit (publishMeme.js).
 */
export const MEME_GENERATOR_FAQ = [
  {
    q: 'How do I make a meme?',
    a: 'Open the meme generator and pick one of our meme templates, or upload or paste (Ctrl+V) your own picture, GIF or short video. Type your text in the caption boxes, tap Random Text for an idea, or describe the joke and let the AI Caption Writer suggest three captions. Then download it, share it, or post it to the feed.'
  },
  {
    q: 'How do I add text to a GIF?',
    a: 'Upload or paste an animated GIF, type your top and bottom text, then press Download. Your captions are added to every frame right in your browser, so the GIF stays animated. To post a GIF to the feed it must be under 8 MB.'
  },
  {
    q: 'Does the meme generator cost anything?',
    a: 'No. Making, downloading and sharing memes costs nothing, and downloads carry a small www.thememes.net watermark. AI captions are included too: 3 a month without an account, or 25 a month when you sign in.'
  },
  {
    q: 'Do I need an account?',
    a: 'No. You can make, download and share memes without an account. If you post to the feed or enter the Daily Caption Battle, the site gives you a guest session automatically. Sign in if you want your own username or more AI captions.'
  }
];

const abs = (origin, p) => `${origin}${p}`;

export function templatePageMeta(t) {
  return { title: t.title, description: t.description, path: t.path, image: t.image };
}

export function buildTemplateJsonLd(t, origin) {
  const url = abs(origin, t.path);
  const img = abs(origin, t.image);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': url,
        url,
        name: `${t.name} Meme Generator & Template`,
        description: t.description,
        primaryImageOfPage: { '@id': `${url}#image` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        isPartOf: { '@type': 'WebSite', name: 'THE MEMES.net', url: origin }
      },
      {
        '@type': 'ImageObject',
        '@id': `${url}#image`,
        contentUrl: img,
        url: img,
        width: t.width,
        height: t.height,
        name: `${t.name} meme template (blank)`,
        caption: t.summary,
        creditText: 'THE MEMES.net',
        creator: { '@type': 'Organization', name: 'THE MEMES.net' },
        copyrightNotice: 'AI-generated image published by THE MEMES.net. Free to use for making memes.',
        acquireLicensePage: url
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: abs(origin, '/') },
          { '@type': 'ListItem', position: 2, name: 'Meme Templates', item: abs(origin, TEMPLATES_INDEX_PATH) },
          { '@type': 'ListItem', position: 3, name: t.name, item: url }
        ]
      },
      {
        '@type': 'FAQPage',
        mainEntity: t.faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      }
    ]
  };
}

export function buildTemplatesIndexJsonLd(origin) {
  const url = abs(origin, TEMPLATES_INDEX_PATH);
  return withGraph({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    url,
    name: TEMPLATES_INDEX_META.h1,
    description: TEMPLATES_INDEX_META.description,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: MEME_TEMPLATES.length,
      itemListElement: MEME_TEMPLATES.map((t, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: abs(origin, t.path),
        name: `${t.name} Meme Template`,
        image: abs(origin, t.thumb)
      }))
    }
  }, buildBreadcrumbLd(routeTrail({ path: TEMPLATES_INDEX_PATH })));
}
