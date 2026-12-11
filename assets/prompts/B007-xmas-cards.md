# Batch B007: Meme Christmas Cards (/cards/christmas)

**Status (11 Dec 2026):** generated (Route B, 25 originals in `assets/inbox/B007/`) and curated by image-studio: all 25 placed as `public/seed/card-xmas-*.webp` on `claude/b007-card-pictures` (P15 slug now `robot-lights`, P24 `meerkat-satsuma`), logged in `assets/image-log.md`. P11-a rejected (pseudo-text on shop signs) and redone as P11-b `card-xmas-fox-presents.webp`; P24 replaced by P24-b (stars on left present). Still needed: design-director look OK (legal-compliance cleared D-003 11 Dec), tech-lead wires the card-only list (see Constraint), then QA.

**Target:** new card-only pictures for `CARD_PICTURES` in `src/data/xmasCards.js`. Publish as `public/seed/card-xmas-<slug>.webp`, 1080x960 (9:8, same as the advent pictures), quality ~80, under ~120 KB. The default joke becomes the picture's `bottom` (top text optional), both within `CARD_LIMITS.line` (70 chars).

**Constraint (needs tech-lead before placing):** today `CARD_PICTURES` is built straight from `CHRISTMAS_GALLERY` and the array index is stored in every card link (append-only). These pictures must be appended after the 13 B005 entries as a separate card-only list (not added to the gallery, or they also appear on /memes/christmas), and future gallery additions (B004 12 Days) must not shift indexes. Give them a `from` date on or before the publish day so the picker shows them at once.

**Route B:** Max pastes each prompt into a new Gemini chat (Nano Banana), one image each; a second try only if the first fails a reject rule. Save originals unchanged as `assets/inbox/B007/B007-Pxx-a.jpg` (second try `-b`). Media watermark stays **Off**.

**Wording lessons kept:** no "3D animated film look" (use "glossy 3D digital render"); claymation only for animals. No Santa, red-nosed reindeer, top-hatted snowman, branded elves, film scenes, alcohol, religious imagery.

**Mix:** neon accent only P04, P11, P15, P25 (4 of 25, never adjacent). Media: photo P01, P06, P09, P14, P19, P23 (each a different palette), watercolour P02, gouache P03, synthwave/photo P04, P11, P25, cut paper P05, coloured pencil P07, 1950s magazine P08, 3D render P10, P15, claymation P12, risograph P13, needle-felt P16, ink-and-wash P17, 1970s film P18, crayon P20, flat vector P21, oil P22, gouache poster P24.

---

