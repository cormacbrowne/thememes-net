# T-029: Template library legal review (D-003 Findings 5 and 6)

**By:** legal-compliance · **Date:** 28 Nov 2026 · **Approved by Cormac:** 28 Nov 2026 · **Follows:** D-003, D-008
**Scope:** all 44 live templates in `src/data/memeTemplates.js` (not `hidden: true`), plus the 4 D-008 hidden ones. I looked at every `public/meme-templates/<slug>.webp` file. I did not edit any code or images.
**This is a compliance check, not formal legal advice.**

## Overall verdict

- **29 templates: CLEARED WITH CONDITIONS** (L1 to L4 below).
- **15 templates: BLOCKED.** Hide them the same way as D-008, without deleting anything.
- **Gigachad: drop the concept** rather than redo it (see section 4).

| Verdict | Count |
|---|---|
| CLEAR | 9 |
| CLEAR WITH NOTE | 20 |
| HIDE | 15 |
| **Total live reviewed** | **44** |

After the hides, 29 templates stay live.

## Conditions on the whole library (apply to all 29 that stay live)

- **L1, provenance:** none of the 48 images shows a visible Gemini mark. `assets/image-log.md` still has no rows for `public/meme-templates/`, so we can't tell whether the mark was off when they were made or was cropped or painted out later. Cormac should confirm how the library was made. If any visible mark was removed by editing, that image breaks Google's Terms ("remove, obscure or alter") and must be regenerated. Then add one image-log row per image (D-003 C7). **This must be done before ads or the template-subreddit post.**
- **L2, aliases:** the `aka` list is shown publicly ("Also known as: …") at `scripts/prerender-seo.mjs:598` and `src/components/TemplateLibraryPage.jsx:114`. Putting a real person's or a studio character's name next to our AI lookalike suggests a link to them or their approval (passing off, false endorsement). Remove every real-person, character and brand name from `aka` (the list is in section 3).
- **L3, wording:** keep the "AI-generated image" label and the honest FAQ wording (D-003 C5).
- **L4, review again:** a person checks every replacement image against the briefs below before it goes live (D-003 C4).

## 1. Verdict on every live template

The test is D-003 C4: reuse the joke only, with a different subject, setting and composition. There must be no recognisable real person and no copyrighted character, logo or brand. UK law on this: copying a "substantial part" is judged by quality, not quantity (CDPA 1988 s.16(3); *Designers Guild v Russell Williams* [2000] UKHL 58). Restaging a photo's composition can still infringe (*Temple Island v New English Teas* [2012] EWPCC 1). Implying a real person endorses something can be passing off (*Irvine v Talksport* [2002] EWHC 367; *Fenty v Arcadia* [2015] EWCA Civ 3).

