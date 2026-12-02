/**
 * Jukebox Mode data + pure helpers (shared by JukeboxMode and MusicEqualizer).
 */

export const STATION_ACCENTS = {
  synthwave: '#00f3ff',
  lofi: '#38bdf8',
  chiptune: '#39ff14',
  vaporwave: '#f472b6',
  phonk: '#ef4444',
  jungle: '#f59e0b',
  casinojazz: '#facc15',
  western: '#fb923c',
  retrowave: '#ff00e6',
  cyberpunk: '#a855f7',
  yachtrock: '#2dd4bf',
  italodisco: '#e879f9',
  mixtape: '#fb7185',
  spookysynth: '#f97316',
  jinglesynth: '#22c55e',
  sleighwave: '#f43f5e'
};

export const JUKEBOX_SKINS = [
  { id: 'jukebox', icon: '🎶', label: 'Neon Jukebox' },
  { id: 'boombox', icon: '📻', label: 'Boombox' },
  { id: 'cardeck', icon: '🚗', label: 'Car Deck' }
];

export const JUKEBOX_FX = [
  { id: 'disco', icon: '🪩', label: 'Disco ball' },
  { id: 'lasers', icon: '🔦', label: 'Lasers' },
  { id: 'smoke', icon: '🌫️', label: 'Smoke' },
  { id: 'dancers', icon: '🕺', label: 'Dancers' }
];

export const JUKEBOX_STORAGE_KEY = 'tm_jukebox';

/** Liner notes: one joke per station, printed on the record sleeve. */
export const LINER_NOTES = {
  synthwave: 'Recorded at 2AM in a parked car. The car has not been seen since.',
  lofi: 'Mixed by a frog who has been "studying" for eleven years.',
  chiptune: 'All 8 bits hand-picked. Two of them are a bit tired.',
  vaporwave: 'Recorded inside a 1994 shopping mall that only exists on Sundays.',
  phonk: 'Cowbell levels exceed EU safety guidance. You have been warned.',
  jungle: 'Contains 140% of your daily recommended breakbeats.',
  casinojazz: 'The saxophonist is legally three raccoons in a trench coat.',
  western: 'This town ain\'t big enough for the both of these basslines.',
  retrowave: 'Best enjoyed at sunset, or in a dark room pretending it\'s sunset.',
  cyberpunk: 'Bass so deep it has a subscription model.',
  yachtrock: 'Smooth enough to legally count as moisturiser.',
  italodisco: 'Lyrics in a language nobody speaks, including the singer.',
  mixtape: 'Your greatest hits. Your taste. Your fault.',
  spookysynth: 'Played backwards it says "please return the VHS".',
  jinglesynth: 'Sleigh bells overclocked to dangerous festive frequencies.',
  sleighwave: 'Santa\'s getaway car has a very good stereo.'
};

const DJ_LINES = [
  'Caller from Ohio requests "anything but this". Denied.',
  'This one goes out to everyone who left the oven on.',
  'Certified bop by 3 out of 4 frogs.',
  'Your neighbours have filed a noise complaint. Volume up.',
  'Doctors hate this one weird bassline.',
  'Dedicated to the guy still waiting for his tape to rewind.',
  'Fun fact: this track is 0% skippable (it is skippable).',
  'Request line is open. The phone is a banana.',
  'If you can read this, you are vibing correctly.',
  'This song was rated E for Extremely Groovy.',
  'Shoutout to the one person dancing in their office chair.',
  'Banger detected. Please remain seated and nod.'
];

export function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Stable DJ banter per track name, so a track always gets the same line. */
export function djLineFor(trackName = '') {
  if (!trackName) return 'Pick a record. Any record. Not that one. Fine, that one.';
  return DJ_LINES[hashStr(trackName) % DJ_LINES.length];
}

/** Jukebox selection code: A1, A2, A3, A4, B1… */
export function jukeboxCode(index) {
  const letter = String.fromCharCode(65 + Math.floor(index / 4));
  return `${letter}${(index % 4) + 1}`;
}

/**
 * Splits 64 analyser bins into smoothed bass/mid/high levels (0..1) and spots kicks.
 * `prev` carries smoothing state between frames; returns the next state.
 */
export function analyseBands(freq, prev, nowMs) {
  const avg = (a, b) => {
    let s = 0;
    for (let i = a; i < b; i += 1) s += freq[i] || 0;
    return s / Math.max(1, b - a) / 255;
  };
  const rawBass = avg(0, 4);
  const rawMid = avg(4, 16);
  const rawHigh = avg(16, 40);
  const bass = prev.bass * 0.55 + rawBass * 0.45;
  const mid = prev.mid * 0.6 + rawMid * 0.4;
  const high = prev.high * 0.6 + rawHigh * 0.4;
  const bassAvg = prev.bassAvg * 0.95 + rawBass * 0.05;
  const isKick = rawBass > 0.32 && rawBass > bassAvg * 1.25 && nowMs - prev.lastKick > 240;
  return {
    bass,
    mid,
    high,
    bassAvg,
    lastKick: isKick ? nowMs : prev.lastKick,
    kick: isKick ? 1 : prev.kick * 0.86,
    isKick
  };
}

/** Random item from a list (null when empty). */
export function pickRandom(list, rng = Math.random) {
  if (!list.length) return null;
  return list[Math.floor(rng() * list.length)];
}

export const THUMP_LINES = ['KA-CHUNK!', 'It still works!', 'Percussive maintenance!', 'Never fails.', 'Ow. Fine.'];

export const DEFAULT_FX = { disco: true, lasers: false, smoke: false, dancers: true };
