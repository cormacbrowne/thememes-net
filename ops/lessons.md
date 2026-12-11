# Lessons

One entry after every task. Keep it short. `/retro` turns these into playbook and routing changes.

Format:
```
## <date>: <task id> <task>
- Worked: …
- Didn't: …
- Routing note: <was the lane/model right?>
- Suggest: <a playbook change, if any>
```

## 2026-11-21: T-000 Agent team set up
- Worked: grounding every agent file in the real repo (paths, scripts, rules from `instructions.md`).
- Didn't: the brief assumed Next.js; the code is Vite + React (D-001).
- Routing note: set-up and playbook writing belong on Claude.
- Suggest: none yet.

## 2026-11-21: T-003 B002 template image prompts
- Worked: tracing image use first showed 20 templates power both battles and house memes, so one batch upgrades both. Design review removed text traps and compositions too close to source memes.
- Didn't: the prompts were written before legal finished, so "no watermarks" had to be removed afterwards from B002, B001 and the style guide.
- Routing note: Claude for prompts and checks, Route A for generation. Run legal before prompt writing when a batch depends on tool terms.
- Suggest: image-studio checks `ops/decisions.md` conditions before writing any new batch.

## 2026-11-21: T-003 B002 generation in the built-in browser
- Worked: Claude drove Gemini while Cormac clicked Save. Early design review caught problems before most of the batch was spent. Follow-up edits in the same chat fixed small defects cheaply.
- Didn't: the approved prompts produced an all-neon, samey set and Cormac had to call it out. Naming "bars" or "letterboxing" made Gemini draw them. A blind coordinate click opened Gemini's editor. Max ran the first images without bringing the specialists in.
- Routing note: before generating, get design-director's palette mix and meme-content-lead's gags and trend view. Find the download button by name on every image.
- Suggest: describe full-bleed positively ("background runs to the very top edge"), and test 3 varied prompts before committing to a batch.

## 2026-11-21: T-003 battle launch preparation
- Worked: new filenames protect live battles and old memes from a mid-contest picture swap. Legal, design and QA each caught real misses: unlabelled views, leftover meme names and "original" claims.
- Didn't: fixes went in piecemeal because the first search for flagged wording was too narrow. A file attached in Gemini was the wrong image, caught only by looking at the thumbnail.
- Routing note: run legal's wording sweep across the whole repo before the first review round.
- Suggest: check the thumbnail before every Gemini verification, and list every view of an image before adding a label.

## 2026-11-23: T-007 share link went to the wrong site
- Worked: before changing anything, loaded the live battle URL on a phone-size browser. That proved the preview card worked, so the bug was the message text: iMessage auto-links "MEMES.net".
- Didn't: our brand name "THE MEMES.net" contains another site's domain, and nobody had checked share text for auto-linking.
- Routing note: a small fix like this belongs on Claude; the slots engine bug went to Gemini with a brief.
- Suggest: growth-marketer and qa-reviewer add "read share text as a phone would (what gets auto-linked?)" to the share-preview checklist.

## 2026-11-23: T-010 feed image swap
- Worked: checking the live feed before building showed the graphic images came from the house memes on the 20 old templates, not from the 64 sample memes (those are switched off in the feed). Replacing the 20 template files fixed the feed, Forge and future house memes at once, with no database or Edge Function change. Running legal, design and QA in parallel against the exact deploy branch kept it to an afternoon.
- Didn't: the first build targeted the sample memes because the brief (CLAUDE.md §8) described them as "the feed". Legal's first pass came back before its scope was widened, so it had to run twice.
- Routing note: Claude did it end to end. Image compositing in headless Chromium with the site's own fonts made 64 images in under a minute.
- Suggest: before any "replace what users see" task, screenshot the live page and list the image URLs first. Keep QA screenshots as small JPEGs; PNGs added 7 MB to the repo.

## 2026-11-25 — Caption battle card: image size + iPhone overflow (fix to W2-1)
- **What broke:** the Gemini W2-1 QA "overflow fix" shrank the hero image to a fixed 164–204px letterboxed box, and missed the real overflow cause. Content still ran off the right edge on iPhone.
- **Root cause:** a CSS grid with no `grid-template-columns` gets an `auto` track. That track grows to fit nowrap text (the standings rows), so `min-width: 0` on the parent alone doesn't stop it. Fix: `grid-template-columns: minmax(0, 1fr)` on every nested grid that holds truncated text.
- **Check that worked:** a Playwright script that lists every child whose right edge is past the card's right edge, run against mocked battle data in each state (still voting / all voted with standings). Check both states, not just the empty one.
- **Routing note:** for mobile layout fixes, a Claude Code fix with a before/after overflow measurement beat the Gemini screenshot pass.

## 2026-11-26: T-012 Google "why pages aren't indexed"
- Worked: checking the live sitemap URL by URL (status code, canonical, robots) found the one real bug in about a minute: 4 creator pages were listed as `/u/MemeLedge` but canonicalised to `/u/memeledge`. The other three reasons in the report (redirects, discovered/crawled not indexed) were normal for old URLs and thin pages, not bugs.
- Didn't: the server, the app and the sitemap each built creator URLs their own way. The app copied the address bar's casing, so after rendering it disagreed with the server.
- Routing note: Claude, inline. A curl loop over the sitemap beats reading the code first.
- Suggest: growth-marketer adds a "sitemap loc == canonical for every URL" check to the SEO checklist (could become a smoke test).

