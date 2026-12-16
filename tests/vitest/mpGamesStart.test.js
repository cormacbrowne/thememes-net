import { describe, expect, it } from 'vitest';
import { MP_GAMES } from '../../src/utils/multiplayer/mpGames';

// 16 Dec 2026: the room starts every game as def.start(players, now, { bots }). Poker and Neon Serpent
// read their third argument as a shuffle function, so pressing Start crashed the host's tab.
describe('every multiplayer game starts the way the room calls it', () => {
  Object.values(MP_GAMES).forEach((def) => {
    it(`${def.id} starts with the room's arguments`, () => {
      const players = Array.from({ length: def.minPlayers }, (_, i) => ({ id: `p${i}`, name: `Player ${i}`, avatar: '😎' }));
      const st = def.start(players, Date.now(), { bots: 0 });
      expect(st).toBeTruthy();
      expect(st.game || def.id).toBeTruthy();
    });
  });
});
