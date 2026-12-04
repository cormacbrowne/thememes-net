# Batch B004: seed-dank-01…16 (one unique picture per dank seed)

**Tool:** Gemini app, image generation (Nano Banana) · **Variants per prompt:** 2 (make a third only if both fail curation) · **Save to:** `assets/inbox/B004/` as `B004-<promptId>-<variant>.<ext>` (e.g. `B004-P01-a.jpg`; keep the original download as Gemini gives it).

**Why:** the 16 dank seeds currently reuse B002 pictures (`public/seed/battle-*.webp`) that also appear on other seeds and the battles (design flag, T-011). B004 gives each dank seed its own picture. Captions are unchanged: they live in `scripts/seed-captions.json` and are composited on by `scripts/build-seed-memes.cjs`.

**Status:** prompts for design-director's OK. Generate, curate and stage only. Nothing publishes until D-003 C1-C7 are met for this batch (C2 SynthID check on one converted WebP, C4 human check of every image).

**Rules (D-003, `design/ai-image-style.md`):** original subjects only; no real people or lookalikes, characters, brands, logos, real products, or close recreations of famous meme photos or drawings (C4). No lettering, signs, numbers or screens with words. None of the B002 animals are used (otter, snail, robot, magpie, capybara, pigeon, hamster, beaver, goose, hedgehog, ram, penguin, lemur, cat, owl, octopus, sheep, tortoise, crab, mouse). No prompt mentions watermarks (C3).

---

## Caption layout this batch is built for
From `scripts/build-seed-memes.cjs`: the output is 1080×960 (9:8), the picture is cover-fitted, then:
- **Top caption** starts 30 px down, up to 2 lines at up to 66 px, so it fills roughly the top 20% (to ~y 190). A dark scrim fades from the top edge to y 260 (27%).
- **Bottom caption** sits on y 862 and grows upward, up to 2 lines, so it fills roughly y 720-896 (75%-93%). A dark scrim covers y 616-896. A 64 px footer strip (thememes.net + "AI-generated image" tag) covers the last 7%.
- A 4:3 Gemini download (2400×1792) cropped to 9:8 loses about 8% off each side.

**So:** faces and the key action sit between about 22% and 72% of the height and inside the middle 80% of the width. Top and bottom bands stay calm and mid-dark so white captions read.

## Shared block (paste after every prompt below)
```text
Original meme-style image, 80s retro-futurist synthwave mood, dark night scene lit by magenta-pink and cyan neon, soft haze, subtle film grain, high contrast, clear single subject, expressive and funny, clean composition with calm empty space at the top and bottom, no text, no letters, no logos. Full-bleed landscape 4:3 image. The background continues to the very top edge and the floor or ground continues to the very bottom edge; both are calm, mid-dark, plain, with no bright lights and no fine pattern. Faces and the key action stay between 22% and 72% of the image height and well away from the left and right edges. Do not include: any text, letters, numbers, digits, logos, brands, signs, labels, posters, screens with writing, real people, famous characters, glowing rectangles, comic speech bubbles, motion lines, scratches or marks that resemble writing, multiple panels, borders.
```

**How to paste:** one new chat per prompt. Type "Generate one image." then the prompt text, then the shared block.

**Look rotation** (keeps the feed from looking samey while the lighting stays one family): photo-real (P01, P04, P07, P10, P13, P16), rich 3D animated film look (P02, P05, P08, P11, P14), painted illustration (P03, P06, P09, P12, P15). Amber only where the joke is about money or winning (P04, P12, P14, P15).

---

## Prompts

