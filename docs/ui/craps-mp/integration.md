# Multiplayer Craps — Integration Notes (`gemini/craps-mp`)

This wave ships standalone `mpCrapsEngine.js`, `MpCrapsTable.jsx`, `MpCrapsTable.css`, and `tests/unit/crapsEngine.unit.mjs` without touching `App.jsx`, `mpGames.js`, `useGameRoom.js`, or `MultiplayerRoom.jsx`.

## Room Engine Contract (`mpCrapsEngine.js`)
- `crapsStart(players, now?)`
- `crapsReduce(prev, { from, type, data }, now?, rng?)` — returns `null` to reject invalid moves or rolls from non-shooters; host always rolls dice with its own `rng` (`data` dice ignored).
- `crapsTick(prev, now?, rng?)` — passes dice if shooter is away past `awayActMs`, or auto-rolls when `deadline` (`turnMs = 20000`) expires.
- `crapsSyncPlayers(prev, players, now?)` — handles leave/join and passes dice clockwise if the shooter leaves.
- Direct helpers: `crapsPlaceBet(state, playerId, betType, amount)`, `crapsClearComeOutBets(state, playerId)`, `crapsRoll(state, rng?, now?)`, `crapsApplyRoll(state, d1, d2, now?)`.

## Component Contract (`MpCrapsTable.jsx`)
```jsx
<MpCrapsTable
  state={crapsState}
  me={myPlayerId}
  clockOffset={clockOffset}
  sendAction={sendAction}
/>
```
(Also accepts legacy `onPlaceBet`, `onRoll`, `onClearBets` callbacks.)

## Lobby & Route Wiring (for Claude Side)
- Add `{ id: 'craps', viewMode: 'craps', title: 'Neon Craps', minPlayers: 2, maxPlayers: 4, tickMs: 400, publishOnAction: true, start: crapsStart, reduce: crapsReduce, tick: crapsTick, sync: crapsSyncPlayers }` to `src/utils/multiplayer/mpGames.js`.
- Render `MpCrapsTable` inside `MultiplayerRoom.jsx` when `state.game === 'craps'`.
- Economy compliance: uses **per-table play chips** (`200` starting stack) only — separate from MemeDollarz wallets, zero `validateStakedGamePayout` calls, zero player-to-player transfers.
