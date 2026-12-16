import { describe, expect, it } from 'vitest';
import { pokerStart, pokerRedact, pokerMergeSecret, pokerRecover, potTotal } from '../../src/utils/multiplayer/mpPokerEngine';
import { makeKeyPair, deriveSharedKey, seal, open, isValidPublicKey } from '../../src/utils/multiplayer/sealBox';
import { playersFromPresence } from '../../src/utils/multiplayer/roomCore';

const players = Array.from({ length: 4 }, (_, i) => ({ id: `p${i}`, name: `Player ${i}`, avatar: '😎' }));

describe('poker privacy: what the host broadcasts', () => {
  it('the public table has no deck and no face-down cards', () => {
    const st = pokerStart(players, 0, () => 0.5);
    const { pub, secrets } = pokerRedact(st);
    expect(pub.deck).toEqual([]);
    expect(pub.redacted).toBe(true);
    pub.seats.forEach((x) => {
      expect(x.hole.length).toBe(2);
      expect(x.hole.every((c) => c === null)).toBe(true);
    });
    const json = JSON.stringify(pub);
    st.seats.forEach((x) => x.hole.forEach((c) => expect(json).not.toContain(JSON.stringify(c))));
    expect(Object.keys(secrets).sort()).toEqual(['p0', 'p1', 'p2', 'p3']);
    expect(secrets.p2).toEqual(st.seats.find((x) => x.id === 'p2').hole);
  });

  it('cards turned face-up at a showdown stay public', () => {
    const st = pokerStart(players, 0, () => 0.5);
    const shown = { ...st, phase: 'showdown', result: { reveal: ['p1'], winners: ['p1'], lines: [] } };
    const { pub, secrets } = pokerRedact(shown);
    expect(pub.seats.find((x) => x.id === 'p1').hole).toEqual(st.seats.find((x) => x.id === 'p1').hole);
    expect(secrets.p1).toBeUndefined();
    expect(pub.seats.find((x) => x.id === 'p0').hole).toEqual([null, null]);
  });

  it('a player gets only their own cards back', () => {
    const st = pokerStart(players, 0, () => 0.5);
    const { pub, secrets } = pokerRedact(st);
    const mine = pokerMergeSecret(pub, 'p3', secrets.p3);
    expect(mine.seats.find((x) => x.id === 'p3').hole).toEqual(secrets.p3);
    expect(mine.seats.find((x) => x.id === 'p0').hole).toEqual([null, null]);
  });

  it('a new host mid-hand returns every bet and deals a fresh hand', () => {
    const st = pokerStart(players, 0, () => 0.5);
    const chipsBefore = st.seats.reduce((n, x) => n + x.chips, 0) + potTotal(st);
    const { pub } = pokerRedact(st);
    const next = pokerRecover(pub, 1000);
    expect(next.redacted).toBeUndefined();
    expect(next.log[next.log.length - 1]).toMatch(/New host/);
    expect(next.phase).toBe('hand');
    expect(next.handNo).toBe(st.handNo + 1);
    expect(next.deck.length).toBeGreaterThan(0);
    next.seats.forEach((x) => expect(x.hole.every((c) => c && c.id)).toBe(true));
    expect(next.seats.reduce((n, x) => n + x.chips, 0) + potTotal(next)).toBe(chipsBefore);
  });
});

describe('sealed boxes', () => {
  it('only the intended player can open their box', async () => {
    const host = await makeKeyPair();
    const alice = await makeKeyPair();
    const eve = await makeKeyPair();
    expect(isValidPublicKey(alice.publicKey)).toBe(true);
    const hostToAlice = await deriveSharedKey(host.privateKey, alice.publicKey);
    const box = await seal(hostToAlice, [{ id: 'AS' }, { id: 'KD' }]);
    const aliceKey = await deriveSharedKey(alice.privateKey, host.publicKey);
    expect(await open(aliceKey, box)).toEqual([{ id: 'AS' }, { id: 'KD' }]);
    const eveKey = await deriveSharedKey(eve.privateKey, host.publicKey);
    expect(await open(eveKey, box)).toBeUndefined();
  });

  it('presence passes on a valid public key and drops junk', async () => {
    const kp = await makeKeyPair();
    const list = playersFromPresence({
      a: [{ id: 'a', name: 'Alpha', avatar: '😎', joinedAt: 1, pk: kp.publicKey }],
      b: [{ id: 'b', name: 'Bravo', avatar: '😎', joinedAt: 2, pk: '<script>' }]
    });
    expect(list[0].pk).toBe(kp.publicKey);
    expect(list[1].pk).toBeUndefined();
  });
});