## 2026-11-26: T-013 Supabase over the free allowance
- Worked: the "over the free amount" email was about egress, not storage. The logs showed one 8.4 MB video sending 451 MB a day. Checking usage by type before deleting anything avoided a cleanup that would have saved nothing.
- Didn't: `preload="metadata"` isn't a size guard. Chrome downloads a short clip in full, so every home-page visit pulled the whole file, and the meme page pulled it twice.
- Routing note: Claude, inline. With no service key in the container, a temporary Edge Function with the file list hard-coded and a hashed one-off token did the uploads and deletes. It was stubbed out straight after.
- Suggest: tech-lead adds a weekly egress check (top storage paths by bytes) to /capacity.

## 2026-11-26: T-015 Supabase egress, part 2 (our own tests)
- Worked: grouping Storage egress in the edge logs by user agent and referer showed about 370 of 600 MB in one day came from headless Chrome on `127.0.0.1:4173`, `localhost:4789/4790` and Vercel previews, not from visitors.
- Didn't: smoke tests faked every REST, auth and function call but not `/storage/`, so every agent test and screenshot run downloaded real user media from production.
- Routing note: Claude, inline. One auto fixture (`tests/storageStub.js`) covers every spec. One-off screenshot scripts must call `blockStorage(page)` themselves, so this is in `instructions.md` and the handoff template for Gemini too.
- Didn't (2): I first reported "54 passed" because `| tail` hid both the "66 failed" line and the exit code. Read Playwright's summary block in full and keep the real exit code (no pipe) before quoting a result.

## 2026-11-27: T-016 step 1+2 (tests off live Supabase, takedown copy)
- Worked: making `get_hot_feed` "missing" in the fixture reused the app's own fallback to `memes_feed_view`, which the specs already faked. One fixture line fixed the data step for 8 test groups without touching any spec.
- Worked: faking anonymous sign-up also neuters any write a test forgets to fake, because it carries a fake token the live server rejects (328 refused calls, 0 writes in a full run). Tech-lead checked every Edge Function and RPC and found no anon-key write a test can reach.
- Didn't: faking the RPC took the production Hot-tab path out of smoke. QA caught it, and a vitest now covers it (`hotFeedRpc_t016.test.js`).
- Didn't: the planned "/contact" fallback for takedowns would have been circular, because /contact says the form is the only route. Read the target page before pointing users at it.
- Didn't: a `sed … && grep -c … && cat >> lessons` chain stopped at grep's exit 1 and silently skipped the lesson. Don't put unrelated writes after a grep in an && chain.
- Routing note: Claude, inline, with legal, QA and tech-lead in parallel. Legal turned a copy tweak into a real decision for Cormac (no public contact route).

## 2026-11-27: T-016 step 3 (stale smoke tests)
- Worked: Playwright's `error-context.md` page snapshots from one full run told me the current button names without opening a browser. Fix, rerun, and read the next layer. Long tests fail one stale step at a time, so expect 3–4 rounds.
- Worked: fixing tests against the real UI found 4 real bugs that a "make it green" pass would have hidden (3 doubled or leftover casino names, 1 SEO title swap). When a test says text is wrong, check the app before the test.
- Didn't: the preview server serves `dist/`, so after any `src/` change, rebuild before rerunning smoke, or the run tests stale code. I lost one 15-minute run to this.
- Didn't: sed with `$` and backslashes in JS regexes broke several edits silently. Use a literal find/replace script (or Edit) for test code.
- Routing note: Claude, inline, about 3 hours. Not a good Gemini job after all: most fixes needed reading app code to decide "stale test vs real bug".

## 2026-11-27: T-017 / T-018 casino names and the Twin Peaks slot
- Didn't (20 Nov rename): "Buffalo" became "Stampede", which is itself an Aristocrat Buffalo sub-brand, and a find/replace produced "Stampede Stampede" and "NEON NEON". Run any new product or feature name past legal (a quick search for "<name> slot" / "<name> casino") and grep the result for doubled words before shipping.
- Worked: legal rated risk by name + signature mechanic together (Lightning + random multiplier numbers; bison + 1,024 ways + Stampede), not by the word alone. That kept the renames small and left the game maths untouched.
- Didn't: my first case-sensitive grep missed "GOLD UP" and the catchphrase "HELLOOOOO-O-O!" shared by every slot. Grep case-insensitively, and grep the built `dist/` bundle too: it catches strings in shared helpers.
- Routing note: Claude, inline, with legal + QA in parallel; QA screenshots caught what grep missed. A theme swap with redrawn symbol art also needs design-director.

## 2026-11-28: T-019 recheck and T-020 80s strip interim fix
- Worked: a post-merge design recheck found the real issue was the flyby path (choppers hidden behind the win card), not the art. Legal reading the pixel sprites, not just the text, caught a Mr. T likeness that survived the rename.
- Didn't: a rebuild of dist/ during QA's smoke run caused one false failure. QA also spotted that the replacement "wrench" read as a "T".
- Routing note: renames of real people need legal to check the art and the text together, plus a QA look at small sizes.
- Suggest: don't rebuild dist/ while a smoke run is going; finish edits, rebuild once, then start QA.

