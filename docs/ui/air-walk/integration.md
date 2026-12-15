# Air-Walk Meme — Integration Notes (`gemini/air-walk`)

## Shipped Asset (`AirWalkMeme.jsx`)
- Tested `@imagemagick/magick-wasm` (`dist/x64` failed `compileError` on Node v22 table limits; `dist/x86` wrote a static `13.6 KB` PNG without `ANIM`/`ANMF` WebP animation chunks) and checked system PATH (no `ffmpeg`/`webpmux`/`magick` installed).
- Per the Wave 6 brief, shipped the original looping SVG/CSS component **`src/components/AirWalkMeme.jsx`** and **`src/components/AirWalkMeme.css`** instead.

## Component Contract
```jsx
<AirWalkMeme caption="LEAVING 2026 LIKE I HAD TRACTION THE WHOLE TIME" compact={false} />
```
- Uses `--tm-*` tokens (`--tm-night-0`, `--tm-cyan`, `--tm-pink`, `--tm-ok`), crisp pixel/vector cyber-climber, flickering glowing invisible step treads, scrolling night stars, and stops cleanly to a calm static ascent pose under `prefers-reduced-motion`, `[data-reduced-motion="on"]`, `.tm-calm`, or `.tm-lite-perf`.

## Meme Maker Canvas Export Flatten Note
- **Yes — the meme maker's canvas export flattens WebP/DOM animations to a single frame.**
- Why: `MemeForge` (`src/utils/memeEngine.js` via `canvas.toBlob` and `src/utils/mediaPipeline.js`) only runs the multi-frame re-encoder (`gifuct-js` + `gifenc`) when media type is `'gif'`. Any `.webp` asset is treated as a static `'image'` and drawn once onto `<canvas>`.
- To keep `<AirWalkMeme />` animated, render it directly as a React card/feature slot, or capture SVG frames into `gifenc` if remixable GIF export is desired later.
