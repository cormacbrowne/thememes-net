# Multiplayer Rubber Bridge — Integration Notes (`gemini/bridge-mp`)

Standalone engine (`src/utils/multiplayer/mpBridgeEngine.js`), table component (`src/components/multiplayer/MpBridgeTable.jsx`), stylesheet (`src/components/multiplayer/MpBridgeTable.css`), and unit tests (`tests/unit/bridgeEngine.unit.mjs`). Zero forbidden files modified.

## Room Engine Contract (`mpBridgeEngine.js`)
- `bridgeStart(players, now?, rng?)`
- `bridgeReduce(prev, { from, type, data }, now?, rng?)` — returns `null` on invalid moves.
- `bridgeTick(prev, now?)` — performs strictly **one** bot action (one bid or one card play) per tick so players can follow the game.
- `bridgeSyncPlayers(prev, players)` — flips departing humans to bots (`isBot: true`) and restores their seat on return.
- `bridgeViewFor(state, playerId)` — returns a redacted copy per player (or spectator) containing only their own hand, the dummy's hand once revealed after the opening lead, `handCount` for concealed seats, and no `deck`.

## Component Contract (`MpBridgeTable.jsx`)
```jsx
<MpBridgeTable
  state={bridgeViewFor(bridgeState, myPlayerId)}
  me={myPlayerId}
  sendAction={sendAction}
/>
```
(Also accepts legacy `onBid`, `onPlayCard`, `onNewDeal` callbacks. Spectators see no concealed hands and no action buttons.)

## Lobby & Scoring Notes (for Claude Side)
- Add `{ id: 'bridge', viewMode: 'bridge', title: 'Rubber Bridge', minPlayers: 2, maxPlayers: 4, tickMs: 400, publishOnAction: true, start: bridgeStart, reduce: bridgeReduce, tick: bridgeTick, sync: bridgeSyncPlayers }` to `src/utils/multiplayer/mpGames.js`, sending per-player `bridgeViewFor(state, id)`.
- Rubber Bridge uses points only (Below-the-Line, Above-the-Line, Games, Rubber bonus `+700`/`+500`). **No M$ money or stakes.**
