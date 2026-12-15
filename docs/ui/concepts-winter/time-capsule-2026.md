# Concept (a): Time Capsule 2026 — "CHROME VAULT 2026"

## Core Loop (100% Client-Side, Zero Upload)
- **What it looks like:** Brushed-chrome dark CRT frame (`--tm-night-0`) with a cyan holographic foil border and a chunky red/pink **CRYO-SEAL** wax/neon stamp in the corner.
- **How it feels:**
  1. **Capture or Drop:** User snaps a webcam/phone photo via `<input type="file" accept="image/*" capture="user">` or drags an image from Camera Roll — decoded purely via `URL.createObjectURL` / `createImageBitmap` in memory. **Zero bytes ever touch Supabase Storage or any API.**
  2. **Meme Caption + 2026 Stamp:** User fills one top-line setup + bottom-line punchline (client-side `checkTexts` check included so downloadable memes stay clean), plus picks one quick 2026 memory tag (`Survived 2026`, `Sleep Optional`, `Still Waiting On GTA...`, `Plot Twist Year`).
  3. **The "Seal" Wow Moment:** User pulls/clicks a physical **STAMP & SEAL** lever. Under normal motion, frosted scanlines sweep across the photo, mechanical relay clicks sound (after user gesture), a metallic **CRYO-SEALED: OPEN 2027-12-31** watermark burns onto the composite `<canvas>`, and `canvas.toBlob('image/png')` triggers an instant local file download (`time-capsule-2026.png`). Under `prefers-reduced-motion` / `.tm-lite-perf`, the seal stamps cleanly without sweep motion.

## Technical Privacy & Safety Guardrails
- Explicit banner on step 1: **"Private to your device — photos never leave your browser."**
- Downscales large phone camera photos cleanly to `1080×1350` max canvas dimensions before stamping so memory stays tiny on mobile Safari.
- Reuses `XmasCardsPage` font/chrome helpers cleanly if built later.
