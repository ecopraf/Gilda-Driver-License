import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createStore, defaultState } from '../assets/js/core/storage.js';
import { createEventStore } from '../assets/js/events/event-store.js';
import { createLocalRepository } from '../assets/js/storage/local-repository.js';
import { INDIVIDUAL_IDENTITY } from '../assets/js/storage/identity.js';

const NOW = 1700000000000;
const EVENTS_APP = 'gilda-drive-license-events';

function memoryStorage({ failWrites = false } = {}) {
  const map = new Map();
  return {
    map,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      if (failWrites) throw new Error('quota superata');
      map.set(key, String(value));
    },
    removeItem: (key) => map.delete(key)
  };
}

function makeRepository({ storage = memoryStorage(), eventStore } = {}) {
  const store = createStore({ storage, now: () => NOW });
  const events = eventStore || createEventStore({ indexedDB: null, now: () => NOW });
  const repository = createLocalRepository({ identity: INDIVIDUAL_IDENTITY, store, eventStore: events, now: () => NOW });
  return { storage, store, repository, eventStore: events };
}

const event = (id, payload = {}) => ({ id, type: 'session.completed', at: new Date(NOW).toISOString(), payload });
const archive = (events) => JSON.stringify({ app: EVENTS_APP, events });

async function seed(repository, events) {
  for (const item of events) await repository.saveEvent(item);
}

// ---------- C2: import eventi atomico ----------

test('C2 caso 1: batch valido importato per intero, contenuto e ordine preservati', async () => {
  const { repository, eventStore } = makeRepository();
  const batch = [event('e1', { n: 1 }), event('e2', { n: 2 }), event('e3', { n: 3 })];
  const result = await repository.importEvents(archive(batch));
  assert.equal(result.ok, true);
  assert.equal(result.importedEvents, 3);
  assert.equal(result.duplicateEvents, 0);
  assert.equal(await eventStore.count(), 3);
  const stored = await repository.listEvents();
  assert.deepEqual(stored.map((item) => item.id), ['e1', 'e2', 'e3']);
  assert.deepEqual(stored.map((item) => item.payload.n), [1, 2, 3]);
});

test('C2 caso 2: conflitto sul primo evento non scrive nulla', async () => {
  const { repository, eventStore } = makeRepository();
  await seed(repository, [event('e1', { n: 'originale' })]);
  await assert.rejects(
    () => repository.importEvents(archive([event('e1', { n: 'diverso' }), event('e2')])),
    (error) => error.code === 'CONFLICT'
  );
  assert.equal(await eventStore.count(), 1);
  assert.equal((await repository.listEvents())[0].payload.n, 'originale');
  assert.equal(await eventStore.get?.('e2'), null);
});

test('C2 caso 3: conflitto a metà batch non lascia eventi parziali', async () => {
  const { repository, eventStore } = makeRepository();
  await seed(repository, [event('e2', { n: 'originale' })]);
  const before = await eventStore.count();
  await assert.rejects(
    () => repository.importEvents(archive([event('e1'), event('e2', { n: 'diverso' }), event('e3')])),
    (error) => error.code === 'CONFLICT'
  );
  assert.equal(await eventStore.count(), before, 'gli eventi del batch sono rimasti scritti');
  assert.equal(await eventStore.get?.('e1'), null, 'il primo evento del batch è stato scritto');
  assert.equal(await eventStore.get?.('e3'), null);
});

test('C2 caso 4: conflitto sull’ultimo evento non lascia scritture parziali', async () => {
  const { repository, eventStore } = makeRepository();
  await seed(repository, [event('e9', { n: 'originale' })]);
  const before = await eventStore.count();
  await assert.rejects(
    () => repository.importEvents(archive([event('e7'), event('e8'), event('e9', { n: 'diverso' })])),
    (error) => error.code === 'CONFLICT'
  );
  assert.equal(await eventStore.count(), before);
  assert.equal(await eventStore.get?.('e7'), null);
  assert.equal(await eventStore.get?.('e8'), null);
});

