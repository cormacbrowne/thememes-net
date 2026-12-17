# Handoff H-20261122-01: Restore static equaliser import

**Paste into:** Antigravity Hydrogen
**Thinking level:** low
**Folder / branch:** `C:\Users\corma\thememes-net-gemini` on `gemini/site-polish-w1`

---
### Copy from here

You are working on thememes.net, an 80s neon cyber-arcade meme site built with Vite 8, React 19, Vercel and Supabase. First read `AGENTS.md` and `GEMINI.md` in the repo root and follow them. This is handoff H-20261122-01.

**Goal:** fix one issue on `gemini/site-polish-w1`: restore the static `GraphicEqPanel` import in `src/components/MemesRadio.jsx`, in one commit, with no other changes.

**Why:** `App.jsx` mounts the fullscreen equaliser on every page. Because `MemesRadio` now lazy-loads the same module, it became a separate chunk fetched on every load, and if that fetch fails the whole site can fall to the root error screen.

**Start here, before any edit:** confirm the folder is `C:\Users\corma\thememes-net-gemini`, the branch is `gemini/site-polish-w1`, the tracked working tree is clean, and `git rev-parse --short HEAD` is `40b6de0`. If not, stop and report.

**You may change only:** `src/components/MemesRadio.jsx`, plus new screenshots named `docs/ui/site-polish-w1/radio-fix-*.png`. Keep the file's CRLF line endings.

**Edit 1, line 1. Before:**
```jsx
import { lazy, Suspense, useState, useEffect, useRef } from 'react';
```
**After:**
```jsx
import { useState, useEffect, useRef } from 'react';
```

**Edit 2, lines 24-29. Before:**
```jsx
import './MemesRadio.css';

const GraphicEqPanel = lazy(() =>
  import('./MusicEqualizer').then((m) => ({ default: m.GraphicEqPanel }))
);

/**
```
**After:**
```jsx
import { GraphicEqPanel } from './MusicEqualizer';
import './MemesRadio.css';

/**
```

**Edit 3, lines 633-635. Before:**
```jsx
      <Suspense fallback={null}>
        <GraphicEqPanel />
      </Suspense>
```
**After:**
```jsx
      <GraphicEqPanel />
```

**Do not touch:** `main` or the main checkout `C:\Users\corma\thememes-net`, `src/App.jsx` (including its `FullscreenMusicEqualizer` lazy import), `src/components/MusicEqualizer.jsx`, `src/components/LazyCompanionRow.jsx` and `.css`, `src/components/VegasPinballGame.jsx`, `src/utils/pulse.js`, `src/utils/analytics.js`, `src/utils/lazyWithRetry.js`, `src/utils/radioBus.js`, `src/index.css`, `vite.config.*`, `vercel.json`, CSP, `index.html`, `supabase/`, `package.json`, the lockfile, `ops/`, `src/data/legalPages.js`, `tokenEconomy.js`, all tests, and existing screenshots. Add no dependency, storage key or cookie. Do not push, merge, deploy, run migrations or spend money. If the fix seems to need anything else, stop and report.

**Commands (PowerShell).** Port 4173 must be free, because Playwright would otherwise reuse a server running a different build.
```powershell
Set-Location C:\Users\corma\thememes-net-gemini

git diff --exit-code a99dc28 -- src/components/MemesRadio.jsx
if ($LASTEXITCODE) { throw 'MemesRadio.jsx is not identical to a99dc28' }

npm run lint; if ($LASTEXITCODE) { throw 'lint failed' }
npm run test:unit; if ($LASTEXITCODE) { throw 'unit failed' }
if (Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue) { throw 'Stop the server on 4173' }

$env:VITE_SUPABASE_URL = 'http://127.0.0.1:9'
try {
  npm run build; if ($LASTEXITCODE) { throw 'build failed' }

  $html = Get-Content dist\index.html -Raw
  $entry = [regex]::Match($html, '<script type="module"[^>]*src="/assets/(index-[^"]+\.js)"').Groups[1].Value
  if (-not $entry) { throw 'entry bundle not found' }
  $hasEq = Select-String -Path "dist\assets\$entry" -SimpleMatch '5-BAND GRAPHIC EQ' -Quiet
  $eqFiles = @(Get-ChildItem dist\assets -Filter 'MusicEqualizer-*')
  "entry=$entry entryHasEq=$hasEq separateEqFiles=$($eqFiles.Count)"
  if (-not $hasEq -or $eqFiles.Count -ne 0) { throw 'equaliser is not back in the entry bundle' }

  npm run test:smoke *> ..\gemini-smoke-radio-fix.txt
} finally {
  Remove-Item Env:VITE_SUPABASE_URL -ErrorAction SilentlyContinue
}

function Get-SmokeFails($p) { $on = $false; Get-Content $p | ForEach-Object { if ($_ -match '^\s+\d+ failed\s*$') { $on = $true; return }; if ($_ -match '^\s+\d+ (passed|flaky|skipped|did not run)') { $on = $false }; if ($on -and $_.Trim()) { $_.Trim() } } | Sort-Object -Unique }
$base = @(Get-SmokeFails ..\gemini-smoke-base.txt)
$now = @(Get-SmokeFails ..\gemini-smoke-radio-fix.txt)
"base=$($base.Count) now=$($now.Count)"
$new = @($now | Where-Object { $base -notcontains $_ })
"new failures=$($new.Count)"; $new
```
Expected: `entryHasEq=True separateEqFiles=0`, `base=78`, `new failures=0`. The smoke command itself exits non-zero because of the 78 baseline failures, so judge it by the comparison. One Vite warning that `MusicEqualizer` is both dynamically and statically imported is expected, and it also appears at a99dc28. Do not try to fix it.

