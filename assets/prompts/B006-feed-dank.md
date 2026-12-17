# Batch B006: Starter feed, dank set (dank-01 to dank-16)

**Status (5 Dec 2026):** design OK (5 Dec 2026). Prompts written by image-studio for Max. After design-director OK, Cormac generates (Route A) under the same D-003 C1-C7 conditions as B004/B005 (watermark Off, one SynthID test for the batch, AI label, one log row per image).

**Tool:** Gemini app, image generation (Nano Banana) · **Variants per prompt:** 2 · **Save to:** `assets/inbox/B006/` as `B006-<Pxx>-<a|b>.png`

Style rules, negatives and reject list: `design/ai-image-style.md`. Captions come from `scripts/seed-captions.json` and are added later by `scripts/build-seed-memes.cjs`; they are shown here only so the picture makes the joke land. **No text in any image.**

**Why:** the 16 dank starter memes all reuse the 20 B002 battle pictures (`public/seed/battle-<slug>.webp`), so the same picture appears with different jokes. Each dank meme gets its own picture made for its caption. **Supersedes B001** (old dank pilot, written for out-of-date captions; do not generate from it).

**Target files (new):** `public/seed/feed-dank-<slug>.webp` (slug given per prompt). Pointing `scripts/seed-captions.json` / the build script at the new files is a tech-lead step, not part of this batch.

