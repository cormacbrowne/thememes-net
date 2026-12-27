import WeeklyBountyCard from './WeeklyBountyCard';
import HomeFunExtras from './HomeFunExtras';
import LazyCompanionRow from './LazyCompanionRow';
import { isCardSeason, isNewYearCardSeason } from '../utils/cardSeason';
import './PlayExtras.css';

/**
 * Everything fun that used to sit on the home page (27 Dec 2026 plan: home is the caption battle only).
 * Shown under the games on the Play tab.
 */
export default function PlayExtras({ onAcceptBounty, onClaimBountyPrize, onOpenPranks, onOpenSoundboard, onOpenRadio }) {
  const ny = isNewYearCardSeason();
  return (
    <div className="tm-play-extras" data-testid="play-extras">
      <WeeklyBountyCard onAcceptBounty={onAcceptBounty} onClaimPrize={onClaimBountyPrize} />
      {isCardSeason() && (
        <a href="/cards/christmas" className="tm-play-card-tile" data-testid="play-card-tile">
          <strong>{ny ? '🎆 Make a funny 2027 New Year card' : '🎄 Make a funny Christmas card'}</strong>
          <span>Pick a picture, write the joke, send the link →</span>
        </a>
      )}
      <HomeFunExtras onOpenPranks={onOpenPranks} onOpenSoundboard={onOpenSoundboard} onOpenRadio={onOpenRadio} />
      <LazyCompanionRow collapsible />
    </div>
  );
}
