# Handoff H-20261121-02: Site polish, QA fix round

**Paste into:** Antigravity Orchestrator (Neon)
**Thinking level:** high
**Folder / branch:** `C:\Users\corma\thememes-net-gemini` on `gemini/site-polish-w1`

---
### Copy from here

You are Neon Orchestrator working on thememes.net, an 80s neon cyber-arcade meme site built with Vite 8, React 19, Vercel and Supabase. First read `AGENTS.md` and `GEMINI.md` in the repo root and follow them. This is handoff H-20261121-02.

**Goal:** fix the five issues Claude-side QA found on `gemini/site-polish-w1`, in one commit, with no other changes.

**Start here, before any edit:** confirm the folder is `C:\Users\corma\thememes-net-gemini`, the branch is `gemini/site-polish-w1`, the tracked working tree is clean, and `git rev-parse --short HEAD` is `a1cd729`. If not, stop and report.

**You may change only:**
- `src/App.jsx`: only the secondary category chip `className` (near line 1417)
- `src/index.css`: only the `@media (min-width: 861px)` block (near lines 5226-5239)
- `src/utils/pulse.js`
- `src/components/VegasPinballGame.jsx`
- `src/components/LazyCompanionRow.jsx`
- `tests/vitest/analyticsWp3.test.js`
- `tests/vitest/gamesWp5.test.js`
- New screenshots named `docs/ui/site-polish-w1/fix-*.png`. Do not overwrite existing screenshots.

**Do not touch:** `main` or the main checkout, `vercel.json`, CSP, `index.html`, `supabase/`, `package.json`, the lockfile, `ops/`, `src/data/legalPages.js`, `tokenEconomy.js`, `tests/smoke.spec.js`, or the phone filter rule near `src/index.css:1594`. Do not change pinball scoring, odds, stakes, payouts, launch velocities, physics, `resetTableGame`, `pausePinball` or `resumePinball`. Add no dependency, cookie, new storage key, identifier or personal data. Do not push, merge, deploy, run migrations or spend money. If a fix seems to need anything else, skip that part and report it.

**Fix 1 and 2: topic filter (`src/index.css`, `src/App.jsx`)**
Problems: `+ More` is clipped at 1024-1134px. After `+ More` > Animals > `− Less`, the feed stays filtered but no active topic is visible.

Inside the existing 861px block, add the first rule and replace the existing `.tm-secondary-cat-chip` hide rule with the second:
```css
.tm-featured-chips {
  flex-wrap: wrap;
  overflow-x: visible;
}

.tm-controls:not(.is-desktop-topics-open) .tm-secondary-cat-chip:not(.tm-secondary-cat-chip--current) {
  display: none;
}
```
Add this to the secondary chip's `className` template in `App.jsx`. It deliberately ignores `showSavedOnly`:
```jsx
${category === cat.id ? 'tm-secondary-cat-chip--current' : ''}
```

**Fix 3: same-session reload counted as returning (`src/utils/pulse.js`)**
Add `const SESSION_MARKER_KEY = 'tm_return_tracked';`. This key already exists, so do not invent another. In `resolveReturningVisitor`, keep the `isPulseAllowed` check and the existing `catch`, and replace the `try` body with:
```js
const raw = localStorage.getItem(RETURNING_VISITOR_KEY);
const seen = raw === '1' || raw === 'true';
if (!seen) {
  sessionStorage.setItem(SESSION_MARKER_KEY, 'first');
  localStorage.setItem(RETURNING_VISITOR_KEY, '1');
  returningUser = false;
  return false;
}
returningUser = sessionStorage.getItem(SESSION_MARKER_KEY) !== 'first';
return returningUser;
```
Do not change `trackReturnVisitOnce` in `src/utils/analytics.js`.

**Fix 4: pinball input while paused (`src/components/VegasPinballGame.jsx`)**
Problem: LAUNCH adds score while paused, and this can affect staked payouts. Nudge, Magna and flipper presses also act while paused.

Add near `advanceFixedTimestep`:
```js
export function getPinballInputAction(st, isPaused) {
  if (!st) return 'none';
  if (st.gameOver) return 'restart';
  return isPaused ? 'none' : 'play';
}
```
In `launchPlunger`, replace the opening `st` and `gameOver` guards with:
```js
const st = stateRef.current;
const action = getPinballInputAction(st, isPausedRef.current);
if (action === 'none') return;
if (action === 'restart') {
  resetTableGame(st.table, 0);
  return;
}
```
In `nudgeTable` and `activateMagnaSave`, replace the existing guard with:
```js
if (getPinballInputAction(st, isPausedRef.current) !== 'play' || st.tiltTicks > 0) return;
```
First read each existing guard. If it checks anything besides `st`, `gameOver` and `tiltTicks`, keep that check too.
In `setFlipperState`, after its existing guard, add `if (isDown && isPausedRef.current) return;`. Flipper releases must still work.