## 2026-11-28: T-021 80s strip option C (21 original characters)
- Worked: writing the whole cast in one script (data + sprites, ids kept) made a 21-card swap one reviewable diff. Legal's web check caught near-misses a keyword scan never would (Fix-It Felix, Rollerena, Tiffany's mall tours).
- Didn't: a one-line `node -e` regex failed silently on shell quoting, and the 🪙 emoji tripped the currency guard. A smoke Roulette width check flaked once under load.
- Routing note: Claude end to end; legal + design in parallel, then QA once.
- Suggest: put multi-step edits in a script file, not `node -e`; when inventing names, have legal search them before design polishes the art.

## 2026-11-28: T-022 film jokes cleared (Arcade AI + CRT TV)
- Worked: QA looked at the live page around the change, not just the diff, and caught "Trinitron" in a neighbouring hub bar.
- Didn't: a third of the work went into the Arcade AI, which QA found is not mounted anywhere since 19 Nov. A single-quote apostrophe in a JS string broke the build once.
- Routing note: before rewriting a component's copy, check it is actually rendered (grep the imports).
- Suggest: brand sweeps should grep the whole `src/` for the brand, not only the files in the brief.

## 2026-11-28: T-023 HAL / KITT persona rename
- Worked: running legal before QA paid off, because legal's second list (word-for-word quotes, Trans Am, lyric chants) would have made the first QA run stale. Stopping the stale QA run saved a full cycle.
- Didn't: a global find-and-replace caught names but not paraphrased signature lines ("Good afternoon… I am a … computer", "heuristic"), and not signature visuals (red eye, sweeping scanner).
- Routing note: renames of famous characters need three passes: names, lines, and looks.
- Suggest: when renaming a character, grep for its best-known quotes and props, not just its name; after any late text edit, rerun the full smoke suite before pushing.

## 2026-11-28: T-024 80s Garage made original
- Worked: asking legal to judge the car art, not just the names, found a trade mark word (CARRERA) and two film props drawn into SVGs that a text grep can't see. Splitting art (design) and text (me) across different files let both run in parallel safely.
- Didn't: the smoke suite kept old car names in two other tests; a shell `node -e` edit failed on quoting again.
- Routing note: renames must grep tests/ for every old display name, not just the obvious test.
- Suggest: add a unit test that the garage, win labels and radio names contain no entries from a banned-brand list.

## 2026-11-28: T-025 Search CTR push and stale Google icon
- Worked: checking the live site first showed the logo was already right; the problem was Google's cache, so the fix was new icon URLs, not new art. Running legal before QA folded four wording conditions into one QA pass.
- Didn't: "392/0 unit tests" was only the node half of `npm run test:unit`; the vitest half failed on the `?v=3` JSON-LD logo URL, which `vite.config.js` matches exactly to inject `sameAs`. Also, missing packages in a fresh container made 4 node tests fail until `npm ci`.
- Routing note: growth-marketer and legal have no shell; Max (or tech-lead) must run lint/tests for their edits.
- Suggest: always read the final exit code of `npm run test:unit`, not the first summary; never touch the Organization JSON-LD logo line without updating `ORG_LOGO_LINE`.

## 2026-11-28: T-026 legal renames and T-027 marketing push
- Worked: running legal before QA again caught real problems early (Oracle Ball casino wording, 4 template pictures copying famous photos). Pushing reviewed commits by hash (`git push origin <sha>:main`) kept WIP and stray local commits (Gemini W2 on local main) out of production.
- Didn't: an apostrophe in a single-quoted JS string broke the build again (third time). Editing the shared working tree while QA was testing invalidated part of QA's run. Template descriptions were never length-checked until QA's final pass.
- Routing note: growth-marketer and legal have no shell; Max runs their checks. Marketing pushes need a legal look at the images being promoted, not just the copy.
- Suggest: a lint rule or unit test that catches `'...'s...'` in data files; don't edit files while QA runs, or tell QA the new commit straight away; add length assertions whenever a title/description builder changes.

## T-028 / T-029 (28 Nov 2026)
- Worked: two legal agents in parallel, then one decision question to Cormac, then the hide applied directly by Max (no extra agent), then one QA pass. That was the cheapest route.
- Didn't: the alias swap pushed the old name into `aka`. When renaming a template for legal reasons, never keep the old name in public aliases.
- Routing: mechanical data or config holds belong with Max directly; agents are for judgement (legal, QA).

## 2026-11-28 · T-030 online safety (D-010)
- Worked: legal and tech in parallel with separate file claims; legal's conditions were passed straight to tech-lead while it was still building, so one build met them.
- Didn't: QA found a casino entry point (the Rewards slot machine) that was missed. Next time, grep the components for game names, not only the router. The migration also wasn't re-runnable; ask for `drop … if exists` in every brief.
- Routing: design and QA can run together when both are read-only. Small fixes after QA go direct, then a delta re-check (cheap).

## 2026-11-28: T-031 contact email, NCA and Cloudflare mail
- Worked: reading the regulations themselves (SI 2026/268) settled "must we register now?" in one fetch; an earlier summary had overstated the duty.
- Didn't: QA, not me, caught that the NCA reference and a private email were about to go into a public repo. The repo is PUBLIC: never record reference numbers, personal emails or keys in docs/ or ops/.
- Routing note: Claude inline; legal and QA in parallel-then-serial worked well for a copy change.

