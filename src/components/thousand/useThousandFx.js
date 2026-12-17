import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../utils/soundEngine';
import { isJuiceDisabled } from '../../utils/juice';

// State hooks for the 1000 table's visual fun (see ThousandFx.jsx). Decoration only.

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const WEDDING_TITLES = ['JUST MARRIED!', 'THEY SAID YES!', 'ROYAL WEDDING!', 'TILL THE LAST TRICK!'];

/** Fires once for each marriage declared at the table (yours or a CPU's). */
export function useMarriageEvent(state) {
  // A string key, so a new state object for the next card doesn't restart the wedding.
  const decl = state?.trick?.find((x) => x.marriage) || null;
  const key = decl ? `${state.handNo}:${state.trickNo}:${decl.seat}:${decl.marriage}` : null;
  const seenRef = useRef(key);
  const [event, setEvent] = useState(null);
  useEffect(() => {
    if (!key || key === seenRef.current) return undefined;
    seenRef.current = key;
    const [, , seat, suit] = key.split(':');
    const calm = isJuiceDisabled();
    const show = setTimeout(() => {
      setEvent({ key, seat: Number(seat), suit, calm, title: pick(WEDDING_TITLES), vow: Math.random() });
      sfx.playSlotDingDing?.();
    }, 0);
    const pop = calm ? null : setTimeout(() => sfx.playPop?.(3), 380);
    return () => {
      clearTimeout(show);
      if (pop) clearTimeout(pop);
    };
  }, [key]);
  // The hide timer belongs to the event, not to the table state.
  useEffect(() => {
    if (!event) return undefined;
    const id = setTimeout(() => setEvent(null), event.calm ? 2200 : 3400);
    return () => clearTimeout(id);
  }, [event]);
  return [event, () => setEvent(null)];
}

const WIN_QUIPS = ['Mine! 😏', 'Too easy.', 'Thank you very much.', 'Skill. Pure skill.', 'Yoink!', 'Read you like a book.'];
const LOSE_QUIPS = ['Hey! That was mine.', 'Lucky…', 'I let you have that one.', 'Recalculating… 🤖', 'Rude.', 'Noted. 📝'];
const PASS_QUIPS = ['Not with these cards.', 'I’ll sit this one out.', 'Pass. Don’t judge me.', 'Too rich for me.'];

/** Short speech bubbles for CPU players. Returns { [seatIdx]: text }. */
export function useBotQuips(state, meIdx) {
  const [quips, setQuips] = useState({});
  const stateRef = useRef(state);
  const passedRef = useRef(new Set());
  const timersRef = useRef([]);
  useEffect(() => {
    stateRef.current = state;
  });
  // Clear pending bubbles only when the table goes away.
  useEffect(() => () => timersRef.current.forEach(clearTimeout), []);
  const stamp = state
    ? `${state.handNo}:${state.phase}:${state.trickNo}:${state.bid?.value}:${state.turn}`
    : '';
  useEffect(() => {
    const st = stateRef.current;
    if (!st || !stamp) return;
    let seat = -1;
    let text = '';
    if (st.phase === 'trickDone' && st.trickWinner != null && Math.random() < 0.45) {
      const w = st.trickWinner;
      if (st.seats[w]?.bot) {
        seat = w;
        text = pick(WIN_QUIPS);
      } else {
        const sore = st.active.filter((i) => i !== w && st.seats[i]?.bot);
        if (sore.length) {
          seat = pick(sore);
          text = pick(LOSE_QUIPS);
        }
      }
    } else if (st.phase === 'bidding') {
      const passed = st.seats.findIndex(
        (x, i) => x.bot && x.bidState === 'pass' && i !== meIdx && !passedRef.current.has(`${st.handNo}:${i}`)
      );
      if (passed >= 0) {
        passedRef.current.add(`${st.handNo}:${passed}`);
        if (Math.random() < 0.5) {
          seat = passed;
          text = pick(PASS_QUIPS);
        }
      }
    }
    if (seat < 0) return;
    // A beat after the move, like a real player reacting; then it goes away on its own.
    timersRef.current.push(
      setTimeout(() => setQuips((cur) => ({ ...cur, [seat]: text })), 250),
      setTimeout(() => setQuips((cur) => (cur[seat] === text ? { ...cur, [seat]: '' } : cur)), 2450)
    );
    if (timersRef.current.length > 40) timersRef.current = timersRef.current.slice(-20);
  }, [stamp, meIdx]);
  return quips;
}
