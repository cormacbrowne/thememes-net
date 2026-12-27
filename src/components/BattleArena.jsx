import { useEffect } from 'react';
import GameShell from './GameShell';
import { sfx } from '../utils/soundEngine';
import { haptic } from '../utils/juice';
import MemeMedia from './MemeMedia';
import { getMemeRarityTier, formatMemeUploadDate } from '../data/starterMemes';
import { checkDailyPerk } from '../utils/memeFeedBridge';
import './BattleArena.css';

export default function BattleArena({
  memes,
  battlePair,
  battleWinner,
  battleStreak,
  championWins,
  crowdAgreement,
  onBattlePick,
  onSkipMatchup,
  onBackToFeed,
  onOpenTheater,
  onOpenBlankStudio
}) {
  useEffect(() => {
    if (!memes || memes.length < 2 || !battlePair?.length) return undefined;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '1' || e.key === 'ArrowLeft') {
        e.preventDefault();
        sfx.playPop?.(2);
        haptic('tap');
        onBattlePick(battlePair[0], 0, e);
      } else if (e.key === '2' || e.key === 'ArrowRight') {
        e.preventDefault();
        sfx.playPop?.(2);
        haptic('tap');
        onBattlePick(battlePair[1], 1, e);
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        sfx.playToggle?.();
        onSkipMatchup();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [battlePair, memes, onBattlePick, onSkipMatchup]);

  if (!memes || memes.length < 2) {
    return (
      <section style={{ padding: '40px 20px', textAlign: 'center' }}>
        <div className="tm-empty-feed-card">
          <div style={{ fontSize: '48px', marginBottom: '8px' }}>⚔️👑</div>
          <h2 style={{ margin: '0 0 8px', fontSize: '22px' }}>
            1v1 Battle Arena Needs at Least 2 User Memes!
          </h2>
          <p style={{ color: 'var(--tm-text-dim)', maxWidth: '480px', margin: '0 auto 16px', fontSize: '14px' }}>
            Currently <strong>{memes?.length || 0}</strong> user-uploaded meme{memes?.length === 1 ? ' is' : 's are'} in the arena. Upload a meme to start head-to-head King of the Hill battles!
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            {onOpenBlankStudio && (
              <button type="button" className="tm-btn tm-btn-primary" onClick={onOpenBlankStudio}>
                + Upload Meme to Arena (+M$3.00 &amp; +120 XP)
              </button>
            )}
            {onBackToFeed && (
              <button type="button" className="tm-btn" onClick={onBackToFeed}>
                ← Back to Feed
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <GameShell
      gameId="battle"
      title="1v1 Meme Arena"
      eyebrow="King of the Hill"
      sharePath="/games/meme-battle-arena"
      showWallet={false}
      fitToScreen={false}
      onBack={onBackToFeed}
      howToPlay={[
        'Tap the funnier meme (or press 1 / ← and 2 / →) to keep it on the throne.',
        'Press S or tap Next Matchup to skip to a fresh pair.',
        'See how closely your picks match the real community upvote totals!'
      ]}
    >
    <section>
      <div style={{ textAlign: 'center', marginTop: '10px', padding: '0 16px' }}>
        <div
          style={{
            maxWidth: '1020px',
            margin: '0 auto 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px'
          }}
        >
          {onBackToFeed && (
            <button type="button" className="tm-btn tm-back-pill" onClick={onBackToFeed}>
              ← Back to Feed
            </button>
          )}
          <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--tm-text-soft)' }}>
            Vote Streak: <strong style={{ color: 'var(--tm-amber)' }}>{battleStreak}🔥</strong>
          </div>
          <button type="button" className="tm-btn" onClick={onSkipMatchup}>
            🎲 Next Matchup
          </button>
        </div>

        <h2 style={{ margin: '0 0 4px', fontSize: '21px', fontWeight: 900 }}>
          ⚔️ KING OF THE HILL: 1v1 MEME ARENA
        </h2>
        <p style={{ margin: 0, color: 'var(--tm-text-dim)', fontSize: '12px' }}>
          Tap the funnier user-uploaded meme! The winner stays on the throne to defend its crown.
        </p>

        {crowdAgreement !== null && (
          <div className="tm-crowd-meter">
            📊 <strong>{crowdAgreement}%</strong> of the real upvotes on these two memes went to your pick
          </div>
        )}
        {checkDailyPerk('arena') && (
          <div style={{ marginTop: '6px', fontSize: '11px', color: 'var(--tm-amber)', fontWeight: 800 }}>
            🎁 2X DAILY ARENA BOOST ACTIVE (Meme Creator Reward)!
          </div>
        )}
      </div>

      <div className="tm-battle-grid">
        {battlePair.map((memeIdx, slotIdx) => {
          const m = memes[memeIdx % memes.length];
          if (!m) return null;
          const isWin = battleWinner === memeIdx;
          const rarity = getMemeRarityTier(m);
          const uploadInfo = formatMemeUploadDate(m.created_at);
          const isReigningKing = slotIdx === 0 && championWins > 0;

          return (
            <div
              key={`${m.id}-${slotIdx}`}
              className={`tm-card tm-holo-card ${rarity.className} tm-battle-card ${
                isWin ? 'winner' : ''
              } ${isReigningKing ? 'reigning-king' : ''}`}
              onClick={(e) => onBattlePick(memeIdx, slotIdx, e)}
            >
              <div className="tm-card-header">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {isReigningKing ? (
                      <span className="tm-king-crown-badge">
                        👑 REIGNING KING ({championWins}W)
                      </span>
                    ) : (
                      <span className="tm-challenger-badge">⚔️ CHALLENGER</span>
                    )}
                    <strong>@{m.author_name}</strong>
                  </span>
                  <span className="tm-upload-date-badge">
                    📅 Uploaded {uploadInfo.dateTime} ({uploadInfo.relative})
                  </span>
                </div>
                <span className="tm-tag">{m.score} PTS</span>
              </div>

              <h3 className="tm-card-title">{m.title}</h3>

              <div className="tm-img-wrap tm-battle-img-wrap">
                {onOpenTheater && (
                  <button
                    type="button"
                    className="tm-theater-QuickBtn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenTheater(m);
                    }}
                    title="Inspect Meme"
                  >
                    🔍
                  </button>
                )}
                <MemeMedia meme={m} mode="swipe" />
              </div>

              <div
                style={{
                  padding: '12px',
                  textAlign: 'center',
                  fontWeight: 900,
                  fontSize: '14px',
                  color: isWin ? 'var(--tm-ok)' : 'var(--tm-amber)'
                }}
              >
                {isWin
                  ? '🏆 CROWN DEFENDED! +XP'
                  : isReigningKing
                  ? '👑 TAP TO KEEP ON THRONE'
                  : '⚔️ TAP TO DETHRONE KING'}
              </div>
            </div>
          );
        })}
      </div>
    </section>
    </GameShell>
  );
}