### B007-P01: the last sprout
- **Target file:** `public/seed/card-xmas-sprouts-beagle.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "Mum said I have to eat one sprout. ONE." (39 chars)
- **Alt text draft:** A beagle in a paper crown holds a single speared sprout at arm's length in front of a full plate of sprouts

```text
Generate one image. Original funny Christmas card meme image. Photo-real photograph of a Christmas dinner table, shallow depth of field. One beagle sits upright on a dining chair in a paper crown, a fork in its paw with a single brussels sprout speared on it, holding it at arm's length and staring at it with deep betrayal, a full plate of sprouts in front of it while every other plate on the table has been licked clean. Look: cranberry red, cream and warm candlelight, cosy lamp-lit dining room. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain warm dining-room wall continues all the way up to the very top edge, plain tablecloth continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The dog's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P02: she chose the box
- **Target file:** `public/seed/card-xmas-box-cat.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "Spent a fortune on her present. She chose the box." (50 chars)
- **Alt text draft:** A grey cat squeezed blissfully into a small cardboard box next to an ignored fluffy cat bed

```text
Generate one image. Original funny Christmas card meme image. Loose watercolour illustration, soft wet edges, paper texture. On a living-room rug, an expensive fluffy round cat bed sits completely ignored while a smug grey cat is squeezed blissfully into the small empty cardboard box it came in, spilling out over the sides, eyes closed in total contentment. Look: soft duck-egg blue, oatmeal and dusty rose, gentle morning daylight. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain pale wall wash continues all the way up to the very top edge, plain rug continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The cat stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P03: it looked smaller in the shop
- **Target file:** `public/seed/card-xmas-tall-tree-bear.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "It looked smaller in the shop" (29 chars)
- **Alt text draft:** A proud bear beside a Christmas tree so tall its top is bent flat along the living-room ceiling

```text
Generate one image. Original funny Christmas card meme image. Gouache illustration, flat matte colour, visible brush texture, storybook feel. A brown bear in a knitted scarf stands proudly in a small cosy living room next to a Christmas tree that is far too tall for the room: the top third of the tree is bent flat along the ceiling, branches squashed against the walls, baubles dangling sideways, and the bear beams with total pride. Look: pine green, rust orange and warm cream, lamp-lit evening. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain flat cream ceiling and wall fill the very top edge (the squashed treetop stays below the top fifth), plain floorboards continue all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The bear's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P04: 6am christmas morning (glow)
- **Target file:** `public/seed/card-xmas-arcade-penguin.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "Christmas morning. Presents can wait. High score cannot." (56 chars)
- **Alt text draft:** A wide-eyed penguin in a bobble hat plays a glowing arcade machine while wrapped presents sit untouched behind it

```text
Generate one image. Original funny Christmas card meme image. 1980s synthwave mood, photo-real night scene in a dark games room. A small penguin in a knitted bobble hat stands on a footstool gripping the joystick of a glowing unbranded arcade cabinet with a blank plain side panel, eyes wide and red-rimmed, completely absorbed, while behind it a pile of wrapped presents sits untouched and a clock-free window shows the sky only just turning blue. The arcade screen is a plain abstract glow with no game picture. Look: dark night lit by magenta-pink and cyan neon, soft haze, subtle film grain. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain dark wall continues all the way up to the very top edge, plain dark carpet continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The penguin's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P05: guess what it is
- **Target file:** `public/seed/card-xmas-bike-beaver.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "I wonder what it could be" (25 chars)
- **Alt text draft:** A grinning beaver holds out a present wrapped so tightly it is obviously a bicycle

```text
Generate one image. Original funny Christmas card meme image. Cut-paper collage illustration, layered paper with soft shadows, handmade texture. A beaver in a knitted jumper proudly holds out a present that is very obviously a bicycle: wrapping paper hugs both wheels, the handlebars and the pedals exactly, with a huge bow on the seat, and the beaver wears a knowing, mischievous grin. Look: kraft brown, tomato red and sky blue, bright even light. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain sky-blue paper wall continues all the way up to the very top edge, plain kraft paper floor continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The beaver's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P06: the wool jumper
- **Target file:** `public/seed/card-xmas-sheep-jumper.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "Wait. Is this jumper made of Gary?" (34 chars)
- **Alt text draft:** A sheep in a knitted Christmas jumper looks down at it in slowly dawning horror

```text
Generate one image. Original funny Christmas card meme image. Photo-real studio portrait photograph, crisp detail. One fluffy white sheep wears a chunky knitted Christmas jumper with a simple snowflake pattern and looks down at its own jumper with slowly dawning horror, eyes wide, mouth slightly open, as if it has just realised what the jumper is made of. Look: dusty pink backdrop, cream wool, bottle-green jumper, soft even studio light. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain dusty pink backdrop continues all the way up to the very top edge, plain dusty pink backdrop continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P07: wrapped it myself
- **Target file:** `public/seed/card-xmas-workshop-mice.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "Wrapped it myself. You'll need scissors. And a day off." (55 chars)
- **Alt text draft:** A proud mouse at a workbench holds up a lumpy present smothered in sticky tape, tape stuck to its own whiskers

```text
Generate one image. Original funny Christmas card meme image. Detailed coloured-pencil illustration, soft hatching, warm paper texture. Inside a tiny wooden workshop, one mouse in a little leather apron stands on the workbench proudly holding up its wrapped present: a lumpy, shapeless parcel smothered in so many layers of clear sticky tape that it shines, scraps of plain red wrapping paper poking out at odd angles, tape stuck to the mouse's whiskers and one paw, an empty tape roll and small scissors beside it, the mouse beaming with total pride. Look: warm sepia, holly green and berry red, cosy lamp light. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain wooden workshop wall continues all the way up to the very top edge, plain workbench front continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The mice's faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P08: the last roast potato
- **Target file:** `public/seed/card-xmas-potato-raccoons.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "One roast potato left. Nobody move." (35 chars)
- **Alt text draft:** A raccoon family in paper crowns all lunge their forks at the last roast potato on the dish

```text
Generate one image. Original funny Christmas card meme image. Vintage 1950s magazine illustration, painted gouache, clean shapes, cheerful retro feel. A family of raccoons in paper crowns around a Christmas dinner table, frozen mid-lunge as four forks stab towards the one last golden roast potato on the serving dish in the middle, gravy splashing, eyes locked on each other in a silent standoff. Look: turquoise, coral and butter yellow, bright retro kitchen light. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain turquoise wall continues all the way up to the very top edge, plain tablecloth continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P09: white christmas, allegedly
- **Target file:** `public/seed/card-xmas-drizzle-pigeon.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "Dreaming of a white Christmas. Got drizzle." (43 chars)
- **Alt text draft:** A pigeon in a bobble hat and scarf with a tiny sledge stares up at grey drizzle on a wet street

```text
Generate one image. Original funny Christmas card meme image. Photo-real street photograph, overcast, shallow depth of field. One pigeon stands on a wet grey pavement fully kitted out for snow: tiny red bobble hat, knitted scarf, little sledge on a string behind it, but there is no snow at all, only steady drizzle, puddles and grey sky, and the pigeon stares up at the rain with flat disappointment. Look: cool slate greys, wet reflections, one bright red hat and scarf. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain grey overcast sky continues all the way up to the very top edge, plain wet pavement continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The pigeon stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P10: you're welcome
- **Target file:** `public/seed/card-xmas-present-dog.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "Opened everyone's presents for you. You're welcome." (51 chars)
- **Alt text draft:** A proud terrier with a bow on its head sits on a mountain of shredded wrapping paper

```text
Generate one image. Original funny Christmas card meme image. Glossy 3D digital render, soft sculpted forms, rich fur detail. A scruffy terrier sits in the middle of a living room on a huge drift of shredded wrapping paper and ribbon from every single present under the tree, all now opened, a bow stuck on its head, wagging and looking straight at the viewer with enormous pride. Look: sunny yellow morning light, candy-stripe red and white paper, soft sage walls. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain sage-green wall continues all the way up to the very top edge, plain wooden floor continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The dog's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P11: christmas eve, 5.59pm (glow)
- **Target file:** `public/seed/card-xmas-kite-fox.webp` (1080x960, 9:8)
- **Default card joke:** top: "Christmas Eve, 5.59pm" (21 chars) · bottom: "Totally under control" (21 chars)
- **Alt text draft:** A fox in a scarf sprints down a snowy night street with a wobbling tower of presents, one flying off the top

