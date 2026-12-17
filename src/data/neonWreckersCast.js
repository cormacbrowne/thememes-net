// Neon Wreckers '86: the four original bitmap drivers, plus a tiny 3x5 pixel font.
// All art here is hand-placed pixels drawn for thememes.net: no real people,
// no existing characters, no brands.

export const WRECKERS_CAST = [
  {
    id: 'rae',
    name: 'RAZOR RAE',
    color: '#ff2e88',
    rgb: [255, 46, 136],
    perk: 'Fastest wheels in the arena',
    stats: { speed: 1.1, hp: 100, fire: 0.13, nades: 3 },
    palette: { p: '#ff2e88', s: '#f2b48c', K: '#07070f', c: '#19f0ff', m: '#a8324a', j: '#6b2bd9', w: '#ffffff' },
    pixels: [
      '..p.p..p.p..',
      '.pppppppppp.',
      '.ppsssssspp.',
      '.psKKKKKKsp.',
      '.psKcKKcKsp.',
      '..ssssssss..',
      '..ssssssss..',
      '..ssssmmss..',
      '...ssssss...',
      '..jjjssjjj..',
      '.jjjjjjjjjj.',
      'jjjjjjjjjjjj'
    ],
    moods: {
      ouch: { 7: '..sssmmsss..', 8: '...ssmmss...' },
      win: { 7: '..smmmmmms..' }
    },
    quips: {
      ko: ['EAT NEON!', 'TOTALLY WRECKED!', 'LATER, LOSER!', 'GNARLY!'],
      hurt: ['NOT THE PAINT!', 'BOGUS!', 'GAG ME!'],
      win: ['RAD. TOTALLY RAD.'],
      lose: ['GAG ME WITH A SPOON']
    }
  },
  {
    id: 'granny',
    name: 'GRANNY GIGABYTE',
    color: '#3dff9a',
    rgb: [61, 255, 154],
    perk: 'Tough as old boots: extra armour',
    stats: { speed: 0.95, hp: 125, fire: 0.14, nades: 3 },
    palette: { g: '#c9c9d6', s: '#f2c8a8', G: '#ffcc33', w: '#ffffff', r: '#ff7aa8', m: '#a8324a', l: '#b388ff' },
    pixels: [
      '....gggg....',
      '...gggggg...',
      '..gggggggg..',
      '.ggssssssgg.',
      '.gGwGssGwGg.',
      '..sGGssGGs..',
      '..rssssssr..',
      '..sssmmsss..',
      '...ssssss...',
      '..lwlwlwlwl.',
      '.llllllllll.',
      'llllllllllll'
    ],
    moods: {
      ouch: { 7: '..ssmmmmss..', 4: '.gGGGssGGGg.' },
      win: { 7: '..smssssms..', 8: '...smmmms...' }
    },
    quips: {
      ko: ['BACK IN MY DAY!', 'EAT YOUR GREENS!', 'KNIT ONE, WRECK ONE', 'MANNERS!'],
      hurt: ['MY HIP!', 'RUDE!', 'I KNEW YOUR NAN!'],
      win: ['TEA TIME, DEARIE'],
      lose: ['WHERE ARE MY GLASSES?']
    }
  },
  {
    id: 'chrome',
    name: 'CHROME-O 3000',
    color: '#19f0ff',
    rgb: [25, 240, 255],
    perk: 'Rapid-fire blaster',
    stats: { speed: 1.0, hp: 100, fire: 0.1, nades: 3 },
    palette: { a: '#ff3355', c: '#8a9bb8', C: '#d7e3f5', V: '#0b5f73', v: '#19f0ff', k: '#07070f', d: '#1d2b6b', r: '#ff3355' },
    pixels: [
      '.....a......',
      '.....c......',
      '..cccccccc..',
      '.cCCCCCCCCc.',
      '.cVVVVVVVVc.',
      '.cVvVVVVvVc.',
      '.cCCCCCCCCc.',
      '.cCkCkCkCkc.',
      '..cccccccc..',
      '....cccc....',
      '..dddddddd..',
      '.dddddddddd.'
    ],
    moods: {
      ouch: { 0: '.....r......', 5: '.cVrVVVVrVc.', 7: '.cCkkkkkkCc.' },
      win: { 5: '.cvVvVVvVvc.' }
    },
    quips: {
      ko: ['TARGET DELETED', 'BEEP BOOP. GG.', 'CTRL+ALT+WRECKED', '01000111 01000111'],
      hurt: ['ERROR 404', 'OUCH.EXE', 'SYNTAX ERROR'],
      win: ['VICTORY.EXE LOADED'],
      lose: ['REBOOTING...']
    }
  },
  {
    id: 'cheese',
    name: 'BIG CHEESE',
    color: '#ffb800',
    rgb: [255, 184, 0],
    perk: 'Pockets full of grenades (+1)',
    stats: { speed: 1.0, hp: 100, fire: 0.13, nades: 4 },
    palette: { y: '#ffd400', R: '#ff2e2e', e: '#ff8fb8', g: '#9a9aa8', k: '#07070f', w: '#ffffff', n: '#ff6fa0', o: '#ff8a1f' },
    pixels: [
      '...yyyyyy...',
      '..yyyyyyyy..',
      '.yyyRRRRyyy.',
      '.yyyyyyyyyy.',
      'eyggggggggye',
      '.gkwggggkwg.',
      '.gggggggggg.',
      'wggggnnggggw',
      '..gggwwggg..',
      '...gggggg...',
      '..oooooooo..',
      '.oooooooooo.'
    ],
    moods: {
      ouch: { 5: '.gkkggggkkg.', 8: '..ggkkkkgg..' },
      win: { 8: '..gwwwwwwg..' }
    },
    quips: {
      ko: ['SQUEAK SQUEAK!', 'CHEESED IT!', 'SAY CHEESE!', 'GOUDA BYE!'],
      hurt: ['MY WHISKERS!', 'NOT COOL, BRO', 'EEK!'],
      win: ['WHO MOVED MY TROPHY?'],
      lose: ['SQUEAK...']
    }
  }
];

