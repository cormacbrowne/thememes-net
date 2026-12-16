# Concepts — Wave 1: Christmas + New Year 2027 Meme Cards (`card-stickers`)

## Context & Brand
80s neon cyber-arcade aesthetic ("one neon sign in a dark room"): `--tm-night-0` / `--tm-night-1` smoked glass panels, one strong neon accent per screen (pink `--tm-pink` primary CTA, cyan `--tm-cyan` navigation/selection, amber `--tm-amber` reserved strictly for M$250 bonus money), Orbitron/Oxanium titles, Outfit body copy. Every sticker is crisp inline neon-tube vector SVG (no emoji fonts as art, no brands, no real people).

---

## Concept 1: **Neon Foil Sticker Studio** (CHOSEN)
- **What it looks like:** A clean two-mode switcher at the top of the card maker (`🎄 Christmas` | `🪩 New Year 2027`) flips the picture shelf, quick-wish chips, and neon sticker drawer between festive tinsel-arcade and midnight-2027 synthwave. On the left, the live card acts as an interactive sticker stage where dragged/tapped SVG stickers sit directly over the meme image with glowing vector outlines, and a sleek "Inside Note" panel directly below the card displays the 200-char personal message in crisp Outfit type with a neon hairline border.
- **How it feels to play:** Tapping a sticker from the scrollable neon tray snaps it onto the card with a subtle gesture-gated synth pop (`sfx.playClick()`). Users can drag stickers smoothly with pointer capture (or nudge/scale/rotate via a large 44px selected-sticker toolbar on phones, so tiny two-finger pinches are never required). Tapping a quick-wish chip fills a witty 2027 or Christmas message they can customize up to 200 characters. Recipient reveal pops open the envelope/neon seal, shows the card with animated stickers (static under reduced motion), reveals the personal message card, and preserves the amber M$250 bonus claim.
- **Wow moment:** Downloading the card PNG renders the meme, top/bottom Impact captions, every placed SVG sticker (at exact position, scale, and rotation), AND the personal note card into a crisp shareable graphic — while the entire state still fits inside a compact `/c/<code>` URL with zero server storage.

## Concept 2: **Arcade Postcard Flip**
- **What it looks like:** A physical-style front/back card toggle with a 3D CSS `rotateY(180deg)` flip between the meme+stickers front and a lined neon postcard back for the 200-char message and To/From stamp.
- **How it feels to play:** Recipients open the card and click "Flip Card" to read the message. Playful, tactile, feels like receiving a real postcard.
- **Wow moment:** A neon postage stamp ("AIRMAIL · M$250 ENCLOSED") animates onto the back corner when flipped.
- *Why not chosen:* On 390px mobile, hiding the personal message behind a flip risks recipients missing the message or forgetting to flip, and makes PNG download require a 2-panel tall image. Showing the personal note right under the meme keeps everything visible in one glance and fits mobile effortlessly.

## Concept 3: **Sticker Bomb Layer Bar**
- **What it looks like:** A DAW/timeline-like layer list below the card where each placed sticker has X/Y sliders and rotation dials instead of direct canvas dragging.
- **How it feels to play:** Precise numeric control, very structured, zero accidental drags while scrolling on mobile.
- **Wow moment:** Presets like "Corner Fireworks" or "Snowstorm Border" drop 6 stickers at once in a choreographed pattern.
- *Why not chosen:* Sliders feel clinical compared to dragging a sticker directly onto a meme's forehead, though keeping 44px scale/rotate/nudge buttons alongside direct drag gives us the best of both worlds.

---

## Why Concept 1 Wins
Concept 1 ("Neon Foil Sticker Studio") combines direct-manipulation sticker dragging on desktop and mobile with accessible 44px scale/rotate/remove pills for the active sticker, keeps the 200-char personal message immediately legible below the meme on both creator and recipient views, preserves every legacy v1 `/c/<code>` link untouched, and exports a complete PNG with stickers + message included.