**Fix 5: side effects in a state updater (`src/components/LazyCompanionRow.jsx`)**
```js
const handleToggleDesktopHub = () => {
  const next = !expanded;
  setExpanded(next);
  if (next) setMounted(true);
  try {
    window.localStorage?.setItem(DESKTOP_HUB_STORAGE_KEY, next ? '1' : '0');
  } catch {
    // storage disabled
  }
};
```

**Tests to add (no jsdom or new dependency)**
`tests/vitest/analyticsWp3.test.js`, using `setupBrowserEnv`, with `resetPulseForTest()` standing in for a reload:
- First load: `returning === false` and `tm_return_tracked === 'first'`.
- Same local and session stores after reset: `returning === false`, no `return_visit`.
- Same local store with a fresh session store: `returning === true`, exactly one `return_visit`.
- That later session reloaded: still `true`, no second `return_visit`.
- DNT and `pulseOn: false`: neither storage key is written.

`tests/vitest/gamesWp5.test.js`:
- `getPinballInputAction`: `(null,false)` none, `({gameOver:false},true)` none, `({gameOver:false},false)` play, `({gameOver:true},false)` restart, `({gameOver:true},true)` restart.
- Source assertions: the helper is used in `launchPlunger`, `nudgeTable` and `activateMagnaSave`; `setFlipperState` contains `isDown && isPausedRef.current`; `LazyCompanionRow.jsx` no longer contains `setExpanded((prev)`.

**Browser checks (dead-backend build)**
- 390x844: desktop `+ More` hidden, phone filter toggle works, no horizontal overflow.
- 861, 1024x768, 1101, 1131, 1280x800: `+ More` fully visible, no horizontal overflow.
- Scripted sweep of every width from 861 to 1280: 0 clipped widths.
- 900 and 1280: `+ More` > Animals > `− Less` keeps Animals visible and active. Then All: no secondary chip visible.
- 1280: Animals + Saved + `− Less`: Animals and Saved both visible.
- Pulse with `?pulse=debug` on a dev server: first load false, reload false, new session true.
- Pinball paused: click LAUNCH, press P, then press Space and click LAUNCH, Nudge, Magna and the flippers. Score, balls, heat and charge must not change. Resume must work.
- Pinball not paused: launch still scores. After game over, Space still restarts, and Play Free and Prize Run still work.
- Hub: Show/Hide works and survives reload, with no console errors.
- Save screenshots at 390x844, 1024x768 and 1280x800 as `docs/ui/site-polish-w1/fix-*.png`.

**Commands (PowerShell)**
```powershell
Set-Location C:\Users\corma\thememes-net-gemini
npm run lint; if ($LASTEXITCODE) { throw 'lint failed' }
npm run test:unit; if ($LASTEXITCODE) { throw 'unit failed' }
if (Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue) { throw 'Stop the server on 4173' }
$env:VITE_SUPABASE_URL = 'http://127.0.0.1:9'
npm run build; if ($LASTEXITCODE) { throw 'build failed' }
npm run test:smoke *> ..\gemini-smoke-polish-fix.txt
Remove-Item Env:VITE_SUPABASE_URL
function Get-SmokeFails($p) { $on = $false; Get-Content $p | ForEach-Object { if ($_ -match '^\s+\d+ failed\s*$') { $on = $true; return }; if ($_ -match '^\s+\d+ (passed|flaky|skipped|did not run)') { $on = $false }; if ($on -and $_.Trim()) { $_.Trim() } } | Sort-Object -Unique }
$base = @(Get-SmokeFails ..\gemini-smoke-base.txt)
$now = @(Get-SmokeFails ..\gemini-smoke-polish-fix.txt)
"base=$($base.Count) now=$($now.Count)"
$new = @($now | Where-Object { $base -notcontains $_ })
"new failures=$($new.Count)"; $new
```

**Done when:**
- [ ] Lint, unit tests and build exit 0. Report any unit-test timeout, even if a rerun passes.
- [ ] `new failures=0` against the smoke baseline (78 failed, 42 passed).
- [ ] All browser checks pass.
- [ ] One new commit on `gemini/site-polish-w1`, message starting `fix(polish): QA round`. Do not merge or push.

**Finish with the HANDOFF REPORT format from `AGENTS.md`.** Include the commit hash, every file changed, check results, smoke counts, screenshot paths, anything skipped, and anything you could not verify.

### Copy to here
---

## Known limits, for Claude-side review
- Wrapping adds about 50px above the feed at 1024-1135px. Design-director to accept or adjust.
- A new tab opened during a first visit still counts as returning, because sessionStorage is per tab.
- The same hidden-active-filter issue probably exists at 860px and below (`src/index.css:1594`). Not fixed here; needs a separate check.
- Legal to decide whether `tm_pulse_seen` and `tm_return_tracked` need listing in `src/data/legalPages.js:94`.

## Report
_Gemini's report, received 22 Nov 2026. These are Gemini's claims until the Claude-side review below is filled in._

