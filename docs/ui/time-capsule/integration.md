# Time Capsule 2026 — Integration Notes (`gemini/time-capsule`)

Standalone lazy page `src/components/TimeCapsule2026.jsx` (default export), stylesheet `src/components/TimeCapsule2026.css`, pure local helpers `src/utils/timeCapsule.js`, and `tests/vitest/timeCapsule.test.js`.

## Privacy & Policy Notes
- **100% client-only**: photo stays in browser memory (`URL.createObjectURL` + local `<canvas>` PNG download). Zero network requests, zero uploads, zero storage beyond the download.
- No `"GTA"` tag, no `"no watermark"` claim, no audio/sound in this version.
- Exported `time-capsule-2026.png` carries the `www.thememes.net` stamp and `CRYO-SEALED: OPEN 2027-12-31` badge.

## Route Wiring (for Claude Side)
- Mount `lazy(() => import('./components/TimeCapsule2026.jsx'))` at e.g. `/time-capsule` in `src/main.jsx` (or `App.jsx`), plus SEO route/sitemap entry and `vercel.json` rewrite before the catch-all.
