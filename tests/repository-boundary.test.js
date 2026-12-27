import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../assets/js/core/storage.js';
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

function makeRepository() {
  const storage = memoryStorage();
  const store = createStore({ storage, now: () => NOW });
  const eventStore = createEventStore({ indexedDB: null, now: () => NOW });
  const repository = createLocalRepository({ identity: INDIVIDUAL_IDENTITY, store, eventStore, now: () => NOW });
  return { storage, store, eventStore, repository };
}

test('B1-02e boundary: update restituisce uno snapshot isolato', () => {
  const { store, repository } = makeRepository();
  const result = repository.update((state) => { state.profile.name = 'Gilda'; });
  result.profile.name = 'Hacked';
  result.profile.onboarded = true;
  assert.equal(store.state.profile.name, 'Gilda');
  assert.equal(store.state.profile.onboarded, false);
});

test('B1-02e boundary: replace restituisce uno snapshot isolato', () => {
  const { store, repository } = makeRepository();
  const next = structuredClone(store.state);
  next.profile.name = 'Gilda';
  const result = repository.replace(next);
  result.profile.name = 'Hacked';
  assert.equal(store.state.profile.name, 'Gilda');
});

test('B1-02e boundary: importData non espone lo stato interno', async () => {
  const { store, repository } = makeRepository();
  const result = await repository.importData({
    app: 'gilda-drive-license',
    state: { ...store.state, profile: { name: 'Importata', onboarded: true } }
  });
  assert.equal(result.ok, true);
  result.state.profile.name = 'ImportedHacked';
  assert.equal(store.state.profile.name, 'Importata');
});

test('B1-02e boundary: reset non espone lo stato interno', async () => {
  const { store, repository } = makeRepository();
  repository.update((state) => { state.profile.name = 'Gilda'; });
  const result = await repository.reset();
  result.state.profile.name = 'ResetHacked';
  assert.equal(store.state.profile.name, 'Gilda');
});

test('B1-02e boundary: repository.state e snapshot annidati sono difensivi', () => {
  const { store, repository } = makeRepository();
  repository.update((state) => {
    state.profile.name = 'Gilda';
    state.lessons.L01 = { status: 'started', scroll: 0.4 };
    state.favorites.lessons.push('L01');
  });
  const snapshot = repository.state;
  snapshot.profile.name = 'Hacked';
  snapshot.lessons.L01.status = 'done';
  snapshot.favorites.lessons.push('L02');
  assert.equal(store.state.profile.name, 'Gilda');
  assert.equal(store.state.lessons.L01.status, 'started');
  assert.deepEqual(store.state.favorites.lessons, ['L01']);
});

test('B1-02e boundary: i subscriber ricevono una snapshot non mutabile', () => {
  const { store, repository } = makeRepository();
  let received = null;
  repository.subscribe((state) => {
    received = state;
    state.profile.name = 'SubscriberHacked';
    state.lessons.L01 = { status: 'done' };
  });
  repository.update((state) => { state.profile.name = 'Gilda'; });
  assert.equal(received.profile.name, 'SubscriberHacked');
  assert.equal(store.state.profile.name, 'Gilda');
  assert.equal(store.state.lessons.L01, undefined);
});

test('B1-02e boundary: eventStore non conserva il riferimento dell’evento in input', async () => {
  const { eventStore } = makeRepository();
  const event = { id: 'e1', type: 'question_attempt', occurredAt: '2026-12-20T10:00:00.000Z', nested: { value: 1 } };
  await eventStore.append(event);
  event.nested.value = 99;
  event.type = 'mutated';
  const stored = await eventStore.get('e1');
  assert.equal(stored.nested.value, 1);
  assert.equal(stored.type, 'question_attempt');
});

test('B1-02e boundary: listEvents, get e exportEvents restituiscono copie', async () => {
  const { eventStore, repository } = makeRepository();
  await eventStore.append({ id: 'e1', type: 'question_attempt', occurredAt: '2026-12-20T10:00:00.000Z', nested: { value: 1 } });
  const listed = await repository.listEvents();
  listed[0].nested.value = 88;
  const got = await eventStore.get('e1');
  got.nested.value = 77;
  const exported = await repository.exportEvents();
  exported.events[0].nested.value = 66;
  const final = await eventStore.all();
  assert.equal(final[0].nested.value, 1);
});

