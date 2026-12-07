# Meme Defense

**Hook (one line):** Cringe is raining on the meme feed. Tap the sky to pop neon interceptor bursts before it hits the servers.
**Type:** arcade game
**Status:** carded (7 Dec 2026)

## The 5-second version
Six glowing server towers sit on a neon horizon. Pixel "cringe bombs" streak down. "TAP TO DEFEND" shows. One tap sends a beam up to that point, and a cyan ring bursts and wipes out whatever drifts into it.

## Core loop
1. Tap anywhere in the sky to fire. The shot travels from the nearest of 3 relay towers, and the burst expands and fades.
2. Each tower has limited charge per wave, so you fire smart and set up chain reactions (enemies caught in a burst burst too).
3. Waves bring new threats: splitters ("reply-all spam"), zig-zag "bot swarms", slow "mega-cringe" that needs 2 hits.
4. End of wave: bonus for surviving servers and unused charge. Game over when every server is down.
5. **Daily Run:** a fixed wave script per day, 3 attempts, best counts. **Endless:** leaderboard.

## Why people share it
`🛡️ Meme Defense #12 — wave 9 🟦🟦🟦🟥🟦🟥 48,200 thememes.net` (squares = servers still alive). Chain-reaction "MEGA COMBO x7" moments make good clips. Endless uses the "Beat my score" link (33.29).

## Look and sound
A synthwave city skyline in silhouette, a grid floor, server towers with pulsing LEDs. Threats are original glyphs (a cringe-face blob, spam envelopes, bot cubes), not real logos or memes. Bursts are additive-blend neon rings. Sounds: a soft launch thump, a bright burst chime that pitches up through a chain, and a low alarm when a server falls. All original.

## Smallest playable version
Tap to fire, 3 relays, 6 servers, 3 enemy types, Daily plus Endless, share line, leaderboard. Later: power-ups (EMP, slow-mo), boss waves, ticket payouts (33.27).

## Build notes
- Pure engine `src/utils/memeDefenseEngine.js`: seeded wave scripts, burst/enemy collision (circle vs point), chain resolution, scoring. Unit-test that a seed's waves are deterministic and that chains resolve correctly.
- `MemeDefenseGame.jsx` in `GameShell`, canvas, tap/click plus keyboard (cursor and fire) plus gamepad. Cap particles in lite mode, and reduced motion turns off screen shake.
- Shares the `dailySeed.js` util with Meme Crossing and 33.28. Leaderboard uses the existing scores table. No new Supabase load beyond score rows.
- Split: engine and tests in Claude Code. Enemy, tower and skyline art via image-studio or Antigravity.

## Risks
- Originality: the "defend cities from falling projectiles" genre is fine, but we never use "Missile Command", Atari art, or its crosshair/city look. The theme is the meme feed, not war. Avoid any real-world bombing imagery.
- Overlap: Meme Invaders also shoots at descending threats, but this is aim-and-predict by touch with no ship, so it plays differently. Vector Void has free flight and is also different.
- Performance: chain reactions can spike particles, so cap them.

## Scores
Fun 4 · Share 4 · Brand 5 · Cheap 4 · Low risk 4

## Open questions
1. Is the "missiles" wording OK in copy, or do we say "cringe drops / spam bombs" only? My default is to avoid military words.
2. Is one-thumb tap enough on small phones, given that a finger hides the target? Option: fire on release with a ghost reticle offset above the finger.

## Views (filled by /pitch)
- design-director:
- audio-director:
- tech-lead:
- legal-compliance:
- monetisation / growth:

## Decision
