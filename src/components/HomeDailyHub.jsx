import { useCallback, useEffect, useMemo, useState } from 'react';
import BattleHeroCard from './BattleHeroCard';
import CaptionedImage from './CaptionedImage';
import HouseBadge from './HouseBadge';
import { fetchBattleState, entryCaption } from '../utils/dailyCaptionBattle';
import { AI_BATTLE_IMAGE_LABEL, isAiBattleImage, memeUsesAiPicture } from '../utils/battleImages';
import { isHouseItem } from '../utils/house';
import { pickHomeBest } from '../utils/homeBest';
import './HomeDailyHub.css';

/**
 * The Today page. One job: caption today's picture and beat your friends.
 * Promise → today's battle → yesterday's winner → best memes → Make your own / Play.
 */
export default function HomeDailyHub({
  memes = [],
  isLoadingFeed = false,
  battleWindowOpen = false,
  onOpenBattle,
  onOpenMeme,
  onBrowse,
  onCreate,
  onPlay,
  onActivityRecorded
}) {
  const [battleState, setBattleState] = useState(null);

  // Loads on arrival, and again when the battle window closes (people enter, edit and vote in there).
  useEffect(() => {
    if (battleWindowOpen) return undefined;
    let alive = true;
    fetchBattleState().then((res) => {
      if (alive) setBattleState((prev) => (res?.ok || !prev ? res : prev));
    });
    return () => {
      alive = false;
    };
  }, [battleWindowOpen]);

  const refresh = useCallback(async () => {
    const res = await fetchBattleState();
    if (res?.ok) setBattleState(res);
    return res;
  }, []);

  const previous = battleState?.previous || null;
  const winner = previous?.top?.[0] || null;
  const best = useMemo(() => pickHomeBest(memes), [memes]);

  return (
    <div className="tm-daily-hub" data-testid="home-daily-hub">
      <p className="tm-today-promise">
        One picture. Your best line. <strong>Can you beat your friends?</strong>
      </p>

      <BattleHeroCard
        battleState={battleState}
        onRefresh={refresh}
        onOpenBattle={onOpenBattle}
        onActivityRecorded={onActivityRecorded}
      />

      {winner && previous.image_url && (
        <section className="tm-today-section" aria-labelledby="tm-today-winner" data-testid="home-yesterday-winner">
          <div className="tm-today-head">
            <h2 id="tm-today-winner">Yesterday’s winner</h2>
            <a href="/hall-of-fame">Hall of Fame</a>
          </div>
          <button type="button" className="tm-today-winner" onClick={() => onOpenBattle?.('results')}>
            <CaptionedImage
              src={previous.image_url}
              top={winner.top_text || ''}
              bottom={winner.bottom_text || ''}
              alt={`Yesterday’s winning caption: ${entryCaption(winner)}`}
            />
            <span className="tm-today-winner-by">
              👑 @{winner.author_name}
              {isAiBattleImage(previous.image_url) && <small>{AI_BATTLE_IMAGE_LABEL}</small>}
            </span>
          </button>
        </section>
      )}

      {!isLoadingFeed && best.items.length > 0 && (
        <section className="tm-today-section" aria-labelledby="tm-today-best" data-testid="home-best">
          <div className="tm-today-head">
            <h2 id="tm-today-best">{best.title}</h2>
            <button type="button" onClick={onBrowse}>
              Browse all
            </button>
          </div>
          <div className="tm-today-grid">
            {best.items.map((meme) => {
              const isVideo = meme.media_type === 'video';
              const src = isVideo ? meme.poster_url : meme.image_url;
              return (
                <button key={meme.id} type="button" className="tm-today-meme" onClick={() => onOpenMeme?.(meme)}>
                  <span className="tm-today-meme-media">
                    {src ? <img src={src} alt="" loading="lazy" decoding="async" /> : null}
                    {isVideo && (
                      <span className="tm-today-meme-play" aria-hidden="true">
                        ▶
                      </span>
                    )}
                  </span>
                  <span className="tm-today-meme-copy">
                    <strong>{meme.title || 'Untitled meme'}</strong>
                    <small>
                      @{meme.author_name} {isHouseItem(meme) && <HouseBadge />}
                      {memeUsesAiPicture(meme) && <span> · {AI_BATTLE_IMAGE_LABEL}</span>}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <nav className="tm-today-links" aria-label="More to do">
        <button type="button" onClick={onCreate} data-testid="home-make-your-own">
          <strong>Make your own</strong>
          <span>Your photo or a template</span>
        </button>
        <button type="button" onClick={onPlay} data-testid="home-play">
          <strong>Play</strong>
          <span>Quick meme games</span>
        </button>
      </nav>
    </div>
  );
}
