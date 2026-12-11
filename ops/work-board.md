# Work board

The dispatcher claims files here **before** work starts and releases them when a step ends. Two lanes never hold the same file. Hot files (`src/App.jsx`, `src/index.css`, `vercel.json`, `index.html`, `package.json`, `package-lock.json`, `supabase/migrations/`) are held by one lane at a time, and Gemini gets them only with tech-lead's OK.

**Active lane** (only used if there's no Gemini worktree, for strict turn-taking): `Claude`

**Gemini worktree:** not set up yet. Set up with:
`git worktree add ../thememes-net-gemini -b gemini/<task-slug> main`

Statuses: `claimed` → `in progress` → `in review` → `done`

## Active

| ID | Task | Agent | Lane (model / thinking) | Branch | Files claimed | Status | Updated |
|---|---|---|---|---|---|---|---|
| T-042 | Preserve reported CSEA material: evidence path, confirm copy before delete, 1-year expiry, account-deletion hold, wording (D-015) | tech-lead → legal, QA; Max: wording, docs | Claude | `claude/csea-preserve` | `supabase/` (moderate, publish-meme, delete-account, _shared, migrations), `src/data/legalPages.js`, `src/components/LegalInfoPage.jsx`, `docs/compliance/` | in progress: build only, not deployed | 2026-11-30 |
| T-043 | After T-042 deploys: C3 overdue-case alerts and C6 text review (14 days); C1 cleared-case purge, C2 hold release and a one-page DPIA (30 days); C4 appeal restore (before C1 runs); C5 expiry switched on and tested (diary 1 Nov 2027); check ICO fee trigger | tech-lead + legal → QA | Claude | to be set | none yet | queued: waits for T-042 deploy | 2026-11-30 |
| T-002 | Check Gemini image terms (commercial use, watermarks) before images publish at scale | legal-compliance | Claude | — | `ops/decisions.md` (D-003 only) | in review: CLEARED WITH CONDITIONS for new images; Cormac to confirm Media Watermark setting and decide on the 4 flagged library templates | 2026-11-21 |

| T-007 | Share text auto-linked "MEMES.net" to the wrong site (memes.net). Share and invite text now says "thememes.net" | Max | Claude | `claude/youthful-mendel-0wx8uf` | `src/utils/shareText.js` (new), `tests/unit/shareText.unit.mjs` (new), share calls in `DailyCaptionBattleModal`, `SeoDiscoveryFooter`, `GameRouter`, `BossKeyOverlay`, `MultiplayerRoom`, `GameShell`, `ArcadeLobby` | in review: lint/build/386 unit tests pass; needs qa-reviewer, then deploy on Cormac's OK | 2026-11-23 |
| T-008 | Slots: fast surge spin stopped working, "SURGE" shown twice | Gemini (Neon, high) | Antigravity | `gemini/slots-surge-fix` | `src/components/slots/reelMotion.js`, `src/components/VegasSlotMachine.jsx`, `src/components/VegasSlotMachine.css`, `tests/unit/slotSurge.unit.mjs`, `docs/ui/slots-surge/` | claimed: handoff H-20261123-01 waiting for Cormac to paste | 2026-11-23 |
| T-009 | Full backlog for prioritising (`ops/backlog.md`) | Max | Claude | — | `ops/backlog.md` | in review: waiting for Cormac's priorities | 2026-11-23 |
| T-011 | Feed swap follow-ups (legal, within 7 days): SynthID check on one captioned file (C2); AI note on Forge memes users export; "no real names" rule in the MemeBot prompt and filter (Edge Function deploy); design fixes before sample memes go back in the feed (expand button over long top captions, darker otter panels, 20 pictures repeating); rename `tpl-*` files before ads | Max → image-studio, tech-lead | Claude | — | — | claimed | 2026-11-23 |
| T-016 | Smoke suite drift: 66 of 120 Playwright tests fail on current main (games lobby, game cabinets, slots, phase 33.x feed/battle/legal). Not caused by T-015 (same failures with the stub off). Needs triage: update stale selectors or fix real regressions | — | — | — | `tests/smoke.spec.js`, `tests/repro-joystick.spec.js` | step 3 done on `claude/t016-step3-stale-tests`: smoke 118 passed / 0 failed / 2 parked (fixme); fixed 3 casino-name bugs and an SEO title swap; realtime websocket now faked. Earlier: step 1+2 in review on `claude/t016-test-isolation`: fixture fakes anon sign-in + hot feed (0 live sign-ups/storage/writes in a full run), smoke 54→64 passing; takedown errors reworded (legal cleared). Earlier: triaged 27 Nov (`ops/reports/T-016-smoke-triage.md`): 24 tests read live prod instead of fakes (hot-feed RPC + anon sign-in not mocked; tests made 21 live anon users in 24 h), 39 stale after deliberate changes, 3 to investigate. No confirmed visitor bug | 2026-11-27 |
| T-018 | Twin Peaks slot replaced (legal HIGH, would not clear): "Mr. Jackpots: Silver Mustang" (Dougie Jones likeness, quotes, Black Lodge, owl cave ring, COOP mug, HELLOOOO catchphrase) → original **Midnight Diner '86** with fry cook **Lucky Lou**; coffee free spins and pie wilds kept; symbol art redrawn; ids unchanged | Max, design, legal, QA | Claude | `claude/replace-mr-jackpots` | `src/data/slotMachinesCatalog.js`, `src/components/SlotSymbolArt.jsx`, `src/components/VegasSlotMachine.jsx`, `src/utils/slotEngine.js`, `src/data/arcadeGamesCatalog.js`, `tests/smoke.spec.js` | ready: design approved (spatula polished), legal cleared (LOW; no Twin Peaks tribute marketing, no new show elements), QA ship; also removed MAXELL brand. Smoke 118/0/2 | 2026-11-27 |
| T-028 | Online Safety Act records (Cormac OK, 28 Nov): illegal-content risk assessment (check/update), children's access assessment, children's risk assessment, all based on the real code | legal-compliance → community-manager, tech-lead for gaps | Claude | `claude/relaxed-darwin-0xfjgh` | `docs/compliance/` (new) | drafts done (CLEARED WITH CONDITIONS); waiting on Cormac: sign as accountable person, D1–D3, lawyer Qs | 2026-11-28 |


| T-056 | Repo sync, reels caption crop fix, GSC title/redirect/sitemap fixes, Meme Xmas Cardz, slim CLAUDE.md | Max → legal, design, QA | Claude | `claude/t056-sync` | see commits | done: legal cleared w/ 4 conditions (applied), design approved w/ fixes (applied), tech signed off, QA ship with notes; deployed to main 11 Dec (D-007) | 2026-12-11 |
| T-057 | Home page Christmas card tile (December only) linking to /cards/christmas | Max → design, tech, QA | Claude | `claude/t057-xmas-tile` | `src/components/HomeDailyHub.jsx`, `HomeDailyHub.css`, `src/utils/cardSeason.js`, `tests/unit/cardSeason.unit.mjs` | done: design changes applied, QA ship, tech signed off; deployed to main 11 Dec (D-007) | 2026-12-11 |

Finished rows: `ops/archive/work-board-done-2026.md`.
