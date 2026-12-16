/**
 * Sealed boxes for multiplayer rooms (T-063 follow-up, 16 Dec 2026).
 *
 * A room is a Supabase broadcast channel: every message reaches every browser in the room,
 * so anything secret (a player's hole cards) must be encrypted to that one player.
 * Each browser makes an ECDH P-256 key pair when it opens a room and shares the public half
 * in presence. The host derives one AES-GCM key per player (ECDH host-private × player-public)
 * and seals that player's secret with it; the player derives the same key from the host's
 * public key. Built-in WebCrypto only: no library, no server.
 *
 * Limits (by design of a host-run room): the host's own browser still holds the full table.
 */

const CURVE = { name: 'ECDH', namedCurve: 'P-256' };
const PK_RE = /^[A-Za-z0-9+/]{86,88}={0,2}$/;

function subtle() {
  const c = globalThis.crypto;
  return c && c.subtle ? c.subtle : null;
}

export function canSeal() {
  return !!subtle();
}

function toB64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 1) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

function fromB64(b64) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i += 1) out[i] = s.charCodeAt(i);
  return out;
}

/** A public key as shared in presence: base64 of the 65-byte uncompressed point. */
export function isValidPublicKey(pk) {
  return typeof pk === 'string' && PK_RE.test(pk);
}

export async function makeKeyPair() {
  const s = subtle();
  if (!s) return null;
  const pair = await s.generateKey(CURVE, false, ['deriveKey']);
  const raw = await s.exportKey('raw', pair.publicKey);
  return { privateKey: pair.privateKey, publicKey: toB64(raw) };
}

/** AES-GCM key shared between my private key and their public key. */
export async function deriveSharedKey(privateKey, theirPublicKey) {
  const s = subtle();
  if (!s || !privateKey || !isValidPublicKey(theirPublicKey)) return null;
  const pub = await s.importKey('raw', fromB64(theirPublicKey), CURVE, false, []);
  return s.deriveKey({ name: 'ECDH', public: pub }, privateKey, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt'
  ]);
}

export async function seal(key, value) {
  const s = subtle();
  if (!s || !key) return null;
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(JSON.stringify(value));
  const ct = await s.encrypt({ name: 'AES-GCM', iv }, key, data);
  return { iv: toB64(iv), ct: toB64(ct) };
}

/** Returns the sealed value, or undefined if the box is missing, tampered with or not for this key. */
export async function open(key, box) {
  const s = subtle();
  if (!s || !key || !box || typeof box.iv !== 'string' || typeof box.ct !== 'string') return undefined;
  try {
    const pt = await s.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.ct));
    return JSON.parse(new TextDecoder().decode(pt));
  } catch {
    return undefined;
  }
}

/** Caches derived keys by the other side's public key (deriving costs a few ms). */
export function makeKeyCache(getPrivateKey) {
  const cache = new Map();
  return async (theirPublicKey) => {
    if (!isValidPublicKey(theirPublicKey)) return null;
    if (cache.has(theirPublicKey)) return cache.get(theirPublicKey);
    const p = deriveSharedKey(getPrivateKey(), theirPublicKey).catch(() => null);
    cache.set(theirPublicKey, p);
    if (cache.size > 64) cache.delete(cache.keys().next().value);
    return p;
  };
}
