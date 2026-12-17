# Meme Crossing

**Hook (one line):** Hop a house mascot across neon traffic and a glowing river. Everyone gets the same course each day, and you share how far you got.
**Type:** arcade game
**Status:** carded (7 Dec 2026)

## The 5-second version
The cabinet opens on a lane-filled neon street. "TAP TO HOP" pulses. Tap = hop forward, swipe left/right/back = sidestep. The first car whooshes past on hop two, and you are hooked.

## Core loop
1. Hop up through road lanes (cars, bikes, hover-vans), safe strips, then river lanes (drifting logs and lily-pads you ride).
2. Every 10 lanes is a checkpoint strip with a small score bonus. Speed creeps up.
3. You die by getting hit, drowning, or idling too long (a slow "scroll wipe" pushes from behind).
4. **Daily Run:** one seeded course per UTC day with 3 attempts and the best one counts. **Endless:** random seed, arcade leaderboard.

## Why people share it
Result line, spoiler-free: `🐸 Meme Crossing #12 — 14 lanes ⬆️⬆️💥 thememes.net` (arrows = checkpoints passed, 💥/🌊 = how you died). The link opens that day's run. Endless shares as a "Beat my score" link (33.29) with an OG card.

## Look and sound
Dark asphalt, magenta/cyan lane lines, chrome cars with neon underglow, a synthwave river with a grid reflection. Hopper = an **original** house mascot (a neon toad-bot or similar from design-director; no Pepe or other real meme characters). Sounds: a soft blip per hop, a doppler whoosh, a splash, a short arpeggio at checkpoints. All original, nothing from Frogger or Crossy Road.

## Smallest playable version
Endless mode plus Daily Run (seeded, 3 attempts, local best), the share line, and the leaderboard. Later: unlockable skins (tickets, 33.27), lane types (trains, lasers), streaks.

## Build notes
- Pure engine `src/utils/memeCrossingEngine.js`: seeded RNG (a mulberry32-style generator; there is no shared daily-seed util yet, so build `src/utils/dailySeed.js` once for 33.28 and reuse it), lane generation, collision checks, tick. Unit-test that the same seed gives the same course.
- `MemeCrossingGame.jsx` in `GameShell`, canvas with `touch-action: none`, plus an entry in the lobby catalogue, an SEO route, prerender and sitemap entries, and a smoke test.
- Leaderboard reuses the existing scores table (33.14). Daily results are client-side only, so they cost nothing on Supabase.
- Split: engine and tests in Claude Code. Sprite and lane art via image-studio or Antigravity. Review in Claude Code.

## Risks
- Originality: the genre is fine, but the name, art, sounds and copy must avoid "Frogger" and "Crossy Road". **The SEO brief targets "crossy road style game online free", and that includes a trademark** (legal question below).
- No gambling mechanics. Performance is fine (simple sprites). No UGC.
- Near Sunset Sprint (lane dodging)? No. That is a forward runner, and this is a grid hopper.

## Scores
Fun 4 · Share 5 · Brand 4 · Cheap 4 · Low risk 3

## Open questions
1. Legal: can the "crossy road style" phrase appear anywhere in copy or meta, or do we target generic terms only ("road crossing game online free", "hop across the road game")? My default is generic terms only.
2. Should the Daily Run sit inside the planned 33.28 Daily Arcade Challenge or have its own page? I recommend building the shared daily-seed util first.

## Views (filled by /pitch)
- design-director:
- audio-director:
- tech-lead:
- legal-compliance:
- monetisation / growth:

## Decision