```text
Generate one image. Original funny Christmas card meme image. Photo-real night street photograph in a snowy city, light snowfall. One fox in a knitted scarf sprints mid-stride down the snowy pavement towards the viewer, hugging a wildly wobbling tower of last-minute wrapped presents taller than itself (the tower stays below the top fifth), one small present flying off the top, scarf streaming behind, its face a picture of determined panic. Shop windows glow softly behind with plain blurred lights and no signs. Look: dark navy night lit by magenta-pink and cyan neon glow from the windows, soft haze, subtle film grain. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain dark night sky continues all the way up to the very top edge, plain snowy pavement continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The fox's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P12: one size fits all
- **Target file:** `public/seed/card-xmas-cracker-hamsters.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "Cracker hats are one size fits all. Apparently." (47 chars)
- **Alt text draft:** A clay hamster swallowed by a giant paper cracker crown, only its feet showing, while a second hamster laughs

```text
Generate one image. Original funny Christmas card meme image. Claymation stop-motion look, visible thumbprints in the clay, handmade felt and card set. Two hamsters sit by a freshly pulled Christmas cracker: the left one has put on the paper crown from inside, which is far too big and has slid right down over its whole body like a tube, only its tiny feet and the tip of one paw poking out the bottom, while the right one holds its end of the cracker and laughs so hard it has nearly fallen over. Look: teal and tangerine card, gold foil cracker, warm cream table, soft lamp light. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain warm wall continues all the way up to the very top edge, plain wooden table continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P13: your present is on its way
- **Target file:** `public/seed/card-xmas-courier-tortoise.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "Your present is on its way. ETA: March." (39 chars)
- **Alt text draft:** A tortoise in a courier cap carries a wrapped present on its shell through a snowy lane, a snail following

