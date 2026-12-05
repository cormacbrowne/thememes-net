# Batch B004: seed-dank-01…16 (one unique picture per dank seed)

**Tool:** Gemini app, image generation (Nano Banana) · **Variants per prompt:** 2 (make a third only if both fail curation) · **Save to:** `assets/inbox/B004/` as `B004-<promptId>-<variant>.<ext>` (e.g. `B004-P01-a.jpg`; keep the original download as Gemini gives it).

**Why:** the 16 dank seeds currently reuse B002 pictures (`public/seed/battle-*.webp`) that also appear on other seeds and the battles (design flag, T-011). B004 gives each dank seed its own picture. Captions are unchanged: they live in `scripts/seed-captions.json` and are composited on by `scripts/build-seed-memes.cjs`.

**Status:** design-director reviewed 4 Dec 2026: OK with changes (applied below). Generate, curate and stage only. Nothing publishes until D-003 C1-C7 are met for this batch (C2 SynthID check on one converted WebP, C4 human check of every image).

**Rules (D-003, `design/ai-image-style.md`):** original subjects only; no real people or lookalikes, characters, brands, logos, real products, or close recreations of famous meme photos or drawings (C4). No lettering, signs, numbers or screens with words. None of the B002 animals are used (otter, snail, robot, magpie, capybara, pigeon, hamster, beaver, goose, hedgehog, ram, penguin, lemur, cat, owl, octopus, sheep, tortoise, crab, mouse). No prompt mentions watermarks (C3).

---

## Caption layout this batch is built for
From `scripts/build-seed-memes.cjs`: the output is 1080×960 (9:8), the picture is cover-fitted, then:
- **Top caption** starts 30 px down, up to 2 lines at up to 66 px, so it fills roughly the top 20% (to ~y 190). A dark scrim fades from the top edge to y 260 (27%).
- **Bottom caption** sits on y 862 and grows upward, up to 2 lines, so it fills roughly y 720-896 (75%-93%). A dark scrim covers y 616-896 (64%-93%). A 64 px footer strip (thememes.net + "AI-generated image" tag) covers the last 7%.
- A 4:3 Gemini download (2400×1792) cropped to 9:8 loses about 8% off each side. Height is not cropped.

**So:** faces sit between about 28% and 62% of the height (clear of both scrims), key action stays between 22% and 70%, all inside the middle 80% of the width. Top and bottom bands stay calm and mid-dark so white captions read. Nothing tall (raised limbs, paper stacks, flames) reaches into the top band.

## Look plan (follows B002-v2, which Cormac approved 21 Nov 2026)
B002 v1 was all magenta/cyan night and Cormac called it samey. B004 uses the v2 mix: **4 of 16 full neon** (P01, P06, P10, P14), never adjacent; the rest each get their own light and palette, with **one saturated colour pop**. Brand thread on every image: subtle film grain, punchy 80s colour, one funny subject. Natural warm light is fine; **glowing amber accents only where the joke is money or winning** (P04, P08 coin, P12, P15).

Render rotation: photo-real (P01, P04, P07, P10, P13, P16), rich 3D animated film (P02, P05, P08, P11, P14), painted illustration (P03, P06, P09, P12, P15).

## Shared block (paste after every prompt below)
```text
Original funny meme-style image with an 80s feel: punchy 80s colour, subtle film grain, one clear expressive funny subject, one saturated colour pop, clean uncluttered composition. Full-bleed landscape 4:3 image. The background continues all the way to the very top edge and the floor or ground continues all the way to the very bottom edge; both are calm, plain, even mid-to-dark tones with little detail, no bright lights, no white or pale areas and no fine pattern. Faces sit between 28% and 62% of the image height, all key action stays between 22% and 70%, and nothing important is near the left or right edges. No text, no letters, no logos. Do not include: any text, letters, numbers, digits, logos, brands, signs, labels, posters, screens with writing, real people, famous characters, a human, glowing rectangles, comic speech bubbles, motion lines, comic effect lines, scratches or marks that resemble writing, multiple panels, borders.
```

**How to paste:** one new chat per prompt. Type "Generate one image." then the prompt text (it includes its own "Look:" line), then the shared block.

---

## Prompts

