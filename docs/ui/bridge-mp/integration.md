# Multiplayer Rubber Bridge — Integration Notes (`gemini/bridge-mp`)

Standalone engine (`src/utils/multiplayer/mpBridgeEngine.js`), table component (`src/components/multiplayer/MpBridgeTable.jsx`), and stylesheet (`src/components/multiplayer/MpBridgeTable.css`). Zero forbidden files modified.

## Component Contract (`MpBridgeTable.jsx`)
```jsx
<MpBridgeTable
  state={bridgeState}
  me={myPlayerId}
  onBid={(bidStr) => dispatch({ type: 'bid', bid: bidStr })}
  onPlayCard={(cardId) => dispatch({ type: 'play', cardId })}
  onNewDeal={() => dispatch({ type: 'deal' })}
/>
```
All actions validate strictly in pure functions:
- `bridgeStart(players, dealerIdx = 0, rng?)`
- `bridgeSubmitBid(state, seatId, bidStr)`
- `bridgePlayCard(state, actorId, cardId)` (accepts Declarer acting when `state.turnIdx === state.dummyIdx`)
- `bridgeAdvanceBots(state)` (loops bot turns cleanly until a human turn or round end)

## Lobby & Scoring Notes (for Claude Side)
- Add `{ id: 'bridge', title: 'Rubber Bridge', minPlayers: 2, maxPlayers: 4 }` to `src/utils/multiplayer/mpGames.js`.
- Rubber Bridge uses points only (Below-the-Line, Above-the-Line, Games, Rubber bonus `+700`/`+500`). **No M$ money or stakes.**
