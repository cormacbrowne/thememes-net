# Forehead Flash — Integration Notes (`gemini/forehead-guess`)

Standalone party game component (`src/components/ForeheadGuessGame.jsx`, `ForeheadGuessGame.css`), decks (`src/data/foreheadDecks.js`), and pure engine (`src/utils/foreheadGuessEngine.js`). Zero forbidden files modified.

## Component Contract (`ForeheadGuessGame.jsx`)
```jsx
<ForeheadGuessGame
  onBack={() => navigateHome()}
  soundOn={soundOn}
  onToggleSound={toggleSound}
/>
```
All props are optional.

## Suggested Wiring (for Claude Side)
- Route `/games/forehead-flash` in `src/data/seoRoutes.js` and `vercel.json` (before catch-all), plus sitemap entry.
- Card entry in `src/data/arcadeGamesCatalog.js` (`category: 'party'`, free-to-play, zero M$).
- GameRouter case `'forehead-flash'` lazy-loading `ForeheadGuessGame`.

## Device Orientation & Accessibility Notes
- Calls `DeviceOrientationEvent.requestPermission()` strictly inside the user's tap handler on **Enable Tilt & Start** (required for iOS Safari 13+).
- Always provides tactile **GOT IT (+1)** and **PASS** buttons so desktop browsers, laptops, and denied-permission phones play cleanly without hardware sensors.
- Respects `prefers-reduced-motion`, `.tm-calm`, and `.tm-lite-perf`. No audio plays before a user tap.
