# Concepts — Wave 4a: MemeCrush Turbo (`memecrush-turbo`)

## Context & Brand
80s neon cyber-arcade puzzle cabinet ("one neon sign in a dark room"): `--tm-night-0`/`--tm-night-1` smoked glass, cyan/pink/green/purple neon tiles, amber strictly reserved for M$ Bonus Run.

---

## Concept 1: **10-Second TURBO Overdrive + Velocity Drop Cascades** (CHOSEN)
- **What it looks like:** A dedicated electric-cyan **TURBO** charge bar sits in the HUD next to Moves & Score. Every cascade combo (`2×`, `3×`, `4×+`) and special tile (**Line Blaster**, **Colour Bomb**, **Meme-Bomb**) charges the bar. At 100%, the board frame ignites in a static neon cyan-pink overdrive rim with a live 10.0s countdown badge (`⚡ TURBO 2×`).
- **How it feels to play:** Cascades & gravity falls run noticeably snappier normally (`90ms`/`110ms` vs `135ms`/`165ms`) and shift into **double speed** (`48ms`/`62ms`) during the 10-second TURBO window, while scoring doubles on top of the escalating combo multiplier (`1×`..`8×`). Tiles animate their exact row drop distance (`--drop-rows`) so cascades feel physical and punchy.
- **Wow moment:** Triggering a Meme-Bomb inside a 4× cascade fills TURBO mid-turn — the board flashes a crisp callout (`⚡ TURBO OVERDRIVE — 10s DOUBLE SPEED!`), the timer ticks down live, and the next two moves chain at arcade lightning pace.

## Concept 2: **Turn-Based Freeze Frame**
- **What it looks like:** Keep all animations at fixed 140ms speed and add a turn-counter bonus only.
- **How it feels to play:** Predictable, slower, less distinct from Disco Fever.
- **Wow moment:** Higher numbers on the score popup.
- *Why not chosen:* Doesn't deliver the visceral "double-speed" 10-second rush requested for TURBO mode.

## Concept 3: **8-Way Diagonal Swaps**
- **What it looks like:** Allow diagonal tile swaps during TURBO.
- **How it feels to play:** Very chaotic on 390px touch screens where finger swipes easily hit diagonals by mistake.
- **Wow moment:** Unexpected accidental matches.
- *Why not chosen:* Hurts touch precision on mobile; keeping crisp 4-way swipes with snappier timings and real 10s double-speed scoring is far better.

---

## Why Concept 1 Wins
Concept 1 gives players an authentic 10-second real-time TURBO overdrive with double-speed scoring and double-speed cascades, clear naming for Line Blaster / Colour Bomb / Meme-Bomb specials, smooth CSS transform-only drop animations, and full reduced-motion / `.tm-lite-perf` fallbacks for 60fps on low-end phones.
