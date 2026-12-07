import './GameOverNamePrompt.css';

/**
 * Engagement 1 (7 Dec 2026): shown to anonymous players when a run ends.
 * Picking a name opens sign-up; the anonymous account is upgraded in place,
 * so the scores already played stay with the player.
 */
export default function GameOverNamePrompt({ score = 0, unit = 'pts', anonHandle = '', onPickName, onDismiss }) {
  return (
    <aside
      className="tm-gonp"
      role="dialog"
      aria-labelledby="tm-gonp-title"
      data-testid="game-over-name-prompt"
    >
      <div className="tm-gonp-score" aria-hidden="true">
        <span className="tm-gonp-score-num">{Number(score || 0).toLocaleString()}</span>
        <span className="tm-gonp-score-unit">{unit}</span>
      </div>
      <div className="tm-gonp-copy">
        <h2 id="tm-gonp-title" className="tm-gonp-title">
          Save your score — pick a name
        </h2>
        <p className="tm-gonp-body">
          {anonHandle ? (
            <>Right now you&apos;re <strong>@{anonHandle}</strong>. </>
          ) : null}
          It          Free, takes 20 seconds. Your @handle goes on your scores, never your real name.apos;s free. Your @handle goes on your scores, never your real name.
        </p>
      </div>
      <div className="tm-gonp-actions">
        <button
          type="button"
          className="tm-btn tm-btn-primary tm-gonp-cta"
          data-testid="game-over-name-prompt-cta"
          onClick={onPickName}
        >
          Pick a name
        </button>
        <button
          type="button"
          className="tm-btn tm-gonp-dismiss"
          aria-label="Not now"
          data-testid="game-over-name-prompt-dismiss"
          onClick={onDismiss}
        >
          Not now
        </button>
      </div>
    </aside>
  );
}
