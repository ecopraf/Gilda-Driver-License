import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createStore, defaultState, validateState, STATE_VERSION } from '../assets/js/core/storage.js';
import { createEventStore } from '../assets/js/events/event-store.js';
import { createLocalRepository } from '../assets/js/storage/local-repository.js';
import { INDIVIDUAL_IDENTITY } from '../assets/js/storage/identity.js';

const NOW = 1700000000000;

function memoryStorage() {
  const map = new Map();
  return {
    map,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key)
  };
}

function makeRepository({ eventStore } = {}) {
  const storage = memoryStorage();
  const store = createStore({ storage, now: () => NOW });
  const events = eventStore || createEventStore({ indexedDB: null, now: () => NOW });
  const repository = createLocalRepository({ identity: INDIVIDUAL_IDENTITY, store, eventStore: events, now: () => NOW });
  return { storage, store, repository, eventStore: events };
}

const validBackup = (state) => JSON.stringify({ app: 'gilda-drive-license', exportedAt: new Date(NOW).toISOString(), state });

// R-16: l'import non deve scrivere quando validateBackup rifiuta il file.
test('R-16: importData rifiuta un backup non valido senza toccare lo stato', async () => {
  const { repository, storage, store } = makeRepository();
  const state = defaultState();
  state.profile.name = 'Prova';
  store.importText(validBackup(state));
  const before = storage.map.get('gdl.state.v1');

  const future = await repository.importData(JSON.stringify({ app: 'gilda-drive-license', backupVersion: 2, state }));
  assert.equal(future.ok, false, 'un backup v2 non deve essere importato');
  assert.equal(future.error.code, 'UNSUPPORTED_VERSION');
  assert.equal(storage.map.get('gdl.state.v1'), before, 'lo stato è stato riscritto nonostante la validazione fallita');

  const invalidDate = await repository.importData(JSON.stringify({ app: 'gilda-drive-license', exportedAt: 'non-una-data', state }));
  assert.equal(invalidDate.ok, false, 'un backup con exportedAt non valido non deve essere importato');
  assert.equal(storage.map.get('gdl.state.v1'), before, 'lo stato è stato riscritto con exportedAt non valido');

  const wrongApp = await repository.importData(JSON.stringify({ app: 'altra-app', state }));
  assert.equal(wrongApp.ok, false, 'un backup di un’altra applicazione non deve essere importato');
  assert.equal(storage.map.get('gdl.state.v1'), before, 'lo stato è stato riscritto da un backup estraneo');

  const good = await repository.importData(validBackup({ ...defaultState(), profile: { ...defaultState().profile, name: 'Nuovo' } }));
  assert.equal(good.ok, true, 'un backup valido deve essere importato');
  assert.equal(JSON.parse(storage.map.get('gdl.state.v1')).profile.name, 'Nuovo');
});

// R-11: un backend in memoria non può dichiarare durable.
test('R-11: un evento duplicato su backend in memoria non è durable', async () => {
  const { repository } = makeRepository();
  const event = {
    id: 'evt-1',
    type: 'session.completed',
    at: new Date(NOW).toISOString(),
    payload: {}
  };
  const first = await repository.saveEvent(event);
  const duplicate = await repository.saveEvent(event);
  assert.equal(duplicate.duplicate, true);
  assert.equal(duplicate.backend, 'memory');
  assert.equal(duplicate.durable, false, 'durable non può essere true con backend in memoria');
  assert.equal(first.durable, false, 'anche il primo salvataggio non è durable in memoria');
});

// R-06: annidamento patologico → errore di validazione, non stack overflow.
test('R-06: un’estensione troppo annidata produce un errore di validazione', () => {
  let deep = { leaf: true };
  for (let i = 0; i < 5000; i += 1) deep = { next: deep };
  const state = defaultState();
  state.extensions = { deep };
  const errors = validateState(state);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /annidamento eccessivo/);
});

test('R-06: il contratto di validateExtensionValue resta compatibile', () => {
  const state = defaultState();
  state.extensions = { ok: { a: [1, 2, { b: 'x' }] } };
  assert.deepEqual(validateState(state), []);
});

// Qualità: nessun messaggio corrotto e nessun log diagnostico residuo nelle viste.
test('nessun testo corrotto (mojibake) nei moduli applicativi', () => {
  const files = [
    'assets/js/storage/local-repository.js',
    'assets/js/core/storage.js',
    'assets/js/views/recovery.js',
    'assets/js/views/settings-backup.js'
  ];
  for (const file of files) {
    const source = readFileSync(join(process.cwd(), file), 'utf8');
    assert.equal(/â€|Ã¨|Ã¹|â\x80/.test(source), false, `${file} contiene caratteri corrotti`);
  }
});

// D-07: l'accettazione (irreversibile) deve passare da una conferma esplicita.
test('D-07: l’accettazione della recovery richiede una conferma', () => {
  const view = readFileSync(join(process.cwd(), 'assets/js/views/recovery.js'), 'utf8');
  const handler = view.slice(view.indexOf("querySelector('#recovery-accept')"));
  const block = handler.slice(0, handler.indexOf('const result = store.acceptRecovery();'));
  assert.match(block, /confirmDialog\(/, 'manca la conferma esplicita prima dell’accettazione');
  assert.match(block, /danger: true/, 'la conferma deve essere marcata come distruttiva');
  assert.match(block, /if \(!confirmed\) return;/, 'la conferma annullata deve interrompere l’operazione');
});
