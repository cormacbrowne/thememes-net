import { useState } from 'react';
import { sfx } from '../../utils/soundEngine';
import {
  BRIDGE_STRAINS,
  SUIT_SYMBOLS,
  bridgeLegalCards,
  calculateHcp,
  isBridgeBidLegal
} from '../../utils/multiplayer/mpBridgeEngine';
import './MpBridgeTable.css';

function BridgeCard({ card, hidden = false, playable = false, compact = false, onClick }) {
  if (hidden || !card) {
    return <span className={`tm-br-card is-back ${compact ? 'is-compact' : ''}`}>TM</span>;
  }
  return (
    <button
      type="button"
      className={`tm-br-card ${card.isRed ? 'is-red' : 'is-black'} ${playable ? 'is-playable' : ''} ${compact ? 'is-compact' : ''}`}
      disabled={!playable}
      onClick={onClick}
    >
      <span className="tm-br-rank">{card.rank}</span>
      <span className="tm-br-suit">{SUIT_SYMBOLS[card.suit]}</span>
    </button>
  );
}

export default function MpBridgeTable({ state, me, onBid, onPlayCard, onNewDeal }) {
  const [showHelper, setShowHelper] = useState(false);

  if (!state) return null;
  const myIdx = Math.max(0, state.seats.findIndex((s) => s.id === me));
  const seatAtOffset = (offset) => ({
    seat: state.seats[(myIdx + offset) % 4],
    idx: (myIdx + offset) % 4
  });

  const left = seatAtOffset(1);
  const partner = seatAtOffset(2);
  const right = seatAtOffset(3);
  const hero = seatAtOffset(0);

  const isAuction = state.phase === 'bidding';
  const myTurn = state.turnIdx === hero.idx;
  const dummyTurnForDeclarer =
    state.phase === 'play' &&
    state.contract?.declarerIdx === hero.idx &&
    state.turnIdx === state.contract?.dummyIdx;

  const heroLegal = new Set(myTurn && state.phase === 'play' ? bridgeLegalCards(state, hero.idx).map((c) => c.id) : []);
  const dummyLegal = new Set(
    dummyTurnForDeclarer ? bridgeLegalCards(state, partner.idx).map((c) => c.id) : []
  );

  const partnerIsDummy = state.contract?.dummyIdx === partner.idx && state.dummyRevealed;
  const heroHcp = calculateHcp(hero.seat.hand);

  const renderOppPod = ({ seat, idx }, label) => {
    const isTurn = state.turnIdx === idx && (state.phase === 'bidding' || state.phase === 'play');
    return (
      <div className={`tm-br-seat ${isTurn ? 'is-turn' : ''}`}>
        <div className="tm-br-seat-head">
          <span>{seat.avatar} {seat.dir} • {seat.name}</span>
          {idx === state.dealerIdx && <span className="tm-br-dealer">D</span>}
        </div>
        <div className="tm-br-seat-sub">{seat.hand.length} cards • {label}</div>
      </div>
    );
  };

  return (
    <div className="tm-br-wrap" data-testid="mp-bridge">
      <div className="tm-br-scorebar">
        <div className="tm-br-score-pair">
          <span className="tm-br-pair-name">N–S</span>
          <span>Below {state.score.NS.below} • Above {state.score.NS.above} • G:{state.score.NS.games}</span>
        </div>
        <div className="tm-br-contract-pill">
          {state.contract
            ? `${state.contract.level}${SUIT_SYMBOLS[state.contract.strain]}${state.contract.redoubled ? ' XX' : state.contract.doubled ? ' X' : ''} (${state.seats[state.contract.declarerIdx].dir})`
            : 'AUCTION'}
        </div>
        <div className="tm-br-score-pair">
          <span className="tm-br-pair-name">E–W</span>
          <span>Below {state.score.EW.below} • Above {state.score.EW.above} • G:{state.score.EW.games}</span>
        </div>
        <button
          type="button"
          className="tm-br-help-btn"
          onClick={() => setShowHelper((v) => !v)}
          data-testid="bridge-help-toggle"
        >
          {showHelper ? 'Hide Bid Guide' : 'How to Bid'}
        </button>
      </div>

      {showHelper && (
        <div className="tm-br-helper" data-testid="bridge-help-box">
          <strong>Quick Bidding Guide (Work Count):</strong> A=4, K=3, Q=2, J=1. Open <strong>1-Suit</strong> with 12–14 pts &amp; longest suit; open <strong>1NT</strong> with 15–17 balanced; aim for <strong>3NT / 4♥ / 4♠</strong> with ~25 combined pts.
        </div>
      )}

      <div className="tm-br-compass">
        <div className={`tm-br-partner ${state.turnIdx === partner.idx ? 'is-turn' : ''}`}>
          <div className="tm-br-seat-head">
            <span>{partner.seat.avatar} {partner.seat.dir} • {partner.seat.name} (Partner{partnerIsDummy ? ' / DUMMY' : ''})</span>
            {partner.idx === state.dealerIdx && <span className="tm-br-dealer">D</span>}
          </div>
          {partnerIsDummy ? (
            <div className="tm-br-hand is-dummy" data-testid="bridge-dummy-hand">
              {partner.seat.hand.map((card) => (
                <BridgeCard
                  key={card.id}
                  card={card}
                  compact
                  playable={dummyLegal.has(card.id)}
                  onClick={() => {
                    sfx.playCardFlip?.();
                    onPlayCard?.(card.id);
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="tm-br-seat-sub">{partner.seat.hand.length} cards face-down until opening lead</div>
          )}
        </div>

        <div className="tm-br-mid-row">
          {renderOppPod(left, 'Left Opp')}

          <div className="tm-br-felt">
            <div className="tm-br-trick-grid">
              {[0, 1, 2, 3].map((slot) => {
                const entry = state.trick[slot];
                return (
                  <div key={slot} className="tm-br-trick-slot">
                    {entry ? (
                      <>
                        <span className="tm-br-trick-dir">{entry.dir}</span>
                        <BridgeCard card={entry.card} compact />
                      </>
                    ) : (
                      <span className="tm-br-trick-empty">·</span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="tm-br-tricks-tally">Tricks N-S {state.tricksWon.NS} — {state.tricksWon.EW} E-W</div>
            <div className="tm-br-banner" role="status">{state.banner}</div>
          </div>

          {renderOppPod(right, 'Right Opp')}
        </div>
      </div>

      {isAuction && (
        <div className="tm-br-bidbox" data-testid="bridge-bidbox">
          <div className="tm-br-bid-history">
            Recent bids: {state.bids.slice(-5).map((b) => `${b.dir}:${b.bid}`).join(' • ') || 'None yet'}
          </div>
          <div className="tm-br-bid-actions">
            <button
              type="button"
              className="tm-br-bid-btn is-pass"
              disabled={!isBridgeBidLegal(state, hero.idx, 'PASS')}
              onClick={() => {
                sfx.playToggle?.();
                onBid?.('PASS');
              }}
            >
              PASS
            </button>
            <button
              type="button"
              className="tm-br-bid-btn"
              disabled={!isBridgeBidLegal(state, hero.idx, 'X')}
              onClick={() => onBid?.('X')}
            >
              DOUBLE (X)
            </button>
            <button
              type="button"
              className="tm-br-bid-btn"
              disabled={!isBridgeBidLegal(state, hero.idx, 'XX')}
              onClick={() => onBid?.('XX')}
            >
              REDOUBLE (XX)
            </button>
          </div>
          <div className="tm-br-bid-grid">
            {[1, 2, 3, 4, 5, 6, 7].map((lvl) =>
              BRIDGE_STRAINS.map((strain) => {
                const code = `${lvl}${strain}`;
                const legal = isBridgeBidLegal(state, hero.idx, code);
                return (
                  <button
                    key={code}
                    type="button"
                    className={`tm-br-bid-cell ${legal ? 'is-legal' : ''}`}
                    disabled={!legal}
                    onClick={() => {
                      sfx.playToggle?.();
                      onBid?.(code);
                    }}
                  >
                    {lvl}{SUIT_SYMBOLS[strain]}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {(state.phase === 'handOver' || state.phase === 'rubberOver') && (
        <div className="tm-br-handover">
          <p>{state.lastResult?.summary}</p>
          <button type="button" className="tm-br-deal-btn" onClick={() => onNewDeal?.()}>
            {state.phase === 'rubberOver' ? 'New Rubber' : 'Deal Next Hand'}
          </button>
        </div>
      )}

      <div className={`tm-br-hero ${myTurn ? 'is-turn' : ''}`}>
        <div className="tm-br-seat-head">
          <span>{hero.seat.avatar} {hero.seat.dir} • {hero.seat.name} (YOU)</span>
          <span className="tm-br-hcp">HCP: {heroHcp}</span>
        </div>
        <div className="tm-br-hand" data-testid="bridge-hero-hand">
          {hero.seat.hand.map((card) => (
            <BridgeCard
              key={card.id}
              card={card}
              playable={heroLegal.has(card.id)}
              onClick={() => {
                sfx.playCardFlip?.();
                onPlayCard?.(card.id);
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