test('B1-02e boundary: un errore di import non espone lo stato interno', async () => {
  const { store, repository } = makeRepository();
  repository.update((state) => { state.profile.name = 'Gilda'; });
  const result = await repository.importData({ app: 'gilda-drive-license', state: { foo: 1 } });
  assert.equal(result.ok, false);
  result.state.profile.name = 'ErrorHacked';
  assert.equal(store.state.profile.name, 'Gilda');
});

test('B1-02e boundary: repository.load segnala il recovery e reset non dichiara successo', async () => {
  const storage = memoryStorage();
  const raw = JSON.stringify({
    version: 1,
    createdAt: '2026-02-30T00:00:00.000Z',
    updatedAt: '2026-02-30T00:00:00.000Z',
    profile: { name: 'Gilda', onboarded: true, extra: true },
    settings: { theme: 'auto', dailyGoal: 10, motivational: true },
    lessons: {},
    questionStats: {},
    scenarioStats: {},
    topicStats: {},
    sessions: [],
    activity: {},
    streak: { current: 0, best: 0, lastDay: null },
    favorites: { lessons: [], signs: [] },
    flags: { importCount: 0, installHintDismissed: false, lastBank: null },
    meta: { lastOpen: '2026-02-30T00:00:00.000Z', version: 1 }
  });
  storage.map.set('gdl.state.v1', raw);
  const store = createStore({ storage, now: () => NOW });
  const eventStore = createEventStore({ indexedDB: null, now: () => NOW });
  const repository = createLocalRepository({ identity: INDIVIDUAL_IDENTITY, store, eventStore, now: () => NOW });

  const loaded = await repository.load();
  assert.equal(loaded.profile.name, 'Gilda');
  assert.equal(repository.lastError.code, 'INTEGRITY_ERROR');
  await assert.rejects(() => repository.load({ strict: true }), (error) => error.code === 'INTEGRITY_ERROR');
  await assert.rejects(() => repository.reset(), (error) => error.code === 'RECOVERY_ACTIVE');
  assert.equal(storage.map.get('gdl.state.v1'), raw);
});

test('B1-02e boundary: importData è bloccato durante il recovery', async () => {
  const storage = memoryStorage();
  const raw = JSON.stringify({
    version: 1,
    createdAt: '2026-02-30T00:00:00.000Z',
    updatedAt: '2026-02-30T00:00:00.000Z',
    profile: { name: 'Gilda', onboarded: true, extra: true },
    settings: { theme: 'auto', dailyGoal: 10, motivational: true },
    lessons: {}, questionStats: {}, scenarioStats: {}, topicStats: {}, sessions: [], activity: {},
    streak: { current: 0, best: 0, lastDay: null }, favorites: { lessons: [], signs: [] },
    flags: { importCount: 0, installHintDismissed: false, lastBank: null },
    meta: { lastOpen: '2026-02-30T00:00:00.000Z', version: 1 }
  });
  storage.map.set('gdl.state.v1', raw);
  const store = createStore({ storage, now: () => NOW });
  const eventStore = createEventStore({ indexedDB: null, now: () => NOW });
  const repository = createLocalRepository({ identity: INDIVIDUAL_IDENTITY, store, eventStore, now: () => NOW });
  const result = await repository.importData({ app: 'gilda-drive-license', state: store.state });
  assert.equal(result.ok, false);
  assert.equal(result.error.code, 'RECOVERY_ACTIVE');
  assert.equal(storage.map.get('gdl.state.v1'), raw);
});

test('B1-02e boundary: load, export e store snapshots sono isolati', async () => {
  const { store, repository } = makeRepository();
  repository.update((state) => { state.profile.name = 'Gilda'; });
  const loaded = await repository.load();
  loaded.profile.name = 'LoadHacked';
  assert.equal(store.state.profile.name, 'Gilda');

  const exported = await repository.exportData();
  exported.state.profile.name = 'ExportHacked';
  assert.equal(store.state.profile.name, 'Gilda');

  const storeExport = store.exportData();
  storeExport.state.profile.name = 'StoreExportHacked';
  assert.equal(store.state.profile.name, 'Gilda');

  const storeImport = store.importText(JSON.stringify({ app: 'gilda-drive-license', version: 1, state: { ...store.state, profile: { name: 'Importata', onboarded: true } } }));
  assert.equal(storeImport.ok, true);
  storeImport.state.profile.name = 'StoreImportHacked';
  assert.equal(store.state.profile.name, 'Importata');

  const reset = store.reset();
  reset.profile.name = 'ResetHacked';
  assert.notEqual(store.state.profile.name, 'ResetHacked');
});