export function getCastMember(id) {
  return WRECKERS_CAST.find((c) => c.id === id) || WRECKERS_CAST[0];
}

/** 12x12 pixel rows for a driver in a given mood ('normal' | 'ouch' | 'win'). */
export function getPortraitRows(id, mood = 'normal') {
  const member = getCastMember(id);
  const overrides = member.moods?.[mood] || {};
  return member.pixels.map((row, i) => overrides[i] || row);
}

const portraitCache = new Map();

/** Returns a 12x12 offscreen canvas for a driver portrait (browser only). */
export function getPortraitCanvas(id, mood = 'normal') {
  const key = `${id}:${mood}`;
  if (portraitCache.has(key)) return portraitCache.get(key);
  if (typeof document === 'undefined') return null;
  const member = getCastMember(id);
  const rows = getPortraitRows(id, mood);
  const canvas = document.createElement('canvas');
  canvas.width = 12;
  canvas.height = 12;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const colour = member.palette[row[x]];
      if (!colour) continue;
      ctx.fillStyle = colour;
      ctx.fillRect(x, y, 1, 1);
    }
  });
  portraitCache.set(key, canvas);
  return canvas;
}

/** Data URL for a portrait scaled up crisply, for DOM <img> use in menus. */
export function getPortraitDataUrl(id, mood = 'normal', scale = 6) {
  if (typeof document === 'undefined') return '';
  const src = getPortraitCanvas(id, mood);
  if (!src) return '';
  const canvas = document.createElement('canvas');
  canvas.width = 12 * scale;
  canvas.height = 12 * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  try {
    return canvas.toDataURL('image/png');
  } catch {
    return '';
  }
}

