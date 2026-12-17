# Handoff H-20261201-01: Home and Reels fixes (T-046)

**Paste into:** Antigravity Orchestrator (Neon)
**Thinking level:** high
**Folder / branch:** `C:\Users\corma\thememes-net-gemini` on `gemini/t046-home-reels-fixes` (Max has created it from `main` at e8eb1da)

---
### Copy from here

You are working on thememes.net, in `C:\Users\corma\thememes-net-gemini`, on branch `gemini/t046-home-reels-fixes`. Check with `git status` first. Read `AGENTS.md` and `GEMINI.md` in the repo root and follow them. Your task is T-046; the files below are claimed for you (the claim is on the board in the main folder, so you will not see it here).

**Goal:** Fix seven small problems on the home page, Reels and the report sheet. Make targeted edits only. No refactors, no new dependencies, no database or Edge Function changes.

**You may change only these files:**
- `src/App.jsx` (targeted edits only)
- `src/hooks/useFeed.js`
- `src/components/HomeDailyHub.css`, `src/components/BattleHeroCard.css`
- `src/index.css` (only the `.tm-home-layout` desktop column rule near line 5360)
- `src/components/DankPetWidget.jsx`, `src/components/DankPetWidget.css`
- `src/components/ChaosVisit.jsx` (new)
- `src/components/VerticalReelsView.jsx`, `src/components/GameRouter.jsx` (props only)
- `src/components/ReportSheet.jsx`
- `tests/smoke.spec.js`, `tests/vitest/`, `docs/ui/t046-home-reels-fixes/`

**Do not touch:** anything else, especially `src/utils/soundEngine.js`, `supabase/`, `api/`, `vercel.json`, `index.html`, `ops/`. Reporting must never get harder to reach: do not remove, hide or cover any 🚩 report button.

**Steps:**

1. **"Take the bounty" does nothing.** `handleAcceptBounty` in `src/hooks/useFeed.js` (line 739) calls `sfx.playPowerUp()`, which does not exist. It throws before the Forge opens (seen on the live site: `playPowerUp is not a function`). Use `sfx.playToggle()`, which exists. Check that the Forge then opens with the "BOUNTY: <prompt>" title and the sheet stays open.

2. **The battle image is too small on phones.** At 390px it measures 320×200, while feed meme images are 340px wide and 191–340 tall. The cause is in `src/components/HomeDailyHub.css`, under `max-width: 860px`: the 88% card width and the 16/10 aspect ratio. Give the battle card about 94% width (keep 88% for the other cards and keep the sideways swipe with the next card peeking in), and give the image its natural 540/480 ratio. Target at 390px: at least 340 wide and 300 tall, no horizontal page overflow, and no strip of empty space under the image.
   On desktop (1280px and 1920px) it is 378×336 beside feed images of 387. Widen the daily column in `.tm-home-layout` (max 380px → 410px) so the battle image is at least as wide as a feed image at both sizes. Do not let the feed drop from two columns to one at 1024px. If it would, apply the wider column only from 1200px up.

3. **Bring back the random "DO NOT PRESS" button.** The button still exists in `DankPetWidget.jsx`, but `App.jsx` (about line 1849) only mounts the widget while the payphone is open, and the dock also needs `unlocked` and starts minimised at 1024px and below. Add `ChaosVisit.jsx`, which decides when the button visits:
   - Feed view only. First visit 45–75 seconds after the feed opens, then every 3–5 minutes (random). It stays 20 seconds, then leaves.
   - Never while a modal, the boss key, the report sheet, a game or the payphone is open (use the existing `isAnyModalOpen` value), or while the tab is hidden, or while an input has focus. If one opens mid-visit, the button leaves.
   - Never in lite performance mode. With reduced motion it may appear, but with no movement, strobe or shake.
   - A ✕ ends that visit and stops visits for the rest of the session (`sessionStorage`, in try/catch). If the widget's mini-event is running, do not unmount it until the event has finished or been closed.
   - Lazy-load the widget, and only when a visit starts. Mount it with a new prop such as `visit`, which shows only the red button and ✕ (not the payphone button, grip or launcher), ignores `unlocked`, and is not minimised on phones. Keep the existing payphone path exactly as it is, and never mount two widgets at once.
   - No sound until the visitor presses the button. Do not move focus to it. The button and ✕ must be at least 44×44px, real `<button>`s with labels, and reachable by keyboard.
   - Position: bottom left, above the phone bottom bar, not covering a report button's usual place or the quick-upload bar. Use `--tm-*` tokens for any new colours.
   - Add a `prefers-reduced-motion: reduce` rule to `DankPetWidget.css` that turns off all its animations (police strobe, shakes, bursts). Nothing may flash more than 3 times a second.
   - Do not change the rewards or their daily limits.
   - Clear every timer on unmount. React StrictMode must not double-schedule.

