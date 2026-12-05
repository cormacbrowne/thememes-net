# AI image style (owner: design-director, used by image-studio)

## The look
**Original, photographic or richly illustrated meme pictures with an 80s feel.** These replace the flat pixel-graphic seed cards. They should read instantly at phone size and leave clear space for a caption.

**Mixed looks, one brand thread** (since B002-v2, approved by Cormac 21 Nov 2026). The first all-magenta/cyan-night batch looked samey in the feed, so:
- **About 1 in 4 images is full neon** (dark scene in magenta-pink and cyan glow). Never two neon prompts next to each other in a batch.
- **The rest each get their own light and palette** (daylight, golden hour, fluorescent office, pastel, moonlight, VHS flash, etc.), written as a `Look:` line in the prompt, with **one saturated colour pop**.
- **Brand thread on every image:** subtle film grain, punchy 80s colour, one clear funny subject. This is what ties the set to the site; the site's own dark UI and neon frame do the rest.
- **Render styles rotate** across a batch: photo-real, rich 3D animated film, painted illustration.

## Shared block (paste after every prompt, after its `Look:` line)
> Original funny meme-style image with an 80s feel: punchy 80s colour, subtle film grain, one clear expressive funny subject, one saturated colour pop, clean uncluttered composition. Full-bleed landscape 4:3 image. The background continues all the way to the very top edge and the floor or ground continues all the way to the very bottom edge; both are calm, plain, even mid-to-dark tones with little detail, no bright lights, no white or pale areas and no fine pattern. Faces sit between 28% and 62% of the image height, all key action stays between 22% and 70%, and nothing important is near the left or right edges. No text, no letters, no logos. Do not include: any text, letters, numbers, digits, logos, brands, signs, labels, posters, screens with writing, real people, famous characters, a human, glowing rectangles, comic speech bubbles, motion lines, comic effect lines, scratches or marks that resemble writing, multiple panels, borders.

Add prompt-specific negatives after it (e.g. "markings on the keycaps"). Never mention watermarks (D-003 C3). Don't name "bars" or "letterboxing": Gemini draws them.

## Rules
- **Subjects:** original characters only. Animals, robots, arcade cabinets, invented everyday people (clearly generic, not resembling anyone real), objects with personality.
- **Never:** real people or lookalikes, celebrities, politicians, copyrighted or trademarked characters (no Pepe, Doge-the-real-dog likeness, Spider-Man, Wojak, etc.), brands, logos, real products, real game footage, named artists' styles, close recreations of a famous meme photo or drawing (reuse the joke idea with a different subject, setting and composition; D-003 C4).
- **No text in the image.** Captions are added by the site's canvas code. AI text comes out garbled. Objects that invite lettering (keyboards, forms, wheels, machines, screens, buttons) must be called "blank", "plain" or "unmarked", with a matching negative.
- **Caption space** (from `scripts/build-seed-memes.cjs`, 1080×960 output): the top caption and its scrim cover the top ~27%; the bottom caption, scrim and footer cover the bottom ~36% (from 64%). Faces go between ~28% and 62% of the height; nothing tall (raised arms, stacks, flames) pushes into the top band. Both bands stay calm, plain and mid-dark so white captions read.
- **Shape:** 9:8 (the feed's 540×480 frame). Ask Gemini for 4:3 landscape and crop to 9:8 (about 8% off each side, so keep subjects in the middle 80% of the width).
- **Colour roles still apply:** natural warm light is fine, but **glowing amber accents only where the joke is about money or winning**. Pink/cyan neon is for the neon share of the batch or as a single colour pop.
- **Consistency:** the brand thread above, plus a mix of looks planned per batch (write the plan at the top of the prompt file).

## Reject if
Looks like a real or famous person · any character you could name · text or letter-like marks · a logo or watermark-like shape · warped hands/faces · cluttered (subject unclear at 300 px wide) · face or key action under a caption band · flat or washed out (no colour pop, no 80s punch) · two neon images side by side in the batch order.