**Browser checks (the dead-backend build above, on `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`).** Run at 390x844 and 1280x800, in a fresh browser context each. Dismiss the intro if it appears, without touching any sound control.
1. Before the page loads, add an init script that counts calls to `HTMLMediaElement.prototype.play` and constructions of `AudioContext` and `webkitAudioContext`.
2. Load `/` and wait for network idle, with no click or key press. Both audio counts must be 0, and no request URL may match `MusicEqualizer-`.
3. Click `.tm-extras-hud-btn`. `.tm-eq-panel` must be visible in the radio section.
4. Click `.tm-eq-fullscreen-launch`. `.tm-eq-panel.is-compact` must be visible. Audio may start here because this click is the user gesture.
5. Press Escape. `.tm-eq-panel.is-compact` must disappear and the page must still work.
6. No `pageerror`, no React error, and `[data-testid="root-error-message"]` never appears. Only the known `/_vercel/*` 404s from `vite preview` and dead-backend `127.0.0.1:9` request errors are acceptable.
7. Save screenshots of step 3 as `docs/ui/site-polish-w1/radio-fix-390x844.png` and `docs/ui/site-polish-w1/radio-fix-1280x800.png`.

Stop the preview server when finished.

**Done when:**
- [ ] `git diff a99dc28 -- src/components/MemesRadio.jsx` is empty.
- [ ] Lint, unit tests and build exit 0. Report any unit-test timeout, even if a rerun passes.
- [ ] `entryHasEq=True separateEqFiles=0`.
- [ ] `new failures=0` against the smoke baseline (78 failed, 42 passed).
- [ ] All browser checks pass at both sizes.
- [ ] One new commit on `gemini/site-polish-w1`, message starting `fix(polish): restore static equaliser import`, containing only `src/components/MemesRadio.jsx` and the two new screenshots. Do not merge or push.

**Finish with the HANDOFF REPORT format from `AGENTS.md`.** Include the commit hash, every file changed, the exact `entry=` line, check results, smoke counts, screenshot paths, anything skipped, and anything you could not verify.

### Copy to here
---

## Report
Received 22 Nov 2026. Commit `0648944` on `gemini/site-polish-w1`. Changed `src/components/MemesRadio.jsx` and the two `radio-fix-*.png` screenshots. Reported lint, build and unit pass (377 node + 142 vitest), `entry=index-BSCxGC08.js entryHasEq=True separateEqFiles=0`, smoke base=78 now=78 new failures=0, browser checks pass at both sizes.

## Review
- tech-lead: PASS. Equaliser is back in the entry graph, file identical to a99dc28, CRLF kept. Trial merge with uncommitted T-006 had 0 conflicts (overlap: `src/App.jsx`, `SeoDiscoveryFooter.jsx`). Follow-up, pre-existing: `LazyCompanionRow.jsx:4-5` has no retry or local error boundary, so a failed chunk can reach the root error screen.
- qa-reviewer: SHIP WITH NOTES, this branch only. Everything reproduced except the smoke count: QA measured 79 failed / 41 passed, not 78 / 42. The extra failure is Roulette `tests/smoke.spec.js:180`, which also fails on a99dc28 and 40b6de0 on this machine, with identical failure sets across all three commits. Gemini's two screenshots do not show the EQ panel; QA's own screenshots do.
- Release condition: T-005 must not ship without T-006, because alone it still carries the homepage casino card and "150×" copy.
