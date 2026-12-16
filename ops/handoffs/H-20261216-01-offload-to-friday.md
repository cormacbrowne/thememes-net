# Handoff H-20261216-01: Offload pack until Friday (6 lanes)

**Paste into:** Antigravity Orchestrator (Neon)
**Thinking level:** high
**Folder / branch:** `../thememes-net-gemini`, one `gemini/<slug>` branch per lane (below)

---
### Copy from here

You are working on thememes.net. First read `AGENTS.md` and `GEMINI.md` in the repo root and follow them. Pull `origin/main` first. Claude (Max) is offline until Friday morning, so work through the lanes in order and push each branch when it is done. Claude reviews, QAs and merges everything; you never merge or push to main.

**Rules for every lane**
- Only change the files listed for that lane. If you need another file, stop that lane and say so in your report.
- Never touch: `src/App.jsx`, `src/main.jsx`, `src/index.css`, `vercel.json`, `index.html`, `package*.json`, `supabase/`, `api/`, `src/utils/multiplayer/mpGames.js`, `src/hooks/useGameRoom.js`, `MultiplayerRoom.jsx`, SEO files, the sitemap. Claude does routes, SEO and wiring.
- Buttons are at least 44px. Amber is only for M$ money. `prefers-reduced-motion` and lite mode always win. No sound before a user tap, and no new sounds in this pack.
- No AI images of real people, brands, logos or copyrighted characters. Never claim "no watermark".
- `npm run lint`, `npm run build`, `npm run test:unit` pass on every branch. Screenshots at 390×844 and 1280×800 in `docs/ui/<slug>/`, taken with `blockStorage(page)` from `tests/storageStub.js`.

**Lane 1: AI Christmas card** (`gemini/ai-xmas-card`), most urgent, must land before Christmas
- Spec: `docs/ui/concepts-winter/ai-xmas-card.md` on `origin/gemini/concepts-winter`, plus Max's fixes in the "Concepts review" section of `ops/handoffs/H-20261215-01-winter-wishlist.md`.
- Files: new `src/components/cards/AiCardWriter.jsx` + `.css`; targeted edits to `src/components/XmasCardsPage.jsx` (+ `.css`) to mount it; new `tests/vitest/aiCardWriter.test.js`.
- Use `requestAiCaptions` and `fetchAiCaptionQuota` from `src/utils/aiCaption.js` as they are. Do not change that file or the `ai-caption` function.
- Signed-in players only; signed-out players see a sign-in prompt.
- **The recipient's name is never sent to the AI.** Ask the AI with a placeholder and insert the name in the browser afterwards. Add a test that proves the request has no name in it.
- Label the result "AI-written". The player can edit it before sending. Show the remaining daily AI uses.

**Lane 2: Craps and bridge rebuild** (`gemini/craps-mp`, `gemini/bridge-mp`)
- Do `ops/handoffs/H-20261215-02-craps-bridge-room-model.md` exactly as written (its "Copy from here" section). Its file list and rules apply.

**Lane 3: Polish fixes from QA** (`gemini/polish-1216`)
- `SunsetSprintGame.css`: car-picker buttons at least 44px.
- `MemeCrushGame.css`/`.jsx`: level pills at least 44px; FEVER must not use amber (use cyan/magenta neon).
- Station header in the music player (`src/components/MemesRadio.css` or the CSS of whichever component draws it): no squeezed or clipped text at 1280×800.
- "▶ SOUND" pill: readable and 44px at 390×844. Edit only that component's CSS.
- Before/after screenshots for each.

**Lane 4: Time Capsule 2026** (`gemini/time-capsule`), needed by 27 Dec
- Spec: `docs/ui/concepts-winter/time-capsule-2026.md` plus Max's fixes (drop the "GTA" tag, no "no watermark" claim, no sound in this version).
- Files: new `src/components/TimeCapsule2026.jsx` + `.css`, `src/utils/timeCapsule.js`, `tests/vitest/timeCapsule.test.js`, `docs/ui/time-capsule/`.
- Client-only: the photo never leaves the device. No network calls, no upload, no storage beyond the download. The download carries the thememes.net stamp.
- Export a default component; Claude adds the route.

**Lane 5: Hide cards in 21s and 1000** (`gemini/mp-card-privacy`)
- Poker now sends each player only their own cards. See `pokerRedact`, `pokerMergeSecret`, `pokerRecover` at the bottom of `src/utils/multiplayer/mpPokerEngine.js` and `tests/vitest/pokerPrivacy.test.js`.
- Write the same three functions, same shapes, for `src/utils/multiplayer/mpTwentyOneEngine.js` and `src/utils/thousand/thousandEngine.js` (only where those games have hidden cards: hands, deck, face-down cards, the 1000 talon/musik). `recover` runs when a new host has only the public table: cancel the hand fairly and deal a new one.
- Tests: `tests/vitest/twentyOnePrivacy.test.js`, `tests/vitest/thousandPrivacy.test.js`, copying the poker cases. Do not wire them in; Claude does.
- If a game has no hidden information, say so in the report and skip it.

**Lane 6 (only if time is left): Neon Dyno Duel** (`gemini/dyno-duel`)
- Spec: `docs/ui/concepts-winter/turbo-duel-cars.md` plus Max's fixes: made-up cars only, car types match the 6 existing silhouettes, never say "Top Trumps" or "Trumpz", each card's stats sum to 100.
- Files: new `src/components/DynoDuelGame.jsx` + `.css`, `src/utils/dynoDuelEngine.js`, `src/data/dynoDuelCards.js`, `tests/vitest/dynoDuel.test.js`, `docs/ui/dyno-duel/`. Solo against a bot only; no online play, no M$.

**Done when:** each lane's branch is pushed to origin with the checks above passing.

**Finish with one HANDOFF REPORT (format in `AGENTS.md`) covering every lane: branch, commit, tests added, screenshots, anything skipped and why.**

### Copy to here
---

## Report
_(paste Gemini's report here when it comes back)_

## Review
Order: tech-lead → design-director (lanes 1, 3, 4, 6) → legal-compliance (lane 1 AI + names, lane 2 craps play-money, lane 4 "never leaves your device" claim) → qa-reviewer → Claude wires routes/SEO.
- tech-lead:
- qa-reviewer:

## Report (Gemini, received 16 Dec)
| Lane | Branch | Commit | Tests added |
|---|---|---|---|
| 1 AI card | gemini/ai-xmas-card | a6904e6 | aiCardWriter (4) |
| 2a Craps | gemini/craps-mp | 244fe0a | crapsEngine.unit expanded |
| 2b Bridge | gemini/bridge-mp | b6e0451 | bridgeEngine.unit (9) |
| 3 Polish | gemini/polish-1216 | 6a8e08d | n/a, 14 before/after PNGs |
| 4 Time Capsule | gemini/time-capsule | b643233 | timeCapsule (4) |
| 5 21s/1000 privacy | gemini/mp-card-privacy | a0bba54 | twentyOnePrivacy (5), thousandPrivacy (5) |
| 6 Dyno Duel | gemini/dyno-duel | 2b59126 | dynoDuel (4) |

Gemini reports lint/build/unit pass on every branch. Craps now uses 200 per-table chips (no M$, no validateStakedGamePayout). Bridge adds bridgeViewFor privacy view.
Max intake check (16 Dec): every branch touches only its claimed files; no forbidden files. Full review deferred to Friday 18 Dec (token budget).
Review order Friday: Lane 1 (tech-lead → design → legal → QA, ship before Christmas) → 3 → 4 → 5 → 2 → 6. Claude wires routes/SEO/mpGames.
