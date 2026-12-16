import { describe, expect, it } from 'vitest';
import {
  thousandMergeSecret,
  thousandRecover,
  thousandRedact,
  thousandReduce,
  thousandStart
} from '../../src/utils/thousand/thousandEngine';

const players3 = [
  { id: 'p0', name: 'Alice', avatar: '😎' },
  { id: 'p1', name: 'Bob', avatar: '🦊' },
  { id: 'cpu-1', name: 'Robo Rita', avatar: '🤖', bot: true }
];

const players2 = [
  { id: 'p0', name: 'Alice', avatar: '😎' },
  { id: 'p1', name: 'Bob', avatar: '🦊' }
];

describe('1000 privacy: what the host broadcasts', () => {
  it('the public table hides all hands and face-down musiks while keeping counts and omitting bot secrets', () => {
    const st = thousandStart(players3, 1000);
    const { pub, secrets } = thousandRedact(st);

    expect(pub.redacted).toBe(true);
    pub.seats.forEach((x, idx) => {
      expect(x.hand.length).toBe(st.seats[idx].hand.length);
      expect(x.hand.every((c) => c === null)).toBe(true);
    });
    expect(pub.musik.length).toBe(st.musik.length);
    pub.musik.forEach((pile, idx) => {
      expect(pile.length).toBe(st.musik[idx].length);
      expect(pile.every((c) => c === null)).toBe(true);
    });

    const json = JSON.stringify(pub);
    st.seats.forEach((x) => x.hand.forEach((c) => expect(json).not.toContain(JSON.stringify(c))));
    st.musik.flat().forEach((c) => expect(json).not.toContain(JSON.stringify(c)));

    expect(Object.keys(secrets).sort()).toEqual(['p0', 'p1']); // bots excluded
    expect(secrets.p0.hand).toEqual(st.seats[0].hand);
    expect(secrets.p1.hand).toEqual(st.seats[1].hand);
  });

  it('hides 2-player discards and 3-player gave map publicly, keeping them only in declarer secret', () => {
    let st = thousandStart(players2, 1000);
    // Opener (seat 1) has bid 100; seat 0 passes to close bidding immediately
    const passSeat = st.turn;
    st = thousandReduce(st, { from: st.seats[passSeat].id, type: 'pass' }, 1100);
    const declId = st.seats[st.declarer].id;
    st = thousandReduce(st, { from: declId, type: 'pickMusik', data: { index: 0 } }, 1200);
    const declHand = st.seats[st.declarer].hand;
    st = thousandReduce(
      st,
      { from: declId, type: 'exchange', data: { cards: [declHand[0], declHand[1]], contract: st.contract } },
      1300
    );
    expect(st.phase).toBe('play');
    expect(st.discards.length).toBe(2);

    const { pub, secrets } = thousandRedact(st);
    expect(pub.musikShown).toEqual(st.musikShown); // shown musik stays public per rules
    expect(pub.discards).toEqual([null, null]);
    expect(JSON.stringify(pub)).not.toContain(JSON.stringify(st.discards[0]));
    expect(secrets[declId].discards).toEqual(st.discards);

    const otherId = declId === 'p0' ? 'p1' : 'p0';
    expect(secrets[otherId].discards).toBeUndefined();
  });

  it('a player gets only their own cards back via thousandMergeSecret', () => {
    const st = thousandStart(players3, 1000);
    const { pub, secrets } = thousandRedact(st);
    const mine = thousandMergeSecret(pub, 'p1', secrets.p1);
    expect(mine.seats.find((x) => x.id === 'p1').hand).toEqual(secrets.p1.hand);
    expect(mine.seats.find((x) => x.id === 'p0').hand.every((c) => c === null)).toBe(true);
    expect(mine.seats.find((x) => x.id === 'cpu-1').hand.every((c) => c === null)).toBe(true);
  });

  it('a new host mid-hand cancels the hand fairly (keeping scores) and deals a fresh hand', () => {
    const st = thousandStart(players3, 1000);
    st.seats[0].score = 220;
    st.seats[1].score = 140;
    const { pub } = thousandRedact(st);
    const next = thousandRecover(pub, 5000);

    expect(next.redacted).toBeUndefined();
    expect(next.headline).toMatch(/New host/);
    expect(next.phase).toBe('bidding');
    expect(next.handNo).toBe(st.handNo + 1);
    expect(next.seats[0].score).toBe(220);
    expect(next.seats[1].score).toBe(140);
    next.seats.forEach((x) => {
      expect(x.hand.length).toBe(7);
      expect(x.hand.every((c) => typeof c === 'string' && c.length >= 2)).toBe(true);
    });
    expect(next.musik[0].length).toBe(3);
    expect(next.musik[0].every((c) => typeof c === 'string' && c.length >= 2)).toBe(true);
  });

  it('a new host at handDone keeps the finished hand state intact', () => {
    const st = { ...thousandStart(players3, 1000), phase: 'handDone' };
    const { pub } = thousandRedact(st);
    const next = thousandRecover(pub, 6000);
    expect(next.redacted).toBeUndefined();
    expect(next.phase).toBe('handDone');
  });
});
