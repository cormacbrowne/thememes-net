# Neon Dyno Duel — Integration Notes (`gemini/dyno-duel`)

Standalone solo-vs-bot car stat-duel game:
- `src/data/dynoDuelCards.js` (12 original fictional neon cars across the 6 existing silhouettes, each summing strictly to 100)
- `src/utils/dynoDuelEngine.js` (pure match engine, 100-point budget validator, local garage storage)
- `src/components/DynoDuelGame.jsx` + `.css` (default export)
- `tests/vitest/dynoDuel.test.js`

## Rules Compliance
- Solo vs CPU bot only — no online play, no M$, no amber, no new sounds.
- Never uses trademarked car names or "Top Trumps" / "Trumpz".

## Route & Lobby Wiring (for Claude Side)
- Add lazy route `/games/dyno-duel` in `GameRouter.jsx`, `seoRoutes.js`, `arcadeGamesCatalog.js`, and `vercel.json`.
