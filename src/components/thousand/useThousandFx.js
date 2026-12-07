import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '../../utils/soundEngine';
import { isJuiceDisabled } from '../../utils/juice';

// State hooks for the 1000 table's visual fun (see ThousandFx.jsx). Decoration only.

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const WEDDING_TITLES = ['JUST MARRIED!', 'THEY SAID YES!', 'ROYAL WEDDING!', 'TILL THE LAST TRICK!'];

/** Fires once for each marriage declared at the table (yours or a CPU's). */
export function useMarriageEvent(state) {
  const latest = useMemo(() => {
    const t = state?.trick?.find((x) => x.marriage);
    if (!t) return null;
    return { key: `${state.handNo}:${state.trickNo}:${t.seat}`, seat: t.seat, suit: t.marriage };
  }, [state?.trick, state?.handNo, state?.trickNo]);
  const seenRef = useRef(latest?.key || null);
  const [event, setEvent] = useState(null);
  useEffect(() => {
    if (!latest || latest.key === seenRef.current) return undefined;
    seenRef.current = latest.key;
    const calm = isJuiceDisabled();
    // A fresh event object per marriage; the overlay keys off it.
    setEvent({ ...latest, calm, title: pick(WEDDING_TITLES), vow: Math.random() });
    sfx.playSlotDingDing?.();
    const pop = calm ? null : setTimeout(() => sfx.playPop?.(3), 380);
    const id = setTimeout(() => setEvent(null), calm ? 2200 : 3400);
    return () => {
      clearTimeout(id);
      if (pop) clearTimeout(pop);
    };
  }, [latest]);
  return [event, () => setEvent(null)];
}

const WIN_QUIPS = ['Mine! 😏', 'Too easy.', 'Thank you very much.', 'Skill. Pure skill.', 'Yoink!', 'Read you like a book.'];
const LOSE_QUIPS = ['Hey! That was mine.', 'Lucky…', 'I let you have that one.', 'Recalculating… 🤖', 'Rude.', 'Noted. 📝'];
const PASS_QUIPS = ['Not with these cards.', 'I’ll sit this one out.', 'Pass. Don’t judge me.', 'Too rich for me.'];

/** Short speech bubbles for CPU players. Returns { [seatIdx]: text }. */
export function useBotQuips(state, meIdx) {
  const [quips, setQuips] = useState({});
  const lastRef = useRef('');
  useEffect(() => {
    if (!state) return undefined;
    let seat = -1;
    let text = '';
    const stamp = `${state.handNo}:${state.phase}:${state.trickNo}:${state.bid?.value}:${state.turn}`;
    if (stamp === lastRef.current) return undefined;
    lastRef.current = stamp;
    if (state.phase === 'trickDone' && state.trickWinner != null && Math.random() < 0.45) {
      const w = state.trickWinner;
      if (state.seats[w]?.bot) {
        seat = w;
        text = pick(WIN_QUIPS);
      } else {
        const sore = state.active.filter((i) => i !== w && state.seats[i]?.bot);
        if (sore.length) {
          seat = pick(sore);
          text = pick(LOSE_QUIPS);
        }
      }
    } else if (state.phase === 'bidding') {
      const passed = state.seats.findIndex(
        (x, i) => x.bot && x.bidState === 'pass' && i !== meIdx && !quips[`p${state.handNo}:${i}`]
      );
      if (passed >= 0 && Math.random() < 0.5) {
        seat = passed;
        text = pick(PASS_QUIPS);
      }
    }
    if (seat < 0) return undefined;
    const handNo = state.handNo;
    // A beat after the move, like a real player reacting.
    const show = setTimeout(
      () => setQuips((cur) => ({ ...cur, [seat]: text, [`p${handNo}:${seat}`]: true })),
      250
    );
    const hide = setTimeout(() => setQuips((cur) => ({ ...cur, [seat]: '' })), 2450);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
    // quips is read only to avoid repeating a pass line; it must not re-run the effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, meIdx]);
  return quips;
}