**Mix (Cormac's standing feedback: vary palette, setting and medium; neon is an accent):**
- Neon pink/cyan glow only on P01, P08, P11, P14 (never adjacent). Amber/gold only where the joke is money or winning (P04, P12, P15).
- Media: photo-real P01, P04, P09, P11 · watercolour P02 · Flemish oil P03 · claymation P05 · needle-felt P06 · gouache P07 · 80s airbrushed synthwave poster P08 · linocut P10 · risograph P12 · cut-paper diorama P13 · glossy 3D digital render P14 · 1950s print illustration P15 · coloured pencil P16.
- Not recreations of famous meme photos or formats: no astronaut "always has been" (P03), no trade-offer man (P05), no bell-curve chart or stick-figure faces (P06), no two-panel approve/reject layout (P11), no video-game goose likeness (P10).

**Run:** new Gemini chat per prompt. Send the prompt, save the result as `-a`; ask "another version" in the same chat and save as `-b`. Save originals unchanged. Media watermark stays **Off**.

**Wording lessons from B005:** Gemini refused "3D animated film look" and claymation gingerbread people as "third-party content". Use "glossy 3D digital render" and keep claymation to animals.

**Shared ending (already included in every prompt below):** full-bleed 4:3, plain calm mid-tone background in the top and bottom bands, subject between 22% and 78% of the height, nothing important near the side edges, no text.

---

### B006-P01: dank-01 → `public/seed/feed-dank-laughing-chinchilla.webp` (glow)
- **Caption (added later by code):** "LAUGHS AT A MEME & IMMEDIATELY UPVOTES" / "ABSOLUTE CYBER-ARCADE LEGEND"
- **Gag:** a tiny chinchilla laughing so hard at its phone it is falling off an arcade stool, one paw already slamming a big glowing button. Pure legend energy.
- **Slug:** `laughing-chinchilla`

```text
Generate one image. Original funny meme image. Photo-real night photograph inside a dim retro arcade. One fluffy grey chinchilla is tipping backwards off a tall arcade stool, mouth wide open in a huge belly laugh, tears of laughter in its eyes, holding a small blank-screened phone in one paw while its other paw slams down on a big round glowing arcade button on the cabinet beside it. Look: dark charcoal room, the chinchilla rim-lit by magenta-pink and cyan neon from the cabinet, soft haze. One clear, expressive subject in the middle, clean uncluttered composition, subtle film grain. Full-bleed 4:3 image. Plain dark wall continues all the way up to the very top edge, plain dark floor continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. The face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, screen content, real people, famous characters, a human, a real game.
```
- **Avoid:** text, letters, numbers, logos, brands, readable screens, real people, famous characters, real game art.

### B006-P02: dank-02 → `public/seed/feed-dank-daydream-sloth.webp`
- **Caption:** "REMEMBERING ACTUAL STUDY NOTES" / "PLAYING SYNTHWAVE RADIO IN MY HEAD"
- **Gag:** a sloth at a library desk, notes untouched, eyes shut, blissfully air-drumming with two pencils.
- **Slug:** `daydream-sloth`

```text
Generate one image. Original funny meme image. Loose watercolour illustration, soft wet edges, paper texture, gentle washes. One three-toed sloth sits at a wooden library desk in front of an open notebook full of blank lined pages, eyes closed, head tilted back in total bliss, air-drumming wildly with two pencils, one pencil flying out of its claw, a cold cup of tea knocked over beside it. Look: sage green, warm ochre and dusty rose, soft afternoon window light. One clear, expressive subject in the middle, clean uncluttered composition. Full-bleed 4:3 image. Plain library wall wash continues all the way up to the very top edge, plain desk front continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. The face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, writing on the pages, book titles, logos, brands, headphones with logos, music notes, real people, famous characters, a human.
```
- **Avoid:** text, writing on pages, book titles, music-note symbols, logos, brands, real people, famous characters.

### B006-P03: dank-03 → `public/seed/feed-dank-ancient-lore-raccoon.webp`
- **Caption:** "WAIT... IT'S ALL REMIXED MEME LORE?" / "IT WAS ALWAYS THIS WAY."
- **Gag:** a young raccoon scholar discovers that every ancient tablet in the archive is the same doodle of a cat with bread on its head, slightly remixed; the old goat librarian calmly nods.
- **Slug:** `ancient-lore-raccoon`

```text
Generate one image. Original funny meme image. Classical Flemish oil painting, rich glazes, visible brushwork, candle-lit chiaroscuro. In an ancient stone archive, one young raccoon scholar in a simple brown robe holds up a clay tablet carved with a crude picture of a cat wearing a slice of bread on its head, its eyes wide in shocked realisation. Behind it, an elderly bearded goat librarian in a robe nods slowly and calmly, and the low shelves between them hold rows of clay tablets carved with the same cat-with-bread picture in slightly different versions: with a hat, upside down, two cats. Look: deep umber shadows, warm candle gold, terracotta clay. Clean composition, subtle film grain. Full-bleed 4:3 image. Plain dark stone wall continues all the way up to the very top edge, plain stone floor continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, writing, runes, hieroglyphs, logos, brands, astronauts, space, guns, real people, famous characters, a famous meme, a human.
```
- **Avoid:** text, runes or writing on tablets, astronauts/space/guns (no "always has been" recreation), logos, real people, famous characters or famous meme pictures.

### B006-P04: dank-04 → `public/seed/feed-dank-token-tycoon-guineapig.webp`
- **Caption:** "INVESTED ALL TOKENS IN RARE MEME STOCKS" / "MAXIMUM OVERDRIVE GAINS!"
- **Gag:** a guinea pig in a tiny suit, tie round its head, sunglasses, lying back on a mountain of gold arcade tokens like a tycoon, a chart line on the screen behind shooting straight up off the monitor.
- **Slug:** `token-tycoon-guineapig`

```text
Generate one image. Original funny meme image. Photo-real studio photograph, crisp detail, shallow depth of field. One plump ginger-and-white guinea pig wearing a tiny pinstripe suit jacket, its necktie tied around its forehead, and small dark sunglasses, lounges on its back on a huge heap of shiny gold arcade tokens, arms spread wide, tokens spilling everywhere, with a smug, triumphant face. Behind it, softly out of focus, a single old computer monitor shows one plain green line that shoots straight up and bends out of the top of the screen. Look: deep bottle-green room, warm amber gold coins, soft desk-lamp light. One clear subject in the middle, clean uncluttered composition, subtle film grain. Full-bleed 4:3 image. Plain dark green wall continues all the way up to the very top edge, plain wooden desk continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. The face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, symbols on the coins, currency symbols, axis labels, logos, brands, real coins or banknotes, real people, famous characters, a human.
```
- **Avoid:** text, numbers, symbols or faces on the tokens, currency signs, chart labels, logos, brands, real money, real people.

### B006-P05: dank-05 → `public/seed/feed-dank-zoomies-concert-cat.webp`
- **Caption:** "I RECEIVE: BREAKFAST AT 4:15 AM" / "YOU RECEIVE: 3 AM ZOOMIES CONCERT"
- **Gag:** a cat in the middle of the night hammering a toy drum kit at the foot of a dark bed, pushing its empty bowl forward like a business proposal.
- **Slug:** `zoomies-concert-cat`

```text
Generate one image. Original funny meme image. Claymation stop-motion look, visible thumbprints in the clay, handmade felt and card set. One chunky orange tabby cat stands on a bedroom rug at night, wild-eyed and grinning, bashing a tiny toy drum kit with two wooden spoons, fur standing up, while nudging an empty food bowl forward with one back paw as if presenting a deal. Behind it, the edge of a bed with a big lump under a rumpled duvet and one pillow pulled over where a head would be. Look: midnight navy and moonlight silver-blue, the orange cat the brightest thing in the scene, cool moonlight from a window on the left. One clear, expressive subject in the middle, clean uncluttered composition, subtle film grain. Full-bleed 4:3 image. Plain dark bedroom wall continues all the way up to the very top edge, plain rug continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. The face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, clocks with numbers, logos, brands, a visible human, human hands or faces, real people, famous characters, a man holding out papers.
```
- **Avoid:** text, clock digits, logos, brands, any visible human (duvet lump only), trade-offer meme recreation, famous characters.

### B006-P06: dank-06 → `public/seed/feed-dank-meta-lore-sheep.webp`
- **Caption:** "FUNNY CAPTION = GOOD MEME" / "40 LAYERS OF IRONIC META LORE"
- **Gag:** one sheep, wool frazzled, in front of a giant conspiracy board of pinned blank pictures and red string; in the doorway a second plain sheep simply laughs at a rubber duck.
- **Slug:** `meta-lore-sheep`

```text
Generate one image. Original funny meme image. Needle-felted wool figures and a handmade felt set, soft fuzzy textures, tiny stitches. Both sheep well inside the frame, away from the side edges. On the right, one sheep with completely frazzled, static-shocked wool and huge bloodshot eyes stands in front of an enormous corkboard covered in dozens of pinned blank picture cards all connected by a chaotic web of red string, holding up one more piece of string. On the left, a second neat, calm sheep sits on the floor laughing happily at a single yellow rubber duck. Look: mustard yellow, brick red string, cream and warm grey felt, soft lamp light. Clean composition, two clear subjects, subtle grain. Full-bleed 4:3 image. Plain felt wall continues all the way up to the very top edge, plain felt floor continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, writing on the cards, charts, graphs, bell curves, logos, brands, real people, famous characters, cartoon stick-figure faces, a human.
```
- **Avoid:** text or writing on the cards, charts or bell curves (no bell-curve meme recreation), logos, brands, real people, famous characters.

### B006-P07: dank-07 → `public/seed/feed-dank-keyboard-hedgehog.webp`
- **Caption:** "YOU ALREADY HAVE 3 KEYBOARDS AT HOME!" / "CREAMY THOCK SWITCHES GO BRRRR"
- **Gag:** a small hedgehog hugging a brand-new keyboard in pure bliss while its mum, arms folded, stands beside a tower of three keyboards already at home.
- **Slug:** `keyboard-hedgehog`

```text
Generate one image. Original funny meme image. Gouache illustration, flat matte colour, visible brush texture, storybook feel. One small hedgehog in a striped jumper hugs a brand-new chunky mechanical keyboard with blank pastel keycaps tightly to its chest, eyes closed, cheeks flushed in pure bliss. Beside it, a larger mother hedgehog in an apron stands with one arm folded and one eyebrow raised, the other paw pointing at a neat stack of exactly three other keyboards on a shelf. Look: soft lilac, peach and butter yellow, flat bright daylight. Clean composition, two clear subjects, subtle grain. Full-bleed 4:3 image. Plain lilac wall continues all the way up to the very top edge, plain floorboards continue all the way down to the very bottom edge, both calm even mid-tones, never pure white. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, letters or symbols on the keys, logos, brands, real products, real people, famous characters, a human.
```
- **Avoid:** letters or symbols on keycaps, any text, logos, brands, recognisable real keyboard models, real people, famous characters.

### B006-P08: dank-08 → `public/seed/feed-dank-calculator-signup-frog.webp` (glow)
- **Caption:** "1986 ARCADE: INSERT COIN & PLAY" / "MODERN APP: MAKE AN ACCOUNT FOR THE CALCULATOR"
- **Gag:** a frog holding a pocket calculator that is spewing an endless sign-up form across the floor, while the friendly old arcade cabinet behind it just wants one coin.
- **Slug:** `calculator-signup-frog`

```text
Generate one image. Original funny meme image. 1980s airbrushed synthwave retro poster art, smooth gradients, glowing grid horizon. One green tree frog stands in the middle holding a simple pocket calculator out at arm's length with a flat, dead-eyed, exhausted face; the calculator's screen shows only a small padlock shape, and an absurdly long paper form with rows of empty tick-boxes spills out of the calculator and curls across the floor in a giant pile around its feet. Behind the frog, a friendly old upright arcade cabinet with a glowing blank screen and a single coin slot lit up warmly. Look: deep purple night, magenta-pink and cyan neon glow, soft haze. One clear subject in the middle, clean uncluttered composition, subtle film grain. Full-bleed 4:3 image. Plain gradient sky continues all the way up to the very top edge, plain dark grid floor continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. The frog's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, digits on the calculator, writing on the form, logos, brands, real products, real game art, real people, famous characters, a human.
```
- **Avoid:** digits, writing on the form, any text, logos, brands, real calculator or phone models, real game art, real people.

### B006-P09: dank-09 → `public/seed/feed-dank-boss-key-capybara.webp`
- **Caption:** "SPINNING ROULETTE AT MY DESK" / "SHIFT+B: Q4 SYNERGY EXCEL CHART!"
- **Gag:** a capybara office worker frozen in perfect calm as the stern heron boss looms in the doorway; the monitor now shows a dull bar chart, but a tiny roulette wheel is still visibly spinning under a pile of papers.
- **Slug:** `boss-key-capybara`

```text
Generate one image. Original funny meme image. Photo-real office photograph, flat fluorescent light. One capybara in a short-sleeved shirt and tie sits at a beige office desk, perfectly still, staring straight ahead with total fake calm, one paw frozen on the keyboard. Its monitor shows a dull plain blue bar chart. Half hidden under a messy pile of papers on the desk, a tiny toy roulette wheel is still spinning, its little ball caught mid-bounce in the air. In the doorway behind, slightly out of focus, a tall grey heron in a suit stands looking down at the capybara suspiciously. Look: beige, grey and pale blue office tones, one small pop of red and green from the roulette wheel. Clean composition, subtle film grain. Full-bleed 4:3 image. Plain office wall continues all the way up to the very top edge, plain desk front continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers on the wheel, chart labels, software windows, logos, brands, real people, famous characters, a human.
```
- **Avoid:** text, numbers on the wheel, chart labels, any recognisable software window or spreadsheet, logos, brands, real people.

### B006-P10: dank-10 → `public/seed/feed-dank-mouse-thief-goose.webp`
- **Caption:** "CLICKED THE WTF SURPRISE BUTTON" / "HONK.EXE STOLE MY MOUSE CURSOR!"
- **Gag:** a goose sprinting out of a home office with the computer mouse in its beak, cable snapping tight, while a shocked cat at the desk reaches after it.
- **Slug:** `mouse-thief-goose`

```text
Generate one image. Original funny meme image. Bold linocut print, chunky carved lines, limited colours, slight ink texture. One grey-brown farmyard goose with a long neck sprints flat out across a home office, wings half spread, a computer mouse clamped in its beak and the mouse cable stretched tight behind it, mid-honk with a gleeful wicked eye. At the desk behind, a startled tabby cat reaches out one paw after it, mouth open in horror. Look: three inks only, deep teal, burnt orange and cream paper. Clean composition, the goose the clear main subject in the middle. Full-bleed 4:3 image. Plain wall continues all the way up to the very top edge, plain floorboards continue all the way down to the very bottom edge, both calm even mid-tones, never pure white. The goose's head stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, real products, a plain white cartoon goose, video-game characters, real people, famous characters, a human.
```
- **Avoid:** text, logos, brands, any likeness of a famous video-game goose (keep it a realistic grey-brown farm goose, not flat white), real people, famous characters.

### B006-P11: dank-11 → `public/seed/feed-dank-deep-fried-otter.webp` (glow)
- **Caption:** "POSTING PLAIN UNEDITED TEXT" / "DEEP-FRIED NEON MEME FORGE REMIX"
- **Gag:** literal deep-frying: an otter chef proudly lifts a glowing, absurdly over-battered rubber duck out of a fryer, while one sad plain slice of bread sits ignored on the counter.
- **Slug:** `deep-fried-otter`

```text
Generate one image. Original funny meme image. Photo-real kitchen photograph, crisp detail, steam and sizzling oil. One sea otter in a tall white chef's hat stands at a deep-fat fryer, proudly lifting a fryer basket containing an absurdly over-battered, crunchy rubber duck that glows bright magenta-pink and cyan from inside like neon, sparks and crispy crumbs flying off it, the otter's eyes huge with pride. On the counter beside it sits one plain, sad slice of white bread on a plate, completely ignored. Look: dark slate-grey kitchen, the glowing duck the brightest thing in the frame, warm steam. One clear subject in the middle, clean uncluttered composition, subtle film grain. Full-bleed 4:3 image. Plain dark tiled wall continues all the way up to the very top edge, plain steel counter continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. The face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, real products, split panels, side-by-side comparison layout, real people, famous characters, a human.
```
- **Avoid:** text, logos, brands, split-panel or two-row comparison layout (no approve/reject meme recreation), real people, famous characters.

### B006-P12: dank-12 → `public/seed/feed-dank-lunch-break-tortoise.webp`
- **Caption:** "CHECK ONE QUICK MEME ON LUNCH BREAK" / "DROPPING 50 COINS IN NEON DOZER 86"
- **Gag:** a tortoise in a work lanyard hunched over a coin-pusher machine, a tower of empty coin cups beside it, its lunchbox sandwich so old it has a cobweb, the window behind gone from day to night.
- **Slug:** `lunch-break-tortoise`

```text
Generate one image. Original funny meme image. Risograph print, two-ink grainy texture, slight misregistration, flat shapes. One tortoise wearing a plain work lanyard with a blank badge leans with its whole shell against the glass of a coin-pusher arcade machine, eyes locked on a ledge of gold coins teetering on the edge, one more coin in its claw. Beside it, a tall wobbling tower of empty paper coin cups, and an open lunchbox with a forgotten sandwich so old a cobweb stretches across it. Through a small window at mid-height behind it, a crescent moon has risen. Look: two inks only, deep teal and warm amber gold on cream paper. One clear subject in the middle, clean uncluttered composition. Full-bleed 4:3 image. Plain wall continues all the way up to the very top edge, plain floor continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. The tortoise's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, writing on the badge or machine, symbols on the coins, logos, brands, real products, real people, famous characters, a human.
```
- **Avoid:** text on the badge or machine, coin symbols, logos, brands, real arcade machine models, real people, famous characters.

### B006-P13: dank-13 → `public/seed/feed-dank-bass-drop-robot.webp`
- **Caption:** "808 VINE BOOM BASS DROP" / "TRIPLE AIRHORN BLAST"
- **Gag:** a small tin robot being blasted backwards off its feet by the shockwave from a giant speaker, face frozen in panic, bolts popping off.
- **Slug:** `bass-drop-robot`

```text
Generate one image. Original funny meme image. Cut-paper diorama, layered coloured card, visible paper edges and soft shadows between layers, handmade feel. One small boxy toy robot with round eyes and an antenna is blasted backwards off its feet by a huge visible shockwave of rippling paper rings pouring out of a giant round speaker cone in the left third of the frame (fully inside the frame, not touching the edge), three chunky paper air horns on top of the speaker also blasting, its mouth open in a panicked scream, arms flailing, a few bolts and springs popping off, its antenna bent flat. Look: tomato red, navy blue and cream card, warm side light. One clear subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 image. Plain navy card wall continues all the way up to the very top edge, plain cream card floor continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. The robot's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, sound-effect lettering, logos, brands on the speaker, real products, famous robots, real people, famous characters, a human.
```
- **Avoid:** text or sound-effect lettering, speaker brand marks, any famous robot likeness, real people, famous characters.

### B006-P14: dank-14 → `public/seed/feed-dank-combo-mouse.webp` (glow)
- **Caption:** "UNLOCKED 5X OVERDRIVE COMBO MULTIPLIER" / "DOPAMINE RECEPTORS AT 1000%"
- **Gag:** a mouse clinging to an arcade joystick as a blast of light erupts from the cabinet, fur blown straight back, ecstatic spiral eyes, tiny sparks everywhere.
- **Slug:** `combo-mouse`

```text
Generate one image. Original funny meme image. Glossy 3D digital render, soft sculpted forms, detailed fur. One small brown field mouse clings with both paws to the joystick of an arcade control panel as a huge burst of magenta-pink and cyan light blasts out from the cabinet screen in front of it, its fur and whiskers blown straight back, ears flapping, eyes wide with dizzy delight and a huge open-mouthed grin, little sparks and confetti flying around it. Look: dark indigo room, neon light pouring over the mouse, everything else dark. One clear, expressive subject in the middle, clean uncluttered composition, subtle film grain. Full-bleed 4:3 image. Plain dark wall continues all the way up to the very top edge, plain dark floor continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. The face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, score digits, logos, brands, real game art, famous mice, cartoon mascots, real people, famous characters, a human.
```
- **Avoid:** text, score digits, logos, brands, real game art, any famous cartoon mouse likeness (keep a realistic field mouse), real people.

### B006-P15: dank-15 → `public/seed/feed-dank-wheel-physics-beaver.webp`
- **Caption:** "CALCULATED THE EXACT WHEEL PHYSICS" / "BALL LANDED ONE POCKET NEXT TO MINE"
- **Gag:** a beaver in lab goggles, surrounded by a protractor, slide rule and string measurements, frozen in stunned silence as the ball settles one pocket away from its single chip.
- **Slug:** `wheel-physics-beaver`

```text
Generate one image. Original funny meme image. Vintage 1950s print illustration, flat colours, slightly offset ink, halftone texture. One beaver in round lab goggles and a white lab coat stands at a green felt table, completely frozen, jaw dropped, a pencil falling from its paw. In front of it, large in the foreground so it reads at a glance, a roulette wheel with plain alternating red and black pockets and no numbers; the bright white ball has just settled in the pocket right next to the pocket holding the beaver's single big gold chip, both clearly visible. Around the wheel lie a big protractor, a slide rule, a tape measure and taut strings pinned out at careful angles. Look: racing green felt, cream, tomato red and black, warm overhead lamp. One clear subject in the middle, clean uncluttered composition. Full-bleed 4:3 image. Plain dark wall continues all the way up to the very top edge, plain table front continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. The beaver's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers on the wheel or tools, equations, logos, brands, casino names, real people, famous characters, a human.
```
- **Avoid:** numbers on the wheel or rulers, equations, text, logos, casino brands, real people, famous characters.

### B006-P16: dank-16 → `public/seed/feed-dank-braincell-crabs.webp`
- **Caption:** "SHARED SINGLE BRAINCELL DETECTED" / "INSTANT BEST FRIENDS FOREVER"
- **Gag:** two crabs in identical poses with identical blank stares, each holding one end of the same single crisp, and sharing one tiny knitted hat between them.
- **Slug:** `braincell-crabs`

```text
Generate one image. Original funny meme image. Coloured pencil children's-book illustration, soft waxy strokes, paper grain. Exactly two small orange shore crabs sit side by side on a sandy beach in perfectly mirrored identical poses, both with the same wide, blank, empty stare, each gripping one end of the same single potato crisp with one claw. One tiny knitted bobble hat sits balanced across both of their heads at once, stretched between them. Look: warm sandy beige, seafoam green, soft coral, gentle morning light. Clean composition, the two crabs in the middle. Full-bleed 4:3 image. Plain pale sky continues all the way up to the very top edge, plain sand continues all the way down to the very bottom edge, both calm even mid-tones, never pure white. The crabs' eyes stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, crisp packets, real products, famous cartoon crabs, real people, famous characters, a human.
```
- **Avoid:** text, crisp packets or brands, any famous cartoon crab likeness, real people, famous characters.

---

## Curation checklist (image-studio, after generation)
Per prompt pick the better of `-a`/`-b`. Reject per `design/ai-image-style.md`, plus: the gag does not read at 300 px wide; any letter-like marks on keys, coins, wheels, screens or forms; anything resembling a famous meme photo or format; busy top/bottom 18%. Crop 9:8 at the size in `assets/README.md`, WebP q~80, under ~120 KB; alt text under 125 characters; one row per kept image in `assets/image-log.md`.
