const DB_NAME = 'gdl-db';
const DB_VERSION = 1;
const STORE = 'banks';
let memoryFallback = null;

function hasIndexedDB() {
  return typeof indexedDB !== 'undefined';
}

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Database bloccato da un’altra scheda.'));
  });
}

async function withStore(mode, run) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const store = tx.objectStore(STORE);
    let result;
    try {
      result = run(store);
    } catch (error) {
      reject(error);
      return;
    }
    tx.oncomplete = () => {
      db.close();
      resolve(result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getImportedBank() {
  if (!hasIndexedDB()) return memoryFallback;
  try {
    const db = await openDB();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const request = tx.objectStore(STORE).get('imported');
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
      tx.oncomplete = () => db.close();
    });
    return record;
  } catch (error) {
    console.warn('IndexedDB non disponibile, uso il fallback in memoria.', error);
    return memoryFallback;
  }
}

export async function setImportedBank(record) {
  memoryFallback = record;
  if (!hasIndexedDB()) return;
  try {
    await withStore('readwrite', (store) => store.put({ id: 'imported', ...record }));
  } catch (error) {
    console.warn('Salvataggio banca importata non riuscito, resta valido per questa sessione.', error);
  }
}

export async function clearImportedBank() {
  memoryFallback = null;
  if (!hasIndexedDB()) return;
  try {
    await withStore('readwrite', (store) => store.delete('imported'));
  } catch (error) {
    console.warn('Cancellazione banca importata non riuscita.', error);
  }
}