| # | Slug | Verdict | Why |
|---|---|---|---|
| 1 | two-buttons | CLEAR WITH NOTE | A photoreal control panel and a 3D office worker, not the original drawn webcomic panel. Only the idea (two buttons, a sweating person) is shared. |
| 2 | expanding-brain | CLEAR | A generic head and brain glowing in four steps; the panel layout isn't protectable. |
| 3 | this-is-fine | **HIDE** | Swapping the dog for a hamster isn't enough. It keeps the creator's signature bowler hat, mug, table and chair, the smiling seated character facing us, and the burning room. The creator publicly objected to AI copies in 2026 (D-003 Finding 5). |
| 4 | stonks | CLEAR WITH NOTE | A smooth mannequin in a suit, not Meme Man's lumpy low-poly head. The chart and suit are generic. Rename it before ads (section 2). |
| 5 | clown-makeup | CLEAR | An original cartoon man; the four-step clown change is just an idea. |
| 6 | surprised-face | CLEAR | An orange hamster with none of Pikachu's ears, cheeks or colours. Never call it "Surprised Pikachu". |
| 7 | trade-offer | CLEAR WITH NOTE | A 3D cartoon man with open hands, not a likeness of the TikTok creator. Don't name the creator. |
| 8 | bell-curve | CLEAR WITH NOTE | New 3D characters. No Wojak or Pepe faces. |
| 9 | exit-ramp | CLEAR WITH NOTE | A generic motorway scene. The car looks like a real sports-car model but has no badge or grille logo. Never add one. |
| 10 | pointing-at-each-other | CLEAR WITH NOTE | Two men in orange overalls, with no Spider-Man costume or cartoon style. Remove the old `tpl-spiderman-point` name (D-003 Finding 5). |
| 11 | hide-the-pain | **HIDE** | A real-person likeness. A grey-haired man with a white beard and a forced smile, holding a mug at a laptop in an office, restages the "Harold" stock photos of a living man who licenses his image. |
| 12 | panik-kalm-panik | CLEAR | An owl, not the Meme Man faces. |
| 13 | side-eye-monkey | CLEAR WITH NOTE | A generic plush on a table, not the Japanese TV puppet's design. The orange-monkey choice does hint at the source, so don't make it any closer. |
| 14 | two-guys-on-a-bus | CLEAR | An original man and woman, an original scene, and a different art style. |
| 15 | car-salesman-slaps-roof | CLEAR WITH NOTE | An original salesman. The hatchback looks like a real model but has no badge, and its number plate is blank. Keep it that way. |
| 16 | four-step-plan | CLEAR WITH NOTE | A goggled inventor, nothing like Gru (*Despicable Me*). Never use Gru or Minion names or styling. |
| 17 | once-again-asking | **HIDE** | A real-person likeness. An older politician type with round glasses, thin grey hair, clasped hands, a lectern and a blue backdrop restages Bernie Sanders' fundraising video. The `aka` list names him. It's photoreal and political. |
| 18 | success-kid | **HIDE** | A close copy of a real child's photo: a toddler on a beach clenching a fist full of sand with the same smug look. The rights holders are known to enforce. |
| 19 | roll-safe | CLEAR WITH NOTE | A different-looking man; tapping your temple is a common gesture. The street and jacket are generic. Upgrade it to a non-photoreal or non-human version when convenient. |
| 20 | mocking-chicken | CLEAR WITH NOTE | An original chicken. The pose nods to the SpongeBob still but copies none of the character. Remove "Mocking SpongeBob Style" from `aka`. |
| 21 | fancy-hamster | **HIDE** | A copyrighted character copy: a round, honey-orange bear-shaped animal in a maroon armchair, plain then in a tuxedo, in a soft storybook style. That tracks the Disney "Tuxedo Winnie the Pooh" frames, and the `aka` names Pooh. |
| 22 | waiting-skeleton | CLEAR | A generic skeleton on a park bench; no logo on the phone. |
| 23 | cheers-toast | **HIDE** | A film-still copy plus a real-person likeness. A slick-haired man in a tuxedo raising a coupe glass, with fireworks, an Art Deco mansion and flapper guests, restages *The Great Gatsby* (2013). The `aka` names DiCaprio. |
| 24 | always-has-been | CLEAR WITH NOTE | The composition differs from the original drawing (the front astronaut faces us; a comic-style ray gun). Ad-safety note: a gun pointed at a person may limit ad serving, so redo it without the weapon before ads. |
| 25 | for-the-better-right | **HIDE** | A film-scene copy. A tousled brown-haired young man and a dark-haired woman in a floral dress, in a flower meadow with snowy mountains, in the same four-panel exchange, restages Anakin and Padmé (*Star Wars Episode II*). |
| 26 | epic-handshake | CLEAR WITH NOTE | Only arms; an arm clasp is a common gesture. Remove "Predator Handshake" from `aka`. Consider a non-human version later. |
| 27 | buff-doge-vs-cheems | **HIDE** | A close copy. The buff Shiba's face and head angle match the Kabosu "Doge" photo. The small dog matches the Cheems photo's pose. The layout is the same (buff dog left, small dog right, white background). There's a known rights holder, plus links to the Dogecoin brand. |
| 28 | lonely-waiting | CLEAR WITH NOTE | A different-looking man (not Wagner Moura as Escobar). The swing, sofa and bench frames follow the *Narcos* scenes loosely. Remove "Sad Pablo Escobar" from `aka` and redo it non-photoreal when convenient. |
| 29 | no-question-face | CLEAR WITH NOTE | A blue-grey cat. The smirk and green eyes nod to Megamind, but it is a cat design, not the character. Remove "Megamind No Style" from `aka`. Don't push it closer (no huge bald head). |
| 30 | it-was-aliens | **HIDE** | A real-person likeness. The swept-up spiky hair, open-hands gesture and documentary interview set restage the History Channel presenter. It's photoreal, and the `aka` says "History Aliens Guy". |
| 31 | bad-luck-brian | **HIDE** | A close copy of a real person's school photo: a bowl cut, braces, a mustard sweater vest over a check shirt and a mottled blue backdrop. "Bad Luck Brian" is that real man's licensed persona. |
| 32 | grumpy-kitty | CLEAR WITH NOTE | A tabby-and-white cat with green eyes, not Tardar Sauce's look. The name is too close to "Grumpy Cat", which was enforced in the US (*Grumpy Cat Ltd v Grenade*, 2018). Rename it to "Unimpressed Cat" and remove "Grumpy Cat Meme" from `aka`. |
| 33 | workshop-argument | **HIDE** | A real-person likeness. A bald older man with a big walrus moustache and a younger man in a backwards cap, arguing in a motorbike workshop with a flying chair, restages *American Chopper* (the Teutuls). |
| 34 | blinking-guy | CLEAR WITH NOTE | A different-looking man (dark hair, stubble, grey hoodie); a disbelieving blink is a common reaction. Never name the original man. |
| 35 | hard-to-swallow-pills | CLEAR | A generic flat illustration with an unbranded bottle. |
| 36 | am-i-out-of-touch | **HIDE** | A copyrighted character copy. A grey-haired man in a grey suit and maroon tie, in a school corridor drawn in a flat cartoon style, with chin-stroke then finger-raised panels, tracks Principal Skinner (*The Simpsons*, Disney). |
| 37 | sleeping-then-awake | **HIDE** | A real-person likeness and league branding. A very tall man in a tracksuit dozing courtside restages the Shaquille O'Neal clip. The awake face also looks like a current NBA player. There's NBA-style arena dressing. |
| 38 | kombucha-girl | **HIDE** | A real-person likeness. A pink-haired woman in a grey T-shirt against a white wall, in the same three-reaction selfie framing, restages a living creator's video. It's photoreal. |
| 39 | yes-chad | CLEAR WITH NOTE | The cartoon is an original drawing, and the B&W bearded man isn't a known person or the original drawing. Rename it (section 2) so we don't keep the "Chad" family after hiding Gigachad. |
| 40 | absolute-cinema | CLEAR WITH NOTE | An elderly man with no glasses and no bushy brows, so not a Scorsese likeness. Raised hands are a common gesture. Never name Scorsese in metadata. |
| 41 | boardroom-meeting | CLEAR | A new four-panel office comic. |
| 42 | evil-inner-voice | **HIDE** | A copyrighted character copy. A green puppet facing its twin in a black hooded robe restages the Kermit and hooded-Kermit still (Disney), and the `aka` says "Evil Kermit Style". Making it a knitted lizard doesn't break that link. |
| 43 | not-sure-if | CLEAR WITH NOTE | A dark-haired cartoon man; no Fry hair or outfit. Remove "Futurama Fry Style" from `aka`. |
| 44 | draw-25 | CLEAR WITH NOTE | Generic cards with no logo. The four-colour fan hints at UNO (Mattel), so never add an UNO logo, card faces or the name. |