4. **Reels comments show 0.** `loadCommentsForMeme` in `useFeed.js` (line 1033) is only called from the feed and the fullscreen view. Return it from the hook, pass it through `App.jsx` and `GameRouter.jsx` to `VerticalReelsView.jsx`, and call it when a Reels comments drawer opens. Check first how the drawer toggles: if it already uses `handleToggleComments`, find out why that path does not load and fix that instead. The comment count may use `comments_count` before loading, if the meme has it.

5. **Reels arrow and J/K keys do not advance.** In `VerticalReelsView.jsx`, the key handler sets `currentIndex`, an effect smooth-scrolls, and `handleContainerScroll` then reads a half-way scroll position and sets the index back. Ignore the scroll handler's index update while a key-driven scroll is running (a ref holding the target index, cleared on arrival, on `scrollend`, on user wheel/touch, or after about 800ms). Use instant scrolling under reduced motion. Swipe and wheel must work as before, and several quick presses must advance several slides.

6. **Report sheet keyboard focus.** In `ReportSheet.jsx`: keep Tab and Shift+Tab inside the sheet, and return focus to the button that opened it on close (if it is still on the page; otherwise leave focus alone). Escape must still close only the sheet.

7. **A report that finishes late can close the wrong meme.** In `App.jsx` (about line 2231), `onSubmit` awaits and then calls `closeTheaterIfHidden(reportTarget)`. If the visitor closed the sheet and opened a different meme while it was sending, that meme must stay open; if the reported meme is still the one open, it must close. Cause to check: `closeTheaterIfHidden` uses a stale `theaterMeme` from the render in which the report was sent. Read the current one from a ref.

**Tests to add** (smoke, with Supabase stubbed as the existing T-045 tests do; never send a real report or write to the live database):
- bounty button opens the Forge
- battle image at 390 is at least 340×300, and the page has no horizontal overflow
- the DO NOT PRESS button appears (use Playwright's fake clock), ✕ ends it for the session, and it does not appear with a modal open or in lite mode
- opening the Reels drawer loads comments
- ArrowDown advances Reels by one; three quick presses advance by three
- Tab stays inside the report sheet, and focus returns on close
- late report result does not close a different meme

**Done when:**
- [ ] `npm run lint`, `npm run build`, `npm run test:unit` and `npm run test:smoke` pass (if an old test fails, say which and why; do not weaken it)
- [ ] Screenshots at 390×844 and 1280×800 in `docs/ui/t046-home-reels-fixes/`: home top, DO NOT PRESS visible, Reels drawer with comments. Take them with `blockStorage(page)` from `tests/storageStub.js` so no live Supabase Storage is downloaded
- [ ] Measured battle image and feed image sizes at 390, 1024, 1280 and 1920, before and after
- [ ] Committed on `gemini/t046-home-reels-fixes`, one commit per step. Do not merge, push to main or deploy

If anything is unclear or a step needs a file not on the list, stop that step, do the others, and say so in the report.

**Finish with the HANDOFF REPORT format from `AGENTS.md`.**

### Copy to here
---

## Report
_(paste Gemini's report here when it comes back)_

## Review
- tech-lead: 3 must-fixes, applied by Max (eaf41c2), confirmed by QA
- design-director (battle image, DO NOT PRESS): signed off, 2 fixes applied
- audio-director (button sounds only on press): signed off
- legal-compliance (report sheet changes, flashing): cleared
- qa-reviewer: SHIP @ 2e514be; live 1 Dec 2026

## Gemini's report (pasted 1 Dec 2026)
Branch `gemini/t046-home-reels-fixes`, last commit `acc6e2a`, all 8 steps done. Lint and build pass, unit 444 + 164, smoke 133 passed / 2 skipped. Nothing outside the claimed list. Not done: none. Questions: none.