## 2026-11-29 T-032 bingo voice + speed
- Worked: the "child voice" was Windows' Microsoft Ana, a child voice, which the female persona actively preferred, and the pitch was set to 1.14 on top. Filtering voices in `getEnglishVoices` fixes every picker at once.
- Didn't: keep female TTS pitch at or below 1.0; anything above it reads as a child.
- Routing note: Claude inline, QA + audio in parallel worked well; big game rebuild (T-033) went to Antigravity.

## 2026-11-29 TikTok launch pack
- Worked: Playwright with installed Chrome (channel chrome) at a 1080x1920 viewport plus CSS zoom 1080/390 gives crisp phone-layout 9:16 video; popover top layer keeps captions above full-screen pranks. Script: scripts/record-tiktok-clips.mjs.
- Didn't: TikTok bans automated access, so legal ruled out posting from the owner's browser; ask legal about platform terms before offering automated posting. Playwright's ffmpeg has no H.264, so the output is WebM only.
- Routing note: Claude inline, design + legal in parallel caught two user handles visible on screen; check frames for @handles before review.
- Sound (29 Nov): Playwright video drops its first seconds, so wall-clock sync fails. What works: tap Web Audio into a MediaRecorder, flash a magenta marker frame at a known time, then merge in Chrome by finding the marker (requestVideoFrameCallback) and playing the decoded audio from an AudioBuffer. Playwright WebM cannot be seeked.

## 2026-11-29 · T-033 Sunset Sprint racer (Gemini → main)
- Worked: Gemini's report was accurate; checks were green first time; QA + design ran in parallel (2 agents).
- Didn't: Gemini's 390×844 screenshots showed the canvas but not the touch pad. It was clipped below the fold and its smoke tests didn't catch it. Design-director spotted the missing pad; Max confirmed it with a live bounding-box check.
- Routing note: add "touch controls visible within 390×844 (assert bounding box ≤ viewport)" to game handoffs and the smoke test template.

## 2026-11-29: B004 12 Days of Christmas prompts
- Worked: running design-director (looks) and meme-content-lead (gags) in parallel, then merging, again gave strong prompts quickly. Where they disagreed on subject, the gag decided (template reuse needs a strong reaction).
- Worked: legal pre-checked the prompts before generation and caught character lookalikes (Angry Birds, Woody Woodpecker, Ninja Turtles, Droopy). That's cheaper than rejecting images later. Do this for every themed batch.
- Routing: legal and design editing the same prompt file in parallel was fine because the brief split ownership (design: look wording; legal: subject and exclusions).
- 29 Nov (B004 generation): Route B in Gemini went fast, about 25 s per image. Gemini reliably miscounts groups of 7 or more and won't draw underwater cutaways. For "N of something" briefs, plan subjects of 6 or fewer, or compositions that make the count easy (rows of 3-4), and budget 2-3 tries.
- 29 Nov (B004 comedy pass): Gemini renders subtle faces poorly. Big body language and props (wings over head, milk moustaches, explosions of froth) made the jokes land. Brief gags that way from the start.

- **B004 curation (29 Nov):** count at full size, never from thumbnails. P12 passed a thumbnail check with 10 of 12 birds, and design caught it on the finished file. Match downloads to days by looking at the image, not by modified time; I mislabelled three files at first. A 4:3 Gemini image centre-cropped to the 9:8 hero box cuts off edge subjects in counted rows, so use full width plus a blurred top/bottom band. Gemini sometimes letterboxes (P03), so check for black bars. No Python or sharp on this machine: Playwright + Chrome canvas `toDataURL('image/webp')` converts fine (script pattern in the B004 notes).

## 29 Nov 2026: B005 advent prompts + Sleighwave FM (T-035)
- Worked: checking `battles` for gaps by SQL before writing prompts found 13 empty days (30 Nov-12 Dec). Max wrote the prompts directly and design-director patched them (crop and lookalike fixes) in one pass, which was cheaper than routing them through image-studio.
- Worked: running audio-director in its own worktree while design reviewed the prompts in parallel. The station plus its date helper and test landed in one pass, with QA SHIP first time.
- Routing note: next time, check the schedule for gaps when a seasonal batch is planned, not after it, so the first day isn't due the next morning.
- Follow-up (minor): radioBus setters still accept sleighwave out of season (radioBus.js:71,333,439).

## 29 Nov 2026: B005 via Route B (Max drove Gemini)
- Worked: driving Gemini in the browser pane. Focus the box with JS (`[aria-label="Enter a prompt for Gemini"]`), type, click send with JS (`button[aria-label="Send message"]`). Element refs change on every page load and Return sometimes doesn't send. To review, shrink the last image (maxHeight 380px) and zoom on it. 13 images took about 45 minutes, 6 of them needing a second try.
- Worked: pre-download review on a screenshot contact sheet, with design-director and meme-content-lead in parallel. Comedy review caught P08 (octopus "winning"), which design had passed.
- Gemini refusals ("third-party content"): "3D animated film look" and a claymation gingerbread man. Use "soft/glossy 3D digital render" and "macro food photo of a homemade biscuit" instead.
- Didn't work: queuing 13 "Download full-sized image" clicks for Cormac to save. 3 Save dialogs were lost. Download one at a time, then confirm each file by looking at it (not by timestamp) before the next.
- Gouache and linocut outputs come with cream paper borders even when told "edge to edge". Measure the edge rows after the trim (row-average colour check) before QA.

