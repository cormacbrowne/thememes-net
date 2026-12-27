import { useMemo } from 'react';
import { Dices } from 'lucide-react';
import { VISIBLE_ARCADE_GAMES, CASINO_GROUP_ID } from '../data/arcadeGamesCatalog';
import { sfx } from '../utils/soundEngine';
import GameIcon from './GameIcon';
import './GameUpNextStrip.css';

const PRIORITY_IDS = ['snowball', 'stackdrop', 'invaders', 'sunset', 'ghostlap', 'defense', 'crossing', 'guess'];

function pickUpNextGames(currentGameId) {
  const pool = VISIBLE_ARCADE_GAMES.filter(
    (g) => g.id !== currentGameId && g.group !== CASINO_GROUP_ID
  );
  if (pool.length === 0) return [];
  const current = VISIBLE_ARCADE_GAMES.find((g) => g.id === currentGameId);
  const picks = [];
  const used = new Set();

  // Always promote the newest 3D games first if not currently playing them
  for (const id of PRIORITY_IDS) {
    if (picks.length >= 2) break;
    const hit = pool.find((g) => g.id === id && !used.has(g.id));
    if (hit) {
      picks.push(hit);
      used.add(hit.id);
    }
  }

  // Add one same-category game for flow
  if (current && current.group !== CASINO_GROUP_ID) {
    const sameGroup = pool.find((g) => g.group === current.group && !used.has(g.id));
    if (sameGroup) {
      picks.push(sameGroup);
      used.add(sameGroup.id);
    }
  }

  // Fill to 3 picks from remaining skill/meme games
  for (const g of pool) {
    if (picks.length >= 3) break;
    if (!used.has(g.id)) {
      picks.push(g);
      used.add(g.id);
    }
  }
  return picks;
}

export default function GameUpNextStrip({ currentGameId = '', onSelectGame = null }) {
  const suggestions = useMemo(() => pickUpNextGames(currentGameId), [currentGameId]);

  const launch = (gameId) => {
    sfx.playToggle?.();
    if (typeof onSelectGame === 'function') {
      onSelectGame(gameId);
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tm-select-game', { detail: { gameId } }));
    }
  };

  const launchRandom = () => {
    const pool = VISIBLE_ARCADE_GAMES.filter(
      (g) => g.id !== currentGameId && g.group !== CASINO_GROUP_ID
    );
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    sfx.playPop?.(2);
    launch(pick.id);
  };

  if (suggestions.length === 0) return null;

  return (
    <nav className="tm-upnext" aria-label="Up next in the arcade">
      <span className="tm-upnext-label">Up next</span>
      <div className="tm-upnext-list">
        {suggestions.map((g) => (
          <button
            key={g.id}
            type="button"
            className="tm-upnext-btn"
            onClick={() => launch(g.id)}
          >
            <GameIcon id={g.id} size={18} />
            <span className="tm-upnext-name">{g.label}</span>
          </button>
        ))}
        <button
          type="button"
          className="tm-upnext-btn is-random"
          onClick={launchRandom}
          title="Jump to a random game"
        >
          <Dices size={15} aria-hidden="true" />
          <span>Random</span>
        </button>
      </div>
    </nav>
  );
}
