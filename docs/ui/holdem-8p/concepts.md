# 8-Player Texas Hold'em — Concepts (`gemini/holdem-8p`)

## Concept 1 (Chosen): **NEON ELLIPSE RING (DESKTOP) -> COMPACT HORSESHOE DECK (390px)**
- **What it looks like:** On desktop (`1280×800`), up to 7 opponent pods hug an elliptical cyan-rimmed arcade felt table while the player (`YOU`) sits centered at 6 o'clock with large readable hole cards. On mobile (`390×844`), opponent pods snap cleanly into a tight 2-to-3-column top arc above the oval board, keeping every chip stack, blind/fold status, dealer `D` badge, community card, and action bar visible on screen.
- **How it feels to play:** Clear turn halo + timer bar spotlights who has action without visual clutter; side pots surface cleanly as compact pills (`Main 400 • Side 350`) when short stacks shove, and throttled room broadcasts keep 8-player action snappy.
- **Wow moment:** Seven rivals seated simultaneously around a glowing 80s neon felt ellipse with live pot splits flashing beneath the 5-card river.

## Concept 2: **HORIZONTAL CAROUSEL OPPS**
- **What it looks like:** Scrollable row of opponent cards above the felt on phones.
- **How it feels to play:** Swipe left/right to see who checked or bet.
- **Why not chosen:** Hiding active players off-screen forces scrolling before calling an all-in — seeing all 7 opponents simultaneously beats scrolling.

## Concept 3: **AVATAR-ONLY DOTS ON MOBILE**
- **What it looks like:** Tiny circular avatars around an oval with text tooltips on tap.
- **How it feels to play:** Tap avatars to read bets and chips.
- **Why not chosen:** Extra taps slow down fast timed Hold'em hands. Compact 2-line seat pods show chips, bet, action tag, and folded/away state at a glance.

## Why Concept 1 Wins
Concept 1 preserves desktop casino-oval immersion while guaranteeing zero card overlap or hidden opponents at `390×844`, keeps all existing `MpPokerTable` props/testids backward-compatible, and keeps `.tm-lite-perf` lightweight.