### B004-P01: replaces `public/seed/seed-dank-01.webp` (neon)
- **Serves:** seed-dank-01, "LAUGHS AT A MEME & IMMEDIATELY UPVOTES" / "ABSOLUTE CYBER-ARCADE LEGEND"
- **Prompt:**
```text
Photo-real cinematic photograph, shallow depth of field, lifelike textures. A huge, magnificent walrus lounging in a worn velvet armchair in a retro arcade lounge, head thrown back in a full-body belly laugh, eyes squeezed shut, whiskers shaking, one flipper thrust up high beside its head in a proud salute. Behind it, arcade cabinets are only soft dark silhouettes with their screens turned away. The walrus looks like a relaxed, beloved regular who owns the place. Look: dark arcade lounge in magenta and cyan neon glow, background lights only soft round out-of-focus dots.
```
- **Avoid:** shared block negatives, plus: a bucket, sunglasses, a crown, a trophy, cabinet screens facing the camera.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P02: replaces `public/seed/seed-dank-02.webp`
- **Serves:** seed-dank-02, "REMEMBERING ACTUAL STUDY NOTES" / "PLAYING SYNTHWAVE RADIO IN MY HEAD" (title: last two braincells during an exam)
- **Prompt:**
```text
Rich 3D animated film look, soft sculpted forms, detailed fur, expressive face. A sleepy koala sitting at a small wooden school exam desk, a completely blank sheet of paper and an untouched pencil in front of it. Instead of writing, it gazes into the middle distance with a blissful, empty smile, head tilted, gently swaying as if to music only it can hear. Its big glassy eyes clearly reflect a tiny glowing magenta sunset over a cyan grid. Look: dusty afternoon exam hall with sage-green walls and slanting pale sunlight, softly out of focus; the sunset in its eyes is the only neon colour.
```
- **Avoid:** shared block negatives, plus: headphones, writing or lines on the paper, a clock, a chalkboard, other students.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P03: replaces `public/seed/seed-dank-03.webp`
- **Serves:** seed-dank-03, "WAIT... IT'S ALL REMIXED MEME LORE?" / "IT WAS ALWAYS THIS WAY."
- **Prompt:**
```text
Detailed painted illustration, rich colour, visible brushwork. A young meerkat explorer with a small headlamp, standing upright inside an ancient cave, seen in three-quarter view with its face visible, jaw dropped and eyes huge as its lamp beam reveals a cave wall covered in simple prehistoric-style paintings of grinning, laughing animals clearly sharing jokes. The paintings fill only the middle band of the wall. Look: earthy ochre and umber cave lit by the warm headlamp beam; the cave paintings are the colour pop, in bright coral and turquoise pigment.
```
- **Avoid:** shared block negatives, plus: symbols, runes, hieroglyphs, handprints, pointing figures, a second meerkat, a spacesuit, planets.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P04: replaces `public/seed/seed-dank-04.webp`
- **Serves:** seed-dank-04, "INVESTED ALL TOKENS IN RARE MEME STOCKS" / "MAXIMUM OVERDRIVE GAINS!"
- **Prompt:**
```text
Photo-real cinematic photograph, shallow depth of field, lifelike textures. A pufferfish fully inflated into a perfect round ball, wearing an insufferably smug, self-satisfied grin, eyes half-closed in triumph. All around it, plain blank gold arcade tokens drift and sink through the water like confetti, giving off a warm amber glow. Look: deep teal aquarium water with soft shafts of light from above; the gold tokens are the only warm colour.
```
- **Avoid:** shared block negatives, plus: faces or symbols on the tokens, arrows, charts, graphs, tank labels, other fish.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P05: replaces `public/seed/seed-dank-05.webp`
- **Serves:** seed-dank-05, "I RECEIVE: BREAKFAST AT 4:15 AM" / "YOU RECEIVE: 3 AM ZOOMIES CONCERT"
- **Prompt:**
```text
Rich 3D animated film look, soft sculpted forms, detailed fur, expressive face. Seen from the pillow, a lanky ferret standing on a rumpled duvet right in front of the pillow, staring point-blank at the viewer with a calm, businesslike expression, an empty metal food bowl held in its teeth. Behind it, toys are scattered across the floor from a wild night of running around. Look: grey-lilac pre-dawn light in a quiet bedroom; the ferret's bright red bowl is the colour pop.
```
- **Avoid:** shared block negatives, plus: a human face or hands, a clock, a phone, a cat, a window with a moon.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P06: replaces `public/seed/seed-dank-06.webp` (neon)
- **Serves:** seed-dank-06, "FUNNY CAPTION = GOOD MEME" / "40 LAYERS OF IRONIC META LORE" (title: meme philosophy across the galaxy)
- **Prompt:**
```text
Detailed painted illustration, rich colour, visible brushwork. A red panda standing on a tiny rocky asteroid in deep space, squinting with intense concentration as it holds up an empty ornate picture frame at chest height. Inside the frame is the same red panda holding up the same frame, and inside that another, repeating smaller and smaller into infinity. Look: painted synthwave nebula in magenta-pink and cyan behind it, the space above and below dark and calm.
```
- **Avoid:** shared block negatives, plus: a brain, a bell curve, a graph, a corkboard, red string, a glowing head.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P07: replaces `public/seed/seed-dank-07.webp`
- **Serves:** seed-dank-07, "YOU ALREADY HAVE 3 KEYBOARDS AT HOME!" / "CREAMY THOCK SWITCHES GO BRRRR"
- **Prompt:**
```text
Photo-real cinematic photograph, shallow depth of field, lifelike textures. A squirrel with stuffed cheeks hugging a small mechanical keyboard to its chest in pure euphoria, eyes closed and blissful. It sits inside a hollow in an old tree, in a nest built from three other small mechanical keyboards. Every keycap is completely blank and unmarked, in soft pastel pink and mint. Look: warm autumn woodland light, soft browns and mustard; the pastel keycaps are the colour pop.
```
- **Avoid:** shared block negatives, plus: any letters, symbols or legends on the keycaps, cables with plugs, monitors, a computer mouse, a desk.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P08: replaces `public/seed/seed-dank-08.webp`
- **Serves:** seed-dank-08, "1986 ARCADE: INSERT COIN & PLAY" / "MODERN APP: MAKE AN ACCOUNT FOR THE CALCULATOR"
- **Prompt:**
```text
Rich 3D animated film look, soft sculpted forms, detailed fur, expressive face. A droopy basset hound pinned at a cramped desk under a heap of completely blank paper forms that comes up to its chin, ears flopped over the pile, staring in hollow, defeated disbelief. One paw strains out of the pile, holding a single blank gold coin toward a friendly old arcade cabinet that stands just out of reach on the right, its plain coin slot glowing warmly, its screen turned away. Look: the hound's side is flat grey office fluorescent light; the arcade cabinet bathes its side in warm magenta glow, the colour pop. The paper heap stays below the hound's ears; the wall above is plain and dim.
```
- **Avoid:** shared block negatives, plus: a calculator, a phone, screens facing the camera, writing, lines or boxes on the paper, stamps, markings around the coin slot.
- **Shape:** 4:3 landscape; cropped to 9:8.
- **Design note (b):** the coin reaching for the cabinet carries the "then vs now" comparison inside one scene: the simple past is right there, the present is the paperwork. With the top caption naming the arcade, this reads. If the curated result still feels weak, fallback concept: the same hound, no paperwork, just standing at a tall plain office counter with an endless queue rope behind it, coin in paw.

