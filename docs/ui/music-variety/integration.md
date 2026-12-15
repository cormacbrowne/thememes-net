# Integration Notes — Wave 3: Music Variety & Sound On (`gemini/music-variety`)

## 1. `src/data/cosmetics.js` (Optional Follow-Up)
- `src/utils/radioBus.js` removed `cosmeticId: 'station-italodisco'` from `italodisco` in `BASE_RADIO_STATIONS` so **Italo Disco '84** is unlocked for everyone as the new default station.
- In `src/data/cosmetics.js` (~lines 180–188), `station-italodisco` currently still exists as a shop item (`tokenCost: 30`). Claude should either mark it `freeDefault: true` (`tokenCost: 0`) or swap that shop slot for a bonus station so the Arcade Shop doesn't try to sell a station that is already unlocked.

## 2. Verification Notes
- All 15 stations in `STATIONS` now generate 64-bar arrangements with an `A / B / A' / C` 16-bar song form, chord changes per section, 4/8/16-bar drum fills, breakdowns, and seeded per-bar motif variations.
- `jinglesynth` uses sleigh-bell double-shakes, celesta/glockenspiel leads, and warm major7/add9 pads.
- `sleighwave` uses a swung 6/8 waltz feel (`stepsPerBar: 12`, 108 BPM) with sleigh bells, warm pads, harp arpeggios, and 100% original procedural glockenspiel leads.
