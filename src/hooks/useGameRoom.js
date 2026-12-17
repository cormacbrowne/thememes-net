import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getSupabaseClient } from '../supabaseClient';
import {
  MP_AVATARS,
  electHost,
  playersFromPresence,
  sanitizeAvatar,
  sanitizePlayerName,
  shouldAcceptState
} from '../utils/multiplayer/roomCore';
import { makeKeyCache, makeKeyPair, open as openBox, seal as sealBox } from '../utils/multiplayer/sealBox';

const CLIENT_ID_KEY = 'tm_mp_client_v1';
const NAME_KEY = 'tm_mp_name_v1';
const AVATAR_KEY = 'tm_mp_avatar_v1';

function safeSession() {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}
function safeLocal() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function randomId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `mp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** One id per browser tab (sessionStorage), so a reload keeps your seat but two tabs are two players. */
function getClientId() {
  const ss = safeSession();
  let id;
  try {
    id = ss?.getItem(CLIENT_ID_KEY) || null;
  } catch {
    id = null;
  }
  if (!id) {
    id = randomId();
    try {
      ss?.setItem(CLIENT_ID_KEY, id);
    } catch {
      // private mode: a fresh id per load is fine
    }
  }
  return id;
}

/** When this tab first entered the room. Kept across reloads so the host stays the host. */
function getJoinStamp(game, code) {
  const key = `tm_mp_join_${game}_${code}`;
  const ss = safeSession();
  try {
    const saved = Number(ss?.getItem(key));
    if (saved > 0) return saved;
  } catch {
    // ignore
  }
  const now = Date.now();
  try {
    ss?.setItem(key, String(now));
  } catch {
    // ignore
  }
  return now;
}

export function loadMpProfile() {
  const ls = safeLocal();
  let name = null;
  let avatar = null;
  try {
    name = ls?.getItem(NAME_KEY);
    avatar = ls?.getItem(AVATAR_KEY);
    if (!name) {
      const cached = JSON.parse(ls?.getItem('tm_user') || 'null');
      if (cached?.username) name = cached.username;
    }
  } catch {
    // ignore
  }
  const generated = !name || !avatar;
  if (!avatar) avatar = MP_AVATARS[Math.floor(Math.random() * MP_AVATARS.length)];
  const profile = {
    name: sanitizePlayerName(name, `Player${Math.floor(100 + Math.random() * 900)}`),
    avatar: sanitizeAvatar(avatar)
  };
  // Keep a made-up name and icon, so a reload doesn't turn you into someone else.
  if (generated) saveMpProfile(profile);
  return profile;
}

export function saveMpProfile({ name, avatar }) {
  const ls = safeLocal();
  try {
    if (name) ls?.setItem(NAME_KEY, name);
    if (avatar) ls?.setItem(AVATAR_KEY, avatar);
  } catch {
    // ignore
  }
}

/**
 * Realtime game room (Supabase broadcast + presence).
 *
 * - `players`: everyone connected, oldest first. `hostId` = players[0].
 * - `gameState`: last state the host published (null = still in the lobby).
 * - Host only: `publishState(next)` and `setActionHandler(fn)` (fn receives {from, type, data}).
 * - Everyone: `sendAction(type, data)`; on the host this calls the handler directly.
 * - `privacy` (optional, per game): { redact, merge, recover }. The host broadcasts only the
 *   public table and seals each player's secret (e.g. hole cards) to that player's key; a host
 *   that only has the public table (the old one left) calls recover() to carry on fairly.
 */
export function useGameRoom({ game, code, profile, privacy = null }) {
  const [clientId] = useState(getClientId);
  const [joinedAt] = useState(() => getJoinStamp(game, code));
  const [status, setStatus] = useState(() => {
    const client = getSupabaseClient();
    return client && typeof client.channel === 'function' && code ? 'connecting' : 'error';
  });
  const [players, setPlayers] = useState([]);
  const [gameState, setGameState] = useState(null);
  const [clockOffset, setClockOffset] = useState(0);

  const channelRef = useRef(null);
  const subscribedRef = useRef(false);
  const hostIdRef = useRef(null);
  const lastVRef = useRef(-1);
  const stateRef = useRef(null);
  const actionHandlerRef = useRef(null);
  const profileRef = useRef(profile);
  const lastHelloReplyRef = useRef(0);
  const privacyRef = useRef(privacy);
  const playersRef = useRef([]);
  const [publicKey, setPublicKey] = useState(null);
  // This tab's key pair and the keys derived from it (never rendered, never sent except the public half).
  const [vault] = useState(() => {
    const v = { kp: null, keyFor: null };
    v.keyFor = makeKeyCache(() => v.kp?.privateKey);
    return v;
  });
  const sendQueueRef = useRef(Promise.resolve());
  const appliedVRef = useRef(-1);

  useEffect(() => {
    privacyRef.current = privacy;
  }, [privacy, vault]);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  // One key pair per open room, only for games with secrets. The private half never leaves this tab.
  useEffect(() => {
    if (!privacy) return undefined;
    let alive = true;
    makeKeyPair()
      .then((kp) => {
        if (!alive || !kp) return;
        vault.kp = kp;
        setPublicKey(kp.publicKey);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [privacy, vault]);

  const hostId = useMemo(() => electHost(players), [players]);
  const isHost = !!hostId && hostId === clientId;

  useEffect(() => {
    hostIdRef.current = hostId;
  }, [hostId]);

  const sendRaw = useCallback((event, payload) => {
    const ch = channelRef.current;
    if (!ch || !subscribedRef.current) return;
    try {
      ch.send({ type: 'broadcast', event, payload });
    } catch {
      // dropped message: the host re-sends full state regularly
    }
  }, []);

  /** Broadcast a state. With privacy, only the public table goes out, plus one sealed box per player. */
  const sendState = useCallback(
    (state, v) => {
      const pv = privacyRef.current;
      if (!pv || state == null) {
        sendRaw('state', { from: clientId, v, now: Date.now(), state });
        return;
      }
      const { pub, secrets } = pv.redact(state);
      const hostPk = vault.kp?.publicKey || null;
      const roster = playersRef.current;
      sendQueueRef.current = sendQueueRef.current
        .then(async () => {
          const sealed = {};
          if (hostPk) {
            await Promise.all(
              roster.map(async (pl) => {
                if (pl.id === clientId || secrets[pl.id] === undefined || !pl.pk) return;
                const key = await vault.keyFor(pl.pk);
                const box = key ? await sealBox(key, secrets[pl.id]) : null;
                if (box) sealed[pl.id] = box;
              })
            );
          }
          sendRaw('state', { from: clientId, v, now: Date.now(), state: pub, sealed, hostPk });
        })
        .catch(() => {});
    },
    [clientId, sendRaw, vault]
  );

  const publishState = useCallback(
    (next) => {
      lastVRef.current += 1;
      stateRef.current = next;
      setGameState(next);
      sendState(next, lastVRef.current);
    },
    [sendState]
  );

  const republish = useCallback(() => {
    if (stateRef.current == null) return;
    sendState(stateRef.current, lastVRef.current);
  }, [sendState]);

  const setActionHandler = useCallback((fn) => {
    actionHandlerRef.current = fn;
  }, []);

  const sendAction = useCallback(
    (type, data = {}) => {
      const msg = { from: clientId, type: String(type), data, ts: Date.now() };
      if (hostIdRef.current === clientId) {
        actionHandlerRef.current?.(msg);
        return;
      }
      sendRaw('action', msg);
    },
    [clientId, sendRaw]
  );

  const track = useCallback(
    async (p) => {
      const ch = channelRef.current;
      if (!ch || !subscribedRef.current) return;
      try {
        await ch.track({ id: clientId, name: p.name, avatar: p.avatar, joinedAt, ...(publicKey ? { pk: publicKey } : {}) });
      } catch {
        // ignore
      }
    },
    [clientId, joinedAt, publicKey]
  );

  useEffect(() => {
    profileRef.current = profile;
    track(profile);
  }, [profile, track]);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client || typeof client.channel !== 'function' || !code) return undefined;
    const channel = client.channel(`tm-mp:${game}:${code}`, {
      config: { presence: { key: clientId }, broadcast: { self: false, ack: false } }
    });
    channelRef.current = channel;

    const syncPlayers = () => {
      try {
        setPlayers(playersFromPresence(channel.presenceState()));
      } catch {
        setPlayers([]);
      }
    };

    channel
      .on('presence', { event: 'sync' }, syncPlayers)
      .on('presence', { event: 'join' }, syncPlayers)
      .on('presence', { event: 'leave' }, syncPlayers)
      .on('broadcast', { event: 'state' }, ({ payload }) => {
        if (!payload || payload.from === clientId) return;
        if (!shouldAcceptState(payload, { hostId: hostIdRef.current, lastV: lastVRef.current })) return;
        lastVRef.current = Math.max(lastVRef.current, payload.v);
        if (typeof payload.now === 'number') setClockOffset(payload.now - Date.now());
        const pv = privacyRef.current;
        const pub = payload.state ?? null;
        stateRef.current = pub;
        if (!pv || !pub || !pub.redacted) {
          appliedVRef.current = payload.v;
          setGameState(pub);
          return;
        }
        // A host holding only the public table (it reloaded mid-game) carries on fairly.
        if (hostIdRef.current === clientId) {
          const fresh = pv.recover(pub, Date.now());
          lastVRef.current += 1;
          stateRef.current = fresh;
          setGameState(fresh);
          sendState(fresh, lastVRef.current);
          return;
        }
        const v = payload.v;
        const box = payload.sealed && typeof payload.sealed === 'object' ? payload.sealed[clientId] : null;
        const show = (view) => {
          if (v < appliedVRef.current && payload.from !== hostIdRef.current) return;
          appliedVRef.current = v;
          setGameState(view);
        };
        // Trust only the key the elected host put in presence: `from` and `hostPk` are self-declared.
        const hostPk = playersRef.current.find((pl) => pl.id === hostIdRef.current)?.pk || null;
        if (!box || !hostPk || payload.hostPk !== hostPk || !vault.kp) {
          show(pub);
          return;
        }
        vault
          .keyFor(hostPk)
          .then((key) => (key ? openBox(key, box) : undefined))
          .then((secret) => show(secret === undefined ? pub : pv.merge(pub, clientId, secret)))
          .catch(() => show(pub));
      })
      .on('broadcast', { event: 'action' }, ({ payload }) => {
        if (!payload || hostIdRef.current !== clientId) return;
        actionHandlerRef.current?.(payload);
      })
      .on('broadcast', { event: 'hello' }, ({ payload }) => {
        // The host answers every hello. If the elected host itself has no state (it reloaded
        // mid-game), whoever still holds the table sends it back so the game carries on.
        const iAmHost = hostIdRef.current === clientId;
        const hostIsAsking = payload?.from && payload.from === hostIdRef.current && payload.hasState === false;
        if (!iAmHost && !(hostIsAsking && stateRef.current != null)) return;
        const now = Date.now();
        if (now - lastHelloReplyRef.current < 400) return;
        lastHelloReplyRef.current = now;
        republish();
      })
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') {
          subscribedRef.current = true;
          setStatus('open');
          track(profileRef.current);
          sendRaw('hello', { from: clientId, hasState: stateRef.current != null });
        } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') {
          setStatus('error');
        } else if (s === 'CLOSED') {
          subscribedRef.current = false;
        }
      });

    return () => {
      subscribedRef.current = false;
      channelRef.current = null;
      try {
        client.removeChannel(channel);
      } catch {
        // ignore
      }
    };
  }, [game, code, clientId, republish, sendRaw, sendState, track, vault]);

  // A newly elected host (old host left) adopts the latest state it holds, or asks for it.
  useEffect(() => {
    if (!isHost) return;
    const cur = stateRef.current;
    if (cur != null && cur.redacted && privacyRef.current) publishState(privacyRef.current.recover(cur, Date.now()));
    else if (cur != null) republish();
    else sendRaw('hello', { from: clientId, hasState: false });
  }, [isHost, republish, publishState, sendRaw, clientId]);

  // Host: when someone's key arrives (they just joined), send the table again so they get their cards.
  const keySignature = players.map((pl) => pl.pk || '').join(',');
  useEffect(() => {
    if (!isHost || !privacyRef.current || stateRef.current == null) return;
    republish();
  }, [isHost, keySignature, republish]);

  /** Leaving on purpose: rejoining later puts you at the back of the host queue. */
  const forgetSeat = useCallback(() => {
    try {
      safeSession()?.removeItem(`tm_mp_join_${game}_${code}`);
    } catch {
      // ignore
    }
  }, [game, code]);

  return {
    clientId,
    status,
    players,
    hostId,
    isHost,
    gameState,
    clockOffset,
    stateRef,
    publishState,
    republish,
    sendAction,
    setActionHandler,
    forgetSeat
  };
}
