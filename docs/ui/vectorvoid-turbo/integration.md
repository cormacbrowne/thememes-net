# Vector Void Turbo — Integration Notes (`gemini/vectorvoid-turbo`)

No changes are required in `App.jsx`, `GameRouter.jsx`, `arcadeGamesCatalog.js`, or `index.css`.

## Preserved Contracts
- Existing leaderboard key `'void'` (`onRecordHighScore('void', st.score)`) and local best key `VOID_BEST_SCORE_KEY = 'thememes_void_best_v1'` remain intact.
- `<ResumeCountdown>`, `restartArmed`, `onRunRestart?.('void')`, and `validateStakedGamePayout` behaviour remain unchanged.
- `clampedDt` guard (`Math.min(0.05, Math.max(0.001, dt))`) in `src/utils/vectorVoidEngine.js` is preserved and all motion/cooldowns scale by `clampedDt`.

## Performance & Accessibility
- 60fps target: `sparks` capped at 84 (`24` in `.tm-lite-perf`), `trails` capped at 26 (`8` in `.tm-lite-perf`), `rings` capped at 10, and `popups` capped at 12.
- `.tm-lite-perf` skips expensive `ctx.shadowBlur` calls and disables screen shake.
- `prefers-reduced-motion` / `[data-reduced-motion="on"]` / `.tm-calm` disables screen shake and lowers visual flash intensity while preserving readable pickups and HP rings.
