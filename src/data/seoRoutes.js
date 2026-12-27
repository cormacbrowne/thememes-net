// ==========================================
// PHASE 28.8 & 28.9: CRAWLABLE PATH ROUTES & SEO METADATA REGISTRY
// Shared between the React SPA (App.jsx, seoEngine.js, SeoDiscoveryFooter.jsx)
// and the post-build static HTML prerenderer (scripts/prerender-seo.mjs).
// ==========================================

import { MEME_TEMPLATES, getTemplateByPath, getTemplateBySlug, TEMPLATES_INDEX_PATH } from './memeTemplates.js';
import { VISIBLE_ARCADE_GAMES, isCasinoGame } from './arcadeGamesCatalog.js';
import { FEATURE_CASINO_GAMES } from '../config/featureFlags.js';

/** Real number of games in the arcade, so every page says the same thing. */
// Games the arcade actually shows (casino games only while FEATURE_CASINO_GAMES is on).
export const ARCADE_GAME_COUNT = VISIBLE_ARCADE_GAMES.length;

/** Plan 1.6: with the casino switched off, casino URLs and view modes open the lobby. */
export function casinoSafeViewMode(viewMode, casinoOn = FEATURE_CASINO_GAMES) {
  return !casinoOn && isCasinoGame(viewMode) ? 'lobby' : viewMode;
}

