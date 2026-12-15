# Concepts — Wave 2: Full-Screen Reels (`reels-size`)

## Problem
Currently `src/index.css` gives `.tm-reels-media-wrap` `padding: 8px 8px 254px` on mobile and `10px 68px 172px 10px` on desktop, plus caps `.tm-reels-container` at `calc(100dvh - 196px)`. That squeezes tall memes into a small box in the upper half of the screen while leaving dark empty space below.

---

## Concept 1: **Edge-to-Edge Cinema Stage + Smoked-Glass Overlays** (CHOSEN)
- **What it looks like:** The Reels container fills the full available viewport height (`100dvh - var(--tm-nav-h) - var(--tm-dock-h)` on mobile, near full viewport on desktop) with zero padding around `.tm-reels-media-wrap`. The meme image or video fills `100% × 100%` using `object-fit: contain` so neither tall (9:16) nor wide (16:9) memes ever crop. The top nav, right-hand action rail (`.tm-reels-action-bar`), and bottom-left metadata/buttons (`.tm-reels-meta-overlay`) float over the image on translucent smoked-glass gradient scrims with `env(safe-area-inset-*)` awareness.
- **How it feels to play:** Swiping up/down snaps crisp full-height frames instantly. The `🚩 Report` pill stays pinned, visible, and at least 44×44 px tappable in the bottom-left quick row, while an optional "Clean" eye toggle lets viewers hide the HUD text momentarily without losing the Report button.
- **Wow moment:** Opening a 9:16 tall meme expands from a postage stamp into a full-screen vertical stage, with glowing smoked-glass neon action pills floating cleanly along the right edge.

## Concept 2: **Split Bottom Dock**
- **What it looks like:** Keep the image at `80%` height and place a horizontal action bar underneath it.
- **How it feels to play:** Familiar YouTube-Shorts-lite layout with zero overlap on captions.
- **Wow moment:** Zero text collision at the bottom edge.
- *Why not chosen:* A fixed bottom bar still steals ~120px of vertical height on 390×844 phones and leaves horizontal space wasted on wide memes. Floating translucent overlays give maximum image size while keeping text legible via a soft bottom gradient scrim.

## Concept 3: **Tap-to-Reveal Chrome**
- **What it looks like:** Hide all buttons by default and only fade them in when the user taps the screen.
- **How it feels to play:** Ultra-minimalist full-bleed viewing.
- **Wow moment:** Pure unobstructed meme canvas.
- *Why not chosen:* Hiding controls by default violates our moderation rule ("Keep the report button and moderation paths as easy to reach as they are now") and makes upvoting/sharing take two taps.

---

## Why Concept 1 Wins
Concept 1 maximizes meme area for both 9:16 and 16:9 aspect ratios using `object-fit: contain` across the full slide height, preserves instant 1-tap access to Vote, Remix, Share, Comments, Save, and ≥44px `🚩 Report`, and respects safe areas, `.tm-lite-perf`, and `prefers-reduced-motion`.
