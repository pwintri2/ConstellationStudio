import { createInitialState, hydrateState, serializeState } from "./state.js";

const DATABASE_NAME = "constellation-studio";
const STORE_NAME = "app-state";
const STATE_KEY = "current-constellation";
const FALLBACK_KEY = "constellation-studio-state";

function openDatabase(indexedDatabase) {
  return new Promise((resolve, reject) => {
    const request = indexedDatabase.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Storage unavailable."));
  });
}

async function useIndexedDb(indexedDatabase, mode, operation) {
  const database = await openDatabase(indexedDatabase);
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, mode);
      const store = transaction.objectStore(STORE_NAME);
      const request = operation(store);
      let result;
      request.onsuccess = () => {
        result = request.result;
      };
      request.onerror = () => reject(request.error || new Error("Storage operation failed."));
      transaction.onabort = () => reject(transaction.error || new Error("Storage was interrupted."));
      transaction.oncomplete = () => resolve(result);
    });
  } finally {
    database.close();
  }
}

export function createStorage(environment = globalThis) {
  const indexedDatabase = environment.indexedDB;
  const localStorage = environment.localStorage;

  async function load() {
    let raw = null;
    if (indexedDatabase) {
      try {
        raw = await useIndexedDb(indexedDatabase, "readonly", (store) =>
          store.get(STATE_KEY),
        );
      } catch {
        raw = null;
      }
    }
    if (!raw && localStorage) {
      try {
        raw = localStorage.getItem(FALLBACK_KEY);
      } catch {
        raw = null;
      }
    }
    return raw ? hydrateState(raw) : createInitialState();
  }

  async function save(state) {
    const raw = serializeState(state);
    let indexedDbError = null;
    if (indexedDatabase) {
      try {
        await useIndexedDb(indexedDatabase, "readwrite", (store) =>
          store.put(raw, STATE_KEY),
        );
        return;
      } catch (error) {
        indexedDbError = error;
      }
    }
    if (localStorage) {
      try {
        localStorage.setItem(FALLBACK_KEY, raw);
        return;
      } catch (error) {
        throw new Error("This session can continue, but saving may not work.", {
          cause: error,
        });
      }
    }
    throw new Error("This session can continue, but saving may not work.", {
      cause: indexedDbError,
    });
  }

  async function clear() {
    if (indexedDatabase) {
      try {
        await useIndexedDb(indexedDatabase, "readwrite", (store) =>
          store.delete(STATE_KEY),
        );
      } catch {
        // The local fallback is cleared below when available.
      }
    }
    try {
      localStorage?.removeItem(FALLBACK_KEY);
    } catch {
      // Reset remains useful for the current session even if disk storage fails.
    }
  }

  return { load, save, clear };
}
