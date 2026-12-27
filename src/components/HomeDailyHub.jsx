import { useEffect, useState } from 'react';
import BattleHeroCard from './BattleHeroCard';
import WeeklyBountyCard from './WeeklyBountyCard';
import { fetchBattleState, entryCaption } from '../utils/dailyCaptionBattle';
import { getLocalDateKey, getPuzzleNumber, loadGuessState } from '../utils/guessTheMeme';
import { isCardSeason, isNewYearCardSeason } from '../utils/cardSeason';
import './HomeDailyHub.css';

/**
 * Plan 2.7 — Top daily hub on mobile & left rail on desktop:
 * 1. Today's Caption Battle hero card
 * 2. Yesterday's winner strip (link to results & /hall-of-fame)
 * 3. Daily Guess the Meme tile (showing streak / solved count if played)
 */
export default function HomeDailyHub({ onOpenBattle, onOpenGuess, onOpenGame, onAcceptBounty, onClaimBountyPrize }) {
  const [battleState, setBattleState] = useState(null);
  const [guessInfo] = useState(() => {
    const today = getLocalDateKey();
    const state = loadGuessState(today);
    const doneToday = Array.isArray(state.dailyResults) && state.dailyResults.length >= 5;
    const solvedToday = doneToday ? state.dailyResults.filter((r) => r?.won).length : 0;
    return {
      puzzleNumber: getPuzzleNumber(today),
      streak: state.streak || 0,
      doneToday,
      solvedToday
    };
  });

  useEffect(() => {
    let alive = true;
    fetchBattleState().then((res) => {
      if (alive) setBattleState(res);
    });
    return () => {
      alive = false;
    };
  }, []);

  const winner = battleState?.previous?.top?.[0] || null;

  return (
    <div className="tm-daily-hub" data-testid="home-daily-hub">
      <BattleHeroCard
        battleState={battleState}
        hideInlineWinner
        onOpenBattle={onOpenBattle}
      />

      {/* Featured 3D Game Spotlight — instant 1-tap hook for first-time visitors */}
      <button
        type="button"
        className="tm-daily-guess-tile tm-featured-game-tile"
        data-testid="home-featured-game-tile"
        onClick={() => (onOpenGame ? onOpenGame('snowball') : window.location.assign('/games/snowball-knockdown'))}
      >
        <div className="tm-daily-guess-left">
          <span className="tm-daily-guess-badge tm-featured-badge">❄️ NEW 3D GAME · SNOWBALL KNOCKDOWN</span>
          <strong className="tm-daily-guess-title">
            Knock down 3D neon towers in as few throws as possible
          </strong>
          <span className="tm-daily-guess-sub">
            12+ stages · Cryo Core chain blasts · Daily 3-Stage Challenge
          </span>
        </div>
        <span className="tm-btn tm-daily-guess-cta tm-featured-cta">
          Play 3D →
        </span>
      </button>

      <WeeklyBountyCard onAcceptBounty={onAcceptBounty} onClaimPrize={onClaimBountyPrize} />

      {/* Yesterday's winner strip */}
      <div className="tm-yesterday-strip" data-testid="home-yesterday-winner">
        {winner ? (
          <button
            type="button"
            className="tm-yesterday-main"
            onClick={() => onOpenBattle?.('results')}
          >
            <span className="tm-yesterday-kicker">👑 YESTERDAY’S WINNER</span>
            <span className="tm-yesterday-quote">
              <strong>@{winner.author_name}</strong> “{entryCaption(winner)}”
            </span>
          </button>
        ) : (
          <button
            type="button"
            className="tm-yesterday-main"
            onClick={() => onOpenBattle?.('results')}
          >
            <span className="tm-yesterday-kicker">👑 YESTERDAY’S WINNER</span>
            <span className="tm-yesterday-quote">
              Battle crowns are awarded daily at 9:00 UK time
            </span>
          </button>
        )}
        <a href="/hall-of-fame" className="tm-yesterday-hof-link">
          Hall of Fame →
        </a>
      </div>

      {/* Daily Guess the Meme tile */}
      <button
        type="button"
        className="tm-daily-guess-tile"
        data-testid="home-daily-guess-tile"
        onClick={onOpenGuess}
      >
        <div className="tm-daily-guess-left">
          <span className="tm-daily-guess-badge">🎯 DAILY GUESS THE MEME · #{guessInfo.puzzleNumber}</span>
          <strong className="tm-daily-guess-title">
            {guessInfo.doneToday
              ? `Today solved: ${guessInfo.solvedToday}/5`
              : 'Name 5 pixelated memes — 3 lives, clearer each miss'}
          </strong>
          <span className="tm-daily-guess-sub">
            {guessInfo.streak > 0
              ? `🔥 Your streak: ${guessInfo.streak} day${guessInfo.streak === 1 ? '' : 's'}`
              : 'Build a daily streak & share your score grid'}
          </span>
        </div>
        <span className="tm-btn tm-daily-guess-cta">
          {guessInfo.doneToday ? 'View →' : 'Play →'}
        </span>
      </button>
      {/* T-057: Seasonal card tile (Christmas Dec 1–25, 2027 New Year's Dec 26–Jan 7) */}
      {isCardSeason() && (() => {
        const ny = isNewYearCardSeason();
        return (
          <a
            href="/cards/christmas"
            className="tm-daily-guess-tile tm-xmas-card-tile"
            data-testid="home-xmas-card-tile"
            aria-label={ny ? 'Make a 2027 New Year meme card' : 'Make a meme Christmas card'}
          >
            <div className="tm-daily-guess-left">
              <span className="tm-daily-guess-badge">
                {ny ? '🎆 2027 NEW YEAR’S CARDS' : '🎄 MEME CHRISTMAS CARDS'}
              </span>
              <strong className="tm-daily-guess-title">
                {ny ? 'Make a funny 2027 New Year card & send the link' : 'Make a funny card and send the link'}
              </strong>
              <span className="tm-daily-guess-sub">
                {ny
                  ? 'Pick a 2027 picture, add neon stickers & your joke, send on WhatsApp'
                  : 'Pick a picture, write the joke, send it on WhatsApp'}
              </span>
            </div>
            <span className="tm-btn tm-daily-guess-cta tm-xmas-card-cta">Make one →</span>
          </a>
        );
      })()}
    </div>
  );
}