### B004-P09: replaces `public/seed/seed-dank-09.webp`
- **Serves:** seed-dank-09, "SPINNING ROULETTE AT MY DESK" / "SHIFT+B: Q4 SYNERGY EXCEL CHART!" (title: pressing the Boss Key just in time)
- **Prompt:**
```text
Detailed painted illustration, rich colour, visible brushwork. A chameleon office worker sitting at a plain desk, caught in the middle of changing colour: its back half still party-bright hot pink and cyan, its front half already turning dull office beige. One eye swivels in panic toward a tall dark shadow falling across the floor; the other stays on a small spinning toy wheel with plain coloured segments that it is shoving behind a desk lamp. Its desk monitor faces away from the viewer. Look: flat fluorescent office in beige and grey; the chameleon's party-coloured back half is the only bright colour.
```
- **Avoid:** shared block negatives, plus: numbers on the wheel, a visible screen, charts, a person, a face in the shadow.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P10: replaces `public/seed/seed-dank-10.webp` (neon)
- **Serves:** seed-dank-10, "CLICKED THE WTF SURPRISE BUTTON" / "HONK.EXE STOLE MY MOUSE CURSOR!"
- **Prompt:**
```text
Photo-real cinematic photograph, shallow depth of field, lifelike textures. A mischievous seagull bursting upward from a little café table on a seaside promenade, wings wide, flying off with a large glowing white arrow-shaped computer pointer clamped in its beak, looking straight back at the viewer with a gleeful, guilty eye. On the table, a single big round glowing magenta button is still pressed down. Look: seafront at night, a distant amusement arcade glowing magenta and cyan as soft round out-of-focus dots.
```
- **Avoid:** shared block negatives, plus: a goose, a monitor, a laptop, a keyboard, symbols on the button, feathers that look like letters, a pier sign.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P11: replaces `public/seed/seed-dank-11.webp`
- **Serves:** seed-dank-11, "POSTING PLAIN UNEDITED TEXT" / "DEEP-FRIED NEON MEME FORGE REMIX"
- **Prompt:**
```text
Rich 3D animated film look, soft sculpted forms, detailed fur, expressive face. A stocky badger blacksmith in a leather apron and round goggles, grinning like a maniac as it hammers a white-hot piece of metal on an anvil, an explosion of over-saturated hot-pink and electric-cyan sparks bursting outward at the height of its face. Off to one side on the floor lies a dull plain grey slab it has tossed away. Look: dark stone forge lit by deep orange firelight; the impossible pink and cyan sparks are the colour pop.
```
- **Avoid:** shared block negatives, plus: engravings, markings on the metal or anvil, flames shaped like letters, a second panel.
- **Shape:** 4:3 landscape; cropped to 9:8.
- **Note for tech-lead:** this picture is a single scene, not the two-panel layout. The build script only uses panel mode for `otter-nope-yes`, so normal top/bottom captions apply.

