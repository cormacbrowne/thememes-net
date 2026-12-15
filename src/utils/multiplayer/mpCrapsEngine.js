/**
 * Pure Multiplayer Craps engine (2-4 players).
 * Play-money M$ only settled strictly against the house via validateStakedGamePayout;
 * never moves balances between players.
 */
import { validateStakedGamePayout } from '../tokenEconomy.js';

export const MP_CRAPS = Object.freeze({
  minPlayers: 2,
  maxPlayers: 4,
  startStack: 200,
  minBet: 5,
  maxBet: 100,
  pointNumbers: [4, 5, 6, 8, 9, 10]
});

const clone = (s) => JSON.parse(JSON.stringify(s));

function makeSeat(player) {
  return {
    id: player.id,
    name: player.name,
    avatar: player.avatar || '🎲',
    stack: MP_CRAPS.startStack,
    bets: {
      pass: 0,
      dontPass: 0,
      come: 0,
      odds: 0,
      oddsSide: null, // 'pass' | 'dontPass'
      field: 0,
      comePoints: {}
    },
    lastWon: 0,
    lastResult: ''
  };
}

function settledWin(stake, multiplier) {
  if (stake <= 0) return 0;
  return validateStakedGamePayout({
    stakedTokens: stake,
    rawPayout: Math.floor(stake * multiplier)
  });
}

function calcPassOddsReturn(stake, point) {
  if (stake <= 0) return 0;
  let rawPayout = stake * 2;
  if (point === 4 || point === 10) rawPayout = stake * 3;
  else if (point === 5 || point === 9) rawPayout = Math.floor(stake * 2.5);
  else if (point === 6 || point === 8) rawPayout = Math.floor(stake * 2.2);
  return validateStakedGamePayout({ stakedTokens: stake, rawPayout });
}

function calcDontPassOddsReturn(stake, point) {
  if (stake <= 0) return 0;
  let rawPayout = stake;
  if (point === 4 || point === 10) rawPayout = stake + Math.floor(stake / 2);
  else if (point === 5 || point === 9) rawPayout = stake + Math.floor((stake * 2) / 3);
  else if (point === 6 || point === 8) rawPayout = stake + Math.floor((stake * 5) / 6);
  return validateStakedGamePayout({ stakedTokens: stake, rawPayout });
}

export function crapsStart(players) {
  const seats = (players || []).slice(0, MP_CRAPS.maxPlayers).map(makeSeat);
  return {
    game: 'craps',
    seats,
    shooterIdx: 0,
    point: null,
    dice: [3, 4],
    rollSeq: 0,
    phase: 'betting',
    banner: `${seats[0]?.name || 'Shooter'} is coming out!`,
    log: ['Come-out roll: Pass or Don\'t Pass open.']
  };
}

export function isCrapsBetAllowed(state, seat, betType) {
  if (!state || !seat) return false;
  if (betType === 'pass' || betType === 'dontPass') {
    return state.point === null;
  }
  if (betType === 'come') {
    return state.point !== null;
  }
  if (betType === 'odds') {
    return state.point !== null && (seat.bets.pass > 0 || seat.bets.dontPass > 0);
  }
  if (betType === 'field') {
    return true;
  }
  return false;
}

export function crapsPlaceBet(prev, playerId, betType, amount) {
  if (!prev) return prev;
  const stake = Math.floor(Number(amount) || 0);
  if (stake < MP_CRAPS.minBet || stake > MP_CRAPS.maxBet) return prev;

  const s = clone(prev);
  const seat = s.seats.find((x) => x.id === playerId);
  if (!seat || seat.stack < stake) return prev;
  if (!isCrapsBetAllowed(s, seat, betType)) return prev;

  if (betType === 'odds') {
    const baseSide = seat.bets.pass > 0 ? 'pass' : 'dontPass';
    const maxOdds = seat.bets[baseSide] * 3;
    if (seat.bets.odds + stake > maxOdds) return prev;
    seat.bets.oddsSide = baseSide;
    seat.bets.odds += stake;
  } else {
    if (seat.bets[betType] + stake > MP_CRAPS.maxBet) return prev;
    seat.bets[betType] += stake;
  }

  seat.stack -= stake;
  seat.lastResult = `Bet M$${stake} on ${betType}`;
  return s;
}

export function crapsClearComeOutBets(prev, playerId) {
  if (!prev || prev.point !== null) return prev;
  const s = clone(prev);
  const seat = s.seats.find((x) => x.id === playerId);
  if (!seat) return prev;
  const refund = seat.bets.pass + seat.bets.dontPass + seat.bets.field;
  if (refund <= 0) return prev;
  seat.stack += refund;
  seat.bets.pass = 0;
  seat.bets.dontPass = 0;
  seat.bets.field = 0;
  seat.lastResult = `Cleared M$${refund}`;
  return s;
}

