# Sunset Sprint Turbo — Integration Notes (`gemini/sunset-sprint`)

No changes are required in `App.jsx`, `GameRouter.jsx`, `arcadeGamesCatalog.js`, or `index.css`.

## Preserved Contracts
- Leaderboard key `'sunset'` (`onRecordHighScore('sunset', st.score)`) and storage key `SPRINT_BEST_SCORE_KEY = 'thememes_sunset_best_v1'` are unchanged.
- `CHECKPOINT_DISTANCE_M = 1200`, `CHECKPOINT_TIME_BONUS = 18`, `STAGE_PALETTES`, `<ResumeCountdown>`, `restartArmed`, and `onRunRestart?.('sunset')` are preserved.
- `DRAW_DISTANCE_LITE = 140` and zero-allocation `PROJ_POOL` rendering remain intact.

## Performance & Accessibility
- 60fps target: particle pool stays strictly bounded at `MAX_PARTICLES = 64` and zero per-frame object allocations are added to the projection loop.
- `.tm-lite-perf` disables peripheral speed lines, halves dense foliage sprites (`n % 2 === 1`), disables screen shake, and skips `backdrop-filter`.
- `prefers-reduced-motion` / `isReducedMotionActive()` disables speed lines, camera shake, and hill horizon pitch shift.
