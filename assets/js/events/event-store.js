function cloneEvent(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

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

export function createEventStore({ indexedDB = globalThis.indexedDB, now = () => Date.now(), isWriteBlocked = () => false } = {}) {
  const memory = [];
  let dbPromise = null;
  const backend = canUseIndexedDB(indexedDB) ? 'indexeddb' : 'memory';

  function recoveryBlocked() {
    try { return Boolean(isWriteBlocked()); } catch { return true; }
  }

  function recoveryResult(extra = {}) {
    return {
      ok: false,
      backend,
      code: 'RECOVERY_ACTIVE',
      error: 'Recupero locale richiesto prima di modificare o cancellare gli eventi.',
      ...extra
    };
  }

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
    if (recoveryBlocked()) return recoveryResult();
    if (!event?.id) throw new Error('Evento senza id.');
    const stored = cloneEvent(event);
    if (backend === 'memory') {
      memory.push(stored);
      return { ok: true, backend: 'memory' };
    }
    try {
      await appendToDatabase([stored]);
      return { ok: true, backend: 'indexeddb' };
    } catch (error) {
      memory.push(stored);
      return { ok: false, backend: 'memory', error: String(error?.message || error) };
    }
  }

  // Scrittura atomica di un batch: su IndexedDB una sola transazione con add()
  // (una chiave già presente annulla l'intera transazione), su memoria un unico
  // push sincrono. In caso di errore nessun evento resta scritto, nemmeno nel
  // livello in memoria: un import parziale non deve mai essere visibile.
  async function appendMany(events = []) {
    if (recoveryBlocked()) return recoveryResult({ count: 0 });
    const valid = events.filter((event) => event?.id).map(cloneEvent);
    if (!valid.length) return { ok: true, count: 0, backend };
    if (backend === 'memory') {
      memory.push(...valid);
      return { ok: true, backend: 'memory', count: valid.length };
    }
    const db = await database();
    return new Promise((resolve) => {
      let settled = false;
      let requestError = null;
      const fail = (transactionError) => {
        if (settled) return;
        settled = true;
        const cause = requestError || transactionError;
        const conflict = cause?.name === 'ConstraintError' || /constraint|already exists/i.test(String(cause?.message || ''));
        resolve({ ok: false, backend: 'indexeddb', count: 0, conflict, error: String(cause?.message || cause || 'Scrittura eventi non riuscita.') });
      };
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      for (const event of valid) {
        const request = store.add(event);
        request.onerror = () => { requestError = requestError || request.error || new Error('Evento già presente: scrittura rifiutata.'); };
      }
      tx.oncomplete = () => {
        if (settled) return;
        settled = true;
        resolve({ ok: true, backend: 'indexeddb', count: valid.length });
      };
      tx.onerror = () => fail(tx.error);
      tx.onabort = () => fail(tx.error);
    }).catch((error) => ({ ok: false, backend: 'indexeddb', count: 0, conflict: false, error: String(error?.message || error) }));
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
    return filterEvents([...merged.values()], options).map(cloneEvent);
  }

  async function get(id) {
    if (!id) return null;
    if (backend === 'indexeddb') {
      try {
        const db = await database();
        const stored = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, 'readonly');
          const request = tx.objectStore(STORE).get(id);
          request.onsuccess = () => resolve(request.result || null);
          request.onerror = () => reject(request.error);
        });
        if (stored) return cloneEvent(stored);
      } catch {
        /* fall through to memory */
      }
    }
    const found = memory.find((event) => event.id === id);
    return found ? cloneEvent(found) : null;
  }

  async function count(options = {}) {
    return (await all(options)).length;
  }

  async function deleteMany(ids = []) {
    if (recoveryBlocked()) return recoveryResult({ deleted: 0, missing: ids });
    const unique = [...new Set(ids.filter((id) => typeof id === 'string' && id))];
    if (!unique.length) return { ok: true, deleted: 0, missing: [], backend };
    const missing = [];
    if (backend === 'memory') {
      for (const id of unique) {
        const index = memory.findIndex((event) => event.id === id);
        if (index >= 0) memory.splice(index, 1);
        else missing.push(id);
      }
      return { ok: true, deleted: unique.length - missing.length, missing, backend };
    }
    try {
      const db = await database();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        const store = tx.objectStore(STORE);
        for (const id of unique) store.delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      return { ok: true, deleted: unique.length, missing: [], backend };
    } catch (error) {
      return { ok: false, deleted: 0, missing: unique, backend, error: String(error?.message || error) };
    }
  }

  async function clear() {
    if (recoveryBlocked()) return recoveryResult();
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
    get,
    count,
    deleteMany,
    clear,
    exportAll
  };
}
