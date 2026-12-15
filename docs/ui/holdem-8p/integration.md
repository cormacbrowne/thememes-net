# 8-Player Texas Hold'em — Integration Notes (`gemini/holdem-8p`)

No forbidden files (`src/App.jsx`, `src/utils/multiplayer/mpGames.js`, `src/hooks/useGameRoom.js`, `src/components/multiplayer/MultiplayerRoom.jsx`, `src/index.css`) were modified.

## Wiring Checklist for Claude Side
1. **`src/utils/multiplayer/mpGames.js`**: Update poker entry `maxPlayers: 4` -> `8` and lobby player-count label (`2–8 players`).
2. **`src/hooks/useGameRoom.js`** (optional broadcast throttle hookup):
   ```js
   import { createPokerBroadcastThrottle } from '../utils/multiplayer/mpPokerEngine';
   // Inside room host controller for game === 'poker':
   const throttle = createPokerBroadcastThrottle((nextState) => broadcastState(nextState), 120);
   // Call throttle.push(nextState) for mid-hand ticks/actions; call throttle.reset() on room close.
   ```
   - `createPokerBroadcastThrottle` immediately emits critical transitions (`phase` changes or `handNo` changes) and debounces rapid mid-hand updates within `minIntervalMs` (default `120ms`).
3. **`MpPokerTable` Props (unchanged)**:
   `{ state, me, isHost, hostName, clockOffset, sendAction, onRematch, onLobby, canRematch }`
4. **CSS Cascade Note**: All poker oval layout rules (`tm-mp-pk-arena`, `tm-mp-pk-ring`, `tm-mp-pk-pot-splits`) live inside `src/components/multiplayer/Multiplayer.css` under Poker sections only, leaving `tm-mp-bj-*` (Blackjack 21s) and Worm Wars untouched.
