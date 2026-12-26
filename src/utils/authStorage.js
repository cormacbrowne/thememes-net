/**
 * Where supabase-js keeps the login (T-075).
 *
 * localStorage is ~5 MB per site and can be full; storageGuard.js then skips the save without an
 * error, so the login was lost on the next page or tab. This adapter checks that the save really
 * landed and, if not, keeps the login in IndexedDB, which has far more room and is also shared
 * between tabs. Memory is the last resort (login lasts until the page closes).
 *
 * localStorage is read before IndexedDB, so existing logins keep working, and a key only ever lives
 * in one place: a stale copy could bring back an old login.
 */
const DB_NAME = 'tm_auth';
const STORE = 'kv';
const IDB_TIMEOUT_MS = 2000;

/** Runs one IndexedDB request. Resolves { ok, value }; never throws and never hangs. */
function idbRun(mode, action) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (ok, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ ok, value });
    };
    const timer = setTimeout(() => done(false), IDB_TIMEOUT_MS);
    try {
      const open = globalThis.indexedDB.open(DB_NAME, 1);
      open.onupgradeneeded = () => open.result.createObjectStore(STORE);
      open.onerror = () => done(false);
      open.onsuccess = () => {
        const db = open.result;
        try {
          const tx = db.transaction(STORE, mode);
          const req = action(tx.objectStore(STORE));
          // Wait for the whole transaction, so other tabs can read it once we say it is saved.
          tx.oncomplete = () => {
            done(true, req.result);
            db.close();
          };
          tx.onerror = tx.onabort = () => {
            done(false);
            db.close();
          };
        } catch {
          done(false);
          db.close();
        }
      };
    } catch {
      done(false); // IndexedDB missing or blocked
    }
  });
}

export const idbStore = {
  get: async (key) => (await idbRun('readonly', (s) => s.get(key))).value ?? null,
  set: async (key, value) => (await idbRun('readwrite', (s) => s.put(value, key))).ok,
  remove: async (key) => (await idbRun('readwrite', (s) => s.delete(key))).ok
};

function browserLocalStorage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null; // blocked entirely (privacy settings)
  }
}

export function createAuthStorage({ getLocal = browserLocalStorage, idb = idbStore } = {}) {
  const memory = new Map();

  const readLocal = (key) => {
    try {
      return getLocal()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  };
  const writeLocal = (key, value) => {
    try {
      getLocal()?.setItem(key, value);
    } catch {
      return false;
    }
    return readLocal(key) === value;
  };
  const removeLocal = (key) => {
    try {
      getLocal()?.removeItem(key);
    } catch {
      // ignore
    }
  };

  return {
    async getItem(key) {
      // Memory only holds a login that is still being saved, or that could not be saved anywhere.
      return memory.get(key) ?? readLocal(key) ?? (await idb.get(key)) ?? null;
    },
    async setItem(key, value) {
      if (writeLocal(key, value)) {
        memory.delete(key);
        await idb.remove(key);
        return;
      }
      // Readable from memory until the slower save lands, so nobody sees "not signed in" meanwhile.
      const old = readLocal(key);
      memory.set(key, value);
      const saved = await idb.set(key, value);
      if (old !== null && readLocal(key) === old) removeLocal(key);
      if (saved && memory.get(key) === value) memory.delete(key);
    },
    async removeItem(key) {
      memory.delete(key);
      removeLocal(key);
      await idb.remove(key);
    }
  };
}
