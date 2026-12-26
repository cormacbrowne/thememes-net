import { describe, expect, it } from 'vitest';
import { createAuthStorage } from '../../src/utils/authStorage.js';

// mode: 'ok' | 'silent' (storageGuard skips the save) | 'throws' (raw quota error)
function fakeLocal(mode = 'ok') {
  const map = new Map();
  return {
    map,
    mode,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem(k, v) {
      if (this.mode === 'throws') throw new Error('QuotaExceededError');
      if (this.mode === 'ok') map.set(k, v);
    },
    removeItem: (k) => map.delete(k)
  };
}
function fakeIdb(works = true) {
  const map = new Map();
  return {
    map,
    get: async (k) => map.get(k) ?? null,
    set: async (k, v) => (works ? (map.set(k, v), true) : false),
    remove: async (k) => (map.delete(k), works)
  };
}

describe('auth storage (T-075)', () => {
  it('uses localStorage when it works', async () => {
    const local = fakeLocal();
    const idb = fakeIdb();
    const s = createAuthStorage({ getLocal: () => local, idb });
    await s.setItem('k', 'login');
    expect(local.map.get('k')).toBe('login');
    expect(idb.map.size).toBe(0);
  });

  it.each(['silent', 'throws'])('keeps the login for other tabs when storage is full (%s)', async (mode) => {
    const local = fakeLocal(mode);
    local.map.set('k', 'old guest');
    const idb = fakeIdb();
    await createAuthStorage({ getLocal: () => local, idb }).setItem('k', 'login');
    const otherTab = createAuthStorage({ getLocal: () => local, idb });
    expect(await otherTab.getItem('k')).toBe('login');
  });

  it('moves back to localStorage when there is room, leaving no stale copy', async () => {
    const local = fakeLocal('silent');
    const idb = fakeIdb();
    const s = createAuthStorage({ getLocal: () => local, idb });
    await s.setItem('k', 'v1');
    local.mode = 'ok';
    await s.setItem('k', 'v2');
    expect(await s.getItem('k')).toBe('v2');
    expect(idb.map.size).toBe(0);
  });

  it('signing out removes the login everywhere', async () => {
    for (const mode of ['ok', 'silent']) {
      const s = createAuthStorage({ getLocal: () => fakeLocal(mode), idb: fakeIdb() });
      await s.setItem('k', 'login');
      await s.removeItem('k');
      expect(await s.getItem('k')).toBeNull();
    }
  });

  it('falls back to memory when every browser store is blocked', async () => {
    const blocked = () => {
      throw new Error('denied');
    };
    const s = createAuthStorage({ getLocal: blocked, idb: fakeIdb(false) });
    await s.setItem('k', 'login');
    expect(await s.getItem('k')).toBe('login');
    await s.removeItem('k');
    expect(await s.getItem('k')).toBeNull();
  });

  it('still returns the new login while a slow save is running', async () => {
    const local = fakeLocal('silent');
    local.map.set('k', 'old guest');
    const idb = fakeIdb();
    let finish;
    idb.set = (k, v) => new Promise((r) => { finish = () => { idb.map.set(k, v); r(true); }; });
    const s = createAuthStorage({ getLocal: () => local, idb });
    const saving = s.setItem('k', 'login');
    expect(await s.getItem('k')).toBe('login');
    finish();
    await saving;
    expect(local.map.has('k')).toBe(false);
    expect(await s.getItem('k')).toBe('login');
  });

  it('prefers the new login over an older saved one when saving fails', async () => {
    const idb = fakeIdb(false);
    idb.map.set('k', 'old');
    const s = createAuthStorage({ getLocal: () => fakeLocal('silent'), idb });
    await s.setItem('k', 'login');
    expect(await s.getItem('k')).toBe('login');
  });
});