## 2026-11-29 — T-036 GSC review quick fixes
- Worked: verified each Antigravity review claim against the code before acting; all quoted lines were accurate. Small SEO/copy fixes done directly, no specialist briefs needed.
- Didn't: no Python on this machine, so edit scripts go in Node (watch CRLF in src/App.jsx; use the Edit tool there).
- Routing: layout bug wave (T-037) goes to design-director then tech-lead; SEO wave 2 (T-038) after the GSC re-check on 5 Dec.

## 2026-11-29 T-037 layout wave + /gif-meme-maker (D-012)
- Worked: measuring `scrollWidth` against `clientWidth` and element rects in the browser found the real causes quickly. One was an old `max-width:1340px` hide that a later rule overrode.
- Didn't: the prerender word-count rule (150–300) failed the build on new intro copy. Count words before building a new SEO route.
- Design checklist bans new `!important` and raw rgba. Use specificity and tokens from the start.
- Open: Reels top bar sits half under the sticky header at 1280 (QA note, not yet checked against main).

## 2026-11-29: T-039 R2 storage move (Gemini → Claude step 2)
- Worked: Gemini built the plumbing behind a default-off switch; Claude kept the security parts. tech-lead's review found real problems: a year-long cache vs takedowns, share cards going public, a boot crash on bad config. Legal turned the cache point into a hard rule (the purge token is required).
- Didn't: there was no Gemini worktree, so Max had to create one. Gemini then committed on its own Antigravity branch because ours was checked out. Next time, give Gemini the branch name only and let it make its own worktree, or don't pre-create one.
- Routing: on storage moves, ask legal early about takedown and cache timing, before the build, not after.
- Windows: the repo files are CRLF, so scripted edits must normalise line endings, and heredocs eat regex backslashes. Use Edit for regex lines.

## 2026-11-30 — T-039 R2 cutover
- Worked: inert-switch rollout (code merged dark, flip one secret, rollback = one command); copy script idempotent.
- Didn't: Cloudflare's zone Browser Cache TTL silently overrode our Cache-Control (14400) — check zone cache settings before any CDN cutover. A .txt purge test proves nothing (not edge-cached); test purges with a cached file type and confirm a HIT first.
- Routing: all Claude Code; Cormac only for dashboard secrets.

## 2026-12-02: Accidental battle cancel + confirm step
- Worked: undid an accidental admin cancel straight away in Supabase (status `cancelled` → `scheduled`, one row, checked no other battle that day). Then added a `window.confirm` before Cancel in `AdminBattlesPage.jsx`.
- Learned: in a native confirm, the "Cancel" button is ambiguous when the action is also called Cancel, so say what OK and Cancel do. QA also noted that RPC errors are swallowed and show a misleading note (older than this change).
- Routing: done directly by Max, plus one short QA pass. No dispatcher needed for a one-file fix.

## 2026-12-02 · Grid Riders 2P controls reversed for Player 2
- **What happened:** The P2 touch d-pad is rotated 180° to face the player across the table, but its buttons still sent screen directions, so every P2 control felt reversed. Cormac found it by playing 2P.
- **Fix:** Map the flipped pad's buttons to the screen direction they point at from P2's side (UP↔DOWN, LEFT↔RIGHT). Commit e8cc906. QA and tech-lead signed off.
- **Lesson:** Any control rotated for a face-to-face player must be tested from that player's seat. Add a "play it from the other side" step to 2P QA. Unit-testing the mapping would also help (QA note).
- **Routing:** A small fix done directly by Max, one QA pass plus a short tech-lead check. The repo smoke suite can't launch in cloud sessions (Playwright browser mismatch); a manual check with the global Playwright worked.

## 2026-12-02 · B006 seed-dank prompts
- Worked: image-studio wrote 16 prompts in one pass from `scripts/seed-captions.json`; design-director caught template echoes (money-dive, white goose, laser eyes) and duplicate desk scenes by editing directly.
- Note: README Progress table was stale (only B001/B002); check `assets/image-log.md` + work-board for real status before picking the next target.
- Routing: prompts Claude (image-studio + design, 2 agents in sequence); generation Route A.

## 2026-12-02 · Bigger cards in 21's and Poker
- Worked: before/after screenshots plus a measured "Fold button bottom" check caught that the first poker sizes pushed the action buttons off a 1280×800 screen; scaled back and gave tall screens the larger size.
- Worked: faking a 5-card row and a split hand in the page tested layouts that are hard to deal for real. QA's fake split found a pre-existing phone overflow (fixed with `min-width: 0` on the split grid columns).
- Design note: new CSS font sizes should use `--tm-text-*` tokens or `em`, not raw px.
- Routing: CSS-only size change, done directly; design + QA in parallel (2 agents).

## 2026-12-02 · Bigger cards in multiplayer 21's and Poker
- **Worked:** one CSS block appended to the end of `Multiplayer.css` covered both tables, because only MpCard uses `.tm-mp-card`. Live rooms need Supabase, so the check was a Playwright mock page with the real markup and CSS (scratchpad `mpmock.cjs`), measuring row widths and how many lines the cards wrap to. That was quick and enough for QA.
- **Didn't:** the mock has no real fonts. One check in a live room is still worth doing.
- **Routing:** small CSS-only change done directly, with one QA pass and one design check. Design's optional tweak (bigger own hand on a phone in 21's) was skipped because 3 cards would wrap.