```text
HANDOFF REPORT: H-20261121-02
Branch: gemini/site-polish-w1   Last commit: 40b6de0
Done:
- Fix 1 & 2 (topic filter): Wrapped `.tm-featured-chips` (`flex-wrap: wrap; overflow-x: visible;`) inside `@media (min-width: 861px)` in src/index.css, added `tm-secondary-cat-chip--current` (independent of `showSavedOnly`) on secondary category chips in src/App.jsx, and kept `.tm-secondary-cat-chip--current` visible when desktop topics are collapsed.
- Fix 3 (Pulse same-session reload): Added `SESSION_MARKER_KEY = 'tm_return_tracked'` in src/utils/pulse.js and updated `resolveReturningVisitor` to mark first-visit sessions with `'first'` so same-session reloads stay `returning: false` without touching `src/utils/analytics.js`.
- Fix 4 (Pinball paused inputs): Added exported `getPinballInputAction(st, isPaused)` in src/components/VegasPinballGame.jsx and gated `launchPlunger`, `nudgeTable`, `activateMagnaSave`, and `setFlipperState` (`if (isDown && isPausedRef.current) return;`, preserving flipper releases and `gameOver` Space/launch restart).
- Fix 5 (Hub state updater side effect): Moved `localStorage.setItem` and `setMounted(true)` out of the `setExpanded` functional updater in `handleToggleDesktopHub` in src/components/LazyCompanionRow.jsx.
- Unit tests: Added same-session reload / later-session / DNT / `pulseOn: false` coverage in tests/vitest/analyticsWp3.test.js and `getPinballInputAction` + source assertions in tests/vitest/gamesWp5.test.js.
- Browser checks (all passed):
  - 390x844: `+ More` hidden, phone filter toggle opens/closes `.is-filters-open`, no horizontal overflow.
  - 861, 1024x768, 1101, 1131, 1280x800 & full width sweep 861..1280 (420 widths): `+ More` visible and unclipped (0 clipped widths), no horizontal overflow.
  - 900 & 1280: `+ More` > `Animals` > `− Less` keeps `Animals` visible and active; `All` hides all secondary chips; 1280 `Animals` + `Saved` + `− Less` keeps both `Animals` and `Saved` visible.
  - Pulse (`?pulse=debug` on dev server, `navigator.webdriver` stubbed false via `addInitScript`): first load `returning=false` (3 events, no `return_visit`, `tm_return_tracked='first'`), same-session reload `returning=false` (3 events, no `return_visit`), new tab session `returning=true` (3 events, 1 `return_visit`).
  - Pinball paused (`1280x800`): launched ball, pressed `P`, tested `Space`, `LAUNCH`, Nudge (`L`/`UP`/`R`), `Magna-Save`, and `Left`/`Right` flippers — score (`2060`), balls (`🎱🎱🎱`), Magna (`MAGNA-SAVE READY [M]`), Nudge `.hot` state, and banner stayed unchanged; Resume closed overlay.
  - Pinball unpaused & Game Over: launch scored (`1500`); 3-ball natural drain reached `GAME OVER` with `Play Free Again` and `Play Prize Run`; `Space` restarted to `0` score / `🎱🎱🎱`; top-bar `Free` and `Prize` (both unseeded practice fallback and seeded `tm_tokens=100` live run) worked cleanly.
  - Desktop Hub (`1280x800`): `Show Hub` / `Hide Hub` toggled and persisted across reloads with 0 JS/React `pageerror`s or app `console.error`s (only expected `vite preview` 404s on `/_vercel/insights/script.js` and `/_vercel/speed-insights/script.js` and dead-backend `127.0.0.1:9` requests).
Files changed:
- src/App.jsx
- src/index.css
- src/utils/pulse.js
- src/components/VegasPinballGame.jsx
- src/components/LazyCompanionRow.jsx
- tests/vitest/analyticsWp3.test.js
- tests/vitest/gamesWp5.test.js
- docs/ui/site-polish-w1/fix-390x844.png
- docs/ui/site-polish-w1/fix-1024x768.png
- docs/ui/site-polish-w1/fix-1280x800.png
(none outside claimed list; existing screenshots untouched)
Checks:
- lint: pass (`eslint .` + `node scripts/check-currency.mjs`, 125 JSX files, 0 violations)
- unit: pass (`node --test "tests/unit/*.unit.mjs"`: 377/377 passed; `vitest run`: 27 files, 142/142 passed; 0 timeouts)
- build: pass (`VITE_SUPABASE_URL=http://127.0.0.1:9 npm run build`)
- smoke: base=78 now=78, new failures=0 (78 failed, 42 passed in 15.5m vs baseline 78 failed, 42 passed)
Screenshots:
- docs/ui/site-polish-w1/fix-390x844.png
- docs/ui/site-polish-w1/fix-1024x768.png
- docs/ui/site-polish-w1/fix-1280x800.png
Not done / problems: none
Questions for Max: none
```

## Review
- tech-lead:
- design-director:
- legal-compliance:
- qa-reviewer:
