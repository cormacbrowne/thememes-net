# Lessons

One entry after every task. Keep it short. `/retro` turns these into playbook and routing changes.

Format:
```
Older lessons: `ops/archive/lessons-to-2026-12-05.md`.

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

## 11 Dec 2026: T-056 sync, reels crop, GSC fixes, Xmas Cardz, slim CLAUDE.md
- Worked: card-in-the-link design needed no DB, migration or storage; legal + design in parallel, then one QA pass.
- Didn't: my CLAUDE.md rewrite briefly softened the tech-lead gate ("risky code"); QA spotted the missing sign-off. Diff gates word by word when slimming docs.
- Note: Gemini suggested "No Watermark" titles, but downloads are stamped, so that claim would be false. Check claims against code.

## 11 Dec 2026: T-058 B007 card pictures (Route B, Gemini web)
- Worked: Gemini keeps generating after you navigate away, so queue all prompts back to back (wait ~3s after load before clicking the box); 25 images in ~10 min.
- Didn't: downloads need Cormac to click Save per file, and a dialog left open over a break was lost (P06). Match files to prompts by eye, not by download order.
- Note: card links store picture indexes, so card pictures are an append-only list frozen by a test.

## 2026-12-15 · Chained checks can hide a failure
- `(npm run lint; echo lint $?) && git commit` commits even when lint fails, because `echo` exits 0.
- Gate commits on the real exit code: `npm run lint && npm run test:unit && git commit …`.

## 2026-12-16 · Test engines the way the caller calls them
- Online poker and Neon Serpent couldn't start for 11 days: the room calls `start(players, now, { bots })`, but those engines read the 3rd argument as their shuffle function. Every engine test called `start` directly, so none caught it.
- Test the shared contract too (`tests/vitest/mpGamesStart.test.js` runs every `MP_GAMES` entry exactly as the room does), and smoke-test multiplayer with the fake-channel harness (BroadcastChannel stand-in for Supabase Realtime) before shipping.


## 2026-12-03: Vercel Deployment Storage at 75% (Max)
- Found: 100 deployments in 5 days (45 `main`, about 55 previews from `claude/…` branches), about 30 MB each. Assets in `public/` are all in use (thumbnails and OG names are built in code), so deleting files would have saved under 1 MB.
- Did: `vercel.json` `git.deploymentEnabled` turns off auto-deploys for `claude/**` and `gemini/**`. That roughly halves new storage. QA runs locally, so it never used previews, and previews also used up Supabase egress (see the egress lesson above).
- Routing note: storage limits come from how often we deploy, not from asset size. Check the deployment count first.
- 2026-12-17: another session had already put the same fix on `main` (e1c59bd), so my branch copy was a duplicate. Check `main` before re-doing a fix.

**2026-12-17 · T-050 retention.** Pulse visitor hashes are re-salted every UTC day, so a visitor can never be followed across days: measure returns with `returning_visitor` / `return_visit`, never by joining `visitor` across days.
A "show once" flag written while the thing is on screen will hide it again as soon as the data refreshes. Keep a per-visit memory of what has been shown, and check the live site after deploy: the local check missed this.

**2026-12-26 · T-072 AI captions down.** OpenAI retired `gpt-5-nano` on 11 Dec and every AI caption/card failed with a 404 for two weeks unnoticed.
Look for "ai-caption ACTION NEEDED" in the function logs; swap models without a deploy via the `AI_CAPTION_MODEL` secret.
The live `ai-caption` is a hand-made single-file build, so compare it with the repo before each deploy (v7 added the `illicit` check that had been missed). gpt-6-luna rejects `reasoning_effort: minimal`.

**2026-12-26 · T-073 login lost across tabs.** supabase-js tells other tabs about a sign-in before their localStorage has caught up, so `getSession()` there can briefly say "no session".
Never call `ensureWriteSession` from page load or `onAuthStateChange`: it makes a guest session that overwrites the real login in every tab. Only call it from a user action. Known exception to fix: `GameRouter.jsx` starts a game session on load.
One-tab tests miss this. Test sign-in with a second tab open, and delay storage reads in it.

**2026-12-26 · T-075 login lost with full storage.** The real cause behind T-073: one old item, `thememes_posts` (5.1 MB), fills localStorage on Cormac's PC, and storageGuard skips saves silently, so the login was never saved.
Logins now go through `src/utils/authStorage.js`, which checks the save and falls back to IndexedDB. Do not point supabase-js back at plain localStorage.
Check Pulse `client_error` rows with `where = storage` first when "it forgets me" is reported: they name the biggest keys.