### B004-P01: replaces `public/seed/seed-dank-01.webp`
- **Serves:** seed-dank-01, "LAUGHS AT A MEME & IMMEDIATELY UPVOTES" / "ABSOLUTE CYBER-ARCADE LEGEND"
- **Prompt:**
```text
Photo-real cinematic photograph, shallow depth of field, lifelike textures. A huge, magnificent walrus lounging in a worn velvet armchair in a dark retro arcade lounge, head thrown back in a full-body belly laugh, eyes squeezed shut, whiskers shaking, one flipper raised straight up toward the ceiling in a proud salute. Behind it, arcade cabinets are only soft dark silhouettes with their screens turned away, and the room glows magenta and cyan. The walrus looks like a relaxed, beloved regular who owns the place.
```
- **Avoid:** shared block negatives, plus: sunglasses, a crown, a trophy, cabinet screens facing the camera.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P02: replaces `public/seed/seed-dank-02.webp`
- **Serves:** seed-dank-02, "REMEMBERING ACTUAL STUDY NOTES" / "PLAYING SYNTHWAVE RADIO IN MY HEAD" (title: last two braincells during an exam)
- **Prompt:**
```text
Rich 3D animated film look, soft sculpted forms, detailed fur, expressive face. A sleepy koala sitting at a small wooden school exam desk in a dim exam hall at night, a completely blank sheet of paper and an untouched pencil in front of it. Instead of writing, it gazes into the distance with a blissful, empty smile, head tilted, gently swaying as if to music only it can hear. Its big glassy eyes reflect a tiny glowing magenta sunset over a cyan grid. The hall behind it is plain and softly out of focus.
```
- **Avoid:** shared block negatives, plus: headphones, writing or lines on the paper, a clock, a chalkboard, other students.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P03: replaces `public/seed/seed-dank-03.webp`
- **Serves:** seed-dank-03, "WAIT... IT'S ALL REMIXED MEME LORE?" / "IT WAS ALWAYS THIS WAY."
- **Prompt:**
```text
Detailed painted illustration, rich colour, visible brushwork. A young meerkat explorer with a small headlamp, standing upright inside a dark ancient cave, jaw dropped and eyes huge as its lamp reveals a cave wall covered in simple prehistoric-style paintings of grinning, laughing animals clearly sharing jokes, painted in glowing magenta and cyan pigment. The cave is deep and calm; the paintings fill only the middle band of the wall.
```
- **Avoid:** shared block negatives, plus: symbols, runes, hieroglyphs, handprints, pointing figures, a second meerkat, a spacesuit, planets.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P04: replaces `public/seed/seed-dank-04.webp`
- **Serves:** seed-dank-04, "INVESTED ALL TOKENS IN RARE MEME STOCKS" / "MAXIMUM OVERDRIVE GAINS!"
- **Prompt:**
```text
Photo-real cinematic photograph, shallow depth of field, lifelike textures. A pufferfish fully inflated into a perfect round ball in a dark aquarium, wearing an insufferably smug, self-satisfied grin, eyes half-closed in triumph. All around it, plain blank gold arcade tokens drift and sink through the water like confetti, giving off a warm amber glow; the water behind is deep magenta and cyan.
```
- **Avoid:** shared block negatives, plus: faces or symbols on the tokens, arrows, charts, graphs, tank labels, other fish.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P05: replaces `public/seed/seed-dank-05.webp`
- **Serves:** seed-dank-05, "I RECEIVE: BREAKFAST AT 4:15 AM" / "YOU RECEIVE: 3 AM ZOOMIES CONCERT"
- **Prompt:**
```text
Rich 3D animated film look, soft sculpted forms, detailed fur, expressive face. Seen from the pillow, a lanky ferret standing on the rumpled duvet of a sleeper's chest in a dark bedroom at night, staring point-blank at the viewer with a calm, businesslike expression, an empty metal food bowl held in its teeth. Behind it, toys are scattered across the floor from a wild night of running around. The room is lit by cyan moonlight through a window and a soft magenta night-light.
```
- **Avoid:** shared block negatives, plus: a human face or hands, a clock, a phone, a cat.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P06: replaces `public/seed/seed-dank-06.webp`
- **Serves:** seed-dank-06, "FUNNY CAPTION = GOOD MEME" / "40 LAYERS OF IRONIC META LORE" (title: meme philosophy across the galaxy)
- **Prompt:**
```text
Detailed painted illustration, rich colour, visible brushwork. A red panda standing on a tiny rocky asteroid in deep space, squinting with intense galaxy-brain concentration as it holds up an empty ornate picture frame. Inside the frame is the same red panda holding up the same frame, and inside that another, repeating smaller and smaller into infinity. A soft pink and cyan nebula glows behind it.
```
- **Avoid:** shared block negatives, plus: a brain, a bell curve, a graph, a corkboard, red string, a glowing head.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P07: replaces `public/seed/seed-dank-07.webp`
- **Serves:** seed-dank-07, "YOU ALREADY HAVE 3 KEYBOARDS AT HOME!" / "CREAMY THOCK SWITCHES GO BRRRR"
- **Prompt:**
```text
Photo-real cinematic photograph, shallow depth of field, lifelike textures. A squirrel with stuffed cheeks hugging a small mechanical keyboard to its chest in pure euphoria, eyes closed and blissful. It sits in a nest built from three other mechanical keyboards. Every keycap is completely blank and unmarked, in soft pastel pink and cyan. Night-time desk corner lit by magenta and cyan neon.
```
- **Avoid:** shared block negatives, plus: any letters, symbols or legends on the keycaps, cables with plugs, monitors, a mouse.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P08: replaces `public/seed/seed-dank-08.webp`
- **Serves:** seed-dank-08, "1986 ARCADE: INSERT COIN & PLAY" / "MODERN APP: MAKE AN ACCOUNT FOR THE CALCULATOR"
- **Prompt:**
```text
Rich 3D animated film look, soft sculpted forms, detailed fur, expressive face. A droopy basset hound sitting at a cramped desk, buried up to its chin in a towering avalanche of completely blank paper forms, staring at the viewer in hollow, defeated disbelief, holding a single blank gold coin in one paw. Behind it, slightly out of focus, a friendly old arcade cabinet glows warmly with its screen turned away, as if waiting for that coin.
```
- **Avoid:** shared block negatives, plus: a calculator, a phone, screens, writing, lines or boxes on the paper, stamps.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P09: replaces `public/seed/seed-dank-09.webp`
- **Serves:** seed-dank-09, "SPINNING ROULETTE AT MY DESK" / "SHIFT+B: Q4 SYNERGY EXCEL CHART!" (title: pressing the Boss Key just in time)
- **Prompt:**
```text
Detailed painted illustration, rich colour, visible brushwork. A chameleon office worker sitting at a plain desk at night, caught in the middle of changing colour: its back half still party-bright hot pink and cyan, its front half already turning dull office beige. One eye swivels in panic toward a tall dark shadow falling across the floor; the other stays on a small spinning toy wheel with plain coloured segments that it is shoving behind a desk lamp. Its desk monitor faces away from the viewer.
```
- **Avoid:** shared block negatives, plus: numbers on the wheel, a visible screen, charts, a person, a face in the shadow.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P10: replaces `public/seed/seed-dank-10.webp`
- **Serves:** seed-dank-10, "CLICKED THE WTF SURPRISE BUTTON" / "HONK.EXE STOLE MY MOUSE CURSOR!"
- **Prompt:**
```text
Photo-real cinematic photograph, shallow depth of field, lifelike textures. A mischievous seagull bursting upward from a dark desk at night, wings wide, flying off with a large glowing white arrow-shaped computer pointer clamped in its beak, looking straight back at the viewer with a gleeful, guilty eye. In the foreground, a single big round glowing magenta button on the desk is still pressed down. Cyan neon haze behind.
```
- **Avoid:** shared block negatives, plus: a goose, a monitor, a keyboard, symbols on the button, feathers that look like letters.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P11: replaces `public/seed/seed-dank-11.webp`
- **Serves:** seed-dank-11, "POSTING PLAIN UNEDITED TEXT" / "DEEP-FRIED NEON MEME FORGE REMIX"
- **Prompt:**
```text
Rich 3D animated film look, soft sculpted forms, detailed fur, expressive face. A stocky badger blacksmith in a leather apron and round goggles, grinning like a maniac as it hammers a white-hot piece of metal on an anvil, an explosion of over-saturated magenta and cyan sparks bursting everywhere with an intense glow. Off to one side on the floor lies a dull plain grey slab it has tossed away. Dark forge at night.
```
- **Avoid:** shared block negatives, plus: engravings, markings on the metal or anvil, flames shaped like letters, a second panel.
- **Shape:** 4:3 landscape; cropped to 9:8.
- **Note for tech-lead:** this picture is a single scene, not the two-panel layout. The build script only uses panel mode for `otter-nope-yes`, so normal top/bottom captions apply.

