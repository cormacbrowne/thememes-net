/**
 * Pure Multiplayer Craps engine (2-4 players).
 * Uses per-table play chips only — never touches any MemeDollarz wallet or moves balances between players.
 */

export const MP_CRAPS = Object.freeze({
  minPlayers: 2,
  maxPlayers: 4,
  startStack: 200,
  minBet: 5,
  maxBet: 100,
  turnMs: 20000,
  awayActMs: 1500,
  pointNumbers: [4, 5, 6, 8, 9, 10]
});

const clone = (s) => JSON.parse(JSON.stringify(s));

function makeSeat(player) {
  return {
    id: player.id,
    name: player.name,
    avatar: player.avatar || '🎲',
    stack: MP_CRAPS.startStack,
    away: false,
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

function tableChipReturn(stake, multiplier) {
  if (stake <= 0) return 0;
  return Math.floor(stake * multiplier);
}

function calcPassOddsReturn(stake, point) {
  if (stake <= 0) return 0;
  if (point === 4 || point === 10) return stake * 3;
  if (point === 5 || point === 9) return Math.floor(stake * 2.5);
  if (point === 6 || point === 8) return Math.floor(stake * 2.2);
  return stake * 2;
}

function calcDontPassOddsReturn(stake, point) {
  if (stake <= 0) return 0;
  if (point === 4 || point === 10) return stake + Math.floor(stake / 2);
  if (point === 5 || point === 9) return stake + Math.floor((stake * 2) / 3);
  if (point === 6 || point === 8) return stake + Math.floor((stake * 5) / 6);
  return stake;
}

function nextActiveSeatIdx(seats, fromIdx) {
  const n = seats.length;
  for (let k = 1; k <= n; k += 1) {
    const idx = (fromIdx + k) % n;
    if (!seats[idx].away) return idx;
  }
  return fromIdx;
}

export function crapsStart(players, now = Date.now()) {
  const seats = (players || []).slice(0, MP_CRAPS.maxPlayers).map(makeSeat);
  return {
    game: 'craps',
    seats,
    shooterIdx: 0,
    point: null,
    dice: [3, 4],
    rollSeq: 0,
    phase: 'betting',
    turnStartedAt: now,
    deadline: now + MP_CRAPS.turnMs,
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

function applyPlaceBet(prev, playerId, betType, amount) {
  if (!prev || !Array.isArray(prev.seats)) return null;
  const stake = Math.floor(Number(amount) || 0);
  if (stake < MP_CRAPS.minBet || stake > MP_CRAPS.maxBet) return null;

  const s = clone(prev);
  const seat = s.seats.find((x) => x.id === playerId);
  if (!seat || seat.stack < stake) return null;
  if (!isCrapsBetAllowed(s, seat, betType)) return null;

  if (betType === 'odds') {
    const baseSide = seat.bets.pass > 0 ? 'pass' : 'dontPass';
    const maxOdds = seat.bets[baseSide] * 3;
    if (seat.bets.odds + stake > maxOdds) return null;
    seat.bets.oddsSide = baseSide;
    seat.bets.odds += stake;
  } else {
    if (seat.bets[betType] + stake > MP_CRAPS.maxBet) return null;
    seat.bets[betType] += stake;
  }

  seat.stack -= stake;
  seat.lastResult = `Bet ${stake} chips on ${betType}`;
  return s;
}

export function crapsPlaceBet(prev, playerId, betType, amount) {
  return applyPlaceBet(prev, playerId, betType, amount) || prev;
}

function applyClearComeOutBets(prev, playerId) {
  if (!prev || prev.point !== null || !Array.isArray(prev.seats)) return null;
  const s = clone(prev);
  const seat = s.seats.find((x) => x.id === playerId);
  if (!seat) return null;
  const refund = seat.bets.pass + seat.bets.dontPass + seat.bets.field;
  if (refund <= 0) return null;
  seat.stack += refund;
  seat.bets.pass = 0;
  seat.bets.dontPass = 0;
  seat.bets.field = 0;
  seat.lastResult = `Cleared ${refund} chips`;
  return s;
}

export function crapsClearComeOutBets(prev, playerId) {
  return applyClearComeOutBets(prev, playerId) || prev;
}

export function crapsApplyRoll(prev, dieA, dieB, now = Date.now()) {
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
      if (total === 2) returned += tableChipReturn(fStake, 3);
      else if (total === 12) returned += tableChipReturn(fStake, 4);
      else if (total === 3 || total === 4 || total === 9 || total === 10 || total === 11) {
        returned += tableChipReturn(fStake, 2);
      }
    }

    // Established Come points are always working and settle on every roll (come-out included)
    const cpNums = Object.keys(bets.comePoints || {});
    for (let k = 0; k < cpNums.length; k += 1) {
      const num = Number(cpNums[k]);
      const cStake = bets.comePoints[num] || 0;
      if (total === num) {
        returned += tableChipReturn(cStake, 2);
        delete bets.comePoints[num];
      } else if (total === 7) {
        delete bets.comePoints[num];
      }
    }

    if (isComeOut) {
      if (total === 7 || total === 11) {
        if (bets.pass > 0) {
          returned += tableChipReturn(bets.pass, 2);
          bets.pass = 0;
        }
        bets.dontPass = 0;
      } else if (total === 2 || total === 3 || total === 12) {
        bets.pass = 0;
        if (bets.dontPass > 0) {
          if (total === 12) {
            returned += tableChipReturn(bets.dontPass, 1);
          } else {
            returned += tableChipReturn(bets.dontPass, 2);
          }
          bets.dontPass = 0;
        }
      }
    } else {
      // Pending Come bet
      if (bets.come > 0) {
        const comeStake = bets.come;
        bets.come = 0;
        if (total === 7 || total === 11) {
          returned += tableChipReturn(comeStake, 2);
        } else if (MP_CRAPS.pointNumbers.includes(total)) {
          bets.comePoints[total] = (bets.comePoints[total] || 0) + comeStake;
        }
      }

      // Main Pass / Don't Pass + True Odds
      if (total === prev.point) {
        if (bets.pass > 0) {
          returned += tableChipReturn(bets.pass, 2);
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
          returned += tableChipReturn(bets.dontPass, 2);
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
    seat.lastResult = returned > 0 ? `+${returned} chips` : '';
  }

  s.point = nextPoint;
  if (sevenOut) {
    s.shooterIdx = nextActiveSeatIdx(s.seats, s.shooterIdx);
  }
  s.turnStartedAt = now;
  s.deadline = now + MP_CRAPS.turnMs;

  s.log = [`${shooterName} rolled ${d1}+${d2}=${total} (${s.banner})`, ...(s.log || [])].slice(0, 6);
  return s;
}

export function crapsRoll(prev, rng = Math.random, now = Date.now()) {
  const d1 = 1 + Math.floor(rng() * 6);
  const d2 = 1 + Math.floor(rng() * 6);
  return crapsApplyRoll(prev, d1, d2, now);
}

/**
 * Host reducer for multiplayer rooms: returns updated state, or `null` to reject.
 * Dice are always rolled with the host's `rng`; any dice values in `data` are ignored.
 */
export function crapsReduce(prev, { from, type, data } = {}, now = Date.now(), rng = Math.random) {
  if (!prev || !Array.isArray(prev.seats) || !prev.seats.length) return null;
  const seatIdx = prev.seats.findIndex((x) => x.id === from);
  if (seatIdx < 0) return null;

  if (type === 'bet') {
    return applyPlaceBet(prev, from, data?.betType, data?.amount);
  }
  if (type === 'clear') {
    return applyClearComeOutBets(prev, from);
  }
  if (type === 'roll') {
    if (seatIdx !== prev.shooterIdx) return null;
    return crapsRoll(prev, rng, now);
  }
  return null;
}

/** Host clock: passes dice if the shooter is away, or auto-rolls when the turn timer expires. */
export function crapsTick(prev, now = Date.now(), rng = Math.random) {
  if (!prev || !Array.isArray(prev.seats) || !prev.seats.length) return null;
  const shooter = prev.seats[prev.shooterIdx];
  if (!shooter) return null;

  if (shooter.away && now - (prev.turnStartedAt || 0) >= MP_CRAPS.awayActMs) {
    const nextIdx = nextActiveSeatIdx(prev.seats, prev.shooterIdx);
    if (nextIdx !== prev.shooterIdx && !prev.seats[nextIdx].away) {
      const s = clone(prev);
      s.shooterIdx = nextIdx;
      s.turnStartedAt = now;
      s.deadline = now + MP_CRAPS.turnMs;
      s.banner = `${shooter.name} away — dice passed to ${s.seats[nextIdx].name}.`;
      s.log = [s.banner, ...(s.log || [])].slice(0, 6);
      return s;
    }
  }

  if (prev.deadline && now >= prev.deadline) {
    const rolled = crapsRoll(prev, rng, now);
    rolled.banner = `⏱️ Auto-roll! ${rolled.banner}`;
    return rolled;
  }

  return null;
}

/** Presence changed: mark away/back, seat newcomers, and pass dice if the shooter left. */
export function crapsSyncPlayers(prev, players, now = Date.now()) {
  if (!prev || !Array.isArray(prev.seats)) return null;
  const present = new Map((players || []).map((p) => [p.id, p]));
  let changed = false;
  const s = clone(prev);

  s.seats.forEach((x) => {
    const p = present.get(x.id);
    const away = !p;
    if (Boolean(x.away) !== away) {
      x.away = away;
      changed = true;
    }
    if (p && (p.name !== x.name || p.avatar !== x.avatar)) {
      x.name = p.name;
      x.avatar = p.avatar || '🎲';
      changed = true;
    }
  });

  (players || []).forEach((p) => {
    if (s.seats.length >= MP_CRAPS.maxPlayers) return;
    if (s.seats.some((x) => x.id === p.id)) return;
    s.seats.push(makeSeat(p));
    s.log = [`${p.name} joined the craps table.`, ...(s.log || [])].slice(0, 6);
    changed = true;
  });

  const shooter = s.seats[s.shooterIdx];
  if (shooter?.away) {
    const nextIdx = nextActiveSeatIdx(s.seats, s.shooterIdx);
    if (nextIdx !== s.shooterIdx && !s.seats[nextIdx].away) {
      s.shooterIdx = nextIdx;
      s.turnStartedAt = now;
      s.deadline = now + MP_CRAPS.turnMs;
      s.banner = `${shooter.name} left — ${s.seats[nextIdx].name} has the dice.`;
      changed = true;
    }
  }

  return changed ? s : null;
}