test('C2 caso 5: errore di scrittura del batch non produce falso successo né scritture', async () => {
  const realEvents = createEventStore({ indexedDB: null, now: () => NOW });
  const { repository, eventStore } = makeRepository();
  const failingStore = {
    ...eventStore,
    backend: 'indexeddb',
    appendMany: async () => ({ ok: false, count: 0, backend: 'indexeddb', conflict: false, error: 'QuotaExceededError' })
  };
  const failingRepo = makeRepository({ eventStore: failingStore }).repository;
  await assert.rejects(
    () => failingRepo.importEvents(archive([event('e1'), event('e2')])),
    (error) => error.code === 'IMPORT_ERROR' && /QuotaExceededError/.test(error.message)
  );
  assert.equal(await failingStore.count(), 0, 'un errore di persistenza non deve lasciare eventi');
  assert.equal(await realEvents.count(), 0);
});

test('C2 caso 5b: conflitto rilevato dal backend durante la scrittura resta CONFLICT', async () => {
  const { repository } = makeRepository();
  const conflictStore = {
    ...createEventStore({ indexedDB: null, now: () => NOW }),
    backend: 'indexeddb',
    appendMany: async () => ({ ok: false, count: 0, backend: 'indexeddb', conflict: true, error: 'ConstraintError' })
  };
  const repo = makeRepository({ eventStore: conflictStore }).repository;
  await assert.rejects(() => repo.importEvents(archive([event('e1')])), (error) => error.code === 'CONFLICT');
  assert.equal(await conflictStore.count(), 0);
});

test('C2 caso 6: i duplicati identici sono contati e non riscritti', async () => {
  const { repository, eventStore } = makeRepository();
  await seed(repository, [event('e1', { n: 1 })]);
  const first = await repository.importEvents(archive([event('e1', { n: 1 }), event('e2', { n: 2 })]));
  assert.equal(first.ok, true);
  assert.equal(first.importedEvents, 1);
  assert.equal(first.duplicateEvents, 1);
  assert.equal(await eventStore.count(), 2);
  const second = await repository.importEvents(archive([event('e1', { n: 1 }), event('e2', { n: 2 })]));
  assert.equal(second.importedEvents, 0);
  assert.equal(second.duplicateEvents, 2);
  assert.equal(await eventStore.count(), 2);
});

test('C2 caso 6b: due eventi diversi con lo stesso id nel batch sono un conflitto', async () => {
  const { repository, eventStore } = makeRepository();
  await assert.rejects(
    () => repository.importEvents(archive([event('e1', { n: 1 }), event('e1', { n: 2 })])),
    (error) => error.code === 'CONFLICT'
  );
  assert.equal(await eventStore.count(), 0);
});

test('C2 caso 7: importazioni concorrenti dello stesso batch non duplicano né perdono eventi', async () => {
  const { repository, eventStore } = makeRepository();
  const batch = [event('e1'), event('e2'), event('e3')];
  const results = await Promise.all([
    repository.importEvents(archive(batch)),
    repository.importEvents(archive(batch)),
    repository.importEvents(archive(batch))
  ]);
  const imported = results.reduce((sum, result) => sum + result.importedEvents, 0);
  const duplicates = results.reduce((sum, result) => sum + result.duplicateEvents, 0);
  assert.equal(imported, 3, 'gli eventi devono essere scritti una sola volta');
  assert.equal(duplicates, 6);
  assert.equal(await eventStore.count(), 3);
});

// ---------- C2: contratto del backend ----------

test('C2 backend: appendMany in memoria è tutto-o-niente e non dichiara durabilità', async () => {
  const store = createEventStore({ indexedDB: null, now: () => NOW });
  const batch = [event('a'), event('b')];
  const result = await store.appendMany(batch);
  assert.equal(result.ok, true);
  assert.equal(result.backend, 'memory');
  assert.equal(result.count, 2);
  assert.equal(await store.count(), 2);
});

