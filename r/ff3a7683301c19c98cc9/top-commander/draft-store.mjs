import { addUpgrade, commanderDraftKey } from './hero-event.mjs';

const databaseName = 'dls-top-commander';
const storeName = 'drafts';
const draftId = 'current';
let databasePromise;

const notifications = (() => {
  try {
    return new BroadcastChannel(databaseName + ':draft-changed');
  } catch {
    return null;
  }
})();

function openDatabase() {
  databasePromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onblocked = () => {
      blocked = true;
      reject(new Error('Draft database is blocked'));
    };
    request.onsuccess = () => {
      const database = request.result;
      if (blocked) {
        database.close();
        return;
      }
      database.onversionchange = () => {
        database.close();
        databasePromise = undefined;
      };
      resolve(database);
    };
    request.onerror = () => reject(request.error);
  }).catch(error => {
    databasePromise = undefined;
    throw error;
  });
  return databasePromise;
}

async function withDraftTransaction(change) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    let result;
    let changed = false;
    transaction.onabort = () => reject(transaction.error || new Error('Draft transaction aborted'));
    transaction.oncomplete = () => {
      if (changed) {
        try {
          notifications?.postMessage(result.revision);
        } catch {
          // Other tabs still check the revision inside their transaction.
        }
      }
      resolve(result);
    };
    const request = store.get(draftId);
    request.onsuccess = () => {
      try {
        const existing = request.result;
        // Read the old format once, only when no authoritative record exists.
        const current = existing ?? {
          revision: 0,
          draft: JSON.parse(localStorage.getItem(commanderDraftKey)),
        };
        result = change(current);
        if (result && result !== current) {
          store.put(result, draftId);
          changed = true;
        } else if (!existing) {
          store.add(current, draftId);
        }
      } catch (error) {
        transaction.abort();
        reject(error);
      }
    };
  });
}

export async function peekDraft() {
  const legacy = () => JSON.parse(localStorage.getItem(commanderDraftKey));
  if (typeof indexedDB.databases === 'function') {
    const databases = await indexedDB.databases();
    if (!databases.some(item => item.name === databaseName)) return legacy();
  }
  const database = await openDatabase();
  const envelope = await new Promise((resolve, reject) => {
    const request = database.transaction(storeName, 'readonly').objectStore(storeName).get(draftId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return envelope === undefined ? legacy() : envelope.draft;
}

export function loadDraft() {
  return withDraftTransaction(current => current);
}

export function commitDraft(expectedRevision, draft) {
  return withDraftTransaction(current => current.revision === expectedRevision
    ? { revision: current.revision + 1, draft }
    : null);
}

export async function storeHeroUpgrade(upgrade) {
  const committed = await withDraftTransaction(current => {
    const draft = addUpgrade(current.draft, upgrade);
    if (!draft) return null;
    if (draft === current.draft) return current;
    return { revision: current.revision + 1, draft };
  });
  return committed !== null;
}

export function onDraftChanged(listener) {
  notifications?.addEventListener('message', event => {
    if (Number.isSafeInteger(event.data)) listener(event.data);
  });
}