```text
Generate one image. Original funny Christmas card meme image. Risograph print, two-colour overprint, visible grain and slight misregistration. One determined tortoise in a little courier cap trudges through a snowy village lane with a plain unlabelled wrapped present strapped to its shell, a snail courier following behind with another plain unlabelled parcel, the lane stretching endlessly ahead. Look: fluoro orange and deep navy ink on warm cream paper. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain pale sky continues all the way up to the very top edge, plain snowy lane continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The tortoise stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P14: minimalist tree
- **Target file:** `public/seed/card-xmas-goat-tree.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "We're going minimalist this year" (32 chars)
- **Alt text draft:** A goat with tinsel on its horns chews calmly beside a Christmas tree eaten down to a bare trunk

```text
Generate one image. Original funny Christmas card meme image. Photo-real living-room photograph, natural window light. One small goat stands next to what is left of a Christmas tree: the bottom half has been completely eaten down to a bare trunk, only the top tuft and one bauble remain, and the goat chews calmly with a branch sticking out of its mouth and tinsel on its horns, looking at the viewer with zero remorse. Look: warm terracotta walls, forest green, silver tinsel, calm daylight. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain terracotta wall continues all the way up to the very top edge, plain wooden floor continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The goat's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P15: untangling the lights (glow)
- **Target file:** `public/seed/card-xmas-robot-tree.webp` (1080x960, 9:8)
- **Default card joke:** top: "Untangling the fairy lights" (27 chars) · bottom: "Hour four. Send help." (21 chars)
- **Alt text draft:** A small tin robot hopelessly knotted in a giant tangle of fairy lights, only its flickering eyes peeping out

```text
Generate one image. Original funny Christmas card meme image. Glossy 3D digital render, retro toy look. One small boxy tin robot sits on the floor of a dark room, hopelessly knotted inside an enormous tangled ball of fairy lights it was trying to untangle, wire looped round its arms, legs and head, only its two weary flickering eyes peeping out, half the bulbs lit and half dead, its little antenna sparking, a tiny wisp of smoke from one ear. Look: dark night lit by magenta-pink and cyan neon glow, warm fairy-light sparkles, soft haze, subtle film grain. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain dark wall continues all the way up to the very top edge, plain dark floor continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The robot's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P16: the nose thief
- **Target file:** `public/seed/card-xmas-nose-rabbit.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "He said he'd only have a nibble" (31 chars)
- **Alt text draft:** A felted snowman looks down cross-eyed in horror as a rabbit eats its carrot nose

```text
Generate one image. Original funny Christmas card meme image. Needle-felted wool figures, soft fuzzy texture, miniature handmade set, shallow depth of field. A homemade snowman with coal-button eyes and a twig arm looks down cross-eyed in horror at a small brown rabbit sitting on its chest happily munching its carrot nose, half of which is already gone. Look: soft powder blue, cream snow, carrot orange, gentle winter daylight. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain pale blue sky continues all the way up to the very top edge, plain snowy ground continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P17: carol singers
- **Target file:** `public/seed/card-xmas-carol-geese.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "They know one verse. They've sung it eleven times." (50 chars)
- **Alt text draft:** Three geese in scarves honk carols at a front door as a suffering cat peeks out through the letterbox

```text
Generate one image. Original funny Christmas card meme image. Ink and watercolour wash illustration, loose lines, storybook feel. Three geese in woolly scarves stand at a front door in the snow at night, necks stretched and beaks wide open mid-honk, while a ginger cat peeks out through the letterbox with flattened ears and a look of pure suffering. Look: deep indigo night, warm yellow light from the door, cream snow. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain indigo night sky continues all the way up to the very top edge, plain snowy path continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P18: the afternoon film
- **Target file:** `public/seed/card-xmas-sofa-otters.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "They're all asleep. The remote is mine now." (43 chars)
- **Alt text draft:** A heap of sleeping otters in paper crowns on a sofa, one wide awake guarding the remote

```text
Generate one image. Original funny Christmas card meme image. Warm 1970s film photograph look, soft focus, faded colours. A family of otters in wonky paper crowns lies sprawled asleep in a heap on a big brown sofa after Christmas dinner, bellies round, one snoring with its mouth open, while just one otter is wide awake clutching a plain blank remote control with no markings, looking at the viewer as if guarding it. Look: burnt orange, chocolate brown and mustard, glow from an unseen screen. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain brown patterned wall continues all the way up to the very top edge, plain sofa front continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P19: family photo, attempt 47
- **Target file:** `public/seed/card-xmas-duck-photo.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "The family Christmas photo. Attempt 47." (39 chars)
- **Alt text draft:** A family of ducks in matching jumpers poses for a photo while one duckling faces the wrong way squawking

```text
Generate one image. Original funny Christmas card meme image. Photo-real outdoor photograph, snowy park, shallow depth of field. A family of ducks in matching knitted mustard jumpers lines up neatly for the Christmas photo, all smiling politely at the camera, except one duckling in the middle that faces completely the wrong way, wings flung out, beak wide open mid-squawk. Look: mustard yellow, snow white-grey, soft pine green, bright overcast light. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain soft pale winter sky continues all the way up to the very top edge, plain snowy grass continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P20: one spare bit
- **Target file:** `public/seed/card-xmas-flatpack-beaver.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "Christmas Eve, 1am. Why is there a spare bit?" (45 chars)
- **Alt text draft:** A tired beaver in pyjamas holds up a mystery spare part beside a half-built toy kitchen

```text
Generate one image. Original funny Christmas card meme image. Children's picture-book illustration in chunky wax crayon and pencil, scribbly texture. Late at night on Christmas Eve, a beaver in pyjamas sits on the floor surrounded by the pieces of a half-built toy kitchen, a screwdriver in one paw and a single mysterious spare part held up in the other, staring at it with exhausted dread. Look: soft lilac, warm grey and lamp-light yellow, one glowing lamp. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain lilac wall continues all the way up to the very top edge, plain carpet continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. The beaver's face stays between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P21: neighbour's snowman
- **Target file:** `public/seed/card-xmas-two-snowmen.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "The neighbour's snowman vs. mine" (32 chars)
- **Alt text draft:** A perfect neat snowman next to a lumpy, collapsing snowman with a sock for a scarf

```text
Generate one image. Original funny Christmas card meme image. Flat vector illustration, clean shapes, soft gradients, mid-century feel. Two snowmen side by side in two front gardens. On the left, a tall perfect sculpted snowman with a neat scarf, mittens, no hat and a proud smile. On the right, a short lumpy collapsing pile of snow with mismatched stone eyes, one twig, a sock for a scarf and a worried face, leaning badly. Look: pale peach sky, mint green hedges, cream snow, soft daylight. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain pale peach sky continues all the way up to the very top edge, plain snowy lawn continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P22: sharing the blanket
- **Target file:** `public/seed/card-xmas-blanket-pets.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "We're sharing the blanket. I'm sharing it with me." (50 chars)
- **Alt text draft:** A cat rolled up in a whole tartan blanket by the fire while a dog shivers under one tiny corner

```text
Generate one image. Original funny Christmas card meme image. Classical oil painting, rich glazes, visible brushwork, warm firelight. By a crackling fireplace, a large ginger cat is rolled up like a sausage in an entire tartan blanket, eyes closed in bliss, while a big shaggy dog lies beside it under one tiny corner of the blanket, shivering slightly and looking at the viewer with wounded eyes. Look: deep claret, tartan green and warm orange firelight, dark umber shadows. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain dark wood-panelled wall continues all the way up to the very top edge, plain hearth rug continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P23: where's the turkey
- **Target file:** `public/seed/card-xmas-turkey-cat.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "Turkey? What turkey? Ask the dog." (33 chars)
- **Alt text draft:** A black cat licks its lips by an empty roasting tin while a labrador with gravy on its nose takes the blame

```text
Generate one image. Original funny Christmas card meme image. Photo-real kitchen photograph, bright daylight. A sleek black cat sits upright on a kitchen worktop next to a completely empty roasting tin with just a few bones and a paper frill in it, licking its lips with a perfectly innocent face, while on the floor a labrador looks up at it in shock with gravy on its nose, about to get the blame. Look: mint green tiles, copper pans, warm daylight. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain mint tiled wall continues all the way up to the very top edge, plain kitchen cupboard doors continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P24: secret gift swap
- **Target file:** `public/seed/card-xmas-conga-meerkats.webp` (1080x960, 9:8)
- **Default card joke:** top: "Office gift swap: £10 limit" (27 chars) · bottom: "Got a satsuma" (13 chars)
- **Alt text draft:** A meerkat in a paper crown stares flatly at its gift, a single satsuma with a big bow, while colleagues hold huge parcels

