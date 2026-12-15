# Vector Void Turbo — Concepts (`gemini/vectorvoid-turbo`)

## Concept 1 (Chosen): **NEON OVERDRIVE // BOSS CORE & TAP-TWIN**
- **What it looks like:** Deep void backdrop (`--tm-night-0`) lit by crisp cyan vectors, magenta/violet fragments, and glowing capsule pickups (`SPREAD`, `SHIELD`, `HYPER`). Every 3rd wave spawns a faceted **Meme Core Boss** with an orbital HP ring and floating telemetry (`404 CORE`, `LAG SPIKE`) that shatters into tagged meme fragments (`LOL`, `GG`, `404`, `BONK`).
- **How it feels to play:** Every shot snaps with a subtle directional recoil, ribbon-lit cyan thruster sparks, and a decaying **2.8s Combo Chain (`1×` → `8×`)**. Players can seamlessly switch between **Twin-Stick** arcade pads and **Tap-to-Aim** directly on the playfield — ideal on a 390px phone with one thumb.
- **Wow moment:** Triggering `HYPERDRIVE` while shattering a Boss Core pops a radial shockwave ring, kicks in 360° triple-spread fire, and cascades `4×` meme fragments across the screen while the multiplier locks high.

## Concept 2: **GRAVITY WELL SECTOR**
- **What it looks like:** Warped wire-grid background that bends slightly toward massive rocks, plus a pulsing anomaly center every 5 waves.
- **How it feels to play:** Ship drift pulls toward boss rocks, forcing orbit strafing rather than center camping.
- **Why not chosen:** On small 390px touchscreens, involuntary gravity drift can feel unfair during tight twin-stick dodging.

## Concept 3: **BULLET GRAZE ARCADE**
- **What it looks like:** Narrow graze halo around the ship hull that sparks bright white whenever a rock skims within 12px.
- **How it feels to play:** Rewards risky proximity weaving with instant hyperdrive charge.
- **Why not chosen:** Great secondary mechanic, though boss waves + clear capsule power-ups give stronger visual goals for casual arcade runs.

## Why Concept 1 Wins
Concept 1 delivers immediate arcade escalation without muddying collision fairness on mobile. Clear color-coded capsules, boss waves every 3 levels, combo chains, and a dual **Twin-Stick / Tap-to-Aim** toggle hit high replayability while keeping `.tm-lite-perf` and `prefers-reduced-motion` fast at 60fps by stripping `shadowBlur`, screen shake, and particle caps cleanly.
