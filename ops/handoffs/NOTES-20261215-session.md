# Session notes: 15 Dec 2026 (winter wish list, H-20261215-01)

Branch: `claude/clever-pascal-lvxieh`. Everything below is pushed there.

## Live on main (D-007: reviewed, signed off, QA ship)
| What | Main commit | Notes |
|---|---|---|
| Xmas + New Year 2027 cards: stickers, 200-char message, NY theme | 8e7c474 | card-og shows a theme title and an honest art label; privacy line says card text travels in the link |
| Italo Disco free for everyone, no refunds (Cormac's call) | 8e7c474 | `cosmetics.js` freeDefault |
| Air-walk GIF `public/seed/meme-airwalk-2026.gif` | 8e7c474 | drawn in code from Gemini's character, so no AI label. **Not in the feed yet** (decision 1) |
| Music: Italo default, SOUND ON pill, 64-bar forms, Christmas stations | 6742d14 | audio fix: hooks return every 16 bars, pads quieter |
| Reels: bigger pictures, nothing over the meme | 5d952c0 | Claude rework of Gemini wave 2. Old reels rules in `index.css` left in place (safe; clean up later) |
| MemeCrush TURBO, Vector Void turbo, Sunset Sprint | 9b55765 | flash, photosensitivity and sound-cap fixes |

## Ready to ship, waiting on one QA re-check
- **Hold'em 8 players + Forehead Flash** (`/games/forehead-flash`, new party game) are merged on the branch.
- QA passed Forehead Flash fully. QA blocked hold'em on one bug: the side-pot pills showed on every hand.
- **Fixed** (side pots only show when someone is all-in, plus a test). Lint, build and unit tests pass (248 vitest).
- **Tomorrow:**
  1. Ask `qa-reviewer` to re-check only that fix (MpPokerTable.jsx side pots).
  2. If it passes, push the branch to main.
  3. Then mark T-063 and T-064 (Forehead) shipped on the work board.

## Waiting on Antigravity
- **H-20261215-02** (`ops/handoffs/H-20261215-02-craps-bridge-room-model.md`): craps and bridge need host dice, one bot move per tick, hidden hands and scoring fixes.
- The paste block was given to Cormac on 15 Dec. Paste into Orchestrator (Neon), high thinking.
- When the reports come back: tech-lead review → design → legal (craps) → QA → Claude wires the lobby, router, SEO and sitemap.

## Open follow-ups
- Task card queued: **hide poker hole cards from other players**. This is an old leak; every browser gets the whole deck.
- `gemini/concepts-winter`: concept docs (time capsule, car stat-duel, party pack, AI card) are unreviewed. Read them once Cormac decides items 3–7 below.
- QA notes, not blocking:
  - Sunset car picker and Crush level pills are under 44px.
  - Crush FEVER uses amber.
  - The station picker header is squeezed at 1280.
  - "▶ SOUND" at 390 is not yet checked online.
  - Forehead tilt is not yet tested on a real phone.
- Realtime budget: about 2–4 messages a second per 8-player poker table (≈200 table-hours a month on the free plan). Add to `ops/budget.md`.

## Cormac to decide
1. Air-walk GIF: add it to the feed as a @TheMemesHQ house meme for New Year week? (Recommended. Free.)
2. Craps: play-money only, and legal sign-off before it goes live? (Recommended.)
3. Time capsule: client-only, so the photo never leaves the device? (Recommended. Free.)
4. Drinking games: no, because under-18s use the site. Alcohol-free party pack instead? (Recommended.)
5. AI Christmas card: reuse the ai-caption function unchanged, sign-in only? (Recommended.)
6. MemeMotorZ: rename away from "Trumpz" and use fictional cars only? (Recommended.)

**16 Dec:** all six decisions answered yes, recorded as D-021. Hold'em 8p + Forehead Flash shipped to main (1bac64c).
