import { pulse } from '../utils/analytics';
import './BattleLinkChip.css';

/**
 * Engagement 2 (7 Dec 2026): a link from game tables to the Daily Caption Battle,
 * so players who came for the games find the battle and vote.
 */
export default function BattleLinkChip({
  game,
  onOpenBattle,
  hint = 'Pick the funniest caption. One tap to vote.',
  compact = false,
  className = ''
}) {
  if (typeof onOpenBattle !== 'function') return null;
  if (compact) {
    return (
      <button
        type="button"
        className={`tm-battle-link-pill ${className}`.trim()}
        data-testid={`battle-link-${game}`}
        title="Daily Caption Battle: pick the funniest caption"
        onClick={() => {
          pulse('feature_use', { feature: `battle_link_${game}` });
          onOpenBattle();
        }}
      >
        ⚔️ Vote in Caption Battle →
      </button>
    );
  }
  return (
    <button
      type="button"
      className={`tm-battle-link ${className}`.trim()}
      data-testid={`battle-link-${game}`}
      onClick={() => {
        pulse('feature_use', { feature: `battle_link_${game}` });
        onOpenBattle();
      }}
    >
      <span className="tm-battle-link-icon" aria-hidden="true">⚔️</span>
      <span className="tm-battle-link-copy">
        <strong>Daily Caption Battle is live</strong>
        <span>{hint}</span>
      </span>
      <span className="tm-battle-link-go" aria-hidden="true">Vote →</span>
    </button>
  );
}