## 2026-12-02 · Meme Invaders: bigger + more exciting
- **Worked:** pure-engine features (combo, power-ups, divers, golden invader, taunts, boss enrage, 1UP, flawless) with an injectable rng made unit tests easy (6 new). A JS ResizeObserver sizing the largest 4:5 box fixed the desktop cut-off (the ship was below the fold) and removed the 480px cap. HiDPI backing store keeps emoji crisp.
- **Didn't:** colour emoji in canvas inherit fillStyle alpha in Chrome, so glow fills faded the sprites (it also hit the old saucer). Set fillStyle to opaque before fillText. The currency guard blocks 🪙 and coin wording in free games ("PRESS START", not "INSERT COIN"). QA caught Enter-as-fire with no keyup, which left the trigger stuck: every key that sets input needs a matching keyup.
- **Routing:** built directly. Design and audio ran in parallel, then QA (one blocker), then a tech sign-off. Smoke tests need a temp Playwright config with executablePath /opt/pw-browsers/chromium in this container.

## 2026-12-02 · Jukebox Mode (boombox / neon jukebox / car deck)
- **Worked:** building on the existing radio (AnalyserNode + radioBus state) meant zero new audio, zero licences, one lazy 10KB chunk. One rAF loop writing CSS vars drove all beat-reactive visuals with no React re-renders, which tech approved first time.
- **Didn't:** the first draft used per-station colours on every pick (red/green/amber) and broke the colour-role rule; the pixel font on a big title; raw z-index/!important. Design caught all of it. Check `design/` colour roles and tokens before styling, not after.
- **Gotcha:** on phones the radio lives in the Extras drawer, so any radio launcher needs a drawer entry too. Desktop popover header was already full; put new launchers in a feature row, not the icon row.
- **Routing:** design + audio in parallel, then tech + QA in parallel kept it to 2 agents at a time; held tech's optional tidy-ups until QA finished.

### 3 Dec 2026: Vercel deployment storage at 75%
- **Worked:** the deployment list showed the cause in one call: agent-branch previews, not repo files (public/ is 17 MB). A config-only fix with tech + QA in parallel.
- **Didn't:** the Vercel MCP can't delete deployments or set retention, so those steps are dashboard work for Cormac. QA compared against a stale local `main` and reported 22 phantom files: run `git fetch origin main` before any `main...HEAD` diff.
- **Routing:** infra config is a small direct edit, then one tech + QA pass.

### 4 Dec 2026: Neon Wreckers '86 (3D car-combat game)
- **Worked:** a hand-rolled flat-shaded 3D renderer on a low-res pixelated canvas gave a true 80s look with no new dependency (52 KB lazy chunk). A headless CPU-vs-CPU sim caught an AI "orbiting" stalemate before any screenshot (fix: brake into tight turns).
- **Didn't:** the first screenshots showed both spawns facing a tower and HUD text too small. Screenshot early. The project's pinned Playwright browser is missing in cloud containers: use a temp config with `executablePath` pointing at /opt/pw-browsers.
- **Routing:** built directly, then QA + design in parallel (2 agents). Audio sign-off given after one fix (boom throttle, no double crunch on blast KOs: stacked blasts can clip with no limiter). No legal pass, because the art is code-drawn original pixel art with no images or assets.

### 5 Dec 2026: Neon Wreckers online duel (2 devices, room link)
- **Worked:** reused the existing room system (presence, invite link, host election) for the lobby, and put live traffic on its own per-match channel. The guest drives its own car locally; the host owns damage. An `auth` counter hands car motion to the host after blasts or K.O.s. A pure-module "two machines with 60 ms queues" unit test found a real respawn desync (drift of 140 units) that no screenshot would have shown. A real two-browser Playwright run against live Realtime, with CDP adding 150 ms latency, checked it end to end.
- **Didn't:** the first version kept sending after the match ended (a quota leak) and trusted the host's packets. The tech lead and QA caught both, plus a double bump sound (audio) and a clipped FIRE button at 390 px (design). Lesson: any networked loop needs a stop condition and input validation on **both** sides from the start.
- **Routing:** built directly. QA + tech-lead in parallel, then design + audio in parallel (2 agents at a time). The supabase.com docs are blocked from this sandbox, so the quota numbers are the tech lead's estimate: check them in the dashboard.


### 5 Dec 2026: iPhone share showed the preview image twice
- **Worked:** traced it to `navigator.share` getting the link in both `url` and `text`. iOS builds one preview for each. Fixed it once in a helper (`nativeSharePayload` in `src/utils/shareText.js`) and used it at all 10 share calls. Clipboard copies still carry the link.
- **Didn't:** my first helper used split/join on the target URL, which cut longer site links apart (tech-lead caught it). Use exact-match callbacks for URL rewriting, never substring splits.
- **Routing:** built directly. QA + tech-lead ran in parallel. No design, audio or legal step was needed (no visual, sound or content change). Screenshots n/a: share-sheet payload only.

