# Sunset Sprint Turbo — Concepts (`gemini/sunset-sprint`)

## Concept 1 (Chosen): **OUTRUN OVERDRIVE // DRIFT CHARGE & FOV WARP**
- **What it looks like:** Classic pseudo-3D sunset highway pushed with dynamic camera FOV widening at high speeds, crisp peripheral neon speed-lines during Nitro, and a clean pink-cyan HUD strip with a live Boost bar. Non-money HUD accents switch from amber to pink/cyan so amber stays strictly reserved for M$.
- **How it feels to play:** Velocity-eased steering feels weighty without input lag; tapping **DRIFT** on sweeping bends slices inward against centrifugal force, throws sparks from the rear tyres, and rapidly refills the Nitro meter. Weaving close past cars pops a punchy **NEAR MISS +100** flash and tops off boost.
- **Wow moment:** Drifting cleanly through a blind hill curve while ducking inside a semi-truck, banking a `NEAR MISS` boost refill, and hammering `⚡ NITRO` as speed-lines snap around the horizon toward the `CHECKPOINT +18s` gantry.

## Concept 2: **SLIPSTREAM DRAFTING LANE**
- **What it looks like:** Glowing slipstream ribbons trailing behind traffic cars.
- **How it feels to play:** Sitting directly behind a truck builds speed before slingshotting past.
- **Why not chosen:** Great secondary idea, but encouraging players to sit behind blind oncoming trucks increases surprise rear-end collisions on narrow 390px phones.

## Concept 3: **DAY-TO-MIDNIGHT CONTINUOUS CYCLE**
- **What it looks like:** Sky shader continuously blends from golden dusk into starlight between checkpoints.
- **Why not chosen:** Distinct abrupt stage palette swaps at each checkpoint gantry (`SUNSET BEACH` -> `NEON CITY` -> `DESERT DUSK` -> `NIGHT HIGHWAY`) are an iconic arcade reward and tested directly.

## Why Concept 1 Wins
Concept 1 turns steering, drifting, near-misses, and Nitro into a tight risk/reward loop that stays readable on mobile (`390×844`), preserves the stage-by-stage palette test contract, and degrades gracefully at 60fps under `.tm-lite-perf` and `prefers-reduced-motion`.