// 3x5 bitmap font: five rows of three cells per glyph ('#' = lit).
const GLYPH_ROWS = {
  A: '.#. #.# ### #.# #.#',
  B: '##. #.# ##. #.# ##.',
  C: '.## #.. #.. #.. .##',
  D: '##. #.# #.# #.# ##.',
  E: '### #.. ##. #.. ###',
  F: '### #.. ##. #.. #..',
  G: '.## #.. #.# #.# .##',
  H: '#.# #.# ### #.# #.#',
  I: '### .#. .#. .#. ###',
  J: '..# ..# ..# #.# .#.',
  K: '#.# #.# ##. #.# #.#',
  L: '#.. #.. #.. #.. ###',
  M: '#.# ### ### #.# #.#',
  N: '##. #.# #.# #.# #.#',
  O: '.#. #.# #.# #.# .#.',
  P: '##. #.# ##. #.. #..',
  Q: '.#. #.# #.# ##. .##',
  R: '##. #.# ##. #.# #.#',
  S: '.## #.. .#. ..# ##.',
  T: '### .#. .#. .#. .#.',
  U: '#.# #.# #.# #.# ###',
  V: '#.# #.# #.# #.# .#.',
  W: '#.# #.# ### ### #.#',
  X: '#.# #.# .#. #.# #.#',
  Y: '#.# #.# .#. .#. .#.',
  Z: '### ..# .#. #.. ###',
  '0': '### #.# #.# #.# ###',
  '1': '.#. ##. .#. .#. ###',
  '2': '##. ..# .#. #.. ###',
  '3': '##. ..# .#. ..# ##.',
  '4': '#.# #.# ### ..# ..#',
  '5': '### #.. ##. ..# ##.',
  '6': '.## #.. ### #.# ###',
  '7': '### ..# .#. .#. .#.',
  '8': '### #.# ### #.# ###',
  '9': '### #.# ### ..# ##.',
  '!': '.#. .#. .#. ... .#.',
  '?': '##. ..# .#. ... .#.',
  '.': '... ... ... ... .#.',
  ',': '... ... ... .#. #..',
  '-': '... ... ### ... ...',
  '+': '... .#. ### .#. ...',
  ':': '... .#. ... .#. ...',
  "'": '.#. .#. ... ... ...',
  '/': '..# ..# .#. #.. #..',
  '%': '#.. ..# .#. #.. ..#',
  '*': '#.# .#. #.# ... ...',
  '(': '.#. #.. #.. #.. .#.',
  ')': '.#. ..# ..# ..# .#.',
  ' ': '... ... ... ... ...'
};

const GLYPHS = Object.fromEntries(
  Object.entries(GLYPH_ROWS).map(([ch, rows]) => [ch, rows.replace(/ /g, '')])
);


export function getGlyph(ch) {
  return GLYPHS[ch] || GLYPHS[String(ch).toUpperCase()] || GLYPHS['?'];
}

export function pixelTextWidth(text, scale = 1) {
  return Math.max(0, String(text).length * 4 * scale - scale);
}

/** Draws crisp 3x5 bitmap text. align: 'left' | 'center' | 'right'. */
export function drawPixelText(ctx, text, x, y, scale = 1, colour = '#ffffff', align = 'left', shadow = '#07070f') {
  const str = String(text).toUpperCase();
  const width = pixelTextWidth(str, scale);
  let startX = x;
  if (align === 'center') startX = x - width / 2;
  else if (align === 'right') startX = x - width;
  startX = Math.round(startX);
  const startY = Math.round(y);
  const pass = (ox, oy, fill) => {
    ctx.fillStyle = fill;
    for (let i = 0; i < str.length; i += 1) {
      const glyph = getGlyph(str[i]);
      const gx = startX + i * 4 * scale + ox;
      for (let c = 0; c < 15; c += 1) {
        if (glyph[c] !== '#') continue;
        ctx.fillRect(gx + (c % 3) * scale, startY + Math.floor(c / 3) * scale + oy, scale, scale);
      }
    }
  };
  if (shadow) pass(scale > 1 ? Math.ceil(scale / 2) : 1, scale > 1 ? Math.ceil(scale / 2) : 1, shadow);
  pass(0, 0, colour);
}