**HIDE slugs (15):** `this-is-fine`, `hide-the-pain`, `once-again-asking`, `success-kid`, `fancy-hamster`, `cheers-toast`, `for-the-better-right`, `buff-doge-vs-cheems`, `it-was-aliens`, `bad-luck-brian`, `workshop-argument`, `am-i-out-of-touch`, `sleeping-then-awake`, `kombucha-girl`, `evil-inner-voice`.

Design note, not legal: several images have blurred or grey letterbox bands (`waiting-skeleton`, `grumpy-kitty`, `hide-the-pain`, `success-kid`, `evil-inner-voice`, `it-was-aliens`, `absolute-cinema`, `cheers-toast`). That's for design-director.

## 2. Renames (D-003 Finding 5)

URL slugs stay as they are for now.

| Current name | Is the name alone a problem? | Suggested display name |
|---|---|---|
| This Is Fine (Everything Is Fine) | **Yes.** It is the title of a known artist's comic, and he actively objects to AI copies. As a page title next to an AI image, it invites a complaint. A user typing "this is fine" in a caption is fine. | **Calm in the Chaos** (keep "Everything Is Fine" in `aka`) |
| Stonks | **Low risk, rename anyway before ads.** It's a made-up word; words alone have no copyright. I have not searched trade mark registers for STONKS, so I can't rule out a registration. As a page name it is descriptive use, but our image is already the nearest-call of the CLEAR WITH NOTE set. | **Line Goes Up** (keep "stonks" in body text and `aka` for search) |
| Always Has Been | **No.** It's a short everyday phrase with no owner, and no copyright in a short phrase. I'm downgrading this part of my 21 Nov C6 finding. Keeping it is acceptable; renaming is optional. | Optional: **It Was Always This Way** |
| Change My Mind (hidden) | Yes, while it's tied to the original photo and its political commentator. | **Hot Take Booth** |
| Gigachad (hidden) | Yes. The name is the real man's image. | Drop it (section 4) |