### 7 Dec 2026: name prompt, battle links, 1000 fun pass (T-051, T-052)
- **Worked:** frozen git worktree for QA let me build the next task while QA ran. A throwaway harness (CPU-vs-CPU table at fast clock, then at real speed) was the only way to see rare events (marriages) and catch timing bugs.
- **Didn't:** effect timers keyed on whole engine state get cleared on every move (the engine clones state each move); the wedding overlay and quips stuck. Key effects on a string id, keep hide timers with the event. My fast harness hid this; the real-speed one proved the fix. New Pulse event names are dropped by the server allowlist — use `feature_use` with a `feature` prop.
- **Routing:** built directly by Max; design, audio, legal, tech and QA as reviewers, max 2 at once. Legal changed "never your real name" → "no real name needed" (a user can type their real name).

### 7 Dec 2026: MemeDollarz boost (T-053), game concepts (T-054)
- **Worked:** legal before QA caught the 'Next one tomorrow' return hook early; pure `dailyRefillAmount` helper made the rule unit-testable.
- **Didn't:** a balance-triggered effect fired mid-hand because casino games take the stake at deal and pay much later; a 1.5 s delay is not a guard. Gate economy side effects on *where* the player is (feed/lobby, no Rewards slot open), not on timing. Storage-backed once-a-day flags need an in-memory fallback.
- **Routing:** built directly by Max; innovation-lead in parallel for the concept cards; QA took 3 passes (2 real bugs).

