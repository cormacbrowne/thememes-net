import { useEffect, useMemo, useRef, useState } from 'react';
import BattleCountdown from './BattleCountdown';
import CaptionedImage from './CaptionedImage';
import HouseBadge from './HouseBadge';
import { supabase } from '../supabaseClient';
import {
  castBattleVote,
  entriesToVoteOn,
  entryCaption,
  fetchBattleState,
  submitBattleEntry
} from '../utils/dailyCaptionBattle';
import { AI_BATTLE_IMAGE_LABEL, isAiBattleImage } from '../utils/battleImages';
import { track, trackFeatureUseOnce } from '../utils/analytics';
import { shareBattle } from '../utils/battleShare';
import {
  battleActivityLine,
  comeBackLine,
  getPickReveal,
  loadPicks,
  markRevealSeen,
  recordBattlePick
} from '../utils/battlePicks';
import './BattleHeroCard.css';

const REVEALED_THIS_VISIT = new Set();

/**
 * "Today's Caption Battle" on the Today page: type a caption straight onto the picture (no sign-up),
 * see it at once, vote on others with one tap, then send a challenge link.
 */
export default function BattleHeroCard({ battleState = null, onRefresh, onOpenBattle, onActivityRecorded }) {
  const [topText, setTopText] = useState('');
  const [bottomText, setBottomText] = useState('');
  const bottomInputRef = useRef(null);
  const [entering, setEntering] = useState(false);
  const [entryMsg, setEntryMsg] = useState(null); // { type: 'ok'|'error', text: string }
  const [localState, setLocalState] = useState(null);
  // Fresh data from the page (e.g. after the battle window closes) replaces what we kept locally.
  const [seenBattleState, setSeenBattleState] = useState(battleState);
  if (battleState !== seenBattleState) {
    setSeenBattleState(battleState);
    setLocalState(null);
  }
  const [seed, setSeed] = useState('anon');
  const [busy, setBusy] = useState(false);
  const [votedIds, setVotedIds] = useState(() => new Set());
  const [feedback, setFeedback] = useState(null); // { type: 'ok'|'skip'|'error'|'auth', text: string }
  const [revealDismissed, setRevealDismissed] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase?.auth?.getSession?.().then(({ data }) => {
      if (alive && data?.session?.user?.id) setSeed(data.session.user.id);
    });
    return () => {
      alive = false;
    };
  }, []);

  const state = localState || battleState;
  const battle = state?.battle;
  // T-050: "did my pick win yesterday?" (device-only). Marked seen as soon as it shows,
  // so it won't come back next visit; REVEALED_THIS_VISIT keeps it up for this visit
  // even when the battle state refreshes.
  const previous = state?.previous;
  const reveal = useMemo(
    () => (revealDismissed ? null : getPickReveal(previous, loadPicks(), REVEALED_THIS_VISIT)),
    [previous, revealDismissed]
  );
  useEffect(() => {
    if (!reveal?.battleId) return;
    REVEALED_THIS_VISIT.add(reveal.battleId);
    markRevealSeen(reveal.battleId);
  }, [reveal?.battleId]);
  const dismissReveal = () => {
    if (reveal) REVEALED_THIS_VISIT.delete(reveal.battleId);
    setRevealDismissed(true);
  };

  const approvedEntries = useMemo(
    () => (Array.isArray(state?.entries) ? state.entries.filter((e) => e.status === 'approved') : []),
    [state]
  );
  const voteQueue = useMemo(() => (state ? entriesToVoteOn(state, seed) : []), [state, seed]);
  const featuredEntry = voteQueue[0] || null;
  const myVoteSet = useMemo(() => {
    const s = new Set((state?.myVotes || []).map(String));
    votedIds.forEach((id) => s.add(String(id)));
    return s;
  }, [state, votedIds]);

  const topStandings = useMemo(() => {
    if (!state?.showTotals) return [];
    return [...approvedEntries]
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, 2);
  }, [approvedEntries, state?.showTotals]);

  if (state && !battle) {
    return (
      <section className="tm-battle-hero tm-battle-hero-none" aria-label="Today's Caption Battle" data-testid="battle-hero">
        <p>
          {state.ok
            ? 'No battle is live right now. The next picture arrives at 9:00 UK time.'
            : 'Today’s picture didn’t load. Check your connection and try again.'}
        </p>
        {!state.ok && (
          <button type="button" className="tm-btn" onClick={() => onRefresh?.()}>
            Try again
          </button>
        )}
      </section>
    );
  }

  const myEntry = state?.myEntry || null;
  const captionMax = state?.captionMax || 120;
  // Both lines share one limit, the same as in the full battle window.
  const used = topText.trim().length + bottomText.trim().length;
  const tooLong = used > captionMax;

  const handleEnter = async (e) => {
    e.preventDefault();
    if (entering || !battle || !used || tooLong) return;
    setEntering(true);
    setEntryMsg(null);
    const res = await submitBattleEntry({ battleId: battle.id, topText, bottomText, captionMax });
    if (!res.ok) {
      setEntering(false);
      setEntryMsg({ type: 'error', text: res.message || 'Could not submit your caption.' });
      return;
    }
    onActivityRecorded?.('battle_entry');
    const refreshed = await fetchBattleState();
    const entry = refreshed?.myEntry || { top_text: topText.trim(), bottom_text: bottomText.trim(), status: res.status };
    setLocalState({ ...(refreshed?.ok ? refreshed : state), myEntry: entry });
    setEntering(false);
    setEntryMsg({
      type: 'ok',
      text:
        res.status === 'pending'
          ? 'Saved! A moderator will check it before others can see it.'
          : 'You’re in! Now challenge your friends to beat it.'
    });
  };

  const handleChallenge = async () => {
    const { result, url } = await shareBattle(battle);
    if (result === 'copied') setEntryMsg({ type: 'ok', text: 'Challenge link copied. Paste it in your group chat.' });
    if (result === 'manual') setEntryMsg({ type: 'ok', text: url });
  };

  const handleQuickVote = async (entry, funny) => {
    if (!entry || busy) return;
    setBusy(true);
    const res = await castBattleVote(entry.id, funny);
    setBusy(false);
    if (!res.ok) {
      if (res.error === 'sign_in_required') {
        setFeedback({
          type: 'auth',
          text: 'Sign in required to cast a vote right now.'
        });
      } else {
        setFeedback({
          type: 'error',
          text: res.message || 'Could not record your vote.'
        });
      }
      return;
    }
    recordBattlePick(battle?.id, entry.id, funny, { isHouse: Boolean(entry.is_house) });
    if (reveal) dismissReveal();
    if (funny) {
      track('battle_vote', { battle: String(battle?.id || ''), surface: 'hero_card' });
      setVotedIds((prev) => new Set([...prev, String(entry.id)]));
    }
    const refreshed = await fetchBattleState();
    if (refreshed?.ok) {
      setLocalState(refreshed);
    } else if (state) {
      const idStr = String(entry.id);
      setLocalState({
        ...state,
        myVotes: funny ? [...(state.myVotes || []), idStr] : state.myVotes || [],
        mySkips: !funny ? [...(state.mySkips || []), idStr] : state.mySkips || [],
        votesNeeded: funny ? Math.max(0, (state.votesNeeded || 0) - 1) : state.votesNeeded || 0
      });
    }
    const nextState = refreshed?.ok ? refreshed : state;
    const needed = nextState?.showTotals
      ? 'Live standings unlocked!'
      : nextState?.votesNeeded > 0
        ? `${nextState.votesNeeded} more ${nextState.votesNeeded === 1 ? 'vote' : 'votes'} to unlock standings.`
        : '';
    setFeedback({
      type: funny ? 'ok' : 'skip',
      text: funny
        ? `✓ Vote counted for "${entryCaption(entry)}"! ${needed} ${comeBackLine(battle?.ends_at)}`.replace(/\s+/g, ' ').trim()
        : 'Skipped — next caption loaded.'
    });
  };

  return (
    <section className="tm-battle-hero" aria-label="Today's Caption Battle" data-testid="battle-hero">
      <div className="tm-battle-hero-media">
        {battle ? (
          <CaptionedImage
            src={battle.image_url}
            top={myEntry ? myEntry.top_text || '' : topText.trim()}
            bottom={myEntry ? myEntry.bottom_text || '' : bottomText.trim()}
            alt={`Today's caption battle: ${battle.title}`}
            priority
          />
        ) : (
          <div className="tm-battle-hero-skeleton" aria-hidden="true" />
        )}
      </div>
      <div className="tm-battle-hero-body">
        {reveal && (
          <div className={`tm-battle-hero-reveal is-${reveal.outcome}`} role="status" data-testid="battle-hero-reveal">
            <span className="tm-battle-hero-reveal-text">
              {reveal.outcome === 'won' && '🎯 Your pick won yesterday’s battle!'}
              {reveal.outcome === 'placed' &&
                `${reveal.rank === 2 ? '🥈 ' : reveal.rank === 3 ? '🥉 ' : '🏅 '}Your pick came #${reveal.rank} yesterday.`}
              {reveal.outcome === 'lost' && reveal.winner && (
                <>
                  Your pick didn’t win yesterday. 👑 “{entryCaption(reveal.winner)}” took it.
                </>
              )}
              {reveal.outcome === 'lost' && !reveal.winner && 'Yesterday’s results are in.'}
              {reveal.outcome === 'house' && 'You backed a house caption yesterday. They’re just for fun and can’t win.'}{' '}
              <strong>Pick today’s ↓</strong>
            </span>
            <button type="button" className="tm-battle-hero-reveal-x" onClick={dismissReveal} aria-label="Dismiss yesterday's result">
              ✕
            </button>
          </div>
        )}
        <h2 className="tm-battle-hero-title">{battle ? battle.title : 'Loading today’s battle…'}</h2>
        <div className="tm-battle-hero-stats">
          {battle && <BattleCountdown endsAt={battle.ends_at} prefix="⏳ Closes in " className="tm-battle-hero-stat" />}
          {/* Beside the picture, not on it, so it never covers the bottom line of a caption. */}
          {isAiBattleImage(battle?.image_url) && (
            <span className="tm-battle-hero-stat" data-testid="battle-hero-ai-label">
              {AI_BATTLE_IMAGE_LABEL}
            </span>
          )}
          {battle && state.humanEntryCount > 0 && (
            <span className="tm-battle-hero-stat" data-testid="battle-hero-entries">
              {battleActivityLine(state)}
            </span>
          )}
        </div>

        {battle && !myEntry && (
          <form className="tm-battle-hero-form" onSubmit={handleEnter}>
            <input
              className="tm-input tm-battle-hero-input tm-battle-hero-input-top"
              value={topText}
              onChange={(e) => setTopText(e.target.value)}
              onFocus={() => trackFeatureUseOnce('home caption box')}
              onKeyDown={(e) => {
                // The keyboard's Next key moves to the second line instead of entering half a caption.
                if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                e.preventDefault();
                bottomInputRef.current?.focus();
              }}
              placeholder="Top text"
              aria-label="Top caption for today's picture"
              maxLength={captionMax}
              enterKeyHint="next"
              autoComplete="off"
              data-testid="battle-hero-input"
            />
            <input
              ref={bottomInputRef}
              className="tm-input tm-battle-hero-input"
              value={bottomText}
              onChange={(e) => setBottomText(e.target.value)}
              onFocus={() => trackFeatureUseOnce('home caption box')}
              placeholder="Bottom text (optional)"
              aria-label="Bottom caption for today's picture (optional)"
              maxLength={captionMax}
              enterKeyHint="send"
              autoComplete="off"
              data-testid="battle-hero-input-bottom"
            />
            <button
              type="submit"
              className="tm-btn tm-btn-primary tm-battle-hero-submit"
              disabled={entering || !used || tooLong}
              data-testid="battle-hero-enter"
            >
              {entering ? 'Checking…' : 'Enter'}
            </button>
            {tooLong && (
              <p className="tm-battle-hero-over" role="status">
                Too long: {used}/{captionMax} letters across both lines.
              </p>
            )}
            <p className="tm-battle-hero-fine">
              No sign-up. One entry each. You can edit until the battle closes, but that resets its votes. Most Funny votes
              wins; top 3 get a badge and play-money M$. By entering you agree to the{' '}
              <a href="/rules">House Rules and battle rules</a>.
            </p>
          </form>
        )}

        {battle && myEntry && (
          <div className="tm-battle-hero-mine" data-testid="battle-hero-mine">
            <button type="button" className="tm-btn tm-btn-primary tm-battle-hero-cta" onClick={handleChallenge} data-testid="battle-hero-challenge">
              Challenge your friends
            </button>
            <button type="button" className="tm-btn tm-battle-hero-secondary tm-battle-hero-cta" onClick={() => onOpenBattle?.('enter')}>
              Edit my caption
            </button>
          </div>
        )}

        {entryMsg && (
          <div
            className={`tm-battle-hero-feedback ${entryMsg.type === 'error' ? 'is-error' : ''}`}
            role="status"
            data-testid="battle-hero-entry-msg"
          >
            <span>{entryMsg.text}</span>
          </div>
        )}

        {battle?.house_pick && (
          <p className="tm-battle-hero-judge" data-testid="battle-hero-house-pick">
            <span aria-hidden="true">🏠</span> <strong>House Judge likes:</strong>{' '}
            <span className="tm-battle-hero-judge-caption">“{entryCaption(battle.house_pick)}”</span>{' '}
            <span className="tm-battle-hero-judge-note">Votes still decide. The pick only breaks a tie.</span>
          </p>
        )}

        {battle && state.voteCount === 0 && state.humanEntryCount > 0 && (
          <p className="tm-battle-hero-nudge" data-testid="battle-hero-no-votes">
            No votes yet. Yours could decide it.
          </p>
        )}

        {battle && featuredEntry && (
          <div className="tm-battle-hero-quickvote" data-testid="battle-hero-quickvote">
            <div className="tm-battle-hero-quickvote-head">
              <span className="tm-battle-hero-quickvote-kicker">Funny or not?</span>
              <span className="tm-battle-hero-quickvote-left">{voteQueue.length} to rate</span>
            </div>
            <p className="tm-battle-hero-quickvote-caption">
              “{entryCaption(featuredEntry)}”{' '}
              <span className="tm-battle-hero-quickvote-author">
                — @{featuredEntry.author_name} {featuredEntry.is_house && <HouseBadge />}
              </span>
            </p>
            <div className="tm-battle-hero-quickvote-btns">
              <button
                type="button"
                className="tm-btn tm-battle-hero-secondary tm-battle-hero-qbtn"
                disabled={busy}
                aria-pressed={myVoteSet.has(String(featuredEntry.id))}
                onClick={() => handleQuickVote(featuredEntry, true)}
                data-testid="battle-hero-quick-vote"
              >
                {busy ? 'Voting…' : '😂 Vote Funny'}
              </button>
              <button
                type="button"
                className="tm-btn tm-battle-hero-qskip"
                disabled={busy}
                onClick={() => handleQuickVote(featuredEntry, false)}
                data-testid="battle-hero-quick-skip"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`tm-battle-hero-feedback ${feedback.type === 'error' || feedback.type === 'auth' ? 'is-error' : ''}`}
            role="status"
            aria-live="polite"
            data-testid="battle-hero-feedback"
          >
            <span>{feedback.text}</span>
            {feedback.type === 'auth' && (
              <button type="button" className="tm-battle-hero-feedback-btn" onClick={() => onOpenBattle?.('vote')}>
                Open battle →
              </button>
            )}
          </div>
        )}

        {topStandings.length > 0 && (
          <div className="tm-battle-hero-standings" data-testid="battle-hero-standings">
            <span className="tm-battle-hero-standings-kicker">🏆 Live standings</span>
            {topStandings.map((entry, idx) => (
              <div key={entry.id} className="tm-battle-hero-standing-row">
                <span>
                  #{idx + 1} “{entryCaption(entry)}”
                </span>
                <strong>😂 {entry.score ?? 0}</strong>
              </div>
            ))}
          </div>
        )}

        {battle && approvedEntries.length > 0 && (
          <button
            type="button"
            className="tm-btn tm-battle-hero-secondary tm-battle-hero-cta"
            onClick={() => onOpenBattle?.('vote')}
            data-testid="battle-hero-vote"
          >
            See all captions ({approvedEntries.length})
          </button>
        )}
      </div>
    </section>
  );
}