Other names that need changing before ads, found in this review:
- **Bad Luck Brian** → **Unlucky Streak**. It's a real man's licensed persona.
- **Grumpy Kitty** → **Unimpressed Cat**. It's too close to the "Grumpy Cat" trade mark.
- **Buff Doge vs Cheems** → **Buff vs Smol**, as already in D-003.
- **Yes Chad** → **Calm Yes**.
- **Am I Out of Touch?** → **It's Everyone Else**. It quotes a Simpsons line, which is low risk alone, but it goes with the hidden image.
- **Hide the Pain** (if a redo returns) can keep its name. Never use "Harold".

Aliases to remove from `aka` (L2): "Bernie Once Again Asking", "Bernie Sanders Meme", "Leonardo DiCaprio Cheers", "Sad Pablo Escobar", "Megamind No Style", "Futurama Fry Style", "Evil Kermit Style", "Tuxedo Winnie The Pooh Style", "Mocking SpongeBob Style", "Predator Handshake", "American Chopper Argument", "Sleeping Shaq", "Grumpy Cat Meme", "History Aliens Guy", "Swole Doge Vs Cheems". The hidden ones need cleaning before any redo returns.

## 3. Replacement briefs for the 4 D-008 templates

**distracted-boyfriend.** *Avoid:* three people; a man looking back over his shoulder while holding a partner's hand; a passer-by in a red dress; a glaring partner in a patterned dress; a sunny European street; the stock-photo look and left-middle-right line-up of the original. *May keep:* the joke (tempted away from what you have) and three labels (temptation, distracted one, neglected thing). **Use the magpie: yes.** `public/seed/battle-distracted-magpie.webp` is logged (B002-P04, watermark Off, SynthID batch test passed, approved by Cormac 21 Nov). It already serves as `tpl-distracted-choice`. It is cleared for this use. Conditions before switching:
1. Set `height: 960`, because the image is 1080×960.
2. Re-map the slots: temptation over the orb (upper left), distracted one on the magpie, neglected thing by the falling pebble (lower right).
3. Rewrite `summary`, `meaning` and `howTo`, which currently describe the woman in red.
4. Remove "Guy Looking At Another Girl" and "Jealous Girlfriend Meme" from `aka`.

The name "Distracted Boyfriend" can stay as the search name, because it's descriptive and names no one.

**change-my-mind.** *Avoid:* a bearded man (or anyone who looks like the political commentator in the original); sitting behind a folding table with a paper sign taped to the front; a mug in hand; an outdoor campus lawn; a straight-on view. *May keep:* one short hot take on one big sign that dares people to argue. *Suggested:* a neon "Hot Take Booth", such as a raccoon or arcade robot in a fairground-style kiosk with a light-up marquee for the text. Keep political topics out of the examples.