```text
Generate one image. Original funny Christmas card meme image. Bold gouache poster illustration, flat colour, chunky shapes. In a simple open-plan office, three meerkats in paper crowns stand upright swapping gifts: the meerkat in the middle holds out its present, a single satsuma with an enormous ribbon bow stuck on top, and stares at the viewer with a completely flat, unimpressed face, while the meerkats either side clutch huge, beautifully wrapped parcels and beam. Look: lime green, plum purple and warm cream, flat office light. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain office wall continues all the way up to the very top edge, plain carpet continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```

### B007-P25: the light-up jumper (glow)
- **Target file:** `public/seed/card-xmas-jumper-alpaca.webp` (1080x960, 9:8)
- **Default card joke:** top: (none) · bottom: "Dress code said festive. I took it seriously." (45 chars)
- **Alt text draft:** An alpaca in a blazing light-up Christmas jumper while two other alpacas shield their eyes

```text
Generate one image. Original funny Christmas card meme image. Photo-real night photograph in a dim party room, subtle film grain. One alpaca wears a knitted Christmas jumper covered in hundreds of blazing light-up bulbs, so bright it lights the whole room, standing proudly in the middle, while two other alpacas on either side shield their eyes with their hooves and squint. Look: dark room lit by magenta-pink and cyan neon glow, warm bulb sparkles, soft haze. One clear, expressive subject in the middle, clean uncluttered composition, subtle grain. Full-bleed 4:3 landscape image (it will be cropped to 9:8, so keep about 10% clear at each side). Plain dark wall continues all the way up to the very top edge, plain dark floor continues all the way down to the very bottom edge, both calm even mid-tones, never pure white, so there is clean space for caption text at the top and bottom. Faces stay between 22% and 78% of the height, nothing important near the side edges. No text, no letters, no logos. Do not include: any text, letters, numbers, logos, brands, signs, labels, real people, famous characters, a human, Santa, a red-nosed reindeer, a top-hatted snowman, alcohol, wine glasses, bottles, religious imagery.
```
