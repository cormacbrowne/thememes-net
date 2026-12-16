/**
 * Neon Dyno Duel — fictional arcade car cards.
 * Every car's 5 stats (boost, grip, drift, neon, chaos) are in 5..35 and sum strictly to 100.
 * Car types strictly match the 6 original silhouettes.
 */

export const DYNO_SILHOUETTES = Object.freeze([
  'Wedge Coupe',
  'Winged Hatch',
  'Midnight Cruiser',
  'Cyber Van',
  'Rally Buggy',
  'Hover Prototype'
]);

export const DYNO_STATS = Object.freeze([
  { key: 'boost', label: 'Boost' },
  { key: 'grip', label: 'Grip' },
  { key: 'drift', label: 'Drift' },
  { key: 'neon', label: 'Neon' },
  { key: 'chaos', label: 'Chaos' }
]);

export const DYNO_STARTER_CARDS = Object.freeze([
  {
    id: 'synthwave-wedge-84',
    name: 'Synthwave Wedge-84',
    type: 'Wedge Coupe',
    plate: 'WEDGE-84',
    accent: 'cyan',
    stats: { boost: 28, grip: 19, drift: 24, neon: 21, chaos: 8 }
  },
  {
    id: 'pixel-turbo-hatch',
    name: 'Pixel Turbo Hatch',
    type: 'Winged Hatch',
    plate: 'PXL-88',
    accent: 'pink',
    stats: { boost: 21, grip: 27, drift: 22, neon: 16, chaos: 14 }
  },
  {
    id: 'midnight-taxi-mk2',
    name: 'Midnight Taxi MkII',
    type: 'Midnight Cruiser',
    plate: 'FARE-00',
    accent: 'cyan',
    stats: { boost: 17, grip: 20, drift: 18, neon: 22, chaos: 23 }
  },
  {
    id: 'toaster-box-gt',
    name: 'Toaster Box GT',
    type: 'Cyber Van',
    plate: 'CRUMB-1',
    accent: 'pink',
    stats: { boost: 11, grip: 15, drift: 14, neon: 26, chaos: 34 }
  },
  {
    id: 'laser-drift-interceptor',
    name: 'Laser Drift Interceptor',
    type: 'Wedge Coupe',
    plate: 'DRIFT-X',
    accent: 'pink',
    stats: { boost: 25, grip: 18, drift: 31, neon: 18, chaos: 8 }
  },
  {
    id: 'solar-dune-runner',
    name: 'Solar Dune Runner',
    type: 'Rally Buggy',
    plate: 'SAND-99',
    accent: 'cyan',
    stats: { boost: 20, grip: 28, drift: 21, neon: 12, chaos: 19 }
  },
  {
    id: 'cassette-courier-van',
    name: 'Cassette Courier Van',
    type: 'Cyber Van',
    plate: 'TAPE-90',
    accent: 'cyan',
    stats: { boost: 14, grip: 17, drift: 16, neon: 29, chaos: 24 }
  },
  {
    id: 'zero-g-prototype-x',
    name: 'Zero-G Prototype X',
    type: 'Hover Prototype',
    plate: 'HOVER-X',
    accent: 'cyan',
    stats: { boost: 30, grip: 22, drift: 12, neon: 27, chaos: 9 }
  },
  {
    id: 'neon-rally-hopper',
    name: 'Neon Rally Hopper',
    type: 'Rally Buggy',
    plate: 'MUD-86',
    accent: 'cyan',
    stats: { boost: 18, grip: 30, drift: 25, neon: 14, chaos: 13 }
  },
  {
    id: 'chrome-alley-cruiser',
    name: 'Chrome Alley Cruiser',
    type: 'Midnight Cruiser',
    plate: 'NOIR-85',
    accent: 'pink',
    stats: { boost: 22, grip: 21, drift: 19, neon: 26, chaos: 12 }
  },
  {
    id: 'spoiler-pocket-gt',
    name: 'Spoiler Pocket GT',
    type: 'Winged Hatch',
    plate: 'WING-07',
    accent: 'cyan',
    stats: { boost: 24, grip: 26, drift: 27, neon: 13, chaos: 10 }
  },
  {
    id: 'ion-skimmer-mk4',
    name: 'Ion Skimmer MkIV',
    type: 'Hover Prototype',
    plate: 'ION-44',
    accent: 'pink',
    stats: { boost: 27, grip: 16, drift: 18, neon: 31, chaos: 8 }
  }
]);
