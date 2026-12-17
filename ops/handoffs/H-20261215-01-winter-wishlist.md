# Handoff H-20261215-01: Winter wish list (cards, music, reels, turbo games, new table games)

**Paste into:** Antigravity Orchestrator (Neon). Block 2 (research) goes to the Gemini app (Neon research).
**Thinking level:** high (block 1), medium (block 2)
**Folder / branch:** `../thememes-net-gemini` worktree, one `gemini/<slug>` branch per wave as listed below. Branch each wave from `main`.

Routing: dispatcher (15 Dec). Technical section: tech-lead (15 Dec). Board rows T-059 to T-066.

**Held back from Gemini until Cormac and legal decide:** these items are concepts only in this handoff (see Wave 5).
- Time capsule: people's photos, possibly of children.
- Drinking games: alcohol, and the site is open to under-18s.
- AI-personalised Christmas card meme: it would change a moderation Edge Function or the AI spend.
- MemeMotorZ: "Trumps" is close to the "Top Trumps" trademark, real car brands are out, and user-made cards count as user content.

---
### Copy from here (block 1: Antigravity Orchestrator, Neon, high)

You are working on thememes.net. First read `AGENTS.md` and `GEMINI.md` in the repo root and follow them. This is a big brief, done in **waves**. Each wave goes on its own branch, has its own commit(s) and ends with its own HANDOFF REPORT. Do the waves in order. If a wave gets stuck, report it and move on to the next one.

**Setup (once):** if `../thememes-net-gemini` doesn't exist, run `git worktree add ../thememes-net-gemini -b gemini/card-stickers main` and work there. For each later wave: `git checkout main && git pull && git checkout -b gemini/<slug>`.

**Creative room.** You are invited to design, not just to type. Before you code each wave, write `docs/ui/<slug>/concepts.md` with **2–3 short concepts** (what it looks like, how it feels to play, one "wow" moment each). Then build the one you think is strongest and say why. The Claude side may ask for a different one later. Brand is 80s neon cyber-arcade, "one neon sign in a dark room": dark backgrounds, one strong neon accent per screen, chunky pixel/chrome type. Amber is only for money (M$). Surprise us: juicy feedback, screen shake that respects reduced motion, satisfying sounds, small jokes in the copy.

**House rules for every wave:**
- Never touch `src/App.jsx`, `src/index.css`, `vercel.json`, `index.html`, `package.json`, `package-lock.json`, `supabase/`, `api/`, `src/data/seoRoutes.js`, `src/data/arcadeGamesCatalog.js`, `src/components/GameRouter.jsx`, `src/components/GameIcon.jsx` or `src/utils/multiplayer/mpGames.js`. Claude wires new things in. Write what's needed in `docs/ui/<slug>/integration.md`.
- No new npm packages. No new API functions, migrations, paid APIs or network calls.
- A component's styles go in its own CSS file, media queries included (lazy CSS loads after `index.css` and wins).
- `prefers-reduced-motion` and lite mode always win. No audio before a user gesture (`click`/`touchend`/`pointerup`/`keydown`, never `touchstart`).
- Any M$ payout goes through `validateStakedGamePayout` in `src/utils/tokenEconomy.js`. M$ is free play-money: never bought, never cashed out, never moved between players.
- Everything original: no real people, brands, logos, car makes, copyrighted characters or existing game names/art. Any AI image is labelled "AI-generated".
- Keep the report button and moderation paths as easy to reach as they are now.
- Playwright screenshots use `blockStorage(page)` from `tests/storageStub.js`. Never pull live Supabase Storage.

---

