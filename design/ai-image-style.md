# AI image style (owner: design-director, used by image-studio)

## The look
**Original, funny, photographic or richly illustrated meme pictures, varied in colour and medium.** The site's dark neon frame carries the brand; the pictures don't all have to. The joke comes first: it must read in the picture itself, instantly at phone size, with clear space for a caption.

## Neon is an accent, not the look (Cormac, 21 Nov 2026)
- In any batch, **at most about 1 in 4 images** uses the magenta-pink/cyan neon night look, and never two in a row in feed order.
- The rest each get their **own palette and medium**: photo, watercolour, oil, gouache, claymation, needle-felt, linocut, risograph, cut-paper, coloured pencil, 3D render, vintage print, etc. Avoid repeating a palette within a batch.
- Bright, cute, uplifting and daylight scenes are welcome. Comedy beats mood.

## Base block (paste into every prompt, then fill in that prompt's medium, subject and palette)
> Generate one image. Original funny meme image. [medium]. [subject and joke]. Look: [palette and light]. One clear, expressive subject, clean uncluttered composition. Full-bleed 4:3 image. Plain [background] continues all the way up to the very top edge, plain [floor/foreground] continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos.

For the neon-accent images, the look line is: *80s synthwave mood, dark night lit by magenta-pink and cyan neon, soft haze, subtle film grain.* Reference batch: `assets/prompts/B006-feed-dank.md`.

## Rules
- **Subjects:** original characters only. Animals, robots, arcade cabinets, invented everyday people (clearly generic, not resembling anyone real), objects with personality.
- **Never:** real people or lookalikes, celebrities, politicians, copyrighted or trademarked characters (no Pepe, Doge-the-real-dog likeness, Spider-Man, Wojak, etc.), recreations of famous meme photos, brands, logos, real products, real game footage, named artists' styles.
- **No text in the image.** Captions are added by the site's canvas code. AI text comes out garbled.
- **Caption space:** keep the top ~18% and bottom ~18% calm (sky, wall, floor, blur).
- **Shape:** 9:8 (the feed's 540×480 frame). Ask Gemini for a 4:3 landscape and crop to 9:8; keep subjects away from the side edges.
- **Colour roles:** amber/gold only where the joke is about money or winning; pink/cyan neon only on the accent images.
- **Consistency comes from quality, not sameness:** every image clean, well lit, one clear subject, the same caption-safe framing.

## Reject if
Looks like a real or famous person · any character you could name · text or letter-like marks · a logo or watermark-like shape · warped hands/faces · cluttered (subject unclear at 300 px wide) · the joke doesn't read without the caption · a batch where neon or one palette dominates.
