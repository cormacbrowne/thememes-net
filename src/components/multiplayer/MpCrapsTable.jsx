import { useState } from 'react';
import { sfx } from '../../utils/soundEngine';
import { MP_CRAPS, isCrapsBetAllowed } from '../../utils/multiplayer/mpCrapsEngine';
import { TurnTimer } from './MpBits';
import { useHostNow } from '../../hooks/useHostNow';
import './MpCrapsTable.css';

const CHIP_VALUES = [5, 10, 25];

const DIE_PIPS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]]
};

function NeonDieSvg({ value, rolling }) {
  const pips = DIE_PIPS[value] || DIE_PIPS[1];
  return (
    <svg
      viewBox="0 0 100 100"
      className={`tm-craps-die-svg ${rolling ? 'is-rolling' : ''}`}
      aria-label={`Die showing ${value}`}
    >
      <rect x="6" y="6" width="88" height="88" rx="18" className="tm-craps-die-box" />
      {pips.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="8" className="tm-craps-die-pip" />
      ))}
    </svg>
  );
}

export default function MpCrapsTable({
  state,
  me,
  clockOffset = 0,
  sendAction,
  onPlaceBet,
  onRoll,
  onClearBets
}) {
  const [chip, setChip] = useState(10);
  const [rollingAnim, setRollingAnim] = useState(false);
  const now = useHostNow(clockOffset, Boolean(state?.deadline));

  if (!state) return null;
  const mySeat = state.seats.find((s) => s.id === me) || null;
  const shooter = state.seats[state.shooterIdx];
  const amShooter = shooter?.id === me;
  const bets = mySeat?.bets || {};

  const dispatchAction = (type, data, fallbackFn) => {
    if (typeof fallbackFn === 'function') fallbackFn();
    else sendAction?.(type, data);
  };

  const handlePlace = (betType) => {
    if (!mySeat) return;
    sfx.playChipStack?.();
    dispatchAction('bet', { betType, amount: chip }, onPlaceBet ? () => onPlaceBet(betType, chip) : null);
  };

  const handleRollClick = () => {
    sfx.playDice?.();
    setRollingAnim(true);
    window.setTimeout(() => setRollingAnim(false), 320);
    dispatchAction('roll', {}, onRoll);
  };

  const handleClear = () => {
    sfx.playClick?.();
    dispatchAction('clear', {}, onClearBets);
  };

  const comePointEntries = Object.entries(bets.comePoints || {});
  const secsLeft = state.deadline ? Math.max(0, Math.ceil((state.deadline - now) / 1000)) : null;

  return (
    <div className="tm-craps-wrap" data-testid="mp-craps">
      <div className="tm-craps-rails">
        {state.seats.map((seat, idx) => {
          const isShooter = idx === state.shooterIdx;
          const totalOnFelt =
            seat.bets.pass +
            seat.bets.dontPass +
            seat.bets.come +
            seat.bets.odds +
            seat.bets.field +
            Object.values(seat.bets.comePoints || {}).reduce((a, b) => a + b, 0);
          return (
            <div
              key={seat.id}
              className={`tm-craps-seat ${isShooter ? 'is-shooter' : ''} ${seat.id === me ? 'is-me' : ''}`}
            >
              <div className="tm-craps-seat-head">
                <span>{seat.avatar} {seat.name}</span>
                {isShooter && <span className="tm-craps-shooter-tag">SHOOTER</span>}
              </div>
              <div className="tm-craps-seat-meta">
                <span className="tm-craps-chips-val">{seat.stack} chips</span>
                {totalOnFelt > 0 && <span className="tm-craps-bet-sum">On table: {totalOnFelt} chips</span>}
                {seat.away && <span className="tm-craps-away">AWAY</span>}
                {seat.lastResult && <span className="tm-craps-last">{seat.lastResult}</span>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="tm-craps-felt">
        <div className="tm-craps-top-strip">
          <div className={`tm-craps-puck ${state.point ? 'is-on' : ''}`} data-testid="craps-puck">
            {state.point ? `ON • ${state.point}` : 'OFF (COME-OUT)'}
          </div>
          {secsLeft !== null && (
            <div className="tm-craps-clock" data-testid="craps-timer">
              <span>{shooter?.name || 'Shooter'}: {secsLeft}s</span>
              <TurnTimer deadline={state.deadline} totalMs={MP_CRAPS.turnMs} now={now} />
            </div>
          )}
          <div className="tm-craps-numbers">
            {MP_CRAPS.pointNumbers.map((num) => (
              <span key={num} className={`tm-craps-num-box ${state.point === num ? 'is-active' : ''}`}>
                {num}
              </span>
            ))}
          </div>
        </div>

        <div className="tm-craps-dice-row">
          <NeonDieSvg value={state.dice[0]} rolling={rollingAnim} />
          <NeonDieSvg value={state.dice[1]} rolling={rollingAnim} />
          <div className="tm-craps-roll-sum" data-testid="craps-total">
            {state.dice[0] + state.dice[1]}
          </div>
        </div>

        <p className="tm-craps-banner" role="status">{state.banner}</p>

        <div className="tm-craps-board">
          <button
            type="button"
            className="tm-craps-zone is-pass"
            disabled={!mySeat || !isCrapsBetAllowed(state, mySeat, 'pass') || mySeat.stack < chip}
            onClick={() => handlePlace('pass')}
            data-testid="craps-bet-pass"
          >
            <span className="tm-craps-zone-name">PASS LINE</span>
            <span className="tm-craps-zone-sub">7/11 win • 2/3/12 lose</span>
            <span className="tm-craps-chips-val">{bets.pass || 0} chips</span>
          </button>

          <button
            type="button"
            className="tm-craps-zone is-dont"
            disabled={!mySeat || !isCrapsBetAllowed(state, mySeat, 'dontPass') || mySeat.stack < chip}
            onClick={() => handlePlace('dontPass')}
            data-testid="craps-bet-dontpass"
          >
            <span className="tm-craps-zone-name">DON&apos;T PASS</span>
            <span className="tm-craps-zone-sub">2/3 win • Bar 12</span>
            <span className="tm-craps-chips-val">{bets.dontPass || 0} chips</span>
          </button>

          <button
            type="button"
            className="tm-craps-zone is-come"
            disabled={!mySeat || !isCrapsBetAllowed(state, mySeat, 'come') || mySeat.stack < chip}
            onClick={() => handlePlace('come')}
            data-testid="craps-bet-come"
          >
            <span className="tm-craps-zone-name">COME</span>
            <span className="tm-craps-zone-sub">
              {comePointEntries.length > 0
                ? comePointEntries.map(([n, amt]) => `${n}:${amt}c`).join(' ')
                : 'Point phase'}
            </span>
            <span className="tm-craps-chips-val">{bets.come || 0} chips</span>
          </button>

          <button
            type="button"
            className="tm-craps-zone is-odds"
            disabled={!mySeat || !isCrapsBetAllowed(state, mySeat, 'odds') || mySeat.stack < chip}
            onClick={() => handlePlace('odds')}
            data-testid="craps-bet-odds"
          >
            <span className="tm-craps-zone-name">TRUE ODDS</span>
            <span className="tm-craps-zone-sub">Up to 3× behind line</span>
            <span className="tm-craps-chips-val">{bets.odds || 0} chips</span>
          </button>

          <button
            type="button"
            className="tm-craps-zone is-field"
            disabled={!mySeat || !isCrapsBetAllowed(state, mySeat, 'field') || mySeat.stack < chip}
            onClick={() => handlePlace('field')}
            data-testid="craps-bet-field"
          >
            <span className="tm-craps-zone-name">FIELD (1 ROLL)</span>
            <span className="tm-craps-zone-sub">2 pays 2:1 • 3,4,9,10,11 pay 1:1 • 12 pays 3:1</span>
            <span className="tm-craps-chips-val">{bets.field || 0} chips</span>
          </button>
        </div>
      </div>

      <div className="tm-craps-controls">
        <div className="tm-craps-chips">
          {CHIP_VALUES.map((val) => (
            <button
              key={val}
              type="button"
              className={`tm-craps-chip ${chip === val ? 'is-selected' : ''}`}
              onClick={() => setChip(val)}
            >
              {val} chips
            </button>
          ))}
          <button
            type="button"
            className="tm-craps-clear"
            disabled={!mySeat || state.point !== null}
            onClick={handleClear}
          >
            Clear
          </button>
        </div>

        <button
          type="button"
          className="tm-craps-roll-btn"
          disabled={!amShooter}
          onClick={handleRollClick}
          data-testid="craps-roll-btn"
        >
          {amShooter ? '🎲 Roll Dice' : `Waiting for ${shooter?.name || 'Shooter'}`}
        </button>
      </div>

      <p className="tm-craps-note">
        Table chips are per-room play chips only (200 starting stack) — separate from your MemeDollarz wallet, never bought, cashed out, or transferred between players.
      </p>
    </div>
  );
}
