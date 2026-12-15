# Multiplayer Craps — Integration Notes (`gemini/craps-mp`)

This wave ships standalone `mpCrapsEngine.js`, `MpCrapsTable.jsx`, and `MpCrapsTable.css` without touching `App.jsx`, `mpGames.js`, or `MultiplayerRoom.jsx`.

## Component Contract (`MpCrapsTable.jsx`)
```jsx
<MpCrapsTable
  state={crapsState}
  me={myPlayerId}
  onPlaceBet={(betType, amount) => dispatch({ type: 'bet', betType, amount })}
  onRoll={() => dispatch({ type: 'roll' })}
  onClearBets={() => dispatch({ type: 'clear' })}
  onNewRound={() => dispatch({ type: 'rematch' })}
/>
```
All engine reducers are also pure:
- `crapsStart(players, rng?)`
- `crapsPlaceBet(state, playerId, betType, amount)` (`'pass' | 'dontPass' | 'come' | 'odds' | 'field'`)
- `crapsClearUnresolvedBets(state, playerId)` (refunds unresolved bets before a Come-Out roll)
- `crapsRoll(state, rng?)` / `crapsApplyRoll(state, d1, d2)`

## Lobby & Route Wiring (for Claude Side)
- Add `{ id: 'craps', title: 'Neon Craps', minPlayers: 2, maxPlayers: 4 }` to `src/utils/multiplayer/mpGames.js`.
- Suggested route / modal tab inside `MultiplayerRoom.jsx` switching on `state.game === 'craps'`.
- Economy compliance: all payouts flow through `validateStakedGamePayout` in `src/utils/tokenEconomy.js`; zero player-to-player balance transfers; M$ play-money only.