## 7 Dec 2026: T-055 three new games (Meme Crossing, Meme Defense, Ghost Lap)
- **Worked:** shared `dailySeed.js` built first, then 2 producers in parallel, each owning only its own new files, while Max did all shared wiring with one reusable script (`wire.py` pattern: GameRouter, seoRoutes, copy, catalog, viewMode, dock, icon, footer). Third game reused the same script in minutes. Design + legal reviewed all 3 in one pass each.
- **Didn't:** producers can't fix lint in files they don't own; they reported it, Max fixed (dailySeed `let rec`). Daily attempts counted only at run end → reload refunded attempts (QA caught). Rule: count a limited attempt when it starts, not when it ends.
- **Routing note:** new global leaderboards always need a `scores` migration (Cormac's OK); ship games with local best first, and keep copy free of "leaderboard" until the board is live (legal).

- **T-055 leaderboards (7 Dec):** checked the live constraint and function matched the migration's baseline before applying, then verified limits with a query; this made the production change safe and quick. Keeping legal's temporary copy edits in one commit meant restoring them was a single `git apply -R`. One QA pass, ship.
## 2026-12-01: T-044 Gemini SEO review follow-ups
- Worked: measuring every finding before fixing it. About half were false alarms, and the real h1 gap was on 14 routes, not the ones listed.
- Didn't: ~40 smoke tests had failed on main since T-030 (28 Nov age gates) because the fixture never answered the gate, and "fails on main too" was accepted. Now fixed in tests/storageStub.js. Rule: when a feature adds a gate, update the fixture in the same change; a red suite on main is a task, not background noise.
- Traps: an h1 sweep before React mounts reads the prerendered page and passes falsely; check for the React root. Stopping a Playwright run leaves its preview server on 4173.
- Open: 16+ comment/upload gates have unit tests only. Forge slider still needs a scroll at 1280x720 with the draft bar.
- Routing: Claude only; one tiny QA re-check.

## 2026-12-01: T-038 SEO wave 2
- Worked: palette PNG (sharp, 256 colours) cut share images 76% with the same URLs, so no redirects or deletions. A unit test holds them under 150 KB.
- Worked: legal read the code behind a copy claim ("you can report") and found Reels and theater have no report button. Check new copy against code.
- Didn't: first FAQ layout took half the desktop editor; screenshot before commit caught it.
- Found: battle pages lost their canonical after the app loaded (feed tags replaced them). Check canonicals after hydration, not only in HTML.
- Routing: Claude solo build + 4 short reviews, two at a time.

## 2026-12-01: T-045 report buttons
- Worked: reusing the text-pill row instead of a fifth rail button; no layout change, 44px, fits 320px.
- Worked: QA stubbed successful and failed reports, so the support-lines path was proven without sending a real report.
- Found: Reels comments only load after fullscreen, and Reels arrow keys do not move (both on live before this).
- Trap: `git rev-parse --short a b` fails with two refs and silently stops an && chain before the push. Check origin/main after pushing.
- Trap: plain Playwright scripts need channel chrome; the bundled browser is not installed.
- Routing: Claude solo build + 4 short reviews, two at a time.

## 2026-12-01: T-046 briefing (Max)
- **Learned:** "Take the bounty" called `sfx.playPowerUp()`, which doesn't exist; nothing tested that button. Unguarded `sfx.` calls can kill the action that follows them.
- **Learned:** T-037 moved the feed up on phones by shrinking the battle image; Cormac wants the image big. Keep it at feed-image size from now on.
- **Routing:** seven small, well-diagnosed fixes to Gemini Neon (Cormac's suggestion, to save Claude tokens).

### 1 Dec 2026, T-046 result (Gemini built, Claude reviewed, live)
- Worked: self-contained brief with causes found first; Gemini's 8 steps came back in scope. Review still found real faults (event overlay could stay over other views, every visit was the same event, Reels scroll lock could stick).
- Watch: the browser pane goes hidden between tool calls, so timed "only when visible" features look broken. Keep it busy with a batch of waits. Neon Bingo smoke test is flaky (random draws).
- Routing: Gemini (Neon, high) is right for multi-file UI fixes when Claude tokens are low.

### 2026-12-05 · B006 prompts (dank feed pictures) + style guide
- Worked: image-studio wrote 16 prompts with varied media/palettes (neon on 4 only); design-director passed with 5 framing fixes. A paste file (`assets/prompts/B006-paste.txt`) makes Route A quicker for Cormac.
- Fixed: `design/ai-image-style.md` still forced a dark neon scene in every prompt, against Cormac's 21 Nov feedback. Rewritten: neon is an accent (about 1 in 4, never two in a row), each image gets its own medium and palette, base block from B006.
- Routing: prompts + design review stay on Claude (2 short agent runs, sequential); generation is Route A.

## 2026-12-05 · B006 finished: 16 unique dank feed pictures live (a9c6f04)
- Worked: Route B (Max types, Cormac saves) for most; when Google's robot check hit the browser pane, Max stopped and Cormac finished in his own Chrome (Route A). Cropping inside a painted border and blurring a small area of glyphs saved two re-rolls.
- Didn't: the beaver joke failed twice in Gemini, so the caption changed to match the picture. Cheaper than a third re-roll.
- Merge note: main had taken D-016 while the branch was open, so B006's decisions became D-017/D-018 at merge. Check the last D-number on origin/main before writing a decision on a long-lived branch.
- QA found the starter feed is switched off (SAMPLE_MEMES_IN_FEED=false), so the pictures show only on /m/ static pages and OG cards. Check where content actually shows before a batch.
- Routing: Claude for prompts, curation, checks; generation in Cormac's browser.

## T-047 GSC review + "free" removed from titles (6 Dec 2026)
- Worked: reading GSC per page by day showed the real story (a 3-day Google trial at pos ~4.5 for "meme generator", 0.09% CTR, then a fall). Totals alone hid it.
- Worked: one QA + one legal pass in parallel, both short. Legal caught bingo lacking a play-money signal; QA caught "Zoom-Style" brand risk.
- Didn't: a node replace script missed one multi-line edit (CRLF); single-line exact replacements are safer.
- Routing: copy/title passes stay in Claude Code directly, no delegation. Report: ops/reports/2026-12-06-T047-search-review.md

## T-048 — Search enhancements: Christmas page, template deep dives, game FAQs, "free" voice pass (6 Dec 2026)
- **Worked:** guard tests earned their keep. One caught a page importing the 47 KB SEO copy file, and the prerender word-count check caught an intro that dropped to 149 words after "free" came out. QA checked every FAQ claim against the code and found the Speed Swipe FAQ describing controls that don't exist (Dank/Cringe, remix behind a flag). **Write FAQ answers from the component, not from old marketing copy.**
- **Didn't:** a new SEO route with viewMode 'feed' + category 'all' gets canonicalised to `/` by the SPA once it hydrates, which would tell Google the page is a duplicate of home. Seasonal or landing pages that aren't real app states must be standalone lazy pages mounted in main.jsx, like /hall-of-fame. Also: `git add -A <dir>` swept in an unrelated untracked file. Stage files by name.
- **Legal:** meme "origin" lines must not point at real people, even indirectly ("a film director" = Scorsese, per T-029), or bring back renamed character names (Yes Chad → Calm Yes). Trademarks (Jenga) and ad slogans stay out of template names and prompts.
- **Routing:** QA and legal ran in parallel, then design and tech ran in parallel. Legal's conditions landed while QA was running, so I sent QA a heads-up to cover the new commit, which saved a second QA pass.
- **Follow-ups:** FAQ text and FAQPage markup disappear after hydration on App routes (accepted for now). Move the deep-dive merge out of the entry chunk. Hall of Fame has the same `<main>` landmark issue. Batch B007 for the new templates.

## T-049 (6 Dec 2026): T-048 follow-ups
- Worked: moving page FAQs into their own small file (`src/data/routeFaq.js`) let the lazy footer show them with zero cost to the main download; the prerender still imports them via seoRouteCopy.
- Found: the site-wide footer FAQ still said "free" 4 times; the T-048 pass only covered SEO copy files. Next voice pass should grep `src/components` too.
- Skipped on purpose: moving template deep dives out of the entry chunk (~3 KB gzip) would split template data between app and prerender and risk FAQ markup mismatch. Not worth it at this size.
- QA false alarm: flagged a duplicate FAQ on /memes/christmas, but standalone pages (main.jsx) never render the App footer. Brief QA on which routes are standalone.
- Routing: QA + legal in parallel, then design; all short hand-backs. Fine.

## T-050 Embed this meme (7 Dec 2026)
- Worked: one shared helper (src/utils/memeEmbed.js) for the share-sheet snippet and /oembed, so the code handed out can't drift. Rendering the serverless function by hand with a mock `res` gave a real visual check without `vercel dev`.
- Didn't: my first header split opened all of /embed/* to framing; any unknown path fell to the app shell with no anti-framing headers. QA caught it. Rule: when loosening a security header, scope it to the exact route that is rewritten, never a folder.
- Legal caught that `stale-while-revalidate = 12×` turns a 5-minute takedown into about an hour. Anything a takedown must remove gets a stale window of 60 s at most.
- Routing: Claude only, legal + design in parallel, then one QA pass (plus one re-check of the fix).