export const SITE_ORIGIN = 'https://www.thememes.net';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-card.png`;

/** Template library page path for a template (or the library index). */
export function getTemplateRoutePath(tplOrSlug) {
  const slug = typeof tplOrSlug === 'string' ? tplOrSlug : tplOrSlug?.slug;
  const t = slug ? getTemplateBySlug(slug) : null;
  return t ? t.path : TEMPLATES_INDEX_PATH;
}

export const TEMPLATE_PATHS = MEME_TEMPLATES.map((t) => t.path);

export const MODE_ALIASES = {
  dozer: 'pusher',
  coindozer: 'pusher',
  coinpusher: 'pusher',
  bingo: 'bingo',
  'neon-bingo': 'bingo',
  invaders: 'invaders',
  'meme-invaders': 'invaders',
  serpent: 'serpent',
  'neon-serpent': 'serpent',
  snake: 'serpent',
  blaster: 'blaster',
  'brick-blaster': 'blaster',
  breakout: 'blaster',
  sunset: 'sunset',
  'sunset-sprint': 'sunset',
  outrun: 'sunset',
  void: 'void',
  'vector-void': 'void',
  asteroids: 'void',
  forehead: 'forehead',
  'forehead-flash': 'forehead',
  dyno: 'dyno',
  'dyno-duel': 'dyno',
  riders: 'riders',
  'grid-riders': 'riders',
  tron: 'riders',
  ghostlap: 'ghostlap',
  'ghost-lap': 'ghostlap',
  defense: 'defense',
  'meme-defense': 'defense',
  crossing: 'crossing',
  'meme-crossing': 'crossing',
  wreckers: 'wreckers',
  'neon-wreckers': 'wreckers',
  snowball: 'snowball',
  'snowball-knockdown': 'snowball',
  stackdrop: 'stackdrop',
  'neon-stack-drop': 'stackdrop'
};

export const CATEGORY_SLUG_TO_ID = {
  dank: 'dank',
  programming: 'tech',
  tech: 'tech',
  gaming: 'gaming',
  relatable: 'relatable',
  wholesome: 'wholesome'
};

export const CATEGORY_ID_TO_SLUG = {
  dank: 'dank',
  tech: 'programming',
  gaming: 'gaming',
  relatable: 'relatable',
  wholesome: 'wholesome'
};

export const GAME_VIEW_MODE_TO_PATH = {
  lobby: '/games',
  invaders: '/games/meme-invaders',
  serpent: '/games/neon-serpent',
  blaster: '/games/brick-blaster',
  sunset: '/games/sunset-sprint',
  void: '/games/vector-void',
  forehead: '/games/forehead-flash',
  dyno: '/games/dyno-duel',
  riders: '/games/grid-riders',
  ghostlap: '/games/ghost-lap',
  defense: '/games/meme-defense',
  crossing: '/games/meme-crossing',
  wreckers: '/games/neon-wreckers',
  snowball: '/games/snowball-knockdown',
  stackdrop: '/games/neon-stack-drop',
  bingo: '/games/neon-bingo',
  pusher: '/games/coin-pusher',
  pinball: '/games/pinball',
  slots: '/games/slots',
  blackjack: '/games/blackjack',
  poker: '/games/poker',
  thousand: '/games/1000-card-game',
  roulette: '/games/roulette',
  crush: '/games/meme-crush',
  stocks: '/games/meme-stock-market',
  derby: '/games/horse-racing',
  guess: '/games/guess-the-meme',
  eightball: '/games/magic-8-ball',
  hilow: '/games/higher-or-lower',
  swipe: '/games/speed-swipe',
  battle: '/games/meme-battle-arena'
};

/** Game views whose own screen draws no <h1> (the rest get theirs from GameShell or ArcadeLobby). */
const GAMES_WITHOUT_OWN_H1 = new Set(['pusher', 'pinball', 'slots', 'blackjack', 'crush', 'stocks']);

/**
 * Screen-reader <h1> a game page still needs, or '' when the page already shows one.
 * The 18+ gate and multiplayer rooms replace the game screen: the gate has no <h1>, rooms do.
 */
export function getGameFallbackH1(viewMode, { gated = false, inRoom = false } = {}) {
  if (!gated && (inRoom || !GAMES_WITHOUT_OWN_H1.has(viewMode))) return '';
  const path = GAME_VIEW_MODE_TO_PATH[viewMode];
  return SEO_ROUTES.find((r) => r.path === path)?.h1 || '';
}

export const PRANK_DISGUISE_TO_PATH = {
  update: '/fake-windows-update-screen',
  bsod: '/fake-blue-screen-prank',
  excel: '/fake-excel-boss-screen',
  zoom: '/fake-teams-zoom-call-screen',
  terminal: '/fake-hacker-terminal-screen',
  ai: '/fake-ai-workspace-boss-screen',
  crackphone: '/fake-cracked-iphone-screen',
  crackpad: '/fake-cracked-ipad-screen',
  secretsanta: '/fake-secret-santa-prank'
};

const ALL_SEO_ROUTES = [
  {
    path: '/',
    title: 'Meme Maker & Funny Memes, 80s Arcade Style | THE MEMES.net',
    description:
      'Scroll funny memes, vote in the Daily Caption Battle and make your own in seconds, with AI to help write the joke. No account, no app.',
    h1: 'Meme & GIF Maker + Funny Community Memes',
    kicker: 'THE MEMES.net // Instant Memes, GIFs & Classic Captions',
    changefreq: 'hourly',
    priority: '1.0',
    viewMode: 'feed',
    category: 'all',
  },
  {
    path: '/meme-generator',
    title: 'Free Online Meme Generator — Images, GIFs & AI | THE MEMES.net',
    description:
      'Make memes online for free in seconds. Pick from 29 blank templates or upload your own photo or GIF, let AI suggest punchlines, and download or share — no sign-up needed.',
    h1: 'Meme Generator & GIF Maker',
    kicker: 'THE MEMES.net // Simple Image & GIF Meme Maker',
    changefreq: 'daily',
    priority: '0.95',
    viewMode: 'feed',
    category: 'all',
    openStudio: true,
    schemaType: 'SoftwareApplication',
  },
  {
    // D-012 (29 Nov 2026): own page again; 5 of the top 16 GSC queries are GIF variants.
    path: '/gif-meme-maker',
    title: 'Free GIF Meme Maker — Add Text to Any GIF Online | THE MEMES.net',
    description:
      'Add classic top and bottom meme text to any animated GIF online for free. Every frame stays animated, works on iPhone, Android & desktop — no app or sign-up.',
    h1: 'GIF Meme Maker: Add Text to Any GIF',
    kicker: 'THE MEMES.net // Animated GIF Caption Maker',
    changefreq: 'weekly',
    priority: '0.9',
    viewMode: 'feed',
    category: 'all',
    openStudio: true,
    studioPreset: 'gif',
    schemaType: 'SoftwareApplication',
  },
  {
    path: '/meme-soundboard',
    title: 'Meme Soundboard: Vine Boom, Airhorn & More | THE MEMES.net',
    description:
      'Tap 16 meme sound effects: Vine Boom, airhorn, clown honk, sad trombone, metal pipe and more. Instant, no download, works on your phone.',
    h1: 'Vine Boom Soundboard & 16-Pad Comedy SFX Player',
    kicker: 'Web Audio Synthesizer // Works Offline & On iOS',
    changefreq: 'daily',
    priority: '0.95',
    viewMode: 'feed',
    category: 'all',
    openSoundboard: true,
  },
  {
    path: '/browse',
    title: 'Browse Funny Memes: Hot, New & Top | THE MEMES.net',
    description:
      'Every community meme in one place. Sort by hot, new or top, search, or pick a topic like dank, programming, gaming or wholesome.',
    h1: 'Browse Funny Community Memes',
    kicker: 'THE MEMES.net // Hot, New & Top Memes',
    changefreq: 'daily',
    priority: '0.8',
    viewMode: 'browse',
    category: 'all',
    schemaType: 'CollectionPage',
    ogImage: 'https://www.thememes.net/og-card.png',
  },
  {
    path: '/reels',
    title: 'Meme Reels — Fullscreen Funny Memes | THE MEMES.net',
    description:
      'Swipe through funny memes one fullscreen at a time. Double-tap to upvote, share the best with friends, or make your own. No app needed.',
    h1: 'Meme Reels — Swipe Funny Memes Fullscreen',
    kicker: 'THE MEMES.net // Fullscreen Vertical Memes',
    changefreq: 'daily',
    priority: '0.8',
    viewMode: 'reels',
    category: 'all',
    schemaType: 'CollectionPage',
    ogImage: 'https://www.thememes.net/og-card.png',
  },
  {
    path: '/games',
    title: `${ARCADE_GAME_COUNT} Retro Arcade Games to Play Online | THE MEMES.net`,
    description:
      `Play ${ARCADE_GAME_COUNT} retro arcade games in your browser: pinball, snake, space shooters, card games and daily meme puzzles. No download, works on your phone.`,
    h1: `Cyber-Arcade Lobby — Play ${ARCADE_GAME_COUNT} Retro & Meme Games`,
    kicker: 'THE MEMES.net // Skill Cabinets, Daily Meme Games & Market Sim',
    changefreq: 'daily',
    priority: '0.95',
    viewMode: 'lobby',
    category: 'all',
  },
  {
    path: '/games/coin-pusher',
    title: 'Coin Pusher Game Online — 3D Neon Dozer | THE MEMES.net',
    description:
      'Drop coins, time the pusher and watch the ledge spill in this 3D neon coin pusher. Hit the Skill Gate, trigger Bulldozer Fever. Play money only, no real cash.',
    h1: "Neon Coin Dozer '86 — Play Coin Pusher Online",
    kicker: '60fps HTML5 Arcade // Practice & MemeDollarz Modes',
    changefreq: 'daily',
    priority: '0.95',
    viewMode: 'pusher',
    category: 'all',
  },
  {
    path: '/games/snowball-knockdown',
    title: 'Snowball Knockdown 3D — Physics Throwing Game | THE MEMES.net',
    description:
      'Throw snowballs in 3D perspective to topple neon-ice structures in as few shots as possible. 12+ hand-crafted stages, Cryo Core chain blasts, crosswinds and a Daily 3-Stage Challenge.',
    h1: 'Snowball Knockdown 3D — Physics Structure Throwing Game',
    kicker: '60fps 3D Physics Arcade // Touch, Mouse & Keyboard',
    changefreq: 'daily',
    priority: '0.92',
    viewMode: 'snowball',
    category: 'all',
  },
  {
    path: '/games/neon-stack-drop',
    title: 'Neon Stack Drop — 3D Tower Stacking Game | THE MEMES.net',
    description:
      'Tap to drop gliding 3D neon slabs, slice off overhangs and chain Perfect drops to expand your tower back up. Endless mode and a Daily Seed challenge in your browser.',
    h1: 'Neon Stack Drop — 3D Isometric Tower Stacking Game',
    kicker: '60fps 3D Timing Arcade // 1-Tap Touch & Keyboard',
    changefreq: 'daily',
    priority: '0.92',
    viewMode: 'stackdrop',
    category: 'all',
  },
  {
    path: '/games/meme-invaders',
    title: "Meme Invaders '86 — 80s Retro Arcade Shooter | THE MEMES.net",
    description:
      "Play Meme Invaders '86 online! Blast descending emoji waves, defend crumbling shields, shoot bonus saucers, and fight every 5th wave's Top Meme Boss at 60fps.",
    h1: "Meme Invaders '86 — Retro Meme Space Shooter",
    kicker: '60fps Skill Cabinet // Touch, Keyboard & Gamepad',
    ogImage: 'https://www.thememes.net/og/games.png',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'invaders',
    category: 'all',
  },
  {
    path: '/games/neon-serpent',
    title: 'Neon Serpent — Synthwave Snake Game Online | THE MEMES.net',
    description:
      'Play Neon Serpent online! Swipe through a 60fps neon grid eating reaction emojis: Fire speeds up & doubles points, Moai triggers slow-mo, and Skull shrinks your tail.',
    h1: 'Neon Serpent — Synthwave Reaction Snake Game',
    kicker: '60fps Skill Cabinet // Swipe, Keyboard & Gamepad',
    ogImage: 'https://www.thememes.net/og/games.png',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'serpent',
    category: 'all',
  },
  {
    path: '/games/brick-blaster',
    title: 'Brick Blaster — Retro Brick Breaker Online | THE MEMES.net',
    description:
      'Play Brick Blaster online! Smash word-art and pixel-face brick levels with Multi-Ball, Twin Laser, and Wide Paddle power-ups. Drag anywhere to steer at 60fps.',
    h1: 'Brick Blaster — Retro Pixel-Face Brick Breaker',
    kicker: '60fps Skill Cabinet // Drag, Keyboard & Gamepad',
    ogImage: 'https://www.thememes.net/og/games.png',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'blaster',
    category: 'all',
  },
  {
    path: '/games/sunset-sprint',
    title: 'Sunset Sprint — Synthwave Highway Racer | THE MEMES.net',
    description:
      'Play Sunset Sprint online! Race 80s garage cars down a pseudo-3D synthwave highway, dodge traffic, beat checkpoint timers & grab cassettes that switch THE MEMES FM.',
    h1: 'Sunset Sprint — Retro Synthwave Highway Racer',
    kicker: 'Pseudo-3D 80s Racer // Drag Steer, Keyboard & Gamepad',
    ogImage: 'https://www.thememes.net/og/games.png',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'sunset',
    category: 'all',
  },
  {
    path: '/games/vector-void',
    title: 'Vector Void — Twin-Stick Space Shooter | THE MEMES.net',
    description:
      'Play Vector Void online! Blast splitting phosphor vector rocks across a wrap-around cyber-space grid with touch twin-sticks, WASD + Arrows, or gamepad.',
    h1: 'Vector Void — Twin-Stick Vector Space Shooter',
    kicker: '60fps Phosphor Shooter // Twin-Stick Touch, Keyboard & Gamepad',
    ogImage: 'https://www.thememes.net/og/games.png',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'void',
    category: 'all',
  },
  {
    path: '/games/forehead-flash',
    title: 'Forehead Flash — Phone Party Guessing Game | THE MEMES.net',
    description:
      'Hold the phone to your forehead, friends shout clues, tilt down when you guess it and up to pass. Five original decks, 60-second rounds, no app needed.',
    h1: 'Forehead Flash — Phone-On-Forehead Party Guessing Game',
    kicker: 'Party Game // Tilt or Tap, 60-Second Rounds',
    ogImage: 'https://www.thememes.net/og/games.png',
    changefreq: 'weekly',
    priority: '0.8',
    viewMode: 'forehead',
    category: 'all',
  },
  {
    path: '/games/dyno-duel',
    title: 'Neon Dyno Duel — Car Stat Card Battle | THE MEMES.net',
    description:
      'Pick your best stat and beat the CPU Rival in a neon car card duel. Twelve made-up retro rides, each balanced to 100 points, plus a garage to build your own.',
    h1: 'Neon Dyno Duel — Retro Car Stat Card Battle',
    kicker: 'Card Game // Solo vs CPU, 100-Point Cars',
    ogImage: 'https://www.thememes.net/og/games.png',
    changefreq: 'weekly',
    priority: '0.8',
    viewMode: 'dyno',
    category: 'all',
  },
  {
    path: '/games/grid-riders',
    title: 'Grid Riders — Light-Trail Arena Duel (1P & 2P) | THE MEMES.net',
    description:
      'Play Grid Riders online! Battle smart arena AI or challenge a friend in 2-player local light-trail duels on one keyboard or split phone touch controls.',
    h1: 'Grid Riders — 1P & 2P Light-Trail Arena Duel',
    kicker: '60fps Neon Grid // 1P AI Challenge & 2P Same-Device Duel',
    ogImage: 'https://www.thememes.net/og/games.png',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'riders',
    category: 'all',
  },
  {
    path: '/games/ghost-lap',
    title: "Ghost Lap: Neon Racing vs Your Own Ghosts | THE MEMES.net",
    description:
      "Race a neon hover-racer round a glowing loop. Every lap you drive comes back as a ghost car, so dodge your past selves. Play on phone or desktop, with a Daily Run.",
    h1: "Ghost Lap — Dodge Every Lap You Already Drove",
    kicker: "One-Thumb Racer // Your Past Laps Are the Traffic",
    ogImage: 'https://www.thememes.net/og/games.png',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'ghostlap',
    category: 'all',
  },
  {
    path: '/games/meme-defense',
    title: "Meme Defense: Pop the Cringe, Save the Feed | THE MEMES.net",
    description:
      "Tap the sky to fire neon bursts, set off chain reactions and protect six meme servers from falling cringe. Browser arcade game with a Daily Run and leaderboard.",
    h1: "Meme Defense — Pop the Cringe, Save the Feed",
    kicker: "Tap to Burst // Chain Reactions, Daily Run & Endless",
    ogImage: 'https://www.thememes.net/og/games.png',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'defense',
    category: 'all',
  },
  {
    path: '/games/meme-crossing',
    title: "Meme Crossing: Neon Road Crossing Game | THE MEMES.net",
    description:
      "Hop a neon robot across glowing traffic and a synthwave river. Road crossing game in your browser, no download. Daily Run, endless mode and a leaderboard.",
    h1: "Meme Crossing — Neon Road Crossing Arcade Game",
    kicker: "Tap to Hop // Daily Run, Endless & Share Line",
    ogImage: 'https://www.thememes.net/og/games.png',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'crossing',
    category: 'all',
  },
  {
    path: '/games/neon-wreckers',
    title: "Neon Wreckers '86 — 3D Car Combat (1P & 2P) | THE MEMES.net",
    description:
      "Play Neon Wreckers '86 online! Drive a neon battle car round a retro 3D arena, blast your rival and lob bouncing grenades. 1P vs CPU or 2-player split-screen.",
    h1: "Neon Wreckers '86 — 3D Arena Car Combat",
    kicker: 'Retro 3D Arena // 1P vs CPU & 2P Split-Screen',
    ogImage: 'https://www.thememes.net/og/games.png',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'wreckers',
    category: 'all',
  },
  {
    path: '/games/pinball',
    title: 'Pinball Online — 5 Neon 80s Tables | THE MEMES.net',
    description:
      'Play pinball in your browser on 5 neon 80s tables: flipper physics, 3-ball multiball, drop targets and high scores. No download, works on phone.',
    h1: "Neon Pinball '86 — 5 Retro Arcade Tables",
    kicker: '60fps Physics Pinball // Keyboard & Touch Flippers',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'pinball',
    category: 'all',
  },
  {
    path: '/games/slots',
    title: "Neon Slots '86 — Play-Money Slot Machine | THE MEMES.net",
    description:
      'Spin a retro neon one-arm bandit just for fun: HOLD and NUDGE the reels, chase jackpot drumrolls. Play-money MemeDollarz only, never bought or cashed.',
    h1: "Neon Slots '86 — Retro Slot Machine (Just for Fun)",
    kicker: '3-Reel Mechanical Drums // Pretend MemeDollarz — Just for Fun',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'slots',
    category: 'all',
  },
  {
    path: '/games/blackjack',
    title: 'Neon Blackjack Online — Play-Money 21 | THE MEMES.net',
    description:
      "Play blackjack against Dealer Bot '86: hit, stand, double down and split, with a strategy hint when you're stuck. Play money only, no real cash.",
    h1: "Neon 21's Blackjack — Play-Money 21 Card Game Online",
    kicker: 'Classic 21 Card Rules // Practice & MemeDollarz Modes',
    changefreq: 'daily',
    priority: '0.85',
    viewMode: 'blackjack',
    schemaType: 'VideoGame',
    category: 'all',
  },
  {
    path: '/games/horse-racing',
    title: "Horse Racing Game — Neon Derby '86 | THE MEMES.net",
    description:
      "Pick Win, Place, Show or Exacta on 8 meme horses in Neon Derby '86: live odds, glitch tracks, photo finishes. Play money only.",
    h1: "NEON DERBY '86 — Retro Meme Horse Racing",
    kicker: '8 Meme Runners // Win, Place, Show & Exacta Odds',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'derby',
    schemaType: 'VideoGame',
    category: 'all',
  },
  {
    path: '/games/guess-the-meme',
    title: 'Guess the Meme — Daily Pixel Meme Quiz | THE MEMES.net',
    description:
      '5 pixelated memes a day: name each one before it comes into focus. Keep your daily streak alive and share your score grid with friends. No app.',
    h1: 'Guess The Meme: Daily — Pixelated Format Trivia',
    kicker: 'Daily Pixel Puzzle // New Puzzle Every Day',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'guess',
    category: 'all',
  },
  {
    path: '/games/magic-8-ball',
    title: 'Neon Oracle Ball — 80s Fortune Teller | THE MEMES.net',
    description:
      'Ask the Neon Oracle Ball anything, give it a shake and watch a synthwave prophecy float up. Just for fun, and it works on your phone.',
    h1: "Neon Oracle Ball '86 — 80s Fortune Teller",
    kicker: '1986 Synthwave Oracle // Shake Physics & 80s Audio',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'eightball',
    category: 'all',
    schemaType: 'VideoGame',
  },
  {
    path: '/games/higher-or-lower',
    title: 'Higher or Lower: Meme Edition | THE MEMES.net',
    description:
      'Play Higher or Lower: Meme Edition online! Guess which meme has more community upvotes, build an endless streak, share your streak card, and discover new memes.',
    h1: 'Higher or Lower: Meme Edition — Endless Upvote Game',
    kicker: 'Live Community Memes // Endless Streak & Share Card',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'hilow',
    schemaType: 'VideoGame',
    category: 'all',
  },
  {
    path: '/games/poker',
    title: "Texas Hold'em Poker Online — Play-Money Chips | THE MEMES.net",
    description:
      "Play Texas Hold'em against AI sharks: buy in with play-money chips and bet from pre-flop to river. No real money, ever. Shuffle up and deal.",
    h1: "Neon Hold'em '86 — Texas Hold'em Poker With Play-Money Chips",
    kicker: 'No-Limit Texas Hold’em // Stacked Chips & MemeDollarz Buy-Ins',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'poker',
    category: 'all',
  },
  {
    path: '/games/1000-card-game',
    title: '1000 Card Game Online (Tysiąc) — vs AI or Friends',
    description:
      'Play 1000 (Tysiąc), the classic bidding card game, online: 2–4 players vs a smart computer or friends via invite link, with a hint coach.',
    h1: '1000 (Tysiąc) — Online Card Game for 2–4 Players',
    kicker: 'Bid • Musik • Marriages • Race to 1000',
    changefreq: 'weekly',
    priority: '0.85',
    viewMode: 'thousand',
    category: 'all',
  },
  {
    path: '/games/roulette',
    title: 'Roulette Online — Play-Money Neon Wheel | THE MEMES.net',
    description:
      'Spin a 37-pocket European roulette wheel with inside and outside bets, quick presets and neon Strike numbers. Play money only, nothing to cash.',
    h1: "Neon Strike Roulette '86 — Play-Money European Wheel",
    kicker: '37-Pocket Single Zero // Play Money Only',
    changefreq: 'daily',
    priority: '0.85',
    viewMode: 'roulette',
    category: 'all',
  },
  {
    path: '/games/meme-crush',
    title: 'Neon Meme Match — Match-3 Puzzle Game Online | THE MEMES.net',
    description:
      'Play Neon Meme Match online! Swap glossy 3D meme candies across 10 carved neon levels with 2x2 Seeking Rockets, Laser Blasters, Rainbow Supernovas and Crystal Jelly.',
    h1: 'Neon Meme Match — 10-Level Match-3 Puzzle Game',
    kicker: 'Glossy 3D Jelly Candies // Carved Arcade Levels',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'crush',
    category: 'all',
  },
  {
    path: '/games/meme-stock-market',
    title: "MEMEDAQ '86 — Meme Stock Market Simulator Game | THE MEMES.net",
    description:
      'Trade 10 made-up meme tickers ($BORK, $CHAD, $FROG, $MOON, $AI) in a retro 1986 CRT stock market simulator with live candlestick charts, breaking news shocks, and insider rumors.',
    h1: "MEMEDAQ '86 — Retro Meme Stock Market Simulator",
    kicker: '1986 Wall Street CRT Desk // Fictional Arcade Tickers',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'stocks',
    category: 'all',
  },
  {
    path: '/prank-screens',
    title: 'Prank Screens: Fake Update, Blue Screen & Cracked Phone',
    description:
      'Prank a friend in one tap: fake system update, blue screen crash, cracked phone glass or hacker terminal. Full screen, nothing installed.',
    h1: 'Fake Prank Screens — Fullscreen Pranks for Any Device',
    kicker: 'Prank Screens // Tap, Go Fullscreen, Hand It Over',
    changefreq: 'weekly',
    priority: '0.95',
    viewMode: 'pranks',
    category: 'all',
    prerenderPranks: true,
    schemaType: 'CollectionPage',
  },
  {
    path: '/fake-windows-update-screen',
    title: 'Fake Windows Update Screen — Fullscreen Prank',
    description:
      "Put a friend's PC on a fake update screen, go fullscreen, walk away and watch them wait. Tap to bump the %. No download. Press Esc to exit.",
    h1: 'Fake Windows Update Screen — Interactive Fullscreen Prank',
    kicker: 'Prank & Boss Screen Suite // Press F11 For Fullscreen',
    changefreq: 'weekly',
    priority: '0.9',
    viewMode: 'pranks',
    category: 'all',
    bossDisguise: 'update',
  },
  {
    path: '/fake-blue-screen-prank',
    title: 'Fake Blue Screen of Death Prank — Fullscreen BSOD',
    description:
      'A fake blue screen crash with the sad :( face and a recovery counter. Go fullscreen, watch them panic. Nothing installed. Esc exits.',
    h1: 'Fake Blue Screen Prank (BSOD) — Fullscreen Simulator',
    kicker: 'Prank & Boss Screen Suite // Press F11 For Fullscreen',
    changefreq: 'weekly',
    priority: '0.9',
    viewMode: 'pranks',
    category: 'all',
    bossDisguise: 'bsod',
  },
  {
    path: '/fake-cracked-iphone-screen',
    title: 'Fake Cracked iPhone Screen Prank — Tap to Crack More',
    description:
      'Make your phone look smashed: shattered glass, dead pixel lines and live sparks. Tap to crack it more, then hand it over. No app needed.',
    h1: 'Fake Cracked iPhone Screen Prank — Broken Glass With Sparks',
    kicker: 'Prank Screens // Tap To Crack It More',
    changefreq: 'weekly',
    priority: '0.9',
    viewMode: 'pranks',
    category: 'all',
    bossDisguise: 'crackphone',
  },
  {
    path: '/fake-cracked-ipad-screen',
    title: 'Fake Cracked iPad Screen Prank | THE MEMES.net',
    description:
      'A full-screen fake shattered tablet: spider-web cracks, ink bleed, dead pixel lines and electric sparks. Tap to crack it more. Works in any browser.',
    h1: 'Fake Cracked iPad Screen Prank — Shattered Tablet Simulator',
    kicker: 'Prank Screens // Big-Screen Smash',
    changefreq: 'weekly',
    priority: '0.8',
    viewMode: 'pranks',
    category: 'all',
    bossDisguise: 'crackpad',
  },
  {
    path: '/fake-secret-santa-prank',
    title: 'Secret Santa Prank: You Got Your Boss | THE MEMES.net',
    description:
      'A playful browser-based Office Secret Santa parody draw that insists you got assigned your own boss — complete with redraw excuses and a wishlist.',
    h1: 'Office Secret Santa Prank — HR Holiday Gift Draw Parody',
    kicker: 'Prank Screens // Festive Office Parody',
    changefreq: 'weekly',
    priority: '0.8',
    viewMode: 'pranks',
    category: 'all',
    bossDisguise: 'secretsanta',
  },
  {
    path: '/fake-excel-boss-screen',
    title: 'Fake Excel Screen — Boss Key Disguise | THE MEMES.net',
    description:
      'Open a realistic fake Excel Q4 financial forecast spreadsheet with clickable cells, formula bar, and Monte Carlo audit button. Press F11 for fullscreen or Esc anytime to exit.',
    h1: 'Fake Excel Boss Screen — Interactive Q4 Spreadsheet Disguise',
    kicker: 'Boss Key Panic Suite // Clickable Cells & Audit Macro',
    changefreq: 'weekly',
    priority: '0.9',
    viewMode: 'pranks',
    category: 'all',
    bossDisguise: 'excel',
  },
  {
    path: '/memes/dank',
    title: 'Dank Memes — Pure Chaos, Zero Context | THE MEMES.net',
    description:
      'Scroll dank memes and unhinged reaction pics. Double-tap to upvote, send the best to the group chat, or make your own in seconds. No app.',
    h1: 'Dank Memes & Chaotic Community Humor',
    kicker: '#DANK Category // Instant Community Feed',
    changefreq: 'hourly',
    priority: '0.9',
    viewMode: 'feed',
    category: 'dank',
    prerenderCategory: 'dank',
  },
  {
    path: '/memes/programming',
    title: 'Funny Programming Memes: Git, CSS & Bugs | THE MEMES.net',
    description:
      'Programming memes for anyone who has deployed on a Friday: git blame, CSS pain, AI code and prod bugs. Upvote, share with your team or make your own.',
    h1: 'Programming, Coding & Developer Memes',
    kicker: '#TECH Category // Built For Developers & Engineers',
    changefreq: 'hourly',
    priority: '0.9',
    viewMode: 'feed',
    category: 'tech',
    prerenderCategory: 'tech',
  },
  {
    path: '/memes/gaming',
    title: 'Gaming Memes — Boss Fights & Side Quests | THE MEMES.net',
    description:
      'Gaming memes for every rage quit: surprise boss phases, fall damage, reloads and late-night squad lobbies. Vote, share, then play retro arcade games.',
    h1: 'Gaming, RPG & Squad Lobby Memes',
    kicker: '#GAMING Category // Boss Phases & Side Quests',
    changefreq: 'hourly',
    priority: '0.9',
    viewMode: 'feed',
    category: 'gaming',
    prerenderCategory: 'gaming',
  },
  {
    path: '/memes/relatable',
    title: 'Funny Relatable Memes — Work, Sleep & Life | THE MEMES.net',
    description:
      'Memes that feel personal: 3AM sleep math, snoozed alarms, cancelled plans and 5-minute meetings that take an hour. Send one to a friend or make your own.',
    h1: 'Relatable Everyday, Work & 3AM Memes',
    kicker: '#RELATABLE Category // Real Life & Late Night Humor',
    changefreq: 'hourly',
    priority: '0.9',
    viewMode: 'feed',
    category: 'relatable',
    prerenderCategory: 'relatable',
  },
  {
    path: '/memes/wholesome',
    title: 'Wholesome Memes — Cute, Kind & Feel-Good | THE MEMES.net',
    description:
      'Need a break from the internet? Wholesome memes, cute pets and kind jokes that make you smile. Upvote favourites or make your own wholesome meme.',
    h1: 'Wholesome & Feel-Good Community Memes',
    kicker: '#WHOLESOME Category // Uplifting & Friendly Humor',
    changefreq: 'hourly',
    priority: '0.9',
    viewMode: 'feed',
    category: 'wholesome',
    ogImage: 'https://www.thememes.net/og-card.png',
  },
  {
    // T-048: seasonal page. Christmas searches peak in December; the page stays up all year.
    path: '/memes/christmas',
    title: 'Christmas Memes — Funny Festive Memes | THE MEMES.net',
    description:
      'Funny Christmas memes: chaotic tree cats, jumper-proud dogs and mince-pie meltdowns. Caption the daily advent battle or make your own festive meme.',
    h1: 'Christmas Memes',
    kicker: 'Festive Season // Advent Caption Battles & Holiday Memes',
    changefreq: 'daily',
    priority: '0.9',
    viewMode: 'feed',
    category: 'all',
    prerenderChristmas: true,
    schemaType: 'CollectionPage',
    ogImage: 'https://www.thememes.net/seed/battle-advent-tree-cat.webp',
  },
  {
    // T-056: Meme Xmas Cardz creator (standalone page, like /memes/christmas). Cards are /c/<code>, noindex.
    path: '/cards/christmas',
    title: 'Meme Christmas Cards: Funny Xmas eCards | THE MEMES.net',
    description:
      'Make a funny meme Christmas card in a minute: pick a festive picture, add your joke and names, then send the link. Comes with M$250 free play-money.',
    h1: 'Meme Christmas Cards',
    kicker: 'Festive Season // Funny Meme eCards to Send',
    changefreq: 'weekly',
    priority: '0.9',
    viewMode: 'feed',
    category: 'all',
    prerenderCards: true,
    schemaType: 'WebApplication',
    ogImage: 'https://www.thememes.net/seed/battle-advent-tape-octopus.webp',
  },
  {
    path: '/games/neon-bingo',
    title: "80s Neon Bingo Online — Comedy Caller & Dabber | THE MEMES.net",
    description:
      "Play Neon Bingo '86 online! Features all 90 classic comedy bingo callouts (Two Little Ducks Quack Quack 22!), interactive UV Neon Dabber pen, cheers vs tomato boos, Ceefax 888 mode, and play-money MemeDollarz jackpots, no real cash.",
    h1: "Neon Bingo '86 — 80s Bingo Hall & Comedy Caller Online",
    kicker: '1986 Electric Bingo Hall // All 90 Comedy Calls & UV Dabber Pen',
    changefreq: 'daily',
    priority: '0.95',
    viewMode: 'bingo',
    category: 'all',
    schemaType: 'VideoGame',
  },
  {
    path: '/games/speed-swipe',
    title: 'Meme Speed Swipe: Dank or Cringe? | THE MEMES.net',
    description:
      'Play Meme Speed Swipe online! Rapid-fire swipe through fresh community memes, crown Dank hits, combo your XP multiplier, and jump straight into the meme generator.',
    h1: 'Meme Speed Swipe — Fast-Paced Community Meme Judge Game',
    kicker: 'THE MEMES.net // Lightning Card Rating & XP Combos',
    changefreq: 'daily',
    priority: '0.85',
    viewMode: 'swipe',
    category: 'all',
    schemaType: 'VideoGame',
  },
  {
    path: '/games/meme-battle-arena',
    title: 'Meme Battle Arena — 1v1 Meme Voting | THE MEMES.net',
    description:
      'Play the 1v1 King of the Hill Meme Battle Arena online! Pit viral memes head-to-head, vote for crowd champions, track win streaks, and share direct arena matchups.',
    h1: '1v1 Meme Battle Arena — King of the Hill Showdown',
    kicker: 'THE MEMES.net // Head-To-Head Meme Bracket Battles',
    changefreq: 'daily',
    priority: '0.85',
    viewMode: 'battle',
    category: 'all',
    schemaType: 'VideoGame',
  },
  {
    path: '/fake-teams-zoom-call-screen',
    title: 'Fake Teams & Zoom Call Screen & Screenshot Prank | THE MEMES.net',
    description:
      'Launch a realistic fake Teams or Zoom video call screen — go fullscreen for an instant boss-key prank or download a clean fake call screenshot (PNG). Free, no download.',
    h1: 'Fake Video Call Screen (Teams & Zoom Style) — Boss Key Meeting Prank',
    kicker: 'Boss Key Panic Suite // Fake Video Call & Incoming Boss Ringer',
    changefreq: 'weekly',
    priority: '0.92',
    viewMode: 'pranks',
    category: 'all',
    bossDisguise: 'zoom',
  },
  {
    path: '/fake-hacker-terminal-screen',
    title: 'Fake Hacker Terminal Screen Prank | THE MEMES.net',
    description:
      'Launch a convincing fullscreen fake Linux DevOps terminal & hacker console screen. Mash any key to compile fake Kubernetes & Rust microservices while earning Stealth XP.',
    h1: 'Fake Hacker Terminal & DevOps Linux Screen — Fullscreen Simulator',
    kicker: 'Boss Key Panic Suite // Live Type-To-Compile Terminal',
    changefreq: 'weekly',
    priority: '0.9',
    viewMode: 'pranks',
    category: 'all',
    bossDisguise: 'terminal',
  },
  {
    path: '/fake-ai-workspace-boss-screen',
    title: 'Fake AI Dashboard — Boss Key Screen | THE MEMES.net',
    description:
      'Open a realistic fake Enterprise AI Copilot Q4 strategic planning dashboard generating boardroom architecture memos. Great Boss Key disguise or coworker prank.',
    h1: 'Fake Enterprise AI Copilot Workspace — Boss Key Screen Disguise',
    kicker: 'Boss Key Panic Suite // Q4 Executive AI Strategy Console',
    changefreq: 'weekly',
    priority: '0.88',
    viewMode: 'pranks',
    category: 'all',
    bossDisguise: 'ai',
  },
  {
    path: '/rules',
    title: 'House Rules — Keep It Funny & Safe | THE MEMES.net',
    description:
      'Community House Rules for posting memes, GIFs, and comments on THE MEMES.net: what is welcome, what gets removed, and how strikes work.',
    h1: 'THE MEMES.net House Rules',
    kicker: 'Safety & Community Guidelines',
    changefreq: 'monthly',
    priority: '0.6',
    viewMode: 'feed',
    category: 'all',
    ogImage: 'https://www.thememes.net/og-card.png',
  },
  {
    path: '/terms',
    title: 'Terms of Use | THE MEMES.net',
    description:
      'Terms of Use for creating memes, browsing community feeds, and playing arcade games on THE MEMES.net.',
    h1: 'Terms of Use',
    kicker: 'Legal Terms & Pretend MemeDollarz',
    changefreq: 'monthly',
    priority: '0.5',
    viewMode: 'feed',
    category: 'all',
    ogImage: 'https://www.thememes.net/og-card.png',
  },
  {
    path: '/privacy',
    title: 'Privacy Policy & Data Deletion | THE MEMES.net',
    description:
      'What data THE MEMES.net stores, privacy-friendly analytics, localStorage preferences, and how to delete your account and memes.',
    h1: 'Privacy Policy & Your Data',
    kicker: 'Data Transparency & Account Deletion',
    changefreq: 'monthly',
    priority: '0.5',
    viewMode: 'feed',
    category: 'all',
    ogImage: 'https://www.thememes.net/og-card.png',
  },
  {
    path: '/takedown',
    title: 'Copyright & Photo Takedown Form | THE MEMES.net',
    description:
      'Request fast removal of copyrighted artwork or a photo of yourself on THE MEMES.net through our high-priority takedown form.',
    h1: 'Copyright & Privacy Takedown',
    kicker: 'High-Priority Removal Queue',
    changefreq: 'monthly',
    priority: '0.55',
    viewMode: 'feed',
    category: 'all',
    ogImage: 'https://www.thememes.net/og-card.png',
  },
  {
    path: '/contact',
    title: 'Contact & Safety Desk | THE MEMES.net',
    description:
      'Contact details and safety escalation routes for THE MEMES.net moderators and site maintainers.',
    h1: 'Contact & Safety Desk',
    kicker: 'Maintainer & Safety Inquiries',
    changefreq: 'monthly',
    priority: '0.5',
    viewMode: 'feed',
    category: 'all',
    ogImage: 'https://www.thememes.net/og-card.png',
  },
  {
    path: '/hall-of-fame',
    category: null,
    tag: null,
    sortBy: 'top',
    title: 'Caption Battle Hall of Fame | THE MEMES.net',
    kicker: 'Daily Caption Battle // Winners Archive',
    changefreq: 'daily',
    priority: '0.6',
    description:
      'Permanent archive of Daily Caption Battle winners on TheMemes.net, featuring yesterday’s Caption King, 24-hour crown holders, and top-voted captions.',
    ogImage: 'https://www.thememes.net/og-card.png',
    h1: 'Caption Battle Hall of Fame',
  },
  {
    path: '/year-in-memes',
    category: null,
    tag: null,
    sortBy: 'top',
    title: 'Year in Memes: Top Memes & Champions | THE MEMES.net',
    kicker: 'Annual Retrospective // Best of the Year',
    changefreq: 'weekly',
    priority: '0.7',
    description:
      'TheMemes.net annual retrospective: top community memes by real upvotes, Daily Caption Battle champions, and Creators of the Year.',
    ogImage: 'https://www.thememes.net/og-card.png',
    h1: 'Year in Memes — Best Community Comedy of the Year',
  },
  {
    path: '/time-capsule',
    category: null,
    tag: null,
    sortBy: 'top',
    title: 'Time Capsule 2026: Photo Meme Maker | THE MEMES.net',
    kicker: 'New Year 2027 // Seal Your 2026',
    changefreq: 'weekly',
    priority: '0.6',
    description:
      'Turn a 2026 photo into a cryo-sealed time capsule meme for New Year 2027: add top and bottom captions and a tag, then save it as a PNG.',
    ogImage: 'https://www.thememes.net/og-card.png',
    h1: 'Time Capsule 2026 — Seal Your Year as a Meme',
  }
];

// Plan 1.6: with FEATURE_CASINO_GAMES off, casino pages drop out of prerender, sitemap and nav.
export const SEO_ROUTES = ALL_SEO_ROUTES.filter(
  (r) => FEATURE_CASINO_GAMES || !isCasinoGame(r.viewMode)
);

export function getOgImageSlugForRoutePath(routePath = '/') {
  const clean = String(routePath || '/').split('?')[0].split('#')[0].trim().replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/index.html') return null;
  if (clean === '/games') return 'games';
  if (clean.startsWith('/games/')) return clean.slice('/games/'.length);
  if (clean.startsWith('/memes/')) return `memes-${clean.slice('/memes/'.length)}`;
  return clean.replace(/^\/+/, '').replaceAll('/', '-');
}

export function getOgImageForRoutePath(routePath = '/') {
  const slug = getOgImageSlugForRoutePath(routePath);
  return slug ? `${SITE_ORIGIN}/og/${slug}.png` : DEFAULT_OG_IMAGE;
}

for (const route of SEO_ROUTES) {
  if (!route.ogImage) {
    route.ogImage = getOgImageForRoutePath(route.path);
  }
}

const ROUTE_BY_PATH = new Map(SEO_ROUTES.map((r) => [r.path, r]));

export function normalizeRoutePath(pathname = '/') {
  const raw = String(pathname || '/').split('?')[0].split('#')[0].trim();
  if (!raw || raw === '/') return '/';
  let cleaned = raw.replace(/\/index\.html$/i, '').replace(/\.html$/i, '').replace(/\/+$/, '');
  if (!cleaned.startsWith('/')) cleaned = `/${cleaned}`;
  cleaned = cleaned.toLowerCase();
  if (cleaned === '/memes/tech') return '/memes/programming';
  if (cleaned === '/games/plinko') return '/games';
  if (cleaned === '/games/bingo' || cleaned === '/neon-bingo' || cleaned === '/bingo') return '/games/neon-bingo';
  if (cleaned === '/fake-teams-call' || cleaned === '/fake-zoom-call' || cleaned === '/fake-teams-screen') {
    return '/fake-teams-zoom-call-screen';
  }
  if (cleaned === '/fake-terminal' || cleaned === '/fake-hacker-screen') return '/fake-hacker-terminal-screen';
  if (cleaned === '/fake-ai-screen' || cleaned === '/fake-ai-workspace') return '/fake-ai-workspace-boss-screen';
  if (cleaned === '/boss-screen') return '/fake-excel-boss-screen';
  if (cleaned === '/daily') return '/games/guess-the-meme';
  return cleaned || '/';
}

export function getSeoRouteByPath(pathname) {
  return ROUTE_BY_PATH.get(normalizeRoutePath(pathname)) || null;
}

export function resolveRouteFromLocation(pathname = '/', search = '') {
  const route = resolveRouteFromLocationRaw(pathname, search);
  if (route && route.viewMode !== casinoSafeViewMode(route.viewMode)) {
    return { ...route, viewMode: 'lobby' };
  }
  return route;
}

function resolveRouteFromLocationRaw(pathname = '/', search = '') {
  const normPath = normalizeRoutePath(pathname);
  const params = new URLSearchParams(search || '');

  // Caption Battle deep links (/battle/<battleId> or /battle/<battleId>/e/<entryId>)
  const pathBattleMatch = (pathname || '').match(
    /^\/battle\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\/e\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}))?\/?$/i
  );
  if (pathBattleMatch && pathBattleMatch[1]) {
    const battleId = pathBattleMatch[1];
    const battleEntryId = pathBattleMatch[2] || null;
    return {
      matchedPath: battleEntryId ? `/battle/${battleId}/e/${battleEntryId}` : `/battle/${battleId}`,
      isDedicatedLanding: true,
      viewMode: 'feed',
      category: 'all',
      battleId,
      battleEntryId,
      searchQuery: '',
      showStudio: false,
      forgeIntent: null,
      extrasDrawerOpen: false,
      extrasFocus: null,
      bossKeyActive: false,
      prankDisguise: null,
      surpriseOpen: false,
      theaterMemeId: null
    };
  }

  // Creator profile deep links (/u/<handle>)
  const pathCreatorMatch = (pathname || '').match(/^\/u\/([^/?#]+)/i);
  if (pathCreatorMatch && pathCreatorMatch[1]) {
    let rawHandle = pathCreatorMatch[1];
    try {
      rawHandle = decodeURIComponent(rawHandle);
    } catch {
      // keep raw path segment
    }
    const cleanHandle = String(rawHandle).trim().replace(/^@+/, '');
    if (/^[a-zA-Z0-9_-]{2,32}$/.test(cleanHandle)) {
      return {
        matchedPath: `/u/${encodeURIComponent(cleanHandle)}`,
        isDedicatedLanding: true,
        viewMode: 'creator',
        creatorHandle: cleanHandle,
        category: 'all',
        searchQuery: '',
        showStudio: false,
        forgeIntent: null,
        extrasDrawerOpen: false,
        extrasFocus: null,
        bossKeyActive: false,
        prankDisguise: null,
        surpriseOpen: false,
        theaterMemeId: null
      };
    }
  }

  // Meme template library (/templates and /templates/<slug>-meme-template)
  if (normPath === TEMPLATES_INDEX_PATH || normPath.startsWith(`${TEMPLATES_INDEX_PATH}/`)) {
    const tpl = normPath === TEMPLATES_INDEX_PATH ? null : getTemplateByPath(normPath);
    return {
      matchedPath: tpl ? tpl.path : TEMPLATES_INDEX_PATH,
      isDedicatedLanding: true,
      viewMode: 'templates',
      templateSlug: tpl ? tpl.slug : null,
      category: 'all',
      searchQuery: '',
      showStudio: false,
      forgeIntent: null,
      extrasDrawerOpen: false,
      extrasFocus: null,
      bossKeyActive: false,
      prankDisguise: null,
      surpriseOpen: false,
      theaterMemeId: null
    };
  }

  // Shared meme deep links (/m/<id> or ?m=<id> / ?meme=<id>)
  const pathMemeMatch = (pathname || '').match(/^\/m\/([^/?#]+)/i);
  let theaterMemeId;
  if (pathMemeMatch && pathMemeMatch[1]) {
    try {
      theaterMemeId = decodeURIComponent(pathMemeMatch[1]);
    } catch {
      theaterMemeId = pathMemeMatch[1];
    }
  } else {
    theaterMemeId = params.get('m') || params.get('meme') || null;
  }

  const matchedRoute = getSeoRouteByPath(normPath);
  if (matchedRoute && matchedRoute.path !== '/') {
    const forgeIntent = matchedRoute.studioTemplateId
      ? { mode: 'template', templateId: matchedRoute.studioTemplateId }
      : matchedRoute.studioPreset === 'gif'
      ? { mode: 'gif' }
      : matchedRoute.path === '/templates'
      ? { mode: 'templates' }
      : matchedRoute.openStudio
      ? { mode: 'blank' }
      : null;
    return {
      matchedPath: matchedRoute.path,
      isDedicatedLanding: true,
      viewMode: matchedRoute.viewMode || 'feed',
      category: matchedRoute.category || 'all',
      searchQuery: params.get('q') || '',
      showStudio: Boolean(matchedRoute.openStudio),
      forgeIntent,
      extrasDrawerOpen: Boolean(matchedRoute.openSoundboard),
      extrasFocus: matchedRoute.openSoundboard ? 'soundboard' : null,
      bossKeyActive: Boolean(matchedRoute.bossDisguise),
      prankDisguise: matchedRoute.bossDisguise || null,
      surpriseOpen: false,
      theaterMemeId
    };
  }

  // Legacy query-param compatibility (?mode=... / ?category=... / ?q=...)
  const rawMode = (params.get('mode') || '').toLowerCase();
  const mode = MODE_ALIASES[rawMode] || rawMode;
  const rawCat = (params.get('category') || '').toLowerCase();
  const mappedCat = CATEGORY_SLUG_TO_ID[rawCat] || 'all';
  const searchQuery = params.get('q') || '';

  if (mode === 'generator' || mode === 'forge' || mode === 'studio') {
    return {
      matchedPath: '/meme-generator',
      isDedicatedLanding: true,
      viewMode: 'feed',
      category: 'all',
      searchQuery,
      showStudio: true,
      forgeIntent: { mode: 'blank' },
      extrasDrawerOpen: false,
      extrasFocus: null,
      bossKeyActive: false,
      prankDisguise: null,
      surpriseOpen: false,
      theaterMemeId
    };
  }

  if (mode === 'soundboard') {
    return {
      matchedPath: '/meme-soundboard',
      isDedicatedLanding: true,
      viewMode: 'feed',
      category: 'all',
      searchQuery,
      showStudio: false,
      forgeIntent: null,
      extrasDrawerOpen: true,
      extrasFocus: 'soundboard',
      bossKeyActive: false,
      prankDisguise: null,
      surpriseOpen: false,
      theaterMemeId
    };
  }

  const surpriseOpen = ['goose', 'wtf', 'surprise', 'honk'].includes(mode) || params.get('surprise') === '1';

  const validModes = [
    'feed',
    'reels',
    'lobby',
    'bingo',
    'blackjack',
    'poker',
    'thousand',
    'roulette',
    'pusher',
    'slots',
    'invaders',
    'serpent',
    'blaster',
    'sunset',
    'void',
    'forehead',
    'dyno',
    'riders',
    'wreckers',
    'crush',
    'pinball',
    'stocks',
    'derby',
    'guess',
    'eightball',
    'hilow',
    'swipe',
    'battle'
  ];

  let viewMode;
  if (validModes.includes(mode)) {
    viewMode = mode;
  } else if (mode === 'plinko') {
    viewMode = 'lobby';
  } else if (mappedCat !== 'all' || searchQuery || theaterMemeId) {
    viewMode = 'feed';
  } else {
    // Phase 30: Land mobile & desktop visitors straight into scannable meme feed + 1-tap meme maker;
    // Fullscreen Reels stays 1 tap away in the Mobile Dock / top nav.
    viewMode = 'feed';
  }

  const isDedicatedLanding = Boolean(
    theaterMemeId ||
      GAME_VIEW_MODE_TO_PATH[viewMode] ||
      mappedCat !== 'all' ||
      surpriseOpen ||
      (validModes.includes(mode) && mode !== 'feed')
  );

  return {
    matchedPath: pathMemeMatch
      ? `/m/${encodeURIComponent(theaterMemeId)}`
      : mappedCat !== 'all' && viewMode === 'feed'
      ? `/memes/${CATEGORY_ID_TO_SLUG[mappedCat]}`
      : viewMode === 'reels'
      ? '/reels'
      : GAME_VIEW_MODE_TO_PATH[viewMode] || '/',
    isDedicatedLanding,
    viewMode,
    category: mappedCat,
    searchQuery,
    showStudio: false,
    forgeIntent: null,
    extrasDrawerOpen: false,
    extrasFocus: null,
    bossKeyActive: false,
    prankDisguise: null,
    surpriseOpen,
    theaterMemeId
  };
}

export function getCanonicalPathForState({
  viewMode = 'feed',
  category = 'all',
  creatorHandle = null,
  templateSlug = null,
  battleId = null,
  battleEntryId = null,
  showStudio = false,
  forgeIntent = null,
  extrasDrawerOpen = false,
  extrasFocus = null,
  bossKeyActive = false,
  prankDisguise = null,
  theaterMemeId = null
} = {}) {
  if (theaterMemeId) {
    return `/m/${encodeURIComponent(String(theaterMemeId))}`;
  }
  if (battleId) {
    return battleEntryId
      ? `/battle/${encodeURIComponent(String(battleId))}/e/${encodeURIComponent(String(battleEntryId))}`
      : `/battle/${encodeURIComponent(String(battleId))}`;
  }
  if (viewMode === 'creator' && creatorHandle) {
    const clean = String(creatorHandle).trim().replace(/^@+/, '');
    if (clean) return `/u/${encodeURIComponent(clean.toLowerCase())}`;
  }
  // Template pages keep their own URL even while the editor is open on top of them.
  if (viewMode === 'templates') {
    return templateSlug ? getTemplateRoutePath(templateSlug) : TEMPLATES_INDEX_PATH;
  }
  if (bossKeyActive && prankDisguise && PRANK_DISGUISE_TO_PATH[prankDisguise]) {
    return PRANK_DISGUISE_TO_PATH[prankDisguise];
  }
  if (viewMode === 'pranks') return '/prank-screens';
  if (showStudio) {
    if (forgeIntent?.mode === 'gif') {
      return '/gif-meme-maker';
    }
    if (!forgeIntent || forgeIntent.mode === 'blank' || forgeIntent.mode === 'templates' || forgeIntent.mode === 'template') {
      return '/meme-generator';
    }
  }
  if (extrasDrawerOpen && extrasFocus === 'soundboard') {
    return '/meme-soundboard';
  }
  if (viewMode === 'reels') return '/reels';
  if (GAME_VIEW_MODE_TO_PATH[viewMode]) {
    return GAME_VIEW_MODE_TO_PATH[viewMode];
  }
  if ((viewMode === 'feed' || viewMode === 'browse') && category && category !== 'all' && CATEGORY_ID_TO_SLUG[category]) {
    return `/memes/${CATEGORY_ID_TO_SLUG[category]}`;
  }
  if (viewMode === 'browse') return '/browse';
  return '/';
}

export function getSeoRouteForState(state = {}) {
  const path = getCanonicalPathForState(state);
  return getSeoRouteByPath(path) || SEO_ROUTES[0];
}