**WAVE 1: Christmas + New Year cards (`gemini/card-stickers`). Most urgent.**
Goal: on `/cards/christmas`, a user can add stickers and write a proper message (not just To/From). The same page also does **New Year cards**: a theme switch with New Year meme pictures, wishes and stickers.
Files: `src/components/XmasCardsPage.jsx`, `src/components/XmasCardsPage.css`, `src/data/xmasCards.js`, new `src/components/cards/*` (sticker layer, sticker art as inline SVG), `tests/unit/xmasCards.unit.mjs`, `docs/ui/card-stickers/`.
- Cards live in the URL (`encodeCard`, around line 138). Keep old links working. Picture lists are **append-only**: never reorder or remove entries, because links store indexes. Encode stickers compactly (id, x, y, scale, rotation; max ~8). Cap the message at 200 characters.
- `api/card-og.js` runs `checkTexts` on card text. List the new message field in `integration.md` so Claude adds it to that filter (you don't edit `api/`). Run the same client-side text filter the page already uses on the message.
- Stickers: draw 20–30 original stickers as inline SVG in neon style (snowflakes, crackers, fireworks, a "2027" sign, a party hat on a pixel cat, a disco ball, "NEW YEAR NEW ME (no)"…). No emoji fonts as art, no brands.
- New Year theme: card wishes and meme captions for "Happy New Year 2027", plus "Goodbye 2026" jokes. For pictures, reuse existing original seed images or make CSS/SVG art (fireworks over a neon skyline). Don't generate new AI images in this wave.
- Done when: unit tests cover the new encode/decode (old links still decode, sticker/message round-trip, 200-char cap). Screenshots at 390×844 and 1280×800, Christmas and New Year, with stickers.

**WAVE 2: Reels images too small (`gemini/reels-size`).**
Goal: in vertical reels the meme image should fill the screen. Right now the action buttons squeeze it.
Files: `src/components/VerticalReelsView.jsx`, new `src/components/VerticalReelsView.css` (imported by the component), `docs/ui/reels-size/`.
- The reels styles live in `src/index.css`, which you must not edit. Override them in the new CSS file. The action bar (`.tm-reels-action-bar`, around JSX line 473) and the meta overlay (~397) float **over** the image (absolute, translucent, safe-area aware). The image uses the full height with `object-fit: contain`. List the old `index.css` rules Claude should delete in `integration.md`.
- The report button stays visible and tappable (44px minimum).
- Done when: before/after screenshots at 390×844 and 1280×800 with a tall meme and a wide meme.

**WAVE 3: Music (`gemini/music-variety`).**
Goal: (a) make the sound/play control impossible to miss, (b) make Italo disco the default station, (c) make the music less repetitive, especially the Christmas stations, which should sound properly Christmassy.
Files: `src/utils/musicEngine.js`, `src/utils/radioBus.js`, `src/components/MemesRadio.jsx/.css`, `src/components/MusicEqualizer.jsx/.css`, `tests/unit/` (new music test), `docs/ui/music-variety/`. Don't touch `src/utils/jukebox.js`.
- Default: `'synthwave'` → `'italodisco'` at `radioBus.js` ~114 and ~128 (both fallbacks). Stored preferences still win.
- Play control: a big, pulsing neon ▶ "SOUND ON" pill the first time (stop pulsing after first use; static under reduced motion). Clear on/off state, `aria-pressed`, label readable at 390px.
- Variety: give each station more patterns. Vary per bar with a seeded RNG (fills every 4/8 bars, an A/B/A/C song form, chord-progression changes, occasional breakdowns), so no riff loops more than ~4 times in a row. Christmas stations (`jinglesynth`, `sleighwave`): sleigh bells, celesta/glockenspiel lead, warm pads, swung 6/8 or waltz feel on one of them. **All melodies must be original.** Don't quote any carol or existing song, even public-domain ones, unless you name it in the report.
- Done when: a unit test shows that 64 generated bars of each station contain no identical 4-bar block repeated more than 4 times. The report lists the new patterns per station.

**WAVE 4: Turbo-charged games, three branches in this order: `gemini/memecrush-turbo`, `gemini/vectorvoid-turbo`, `gemini/sunset-sprint`.**
Goal: make each game more exciting and better to play.
- **MemeCrush** (`MemeCrushGame.jsx/.css`, logic in its own util if needed): cascades and combo multipliers, special tiles (line blaster, colour bomb, meme-bomb), a "TURBO" meter that fills from combos and gives 10s of double-speed scoring, and snappier swap and fall animations.
- **Vector Void (asteroids)** (`VectorVoidGame.jsx/.css`, `src/utils/vectorVoidEngine.js`): power-ups (spread shot, shield, hyperdrive), boss rocks that split into meme fragments, a combo multiplier, thrust trails and better particles, and tighter controls on touch (twin-stick or tap-to-aim). Scale all speed by `dt`. **Don't remove the `dt` clamp** (~engine line 147).
- **Sunset Sprint (outrun-style racer)** (`SunsetSprintGame.jsx/.css`): better feel. Smoother steering with easing, a real sense of speed (road stripes, roadside objects, FOV), drift and boost, traffic that's fair, checkpoints with time extension, and responsive touch controls at 390px.
- Each game: existing leaderboards, payouts and save keys keep working. Unit-test any new pure logic. Screenshots at both sizes. Note the 60fps target and what you did for low-end phones (lite mode).

**WAVE 5: Table games and party games, one branch each.** Build each as a standalone component plus a pure engine with unit tests. Don't wire it into the lobby or router: put the props and route idea in `integration.md`. For screenshots, a throwaway local harness is fine, but don't commit it.
1. **Texas Hold'em up to 8 players** (`gemini/holdem-8p`): `src/utils/multiplayer/mpPokerEngine.js` (`maxPlayers` 4 → 8, line ~9), `src/components/multiplayer/MpPokerTable.jsx`, `Multiplayer.css` (poker parts only). An oval table that fits 8 seats at 390×844 (compact seats, current-player highlight). Throttle the full-state broadcast (it doubles in size). Unit-test side pots, button and blind rotation, and heads-up → 8-handed.
2. **Craps, 2–4 players** (`gemini/craps-mp`): `src/utils/multiplayer/mpCrapsEngine.js`, `src/components/multiplayer/MpCrapsTable.jsx`, `tests/unit/crapsEngine.unit.mjs`. Players take turns as shooter. Pass/don't pass, come, odds, field. Animated neon dice. Play-money M$ only, every payout through `validateStakedGamePayout`, and no player-to-player transfer.
3. **Bridge, 2–4 players** (`gemini/bridge-mp`): `src/utils/multiplayer/mpBridgeEngine.js`, `src/components/multiplayer/MpBridgeTable.jsx`, tests. Rubber bridge with bidding, a dummy, and simple bots that fill empty seats (2p = each human plus a bot partner; 3p = one bot). Include a short "how to bid" helper, because many players won't know bridge. No money.
4. **Forehead guess** (`gemini/forehead-guess`): `src/components/ForeheadGuessGame.jsx/.css`, `src/data/foreheadDecks.js`, tests. Phone on forehead, friends shout clues; tilt down = correct, tilt up = pass. 60-second rounds. Decks: memes, 80s, movies-by-description (no real people's names), animals, "things students say". iOS needs `DeviceOrientationEvent.requestPermission()` on a tap, plus a tap-button fallback. **Don't use the name "Heads Up" or anything like it.** Propose 3 original names.
5. **Concepts only, no code** (`docs/ui/concepts-winter/`): one-page concepts for (a) **Time Capsule 2026** (take a photo, add a meme caption, "seal" it as a downloadable card; client-only, no upload), (b) a **car top-trumps card game** with fictional cars, a 100-point stat budget per card, a card creator and a set of cars (propose names; avoid "Trumps"), (c) a **party-games pack** for students that works without alcohol (and say what an 18+ version would need), (d) an **AI-personalised Christmas card** that asks 3–4 fun questions and builds a meme (where it would call our existing `ai-caption` function). Be as inventive as you like here.

**Wave 6: Air-walk meme (`gemini/air-walk`).** Make one original looping animation: a pixel/neon character "air-walking" (walking up invisible steps into the sky) with a funny caption (write 5 options and pick one). Make it in code (canvas or SVG frames, no AI images, no real people). Ship it as an **animated WebP under 1 MB** in `public/seed/airwalk-*.webp` if you can make one with tools already installed (e.g. Playwright frames + `sharp` if it's already in `node_modules`). Otherwise ship it as a small self-contained SVG/CSS animation component `src/components/AirWalkMeme.jsx`. Note in `integration.md` whether the meme maker's canvas export would flatten it to one frame.

**Done when (every wave):**
- [ ] `npm run lint` and `npm run build` pass, and `npm run test:unit` (plus `npm run test:security` if you changed anything that handles text input)
- [ ] `docs/ui/<slug>/concepts.md` written. Screenshots at 390×844 and 1280×800 in `docs/ui/<slug>/` (if visual)
- [ ] Only the files listed for that wave changed (say why if not)
- [ ] Committed on its `gemini/<slug>` branch. **Do not merge, and do not push to main.**

**Finish each wave with the HANDOFF REPORT format from `AGENTS.md`**, with the handoff id `H-20261215-01 / wave N`.

### Copy to here
---

### Copy from here (block 2: Gemini app, Neon research, medium)

Research for thememes.net, a free 80s-neon meme and arcade website. Return notes, not code. **What are UK/US/Irish students (16–24) playing right now (late 2026)?** Cover phone party games, browser games, card/table games at parties, TikTok game trends, "pass the phone" games and daily puzzle games. For each: name, one line on how it plays, why it's popular, whether a browser version would work, and any trademark/name to avoid. Also list 10 original party-game ideas we could build that need no alcohol. Cite sources with dates. Under 800 words.

### Copy to here
---

## Report
Received 2026-12-15 (all waves combined in one paste). Base: main ad4903f. Gemini says: main untouched, no forbidden files edited, **nothing pushed**.

| Wave | Branch | Commit | What |
|---|---|---|---|
| 1 | `gemini/card-stickers` | 744b6c6 | Xmas + New Year 2027 cards, 26 neon SVG stickers, 200-char message, v2 URL (v1 links still work), pictures 38..51 appended |
| 2 | `gemini/reels-size` | b43255b | Full-height reels media, translucent floating action/meta overlays, 44px report button, optional Clean HUD toggle |
| 3 | `gemini/music-variety` | 3b1e6db | Italo Disco default, pulsing SOUND ON pill, 64-bar A/B/A'/C form on all 15 stations, reworked jinglesynth + sleighwave (6/8) |
| 4a | `gemini/memecrush-turbo` | e333733 | Cascades, combos, special tiles, 10s TURBO; new `src/utils/memeCrushTurbo.js` |
| 4b | `gemini/vectorvoid-turbo` | c4a6e76 | Power-ups, Boss Cores every 3rd wave, combo chain, Twin-Stick / Tap-to-Aim switch; dt clamp kept |
| 4c | `gemini/sunset-sprint` | 0eeba70 | Eased steering, drift/boost, near-miss, dynamic FOV, 4-button touch bar; touched `sunsetSprintEngine.js` (outside claim) |
| 5.1 | `gemini/holdem-8p` | 4ac3ca1 | maxPlayers 8, `createPokerBroadcastThrottle` (120 ms), 8-seat oval, side pots |
| 5.2 | `gemini/craps-mp` | 248c9ad | 2–4p craps engine + table, payouts via `validateStakedGamePayout`, no P2P transfer |
| 5.3 | `gemini/bridge-mp` | d4aba8c | 2–4p rubber bridge, bots fill seats, "How to Bid" helper, no M$ |
| 5.4 | `gemini/forehead-guess` | 85592cf | "Forehead Flash", 5 original 32-card decks, tilt + tap fallback |
| 5.5 | `gemini/concepts-winter` | b12bff7 | Docs only: Chrome Vault 2026, car stat-duel, Dorm Arcade Mixtape (alcohol-free), AI Xmas card |
| 6 | `gemini/air-walk` | d5f092c | Animated WebP not possible with local tools; shipped SVG/CSS `AirWalkMeme.jsx` fallback. Caption: "LEAVING 2026 LIKE I HAD TRACTION THE WHOLE TIME" |

Checks reported on every branch: lint pass, build pass, unit pass (474–479 node:test + 229–234 Vitest). Screenshots at 390 and 1280 in each `docs/ui/<slug>/`.

Claude-side follow-ups Gemini flagged (each branch's `docs/ui/<slug>/integration.md`):
- `api/card-og.js`: add `message` to server-side `checkTexts`.
- `src/index.css`: remove legacy reels rules (2642–2766, 2798–2807, 2840–2901, 4627, 4859–4911).
- `src/data/cosmetics.js`: `station-italodisco` still costs 30 M$; make it free now that it is the default.
- Poker: wire throttle in `useGameRoom.js` / `mpGames.js`.
- Craps, bridge, forehead: lobby, router, SEO routes, sitemap, `vercel.json` rewrites.
- MemeForge flattens animated WebP to one frame.

Questions for Max: none on any wave.

## Review
- tech-lead: wave 1 approved (card-og theme/label change applied). Wave 3 changes needed → fixed (6/8 fill bar, keep italodisco cosmeticId, determinism test).
- design-director: wave 1 fix-first → fixed (cyan hero over HoF amber, one glow, 44px rotate). Wave 3 SOUND ON pill → fixed (cyan, one ring, 44px, "▶ SOUND" on phones).
- audio-director (wave 3): fix-first → fixed (A/A' hooks return, crash timing, pads trimmed, 6/8 bass) → approved.
- legal-compliance (waves 1, 5, 6): wave 1 cleared with conditions → met (server filter covers message, takedown list, 44px report, reused images already logged, privacy note).
- qa-reviewer: wave 1 (+ Italo free, air-walk GIF) SHIP 2026-12-15. Wave 3 music SHIP 2026-12-15 (390 pill to check online). Wave 2 reels (Claude rework) SHIP 2026-12-15. Wave 4 games SHIP 2026-12-15.

## Concepts review (`gemini/concepts-winter`, Max, 16 Dec): checked against D-021
All four keep to D-021. Docs only, nothing to ship. Fix these in the build brief:
- **Time Capsule "Chrome Vault":** client-only ✓. Drop the "Still Waiting On GTA..." tag (real game brand). The PNG keeps the thememes.net stamp, so the copy must never say "no watermark". Relay-click sound needs audio-director. legal-compliance checks the "never leaves your browser" banner against the code.
- **Neon Dyno Duel (was MemeMotorZ):** made-up cars ✓, all 8 starter cards add up to 100 ✓. Car types must match the 6 silhouettes ("Cyber Sedan" and "Cube Van" aren't in that list). Never use "Top Trumps" anywhere (trademark). Pass-and-play or vs-CPU first; a room version comes later.
- **Dorm Arcade Mixtape:** alcohol-free ✓. Use phone vibration or an on-screen cue, never camera-flash strobes (photosensitivity, reduced motion). Name the auction "Budget Auction" consistently. The "optional 18+ deck" section is **not approved**: D-021 chose an alcohol-free pack only, so it needs Cormac before anyone builds it.
- **Santa's Neon Terminal (AI card):** reuses `ai-caption` ✓, with the AI-generated pill ✓. Add **signed-in only** (D-021). Never send the recipient's name to the AI: keep it on the device and add it after the caption comes back. Server rate limits still apply.
Suggested build order: AI card (before Christmas, smallest), then Time Capsule (ready for 27 Dec–5 Jan), then Dyno Duel, then party pack.
