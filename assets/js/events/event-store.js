const DB_NAME = 'gdl-events';
const DB_VERSION = 1;
const STORE = 'events';

function canUseIndexedDB(indexedDB) {
  return Boolean(indexedDB && typeof indexedDB.open === 'function');
}

function openDatabase(indexedDB) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('occurredAt', 'occurredAt');
        store.createIndex('type', 'type');
        store.createIndex('sessionId', 'sessionId');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Archivio eventi bloccato da un’altra scheda.'));
  });
}

function sortEvents(events) {
  return events.slice().sort((a, b) => String(a.occurredAt || '').localeCompare(String(b.occurredAt || '')) || String(a.id || '').localeCompare(String(b.id || '')));
}

function filterEvents(events, { type = null, sessionId = null, limit = null } = {}) {
  let filtered = events;
  if (type) filtered = filtered.filter((event) => event.type === type);
  if (sessionId) filtered = filtered.filter((event) => event.sessionId === sessionId);
  filtered = sortEvents(filtered);
  const max = Number(limit);
  return Number.isFinite(max) && max > 0 ? filtered.slice(-max) : filtered;
}

export function createEventStore({ indexedDB = globalThis.indexedDB, now = () => Date.now() } = {}) {
  const memory = [];
  let dbPromise = null;
  const backend = canUseIndexedDB(indexedDB) ? 'indexeddb' : 'memory';

  function database() {
    if (!canUseIndexedDB(indexedDB)) return Promise.reject(new Error('IndexedDB non disponibile.'));
    if (!dbPromise) dbPromise = openDatabase(indexedDB);
    return dbPromise;
  }

  async function appendToDatabase(events) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      for (const event of events) store.put(event);
      tx.oncomplete = () => resolve(events);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  async function append(event) {
    if (!event?.id) throw new Error('Evento senza id.');
    if (backend === 'memory') {
      memory.push(event);
      return { ok: true, backend: 'memory' };
    }
    try {
      await appendToDatabase([event]);
      return { ok: true, backend: 'indexeddb' };
    } catch (error) {
      memory.push(event);
      return { ok: false, backend: 'memory', error: String(error?.message || error) };
    }
  }

  async function appendMany(events = []) {
    const valid = events.filter((event) => event?.id);
    if (!valid.length) return { ok: true, count: 0 };
    if (backend === 'memory') {
      memory.push(...valid);
      return { ok: true, backend: 'memory', count: valid.length };
    }
    try {
      await appendToDatabase(valid);
      return { ok: true, backend: 'indexeddb', count: valid.length };
    } catch (error) {
      memory.push(...valid);
      return { ok: false, backend: 'memory', count: valid.length, error: String(error?.message || error) };
    }
  }

  async function all(options = {}) {
    let stored = [];
    if (backend === 'indexeddb') {
      try {
        const db = await database();
        stored = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, 'readonly');
          const request = tx.objectStore(STORE).getAll();
          request.onsuccess = () => resolve(request.result || []);
          request.onerror = () => reject(request.error);
        });
      } catch {
        stored = [];
      }
    }
    const merged = new Map();
    for (const event of [...stored, ...memory]) merged.set(event.id, event);
    return filterEvents([...merged.values()], options);
  }

  async function count(options = {}) {
    return (await all(options)).length;
  }

  async function clear() {
    memory.length = 0;
    if (backend !== 'indexeddb') return { ok: true, backend: 'memory' };
    try {
      const db = await database();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      return { ok: true, backend: 'indexeddb' };
    } catch (error) {
      return { ok: false, backend: 'indexeddb', error: String(error?.message || error) };
    }
  }

  async function exportAll() {
    return {
      app: 'gilda-drive-license-events',
      version: 1,
      exportedAt: new Date(now()).toISOString(),
      events: await all()
    };
  }

  return {
    backend,
    append,
    appendMany,
    all,
    count,
    clear,
    exportAll
  };
}
