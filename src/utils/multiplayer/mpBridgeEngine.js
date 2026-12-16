/**
 * Pure Multiplayer Rubber Bridge engine (2-4 humans, bots fill empty seats).
 * No money/stakes — Rubber points only.
 */

export const BRIDGE_SEATS = ['S', 'W', 'N', 'E']; // Partners: S+N (NS) vs W+E (EW)
export const BRIDGE_SUITS = ['C', 'D', 'H', 'S'];
export const BRIDGE_STRAINS = ['C', 'D', 'H', 'S', 'NT'];
export const SUIT_SYMBOLS = { C: '♣', D: '♦', H: '♥', S: '♠', NT: 'NT' };
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export const MP_BRIDGE = Object.freeze({
  minPlayers: 2,
  maxPlayers: 4,
  botMs: 900,
  turnMs: 45000
});

const clone = (x) => JSON.parse(JSON.stringify(x));

export function createBridgeDeck(rng = Math.random) {
  const deck = [];
  for (let s = 0; s < BRIDGE_SUITS.length; s += 1) {
    const suit = BRIDGE_SUITS[s];
    for (let r = 0; r < RANKS.length; r += 1) {
      deck.push({
        id: `${RANKS[r]}${suit}`,
        suit,
        rank: RANKS[r],
        value: r + 2,
        isRed: suit === 'D' || suit === 'H'
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

export function calculateHcp(hand = []) {
  let pts = 0;
  for (let i = 0; i < hand.length; i += 1) {
    const v = hand[i].value;
    if (v === 14) pts += 4;
    else if (v === 13) pts += 3;
    else if (v === 12) pts += 2;
    else if (v === 11) pts += 1;
  }
  return pts;
}

export function sideOfSeat(idx) {
  return idx % 2 === 0 ? 'NS' : 'EW';
}

export function fillBridgeSeats(players = []) {
  const seats = Array.from({ length: 4 }, (_, i) => ({
    id: `bot-${BRIDGE_SEATS[i]}`,
    humanId: null,
    dir: BRIDGE_SEATS[i],
    name: `Bot ${BRIDGE_SEATS[i]}`,
    avatar: '🤖',
    isBot: true,
    away: false,
    hand: []
  }));
  const cleanPlayers = players.slice(0, 4);
  if (cleanPlayers.length === 2) {
    [0, 2].forEach((slotIdx, pIdx) => {
      const p = cleanPlayers[pIdx];
      seats[slotIdx] = {
        ...seats[slotIdx],
        id: p.id,
        humanId: p.id,
        name: p.name,
        avatar: p.avatar || '🃏',
        isBot: false,
        away: false
      };
    });
  } else {
    cleanPlayers.forEach((p, idx) => {
      seats[idx] = {
        ...seats[idx],
        id: p.id,
        humanId: p.id,
        name: p.name,
        avatar: p.avatar || '🃏',
        isBot: false,
        away: false
      };
    });
  }
  return seats;
}

function dealHandsToSeats(seats, rng) {
  const deck = createBridgeDeck(rng);
  const suitOrder = { S: 0, H: 1, C: 2, D: 3 };
  seats.forEach((seat, idx) => {
    const slice = deck.slice(idx * 13, idx * 13 + 13);
    slice.sort((a, b) => suitOrder[a.suit] - suitOrder[b.suit] || b.value - a.value);
    seat.hand = slice;
  });
}

export function bridgeStart(players = [], nowOrDealer = Date.now(), rng = Math.random) {
  const isLegacyDealer = typeof nowOrDealer === 'number' && nowOrDealer >= 0 && nowOrDealer < 4;
  const dealerIdx = isLegacyDealer ? nowOrDealer : 0;
  const now = isLegacyDealer ? 0 : Number(nowOrDealer) || Date.now();

  const seats = fillBridgeSeats(players);
  dealHandsToSeats(seats, rng);
  return {
    game: 'bridge',
    phase: 'bidding', // 'bidding' | 'play' | 'handOver' | 'rubberOver'
    seats,
    dealerIdx: dealerIdx % 4,
    turnIdx: (dealerIdx + 1) % 4,
    turnStartedAt: now,
    bids: [],
    contract: null, // { level, strain, doubled, redoubled, declarerIdx, dummyIdx, side }
    dummyRevealed: false,
    trick: [],
    tricksWon: { NS: 0, EW: 0 },
    tricksPlayed: 0,
    score: {
      NS: { below: 0, above: 0, games: 0 },
      EW: { below: 0, above: 0, games: 0 }
    },
    rubberWinner: null,
    banner: `Auction open — ${seats[(dealerIdx + 1) % 4].name} bids first.`,
    lastResult: null
  };
}

export function bidOrderIndex(bid) {
  if (!bid || bid === 'PASS' || bid === 'X' || bid === 'XX') return -1;
  const level = Number(bid[0]);
  const strain = bid.slice(1);
  const sIdx = BRIDGE_STRAINS.indexOf(strain);
  if (level < 1 || level > 7 || sIdx < 0) return -1;
  return (level - 1) * 5 + sIdx;
}

export function getLastContractBid(bids = []) {
  for (let i = bids.length - 1; i >= 0; i -= 1) {
    if (bidOrderIndex(bids[i].bid) >= 0) return bids[i];
  }
  return null;
}

export function isBridgeBidLegal(state, seatIdx, bidStr) {
  if (!state || state.phase !== 'bidding' || state.turnIdx !== seatIdx) return false;
  if (bidStr === 'PASS') return true;
  const lastBidEntry = getLastContractBid(state.bids);
  if (bidStr === 'X') {
    if (!lastBidEntry) return false;
    const isLastOtherSide = sideOfSeat(lastBidEntry.seatIdx) !== sideOfSeat(seatIdx);
    const tail = state.bids.slice(state.bids.lastIndexOf(lastBidEntry) + 1);
    return isLastOtherSide && !tail.some((b) => b.bid === 'X' || b.bid === 'XX');
  }
  if (bidStr === 'XX') {
    if (!lastBidEntry) return false;
    const tail = state.bids.slice(state.bids.lastIndexOf(lastBidEntry) + 1);
    const doubleEntry = tail.find((b) => b.bid === 'X');
    if (!doubleEntry) return false;
    return sideOfSeat(lastBidEntry.seatIdx) === sideOfSeat(seatIdx) && !tail.some((b) => b.bid === 'XX');
  }
  const idx = bidOrderIndex(bidStr);
  if (idx < 0) return false;
  if (!lastBidEntry) return true;
  return idx > bidOrderIndex(lastBidEntry.bid);
}

function applySubmitBid(prev, seatId, bidStr, now = Date.now()) {
  if (!prev || prev.phase !== 'bidding') return null;
  const seatIdx = prev.turnIdx;
  if (prev.seats[seatIdx]?.id !== seatId) return null;
  if (!isBridgeBidLegal(prev, seatIdx, bidStr)) return null;

  const s = clone(prev);
  s.bids.push({ seatIdx, dir: s.seats[seatIdx].dir, bid: bidStr });
  s.turnStartedAt = now;

  // Four initial passes -> passed out hand
  if (s.bids.length === 4 && s.bids.every((b) => b.bid === 'PASS')) {
    s.phase = 'handOver';
    s.lastResult = { summary: 'Passed out (4 passes) — ready for next deal.' };
    s.banner = s.lastResult.summary;
    return s;
  }

  // Three consecutive passes after a contract bid closes the auction
  const lastContract = getLastContractBid(s.bids);
  const trailingPasses = (() => {
    let c = 0;
    for (let i = s.bids.length - 1; i >= 0; i -= 1) {
      if (s.bids[i].bid === 'PASS') c += 1;
      else break;
    }
    return c;
  })();

  if (lastContract && trailingPasses >= 3) {
    const level = Number(lastContract.bid[0]);
    const strain = lastContract.bid.slice(1);
    const winSide = sideOfSeat(lastContract.seatIdx);
    const declarerEntry = s.bids.find(
      (b) => sideOfSeat(b.seatIdx) === winSide && bidOrderIndex(b.bid) >= 0 && b.bid.slice(1) === strain
    );
    const declarerIdx = declarerEntry ? declarerEntry.seatIdx : lastContract.seatIdx;
    const dummyIdx = (declarerIdx + 2) % 4;
    const tail = s.bids.slice(s.bids.lastIndexOf(lastContract) + 1);
    const doubled = tail.some((b) => b.bid === 'X');
    const redoubled = tail.some((b) => b.bid === 'XX');

    s.contract = { level, strain, doubled, redoubled, declarerIdx, dummyIdx, side: winSide };
    s.phase = 'play';
    s.turnIdx = (declarerIdx + 1) % 4; // Opening lead sits left of Declarer
    s.banner = `Contract ${level}${SUIT_SYMBOLS[strain]}${redoubled ? ' XX' : doubled ? ' X' : ''} by ${s.seats[declarerIdx].dir} — ${s.seats[s.turnIdx].name} leads.`;
    return s;
  }

  s.turnIdx = (s.turnIdx + 1) % 4;
  s.banner = `${s.seats[seatIdx].name} bid ${bidStr}. Next: ${s.seats[s.turnIdx].name}.`;
  return s;
}

export function bridgeSubmitBid(prev, seatId, bidStr) {
  return applySubmitBid(prev, seatId, bidStr) || prev;
}

export function bridgeLegalCards(state, seatIdx = state?.turnIdx) {
  if (!state || state.phase !== 'play' || state.turnIdx !== seatIdx) return [];
  const hand = state.seats[seatIdx]?.hand || [];
  if (state.trick.length === 0) return hand;
  const ledSuit = state.trick[0].card.suit;
  const matching = hand.filter((c) => c.suit === ledSuit);
  return matching.length > 0 ? matching : hand;
}

export function scoreFinishedHand(s) {
  const { level, strain, doubled, redoubled, side } = s.contract;
  const oppSide = side === 'NS' ? 'EW' : 'NS';
  const target = 6 + level;
  const made = s.tricksWon[side];
  const vul = s.score[side].games > 0;
  const mult = redoubled ? 4 : doubled ? 2 : 1;

  if (made >= target) {
    const firstTrick = strain === 'NT' ? 40 : (strain === 'C' || strain === 'D' ? 20 : 30);
    const perExtra = strain === 'C' || strain === 'D' ? 20 : 30;
    const belowPts = (firstTrick + Math.max(0, level - 1) * perExtra) * mult;
    const overtricks = made - target;
    const overRate = redoubled ? (vul ? 400 : 200) : doubled ? (vul ? 200 : 100) : perExtra;
    let abovePts = overtricks * overRate;
    if (redoubled) abovePts += 100;
    else if (doubled) abovePts += 50;
    if (level === 6) abovePts += vul ? 750 : 500;
    if (level === 7) abovePts += vul ? 1500 : 1000;

    s.score[side].below += belowPts;
    s.score[side].above += abovePts;

    let note = `${side} made ${level}${SUIT_SYMBOLS[strain]} (+${belowPts} below, +${abovePts} above).`;
    if (s.score[side].below >= 100) {
      s.score[side].games += 1;
      s.score.NS.below = 0;
      s.score.EW.below = 0;
      note += ` GAME WON!`;
      if (s.score[side].games >= 2) {
        const rubberBonus = s.score[oppSide].games === 0 ? 700 : 500;
        s.score[side].above += rubberBonus;
        s.phase = 'rubberOver';
        s.rubberWinner = side;
        s.lastResult = { summary: `${note} RUBBER WON (+${rubberBonus} bonus)!` };
        s.banner = s.lastResult.summary;
        return;
      }
    }
    s.phase = 'handOver';
    s.lastResult = { summary: note };
    s.banner = note;
  } else {
    const down = target - made;
    let penalty = 0;
    if (!doubled && !redoubled) {
      penalty = down * (vul ? 100 : 50);
    } else {
      const factor = redoubled ? 2 : 1;
      for (let u = 1; u <= down; u += 1) {
        if (u === 1) penalty += (vul ? 200 : 100) * factor;
        else if (u <= 3) penalty += (vul ? 300 : 200) * factor;
        else penalty += 300 * factor;
      }
    }
    s.score[oppSide].above += penalty;
    s.phase = 'handOver';
    s.lastResult = { summary: `${side} down ${down} — ${oppSide} scores +${penalty} above!` };
    s.banner = s.lastResult.summary;
  }
}

function applyPlayCard(prev, actorId, cardId, now = Date.now()) {
  if (!prev || prev.phase !== 'play') return null;
  const seatIdx = prev.turnIdx;
  const expectedActorIdx = seatIdx === prev.contract.dummyIdx ? prev.contract.declarerIdx : seatIdx;
  if (prev.seats[expectedActorIdx]?.id !== actorId) return null;

  const legal = bridgeLegalCards(prev, seatIdx);
  const card = legal.find((c) => c.id === cardId);
  if (!card) return null;

  const s = clone(prev);
  const hand = s.seats[seatIdx].hand;
  s.seats[seatIdx].hand = hand.filter((c) => c.id !== cardId);
  s.trick.push({ seatIdx, dir: s.seats[seatIdx].dir, card });
  s.turnStartedAt = now;

  if (!s.dummyRevealed && s.trick.length === 1 && s.tricksPlayed === 0) {
    s.dummyRevealed = true;
  }

  if (s.trick.length < 4) {
    s.turnIdx = (s.turnIdx + 1) % 4;
    s.banner = `${s.seats[seatIdx].dir} played ${card.rank}${SUIT_SYMBOLS[card.suit]}.`;
    return s;
  }

  // Evaluate completed trick
  const trump = s.contract.strain !== 'NT' ? s.contract.strain : null;
  let winEntry = s.trick[0];
  for (let i = 1; i < s.trick.length; i += 1) {
    const cand = s.trick[i];
    const wTrump = trump && winEntry.card.suit === trump;
    const cTrump = trump && cand.card.suit === trump;
    if (cTrump && !wTrump) {
      winEntry = cand;
    } else if (cTrump === wTrump && cand.card.suit === winEntry.card.suit && cand.card.value > winEntry.card.value) {
      winEntry = cand;
    }
  }

  const winSide = sideOfSeat(winEntry.seatIdx);
  s.tricksWon[winSide] += 1;
  s.tricksPlayed += 1;
  s.trick = [];
  s.turnIdx = winEntry.seatIdx;

  if (s.tricksPlayed >= 13) {
    scoreFinishedHand(s);
  } else {
    s.banner = `${winEntry.dir} wins trick (${s.tricksWon.NS}-${s.tricksWon.EW}).`;
  }
  return s;
}

export function bridgePlayCard(prev, actorId, cardId) {
  return applyPlayCard(prev, actorId, cardId) || prev;
}

export function bridgeNextDeal(prev, rng = Math.random, now = Date.now()) {
  if (!prev) return prev;
  const s = clone(prev);
  if (s.phase === 'rubberOver') {
    s.score = {
      NS: { below: 0, above: 0, games: 0 },
      EW: { below: 0, above: 0, games: 0 }
    };
    s.rubberWinner = null;
  }
  const nextDealer = (s.dealerIdx + 1) % 4;
  dealHandsToSeats(s.seats, rng);
  s.dealerIdx = nextDealer;
  s.turnIdx = (nextDealer + 1) % 4;
  s.turnStartedAt = now;
  s.phase = 'bidding';
  s.bids = [];
  s.contract = null;
  s.dummyRevealed = false;
  s.trick = [];
  s.tricksWon = { NS: 0, EW: 0 };
  s.tricksPlayed = 0;
  s.lastResult = null;
  s.banner = `New deal — ${s.seats[s.turnIdx].name} bids first.`;
  return s;
}

export function chooseBotAction(state) {
  if (!state) return null;
  if (state.phase === 'bidding') {
    const seatIdx = state.turnIdx;
    const seat = state.seats[seatIdx];
    if (!seat?.isBot) return null;
    const hcp = calculateHcp(seat.hand);
    if (state.bids.length < 4 && hcp >= 15 && hcp <= 17 && isBridgeBidLegal(state, seatIdx, '1NT')) {
      return { type: 'bid', actorId: seat.id, bid: '1NT' };
    }
    if (hcp >= 12) {
      const counts = { S: 0, H: 0, D: 0, C: 0 };
      seat.hand.forEach((c) => { counts[c.suit] += 1; });
      const bestSuit = BRIDGE_SUITS.slice().reverse().sort((a, b) => counts[b] - counts[a])[0];
      const cand = `1${bestSuit}`;
      if (isBridgeBidLegal(state, seatIdx, cand)) {
        return { type: 'bid', actorId: seat.id, bid: cand };
      }
    }
    return { type: 'bid', actorId: seat.id, bid: 'PASS' };
  }
  if (state.phase === 'play') {
    const seatIdx = state.turnIdx;
    const controllerIdx = seatIdx === state.contract?.dummyIdx ? state.contract.declarerIdx : seatIdx;
    const controller = state.seats[controllerIdx];
    if (!controller?.isBot) return null;
    const legal = bridgeLegalCards(state, seatIdx);
    const chosen = legal[legal.length - 1];
    return chosen ? { type: 'play', actorId: controller.id, cardId: chosen.id } : null;
  }
  return null;
}

export function bridgeAdvanceBots(prev, maxSteps = 16) {
  let cur = prev;
  for (let step = 0; step < maxSteps; step += 1) {
    const act = chooseBotAction(cur);
    if (!act) break;
    cur = act.type === 'bid'
      ? bridgeSubmitBid(cur, act.actorId, act.bid)
      : bridgePlayCard(cur, act.actorId, act.cardId);
  }
  return cur;
}

/** Host reducer: returns updated state, or `null` to reject invalid moves. */
export function bridgeReduce(prev, { from, type, data } = {}, now = Date.now(), rng = Math.random) {
  if (!prev || !Array.isArray(prev.seats)) return null;
  if (type === 'bid') {
    return applySubmitBid(prev, from, data?.bid, now);
  }
  if (type === 'play') {
    return applyPlayCard(prev, from, data?.cardId, now);
  }
  if (type === 'nextDeal' || type === 'rematch') {
    if (prev.phase !== 'handOver' && prev.phase !== 'rubberOver') return null;
    return bridgeNextDeal(prev, rng, now);
  }
  return null;
}

/** Host clock: makes strictly ONE bot action per tick so players can follow the auction & play. */
export function bridgeTick(prev, now = Date.now()) {
  if (!prev || (prev.phase !== 'bidding' && prev.phase !== 'play')) return null;
  if (now - (prev.turnStartedAt || 0) < MP_BRIDGE.botMs) return null;
  const act = chooseBotAction(prev);
  if (!act) return null;
  return act.type === 'bid'
    ? applySubmitBid(prev, act.actorId, act.bid, now)
    : applyPlayCard(prev, act.actorId, act.cardId, now);
}

/** Presence changed: mark departing humans as bots and restore their seat when they return. */
export function bridgeSyncPlayers(prev, players = []) {
  if (!prev || !Array.isArray(prev.seats)) return null;
  const present = new Map((players || []).map((p) => [p.id, p]));
  let changed = false;
  const s = clone(prev);

  s.seats.forEach((seat, idx) => {
    const ownerId = seat.humanId ?? (!seat.isBot ? seat.id : null);
    if (!ownerId) return;
    seat.humanId = ownerId;
    const p = present.get(ownerId);
    if (!p && !seat.isBot) {
      seat.isBot = true;
      seat.away = true;
      seat.name = `Bot ${BRIDGE_SEATS[idx]} (${seat.name.replace(/^Bot [SWNE] \((.*)\)$/, '$1')})`;
      changed = true;
    } else if (p && (seat.isBot || seat.away || seat.name !== p.name || seat.avatar !== (p.avatar || '🃏'))) {
      seat.id = p.id;
      seat.isBot = false;
      seat.away = false;
      seat.name = p.name;
      seat.avatar = p.avatar || '🃏';
      changed = true;
    }
  });

  (players || []).forEach((p) => {
    if (s.seats.some((x) => x.id === p.id || x.humanId === p.id)) return;
    const botIdx = s.seats.findIndex((x) => x.isBot && !x.humanId);
    if (botIdx < 0) return;
    s.seats[botIdx] = {
      ...s.seats[botIdx],
      id: p.id,
      humanId: p.id,
      name: p.name,
      avatar: p.avatar || '🃏',
      isBot: false,
      away: false
    };
    changed = true;
  });

  return changed ? s : null;
}

/**
 * Privacy filter for a specific recipient (or spectator when `playerId` is not seated):
 * keeps only `playerId`'s own hand plus the dummy's hand once revealed, card counts for
 * everyone else, and no deck.
 */
export function bridgeViewFor(state, playerId) {
  if (!state || !Array.isArray(state.seats)) return state;
  const copy = clone(state);
  delete copy.deck;
  const dummyIdx = copy.dummyRevealed ? copy.contract?.dummyIdx : -1;

  copy.seats = copy.seats.map((seat, idx) => {
    const hand = Array.isArray(seat.hand) ? seat.hand : [];
    const handCount = typeof seat.handCount === 'number' ? seat.handCount : hand.length;
    const canSee = seat.id === playerId || idx === dummyIdx;
    return {
      ...seat,
      handCount,
      hand: canSee ? hand : []
    };
  });

  return copy;
}