export function crapsApplyRoll(prev, dieA, dieB) {
  if (!prev || !prev.seats.length) return prev;
  const d1 = Math.max(1, Math.min(6, Math.floor(Number(dieA) || 1)));
  const d2 = Math.max(1, Math.min(6, Math.floor(Number(dieB) || 1)));
  const total = d1 + d2;

  const s = clone(prev);
  s.dice = [d1, d2];
  s.rollSeq += 1;
  const isComeOut = s.point === null;
  const shooterName = s.seats[s.shooterIdx]?.name || 'Shooter';

  let nextPoint = s.point;
  let sevenOut = false;

  if (isComeOut) {
    if (MP_CRAPS.pointNumbers.includes(total)) {
      nextPoint = total;
      s.banner = `Point is ON: ${total}!`;
    } else if (total === 7 || total === 11) {
      s.banner = `Natural ${total}! Pass Line wins!`;
    } else {
      s.banner = total === 12 ? 'Craps 12 — Pass loses, Don\'t Pass pushes!' : `Craps ${total}! Don't Pass wins!`;
    }
  } else if (total === s.point) {
    nextPoint = null;
    s.banner = `POINT ${total} HIT! Shooter keeps dice!`;
  } else if (total === 7) {
    sevenOut = true;
    nextPoint = null;
    s.banner = 'SEVEN OUT! Rotating shooter clockwise.';
  } else {
    s.banner = `Rolled ${total} (Point ${s.point})`;
  }

  for (let i = 0; i < s.seats.length; i += 1) {
    const seat = s.seats[i];
    const bets = seat.bets;
    let returned = 0;

    // One-roll Field bet resolves on every roll
    if (bets.field > 0) {
      const fStake = bets.field;
      bets.field = 0;
      if (total === 2) returned += settledWin(fStake, 3);
      else if (total === 12) returned += settledWin(fStake, 4);
      else if (total === 3 || total === 4 || total === 9 || total === 10 || total === 11) {
        returned += settledWin(fStake, 2);
      }
    }

    if (isComeOut) {
      if (total === 7 || total === 11) {
        if (bets.pass > 0) {
          returned += settledWin(bets.pass, 2);
          bets.pass = 0;
        }
        bets.dontPass = 0;
      } else if (total === 2 || total === 3 || total === 12) {
        bets.pass = 0;
        if (bets.dontPass > 0) {
          if (total === 12) {
            // Bar 12 push returns original stake cleanly
            returned += settledWin(bets.dontPass, 1);
          } else {
            returned += settledWin(bets.dontPass, 2);
          }
          bets.dontPass = 0;
        }
      }
    } else {
      // Point phase: Come points first
      const cpNums = Object.keys(bets.comePoints);
      for (let k = 0; k < cpNums.length; k += 1) {
        const num = Number(cpNums[k]);
        const cStake = bets.comePoints[num] || 0;
        if (total === num) {
          returned += settledWin(cStake, 2);
          delete bets.comePoints[num];
        } else if (total === 7) {
          delete bets.comePoints[num];
        }
      }

      // Pending Come bet
      if (bets.come > 0) {
        const comeStake = bets.come;
        bets.come = 0;
        if (total === 7 || total === 11) {
          returned += settledWin(comeStake, 2);
        } else if (MP_CRAPS.pointNumbers.includes(total)) {
          bets.comePoints[total] = (bets.comePoints[total] || 0) + comeStake;
        }
      }

      // Main Pass / Don't Pass + True Odds
      if (total === prev.point) {
        if (bets.pass > 0) {
          returned += settledWin(bets.pass, 2);
          bets.pass = 0;
        }
        if (bets.odds > 0 && bets.oddsSide === 'pass') {
          returned += calcPassOddsReturn(bets.odds, prev.point);
        }
        bets.dontPass = 0;
        bets.odds = 0;
        bets.oddsSide = null;
      } else if (total === 7) {
        bets.pass = 0;
        if (bets.dontPass > 0) {
          returned += settledWin(bets.dontPass, 2);
          bets.dontPass = 0;
        }
        if (bets.odds > 0 && bets.oddsSide === 'dontPass') {
          returned += calcDontPassOddsReturn(bets.odds, prev.point);
        }
        bets.odds = 0;
        bets.oddsSide = null;
      }
    }

    seat.stack += returned;
    seat.lastWon = returned;
    seat.lastResult = returned > 0 ? `+M$${returned}` : '';
  }

  s.point = nextPoint;
  if (sevenOut) {
    s.shooterIdx = (s.shooterIdx + 1) % s.seats.length;
  }

  s.log = [`${shooterName} rolled ${d1}+${d2}=${total} (${s.banner})`, ...(s.log || [])].slice(0, 6);
  return s;
}

export function crapsRoll(prev, rng = Math.random) {
  const d1 = 1 + Math.floor(rng() * 6);
  const d2 = 1 + Math.floor(rng() * 6);
  return crapsApplyRoll(prev, d1, d2);
}