test('C2 backend: appendMany non ricade in memoria quando la scrittura persistente fallisce', async () => {
  const fakeIndexedDB = {
    open() {
      const request = {};
      setTimeout(() => {
        const db = {
          objectStoreNames: { contains: () => true },
          transaction() {
            const tx = { error: new Error('QuotaExceededError'), objectStore: () => ({ add: () => { throw new Error('QuotaExceededError'); } }) };
            setTimeout(() => tx.onabort && tx.onabort(), 0);
            return tx;
          }
        };
        request.result = db;
        request.onsuccess && request.onsuccess();
      }, 0);
      return request;
    }
  };
  const store = createEventStore({ indexedDB: fakeIndexedDB, now: () => NOW });
  const result = await store.appendMany([event('a'), event('b')]);
  assert.equal(result.ok, false);
  assert.equal(result.count, 0);
  assert.equal(await store.count(), 0, 'un fallimento non deve lasciare eventi nel livello in memoria');
});

// ---------- C1: conferma prima dell'import dei progressi ----------

const backupView = readFileSync(join(process.cwd(), 'assets/js/views/settings-backup.js'), 'utf8');

test('C1: la conferma precede la scrittura e l’annullamento interrompe il flusso', () => {
  const handler = backupView.slice(backupView.indexOf("importInput.addEventListener('change'"));
  const body = handler.slice(0, handler.indexOf('const warnings'));
  const indexValidate = body.indexOf('repository.validateBackup');
  const indexConfirm = body.indexOf('confirmDialog(');
  const indexImport = body.indexOf('repository.importData');
  assert.ok(indexValidate > -1, 'manca la validazione prima della conferma');
  assert.ok(indexConfirm > indexValidate, 'la conferma deve avvenire dopo la validazione');
  assert.ok(indexImport > indexConfirm, 'la scrittura deve avvenire solo dopo la conferma');
  assert.match(body.slice(indexConfirm, indexImport), /if \(!confirmed\) return;/, 'annullare non deve scrivere');
  assert.match(body, /danger: true/, 'la conferma deve essere marcata come distruttiva');
  assert.match(body, /Sostituire i progressi attuali\?/, 'il testo della conferma deve dichiarare la sostituzione');
});

test('C1: un backup non valido viene rifiutato prima della conferma', () => {
  const handler = backupView.slice(backupView.indexOf("importInput.addEventListener('change'"));
  const body = handler.slice(0, handler.indexOf('const warnings'));
  const guardIndex = body.indexOf('validation.ok !== true');
  assert.ok(guardIndex > -1, 'manca il controllo dell’esito di validateBackup');
  assert.ok(guardIndex < body.indexOf('confirmDialog('), 'il backup non valido non deve arrivare alla conferma');
  assert.match(body.slice(guardIndex, guardIndex + 260), /return;/, 'il rifiuto deve interrompere il flusso');
});

test('C1 caso 4: errore di persistenza non dichiara successo e non altera i progressi', async () => {
  const storage = memoryStorage();
  const { repository, store } = makeRepository({ storage });
  const good = JSON.stringify({ app: 'gilda-drive-license', version: 1, exportedAt: new Date(NOW).toISOString(), state: { ...defaultState(NOW), profile: { name: 'Prima', onboarded: true } } });
  const first = await repository.importData(good);
  assert.equal(first.ok, true);
  const snapshot = storage.map.get('gdl.state.v1');

  const failingStorage = memoryStorage({ failWrites: true });
  const failing = makeRepository({ storage: failingStorage });
  const imported = await failing.repository.importData(good);
  assert.equal(imported.ok, false);
  assert.equal(imported.error.code, 'STORAGE_UNAVAILABLE');
  assert.equal(failingStorage.map.get('gdl.state.v1'), undefined, 'nessuno stato parziale deve essere persistito');
  assert.equal(snapshot, storage.map.get('gdl.state.v1'), 'i progressi esistenti non devono cambiare');
  assert.equal(store.state.profile.name, 'Prima');
});
