# Forehead Party Game — Concepts (`gemini/forehead-guess`)

## Three Original Name Proposals
1. **Forehead Flash** *(Chosen)* — Snappy, neon billboard vibe ("put your phone on your brow, friends yell clues, flash green or pass").
2. **Brow Billboard** — Self-explanatory arcade sign gag, though slightly clunkier on mobile headers.
3. **Tilt Oracle** — Plays nicely with 80s arcade mysticism, though "Oracle" sounds solo rather than loud couch party play.

## Concept 1 (Chosen): **NEON BILLBOARD // TILT + BIG TAP FALLBACK**
- **What it looks like:** High-contrast dark midnight backdrop (`--tm-night-0`) framing a giant billboard card in crisp cyan-bordered display type, readable across a living room even on a `390px` phone. Top bar locks a bright 60-second neon timer bar and live score pill.
- **How it feels to play:** Pick one of 5 original decks (`Memes`, `80s`, `Movies (By Plot)`, `Animals`, `Student Sayings`), tap **Enable Tilt & Start** (invoking `DeviceOrientationEvent.requestPermission()` cleanly on iOS user tap) or **Start (Tap Mode)**, hold phone to forehead: tilt down toward floor = **GOT IT!**, tilt up toward ceiling = **PASS**, with giant thumb buttons permanently reachable at the bottom too.
- **Wow moment:** Hitting a streak of 5 rapid answers in the final 10 seconds as the billboard snaps from cyan `GOT IT` bursts into a full end-of-round recap sheet for friends to roast your passes.

## Concept 2: **SINGLE-WORD FLASHLIGHT**
- **What it looks like:** Pure full-screen rotating text with zero buttons on screen.
- **Why not chosen:** Desktop users and tilted browser previews (plus friends whose browser denies gyroscope permission) need an immediate always-visible tap fallback.

## Concept 3: **TEAM PASS-THE-PHONE BRACKET**
- **What it looks like:** Multi-team turn tracker before every 60-second round.
- **Why not chosen:** Keeping rounds instant (pick deck -> 60s blitz -> recap) lets parties rotate players orally without setup friction.