### B004-P12: replaces `public/seed/seed-dank-12.webp`
- **Serves:** seed-dank-12, "CHECK ONE QUICK MEME ON LUNCH BREAK" / "DROPPING 50 COINS IN NEON DOZER 86"
- **Prompt:**
```text
Detailed painted illustration, rich colour, visible brushwork. A red fox in a loosened office shirt pressed nose-first against the glass of a generic coin-pusher arcade machine, wide eyes reflecting a cascade of plain gold tokens tipping over the sliding shelf, a half-eaten sandwich forgotten in its other paw. Look: bright daytime seaside amusement arcade in flat 80s pastel turquoise and cream; the gold tokens glow amber and are the colour pop.
```
- **Avoid:** shared block negatives, plus: a lanyard badge, a clock, markings or symbols on the machine or tokens, prize tickets, prizes with branding.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P13: replaces `public/seed/seed-dank-13.webp`
- **Serves:** seed-dank-13, "808 VINE BOOM BASS DROP" / "TRIPLE AIRHORN BLAST" (title: choosing which soundboard pad to spam during a quiet call)
- **Prompt:**
```text
Photo-real cinematic photograph, shallow depth of field, lifelike textures. A small velvety mole wearing an oversized headset with a microphone, sweating with temptation at a little root-wood table in its cosy underground burrow, its big pink digging paws hovering just above two large round glowing pads: one magenta, one cyan. Its tiny eyes dart between them and a mischievous grin is creeping across its face. Look: snug earthy burrow in warm browns, dim and quiet; the two pads are the only bright colour.
```
- **Avoid:** shared block negatives, plus: square pads, markings or symbols on the pads, a screen, an air horn, a robot, dials or meters.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P14: replaces `public/seed/seed-dank-14.webp` (neon)
- **Serves:** seed-dank-14, "UNLOCKED 5X OVERDRIVE COMBO MULTIPLIER" / "DOPAMINE RECEPTORS AT 1000%"
- **Prompt:**
```text
Rich 3D animated film look, soft sculpted forms, detailed fur, expressive face. A quokka leaping mid-air in pure ecstasy, arms flung wide to the sides, huge open-mouthed smile, fur standing on end with static, as a fountain of magenta, cyan and amber sparks erupts from a glowing arcade joystick below it. Look: dark arcade in magenta and cyan neon, background lights only soft round out-of-focus dots.
```
- **Avoid:** shared block negatives, plus: a trophy, a scoreboard, numbers, multiplier symbols, a mouse.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P15: replaces `public/seed/seed-dank-15.webp`
- **Serves:** seed-dank-15, "CALCULATED THE EXACT WHEEL PHYSICS" / "BALL LANDED ONE POCKET NEXT TO MINE"
- **Prompt:**
```text
Detailed painted illustration, rich colour, visible brushwork. A pelican in tiny round spectacles leaning low over a large roulette wheel that fills the lower middle of the picture, its long beak almost touching the rim, frozen in quiet horror. Close and clearly visible: the little white ball has just settled in the pocket directly next to the one pocket marked by a single small feather the pelican placed there. The wheel has only plain alternating plum and teal pockets; warm amber light glints off the brass rim. Look: plush 80s casino room in deep bottle green and burgundy, low warm lamplight, softly blurred.
```
- **Avoid:** shared block negatives, plus: numbers on the wheel, chips with markings, a betting table layout, people.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P16: replaces `public/seed/seed-dank-16.webp`
- **Serves:** seed-dank-16, "SHARED SINGLE BRAINCELL DETECTED" / "INSTANT BEST FRIENDS FOREVER"
- **Prompt:**
```text
Photo-real cinematic photograph, shallow depth of field, lifelike textures. Two flamingos standing side by side in a shallow lagoon, both facing the viewer, both on one leg, heads tilted exactly the same way, both gone slightly cross-eyed staring at one tiny glowing cyan spark floating exactly between their heads, both with the same dopey, delighted expression. Look: still lagoon in pale-lilac morning mist, kept mid-toned; the flamingos' pink and the cyan spark are the colour pops.
```
- **Avoid:** shared block negatives, plus: facing each other, pointing, wigs, a mirror, extra birds, plastic lawn-ornament look.
- **Shape:** 4:3 landscape; cropped to 9:8.
