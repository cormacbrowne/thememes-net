// T-048: pictures on the /memes/christmas page and in its sitemap entry.
// Each one appears only once its advent Caption Battle has run, so upcoming battles aren't spoiled.
// All are original AI images from batch B005 (assets/image-log.md), cleared by legal 29 Nov 2026.

// Page text, shared by the prerender (via the SEO route copy file) and ChristmasMemesPage.jsx.
export const CHRISTMAS_INTRO = [
  'Christmas memes on THE MEMES.net are original, made for the season, and a little bit unhinged. Think a tabby cat riding a toppling tree, a hamster who has opened every advent door at once, a golden retriever lost in a ball of fairy lights, a dog in a jumper so loud it has its own weather, and a squirrel defeated by one last mince pie. Every picture is a new AI-generated image, labelled as one, so you can caption and share it without worrying about whose photo it is.',
  'All through December the Daily Caption Battle runs as an advent calendar: a new festive picture every day at midnight UTC, one caption each, and the community votes for the funniest. The winner takes the crown and a place in the Hall of Fame. This year’s advent pictures so far appear below, and today’s battle sits at the top of the feed.',
  'Want your own Christmas meme? Open the meme generator, pick a classic format like Two Buttons (one more mince pie or stop now), Trade Offer (I receive: the good chocolates; you receive: the coffee creams) or Always Has Been (wait, it’s all leftovers?), and add your text. Download it, post it to the feed, or send it to the family group chat. Works on phones, tablets and desktop, with no account needed to make one.'
];

export const CHRISTMAS_FAQ = [
  { q: 'Where can I find funny Christmas memes?', a: 'Right here. Every December the Daily Caption Battle runs as an advent calendar with a new festive picture each day, and the community votes for the best caption.' },
  { q: 'How do I make a Christmas meme?', a: 'Open the meme generator, pick a template or upload your own festive photo, add your text, then download, share or post it. No account is needed to make one.' },
  { q: 'Are the Christmas pictures real photos?', a: 'No. They are original AI-generated images made for THE MEMES.net and labelled as AI-generated, so they show no real people.' }
];

export const CHRISTMAS_GALLERY = [
  { width: 1080, height: 960, from: '2026-11-30', src: '/seed/battle-advent-house-lights.webp', alt: 'A house buried in blazing Christmas lights with a light-up deer on the roof and a ginger cat squinting in the glare', caption: 'When the neighbours go all in on the lights' },
  { width: 1080, height: 960, from: '2026-12-01', src: '/seed/battle-advent-advent-hamster.webp', alt: 'A hamster with stuffed cheeks in front of an advent calendar with every door ripped open', caption: 'Day one of advent. All 24 doors.' },
  { width: 1080, height: 960, from: '2026-12-02', src: '/seed/battle-advent-tree-cat.webp', alt: 'A tabby cat clinging to the top of a toppling Christmas tree as baubles fly off', caption: 'The tree was up for eleven minutes' },
  { width: 1080, height: 960, from: '2026-12-03', src: '/seed/battle-advent-light-dog.webp', alt: 'A golden retriever wrapped in a tangled ball of glowing fairy lights', caption: 'Untangling the lights, year 7' },
  { width: 1080, height: 960, from: '2026-12-04', src: '/seed/battle-advent-sock-owl.webp', alt: 'An owl in a paper crown forcing a polite smile while holding up a single grey sock', caption: 'Opening a present in front of the whole family' },
  { width: 1080, height: 960, from: '2026-12-05', src: '/seed/battle-advent-jumper-dogs.webp', alt: 'A bulldog in a huge tinsel Christmas jumper beside an embarrassed whippet in a plain grey jumper', caption: 'Christmas jumper day energy' },
  { width: 1080, height: 960, from: '2026-12-06', src: '/seed/battle-advent-mince-squirrel.webp', alt: 'A very round squirrel lying on a table among empty mince-pie cases, one pie out of reach', caption: 'Me by the 6th of December' },
  { width: 1080, height: 960, from: '2026-12-07', src: '/seed/battle-advent-tape-octopus.webp', alt: 'A sweating octopus wrapped in sticky tape next to a half-wrapped present', caption: 'Wrapping presents the night before' },
  { width: 1080, height: 960, from: '2026-12-08', src: '/seed/battle-advent-beach-snowman.webp', alt: 'A snowman in sunglasses melting on a neon beach deckchair, giving a thumbs-up', caption: 'Christmas in the southern hemisphere' },
  { width: 1080, height: 960, from: '2026-12-09', src: '/seed/battle-advent-turkey-disguise.webp', alt: 'A nervous turkey in a fake moustache and glasses hiding among four hens in the snow', caption: 'Keeping a low profile this week' },
  { width: 1080, height: 960, from: '2026-12-10', src: '/seed/battle-advent-badger-dash.webp', alt: 'A badger sprinting with a trolley of presents towards a closing shop shutter', caption: 'Last-minute shopping' },
  { width: 1080, height: 960, from: '2026-12-11', src: '/seed/battle-advent-antler-pug.webp', alt: 'An ashamed pug in reindeer antlers next to a grinning husky', caption: 'When your owner buys the antlers' },
  { width: 1080, height: 960, from: '2026-12-12', src: '/seed/battle-advent-gingerbread-heist.webp', alt: 'A bitten gingerbread biscuit gasping beside crumbs of a gingerbread house', caption: 'Gingerbread true crime' }
];

/** Gallery pictures whose battle day is on or before isoDate ('YYYY-MM-DD'). */
export function christmasGalleryUpTo(isoDate) {
  return CHRISTMAS_GALLERY.filter((g) => g.from <= isoDate);
}