### B004-P12: replaces `public/seed/seed-dank-12.webp`
- **Serves:** seed-dank-12, "CHECK ONE QUICK MEME ON LUNCH BREAK" / "DROPPING 50 COINS IN NEON DOZER 86"
- **Prompt:**
```text
Painted illustration, rich colour, visible brushwork. A red fox in a loosened office shirt pressed nose-first against the glass of a generic coin-pusher arcade machine, wide eyes reflecting a cascade of plain gold tokens tipping over the sliding shelf, a half-eaten sandwich forgotten in its other paw. The machine glows magenta and cyan; the tokens glow amber. Dark arcade around it.
```
- **Avoid:** shared block negatives, plus: a lanyard badge, a clock, markings or symbols on the machine or tokens, prizes with branding.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P13: replaces `public/seed/seed-dank-13.webp`
- **Serves:** seed-dank-13, "808 VINE BOOM BASS DROP" / "TRIPLE AIRHORN BLAST" (title: choosing which soundboard pad to spam during a quiet call)
- **Prompt:**
```text
Photo-real cinematic photograph, shallow depth of field, lifelike textures. A small velvety mole wearing an oversized headset with a microphone, sweating with temptation at a dark desk, its big pink digging paws hovering just above two large glowing square pads: one magenta, one cyan. Its tiny eyes dart between them and a mischievous grin is creeping across its face. The room is quiet and dim.
```
- **Avoid:** shared block negatives, plus: markings or symbols on the pads, a screen, an air horn, a robot, dials or meters.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P14: replaces `public/seed/seed-dank-14.webp`
- **Serves:** seed-dank-14, "UNLOCKED 5X OVERDRIVE COMBO MULTIPLIER" / "DOPAMINE RECEPTORS AT 1000%"
- **Prompt:**
```text
Rich 3D animated film look, soft sculpted forms, detailed fur, expressive face. A quokka leaping mid-air in pure ecstasy, arms flung wide, huge open-mouthed smile, fur standing on end with static, as a fountain of magenta, cyan and amber sparks erupts from a glowing arcade joystick below it. Dark arcade, background lights only soft round out-of-focus dots.
```
- **Avoid:** shared block negatives, plus: a trophy, a scoreboard, numbers, multiplier symbols, a mouse.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P15: replaces `public/seed/seed-dank-15.webp`
- **Serves:** seed-dank-15, "CALCULATED THE EXACT WHEEL PHYSICS" / "BALL LANDED ONE POCKET NEXT TO MINE"
- **Prompt:**
```text
Detailed painted illustration, rich colour, visible brushwork. A pelican in tiny round spectacles leaning low over a glowing roulette wheel, its long beak almost touching the rim, frozen in quiet horror. The little white ball has just settled in the pocket directly next to one pocket marked by a single small feather the pelican placed there. The wheel has only plain alternating magenta and cyan pockets; warm amber light glints off the rim. Dark casino-style room, softly blurred.
```
- **Avoid:** shared block negatives, plus: numbers on the wheel, chips with markings, a betting table layout, people.
- **Shape:** 4:3 landscape; cropped to 9:8.

### B004-P16: replaces `public/seed/seed-dank-16.webp`
- **Serves:** seed-dank-16, "SHARED SINGLE BRAINCELL DETECTED" / "INSTANT BEST FRIENDS FOREVER"
- **Prompt:**
```text
Photo-real cinematic photograph, shallow depth of field, lifelike textures. Two flamingos standing face to face in a shallow neon-lit lagoon at night, in perfectly mirrored identical poses: both on one leg, heads tilted exactly the same way, both with the same startled, delighted expression. Between their heads floats one tiny glowing cyan spark. Magenta and cyan reflections ripple on the water.
```
- **Avoid:** shared block negatives, plus: pointing, wigs, a mirror, extra birds, plastic lawn-ornament look.
- **Shape:** 4:3 landscape; cropped to 9:8.