**gigachad.** *Recommendation: drop it, don't redo it* (section 4). If Max still wants one: *Avoid* any human face; black-and-white studio portraits; jawline or profile glamour lighting; slicked-back hair; anything you could read as "the most handsome man" image. *May keep:* the joke of a calm, totally unbothered verdict. A stoic arcade-cabinet robot in sunglasses under neon would work, named **Unbothered Verdict**. In practice "Calm Yes" (yes-chad) already covers this joke.

**is-this-a-pigeon.** *Avoid:* 1990s anime or cel-shaded style; a man in glasses and a beige trench coat; an open palm held out sideways towards a flying insect; a butterfly; a subtitle-style question bar across the bottom that copies the screenshot. *May keep:* the three-part joke (who's confused, what they see, the wrong "Is this a …?" question). *Suggested:* a retro robot scanning a glowing jellyfish-shaped balloon in a neon arcade, or a cat staring at a disco ball. The question can be a speech bubble. The name can stay: it's a short subtitle line with no copyright.

## 4. Concepts that can't be done safely, so drop them

- **Gigachad: drop it.** The whole concept is one real man's exaggerated face (an identifiable photo series). Any "original" version is still trading on that person's look, and the joke is already covered by Calm Yes (yes-chad).

Every other hidden concept (all 15 new hides plus the 3 redos above) can come back as an original with a different subject, setting and composition. The rule: avoid photoreal humans who could be read as the original person; use animals, robots or new cartoon designs.

Short pointers for image-studio on the new hides:
- **this-is-fine:** no bowler hat, no table, mug and chair, no smiling sit facing us. Try a neon arcade on fire with a robot calmly playing on.
- **hide-the-pain, once-again-asking, success-kid, bad-luck-brian, kombucha-girl, it-was-aliens, sleeping-then-awake, workshop-argument, cheers-toast:** no photoreal people. Keep the emotion and the joke only, with a non-human subject, a different setting and different props from the original.
- **fancy-hamster:** not a round orange bear-like animal, no armchair. Try a pigeon in a hoodie, then in a monocle.
- **for-the-better-right:** no couple in a meadow with mountains.
- **buff-doge-vs-cheems:** no Shiba Inu at all (because of the Doge and Dogecoin link). Try a buff arcade robot vs a tiny one.
- **am-i-out-of-touch:** no suited grey-haired man in a school corridor, no flat TV-cartoon style.
- **evil-inner-voice:** no green puppet, no hooded twin in a dark robe. Try a gamer and a glitchy neon shadow version of them.

## What would change this answer

- If Cormac confirms that visible Gemini marks were cropped out of any library image, that image moves to BLOCKED until it's regenerated (L1).
- If any rights holder complains, hide that template within 24 hours under the Phase 33 takedown process, whatever its verdict here.
- If the site goes ad-funded, put the D-003 solicitor question to a UK solicitor first. Add: "Do recognisable meme-format recreations with AI-generated stand-ins create copyright, passing-off or trade mark risk, and do public 'also known as' aliases naming real people increase it?"

## Sources

Checked from my legal knowledge on 28 Nov 2026; case law not re-fetched online today:
- CDPA 1988 s.16(3): https://www.legislation.gov.uk/ukpga/1988/48/section/16
- *Designers Guild v Russell Williams* [2000] UKHL 58
- *Temple Island Collections v New English Teas* [2012] EWPCC 1
- *Irvine v Talksport* [2002] EWHC 367 (Ch)
- *Fenty v Arcadia* [2015] EWCA Civ 3
- *Grumpy Cat Ltd v Grenade Beverage* (C.D. Cal., jury verdict Jan 2018)
- Google Terms (do not "remove, obscure or alter"): https://policies.google.com/terms?hl=en-GB (from D-003, 21 Nov 2026)
- "This Is Fine" AI dispute: https://techcrunch.com/2026/05/03/this-is-fine-creator-says-ai-startup-stole-his-art (from D-003)
- Image records: `assets/image-log.md` rows 10 and 94 (magpie)
