# Handoff H-20261215-02: Craps + Bridge: fit the multiplayer room model

**Paste into:** Antigravity Orchestrator (Neon)
**Thinking level:** high
**Folder / branch:** `../thememes-net-gemini`. Rebase work onto the existing branches `gemini/craps-mp` and `gemini/bridge-mp` (one branch each), after `git fetch origin && git merge origin/main`.

---
### Copy from here

You are working on thememes.net. First read `AGENTS.md` and `GEMINI.md` in the repo root and follow them.

**Goal:** Your craps and bridge engines from H-20261215-01 (waves 5.2 and 5.3) were reviewed. The game logic is good, but neither can go live yet:
- Neither engine plugs into the multiplayer room model.
- Each has a few rule bugs.
- Bridge sends every hand to every player.

Fix them on the same branches so Claude can wire them into the lobby. Poker (`src/utils/multiplayer/mpPokerEngine.js`) is the model to copy:
- `pokerStart(players, now, rng)`
- `pokerReduce(prev, { from, type, data }, now)`, which returns the new state, or `null` to reject.
- `pokerTick(prev, now)`, which the host runs every `tickMs`. Use it for timeouts and auto-moves.
- `pokerSyncPlayers(prev, players)`, which runs when someone joins or leaves.

The host is authoritative. Clients only send actions.

**You may change only these files:**
- `gemini/craps-mp`:
  - `src/utils/multiplayer/mpCrapsEngine.js`
  - `src/components/multiplayer/MpCrapsTable.jsx` and `.css`
  - `tests/unit/crapsEngine.unit.mjs`
  - `docs/ui/craps-mp/`
- `gemini/bridge-mp`:
  - `src/utils/multiplayer/mpBridgeEngine.js`
  - `src/components/multiplayer/MpBridgeTable.jsx` and `.css`
  - `tests/unit/bridgeEngine.unit.mjs`
  - `docs/ui/bridge-mp/`

**Do not touch:** `src/utils/multiplayer/mpGames.js`, `useGameRoom.js`, `MultiplayerRoom.jsx`, `src/App.jsx`, `src/index.css`, `vercel.json`, `index.html`, `package*.json`, `supabase/`, or anything else. Claude does the wiring.

**Steps, craps (`gemini/craps-mp`):**
1. **Come points must settle on every roll** (`mpCrapsEngine.js` around lines 189 and 209). A come point currently never wins or loses on a come-out 7 or on its own number. Add a unit test that fails before your fix.
2. **Add `crapsReduce`, `crapsTick` and `crapsSyncPlayers`** with the signatures above.
   - The reducer rejects (returns `null`) a roll from anyone except the current shooter.
   - **The host rolls the dice with its own `rng`. Never take dice values from the action.**
   - `crapsTick` auto-rolls for, or passes the dice from, a shooter who has been idle past a turn timer (for example 20s). Show the countdown in the table.
   - `crapsSyncPlayers` handles leave and join, and passes the dice on if the shooter leaves.
3. **Table chips, not M$:**
   - The 200 starting stack is per-table play chips. Label it "table chips" everywhere and never call it M$.
   - The table must not touch anyone's MemeDollarz wallet.
   - Remove `validateStakedGamePayout` calls that act on table chips, unless they guard a real M$ wallet payout. There should be none.
4. Make `docs/ui/craps-mp/integration.md` use the handler names that are in the code. It currently says `crapsClearUnresolvedBets`, but the code has `crapsClearComeOutBets`.

**Steps, bridge (`gemini/bridge-mp`):**
1. **Fix the scoring bugs in `mpBridgeEngine.js`, each with a unit test:**
   - Line 259: undoubled undertricks must use the declarer's vulnerability, not `oppVul`.
   - Lines 227–229: the redoubled "insult" bonus is 100, not 150. Redoubled overtricks score at the redoubled rate (200/400), not the doubled rate.
   - Line 328: `bridgeNextDeal` must reset the rubber after `rubberOver`. Give a new rubber 0 games and clear the vulnerability.
2. **Add `bridgeReduce`, `bridgeTick` and `bridgeSyncPlayers`.**
   - Invalid actions return `null`, not `prev`.
   - `bridgeTick` makes **one** bot action per tick (one bid or one card), so people can see the play. Do not finish whole tricks in one step: `bridgeAdvanceBots` does that today.
   - `bridgeSyncPlayers` marks a seat `isBot: true` when its player leaves, and gives the seat back when they return.
3. **Hidden information.** Add `bridgeViewFor(state, playerId)`. It returns a copy of the state that contains:
   - that player's own hand,
   - the dummy's hand, once the opening lead is made,
   - card counts only for the other hands,
   - no deck.

   Claude will send each player only their own view. Add a unit test proving a player's view has no other concealed hands.
4. **Spectators.** `MpBridgeTable.jsx:33` falls back to seat 0, so a spectator sees South's hand. A spectator sees no concealed hands.

**Both games:**
- Keep the existing visuals unless a fix needs a change.
- Reduced motion and lite mode still win.
- All buttons are at least 44px.
- Amber is only for M$, so not for table chips or scores.

**Done when:**
- [ ] `npm run lint`, `npm run build` and `npm run test:unit` pass on both branches.
- [ ] The new unit tests cover:
  - the craps come-point fix,
  - a craps roll from a non-shooter being rejected,
  - the craps idle-shooter tick,
  - each bridge scoring fix,
  - one bridge bot action per tick,
  - the bridge hidden-information view.
- [ ] Screenshots at 390×844 and 1280×800 in each `docs/ui/<slug>/`. Take them with `blockStorage(page)` from `tests/storageStub.js`.
- [ ] Committed on `gemini/craps-mp` and `gemini/bridge-mp`, then pushed to origin. Do not merge, and do not push to main.

**Finish with one HANDOFF REPORT per branch, in the `AGENTS.md` format, tagged "H-20261215-02 / craps" and "H-20261215-02 / bridge".**

### Copy to here
---

## Report
_(paste Gemini's reports here)_

## Review
- tech-lead:
- design-director:
- legal-compliance (craps: play-money dice game):
- qa-reviewer:
