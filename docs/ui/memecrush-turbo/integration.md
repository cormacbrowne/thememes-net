# Integration Notes — Wave 4a: MemeCrush Turbo (`gemini/memecrush-turbo`)

- **No wiring changes required:** `MemeCrushGame` keeps its exact default export signature, save keys (`tm_crush_levels_v2`, `tm_crush_highscore`), `onRecordHighScore('crush', ...)` hook, and `validateStakedGamePayout` M$ Bonus Run flow.
- **60fps & Low-End Phones (`.tm-lite-perf` / Reduced Motion):**
  - Replaced CSS `box-shadow` glow on the cabinet and TURBO rim with `none` under `.tm-lite-perf`.
  - Tile drop animations use pure GPU-friendly `transform: translateY(...)` (`tmCrushTileDrop`) and disable all board shake, drop, burst, and hint animations under `prefers-reduced-motion`, `[data-reduced-motion='on']`, `.tm-calm`, and `.tm-lite-perf`.
