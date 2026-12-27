import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, defaultState, isDateString, validateState } from '../assets/js/core/storage.js';
import { createEventStore } from '../assets/js/events/event-store.js';
import { createLearningService } from '../assets/js/core/learning-service.js';
import { createLocalRepository } from '../assets/js/storage/local-repository.js';
import { INDIVIDUAL_IDENTITY } from '../assets/js/storage/identity.js';
import {
  REPOSITORY_ERROR_CODES,
  RepositoryError,
  assertRepositoryContract,
  isRepositoryError
} from '../packages/repository-contract/index.js';

const NOW = 1700000000000;

function memoryStorage({ failWrites = false } = {}) {
  const map = new Map();
  return {
    map,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      if (failWrites && key !== '__gdl_probe__') throw new Error('quota superata');
      map.set(key, String(value));
    },
    removeItem: (key) => map.delete(key)
  };
}

function makeRepository({ storage = memoryStorage(), eventStore, now = () => NOW } = {}) {
  const store = createStore({ storage, now });
  const events = eventStore || createEventStore({ indexedDB: null, now });
  const repository = createLocalRepository({ identity: INDIVIDUAL_IDENTITY, store, eventStore: events, now });
  return { store, eventStore: events, repository, storage };
}

function makeFakeEventStore({ append } = {}) {
  const events = [];
  return {
    backend: 'memory',
    async get(id) {
      return events.find((event) => event.id === id) || null;
    },
    async append(event) {
      if (append) return append(event);
      events.push(event);
      return { ok: true, backend: 'memory' };
    },
    async all() {
      return [...events];
    },
    async count() {
      return events.length;
    },
    async clear() {
      events.length = 0;
      return { ok: true, backend: 'memory' };
    },
    async deleteMany(ids) {
      let deleted = 0;
      for (const id of ids) {
        const index = events.findIndex((event) => event.id === id);
        if (index >= 0) { events.splice(index, 1); deleted += 1; }
      }
      return { ok: true, deleted, missing: [], backend: 'memory' };
    },
    async exportAll() {
      return { app: 'gilda-drive-license-events', version: 1, events: [...events] };
    }
  };
}

test('LocalRepository espone metadati, error model e tutti i metodi del contratto', () => {
  const { repository } = makeRepository();
  assert.equal(assertRepositoryContract(repository), repository);
  assert.equal(repository.contractVersion, 1);
  assert.equal(repository.kind, 'local');
  assert.equal(repository.lastError, null);
  assert.match(repository.lastPersistedAt, /^\d{4}-\d{2}-\d{2}T/);
  for (const method of ['load', 'saveEvent', 'flush', 'exportEvents', 'importEvents', 'deleteEvents', 'validateBackup']) {
    assert.equal(typeof repository[method], 'function');
  }
});

test('il contratto rifiuta repository incompleti e il LearningService li rifiuta subito', () => {
  const incomplete = { state: {}, update() {}, saveAttempt() {}, saveSession() {}, saveScenarioAttempt() {}, saveLessonProgress() {}, saveConfidence() {} };
  assert.throws(() => assertRepositoryContract(incomplete), /manca il metodo "load"/);
  assert.throws(() => createLearningService({ repository: { state: {} } }), /manca il metodo "update"/);
});

test('RepositoryError conserva codice, contesto e flag di stato/persistenza', () => {
  const error = new RepositoryError(REPOSITORY_ERROR_CODES.CONFLICT, 'conflitto', {
    details: { id: 'e1' },
    stateChanged: true,
    persisted: false
  });
  assert.equal(error.code, 'CONFLICT');
  assert.equal(error.recoverable, true);
  assert.equal(error.details.id, 'e1');
  assert.equal(error.stateChanged, true);
  assert.equal(error.persisted, false);
  assert.equal(isRepositoryError(error), true);
  assert.equal(error.toJSON().code, 'CONFLICT');
});

test('update valido notifica i subscriber; un mutator che lancia non cambia stato né notifica', () => {
  const { store, repository } = makeRepository();
  let notifications = 0;
  repository.subscribe(() => { notifications += 1; });

  repository.update((state) => { state.profile.name = 'Gilda'; });
  assert.equal(store.state.profile.name, 'Gilda');
  assert.equal(notifications, 1);

  assert.throws(() => repository.update(() => { throw new Error('mutator rotto'); }), /mutator rotto/);
  assert.equal(store.state.profile.name, 'Gilda');
  assert.equal(notifications, 1);
});

test('lastPersistedAt avanza solo dopo una persistenza riuscita', () => {
  let clock = NOW;
  const { repository } = makeRepository({ now: () => clock });
  const before = repository.lastPersistedAt;
  clock += 1000;
  repository.update((state) => { state.profile.name = 'Gilda'; });
  assert.notEqual(repository.lastPersistedAt, before);
  assert.equal(repository.lastPersistedAt, new Date(clock).toISOString());
});

test('replace aggiorna lo stato e rispetta il contratto', () => {
  const { repository } = makeRepository();
  repository.replace({ ...repository.state, profile: { ...repository.state.profile, name: 'Nuova' } });
  assert.equal(repository.state.profile.name, 'Nuova');
});

test('una scrittura fallita lascia lo stato in memoria, valorizza lastError e non avanza lastPersistedAt', async () => {
  const storage = memoryStorage({ failWrites: true });
  const { repository, store } = makeRepository({ storage });
  const before = repository.lastPersistedAt;
  const state = repository.update((draft) => { draft.profile.name = 'Gilda'; });

  assert.equal(state.profile.name, 'Gilda');
  assert.equal(store.state.profile.name, 'Gilda');
  assert.equal(repository.lastError.code, 'STORAGE_UNAVAILABLE');
  assert.equal(repository.lastError.stateChanged, true);
  assert.equal(repository.lastError.persisted, false);
  assert.equal(repository.lastPersistedAt, before);
  const result = await repository.flush();
  assert.equal(result.ok, false);
  assert.equal(result.error.code, 'STORAGE_UNAVAILABLE');
});

test('saveEvent è idempotente sullo stesso payload e segnala un conflitto su payload diverso', async () => {
  const { repository } = makeRepository();
  const event = { id: 'e1', type: 'question_attempt', occurredAt: '2026-12-20T10:00:00.000Z' };
  const first = await repository.saveEvent(event);
  assert.equal(first.ok, true);
  assert.equal(first.status, 'memory');
  const duplicate = await repository.saveEvent({ ...event });
  assert.equal(duplicate.ok, true);
  assert.equal(duplicate.duplicate, true);
  await assert.rejects(
    () => repository.saveEvent({ ...event, type: 'learning_session' }),
    (error) => error.code === 'CONFLICT'
  );
  assert.equal(await repository.countEvents(), 1);
});

test('flush attende le scritture avviate prima della chiamata', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const eventStore = makeFakeEventStore({
    append: async (event) => {
      await gate;
      return { ok: true, backend: 'memory', event };
    }
  });
  const { repository } = makeRepository({ eventStore });
  const write = repository.saveEvent({ id: 'e1', type: 'question_attempt', occurredAt: '2026-12-20T10:00:00.000Z' });
  let flushed = false;
  const pending = repository.flush().then((result) => { flushed = true; return result; });
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(flushed, false);
  release();
  await write;
  const result = await pending;
  assert.equal(result.ok, true);
  assert.equal(result.pending, 0);
});

test('flush successivo a un errore riparte quando le scritture tornano a riuscire', async () => {
  let fail = true;
  const eventStore = makeFakeEventStore({
    append: async (event) => {
      if (fail) return { ok: false, backend: 'memory', error: 'archivio bloccato' };
      return { ok: true, backend: 'memory', event };
    }
  });
  const { repository } = makeRepository({ eventStore });
  const failed = await repository.saveEvent({ id: 'e1', type: 'question_attempt', occurredAt: '2026-12-20T10:00:00.000Z' });
  assert.equal(failed.ok, false);
  assert.equal(failed.error.code, 'STORAGE_UNAVAILABLE');
  assert.equal((await repository.flush()).ok, false);

  fail = false;
  const ok = await repository.saveEvent({ id: 'e2', type: 'question_attempt', occurredAt: '2026-12-20T10:01:00.000Z' });
  assert.equal(ok.ok, true);
  assert.equal((await repository.flush()).ok, true);
});

test('exportEvents, importEvents e deleteEvents usano il percorso legacy senza anticipare il backup v2', async () => {
  const { repository, eventStore } = makeRepository();
  await repository.saveEvent({ id: 'e1', type: 'question_attempt', occurredAt: '2026-12-20T10:00:00.000Z' });
  const archive = await repository.exportEvents();
  assert.equal(archive.app, 'gilda-drive-license-events');
  assert.equal(archive.events.length, 1);

  const target = makeRepository().repository;
  const imported = await target.importEvents(archive);
  assert.equal(imported.ok, true);
  assert.equal(imported.importedEvents, 1);
  assert.equal(await target.countEvents(), 1);

  const deleted = await target.deleteEvents(['e1']);
  assert.equal(deleted.ok, true);
  assert.equal(deleted.deleted, 1);
  assert.equal(await target.countEvents(), 0);
  assert.equal(eventStore.backend, 'memory');
});

test('validateBackup riconosce il legacy e rifiuta esplicitamente il v2', async () => {
  const { repository } = makeRepository();
  const legacy = await repository.exportData();
  const accepted = await repository.validateBackup(legacy);
  assert.equal(accepted.ok, true);
  assert.equal(accepted.kind, 'progress');
  assert.equal(accepted.backupVersion, 1);

  const v2 = await repository.validateBackup({ ...legacy, backupVersion: 2, product: 'individual' });
  assert.equal(v2.ok, false);
  assert.equal(v2.error.code, 'UNSUPPORTED_VERSION');
  await assert.rejects(() => repository.exportData({ kind: 'full' }), (error) => error.code === 'UNSUPPORTED_VERSION');
});

test('reset learning conserva eventi, profilo, impostazioni e device ma azzera progressi e preferiti', async () => {
  const storage = memoryStorage();
  storage.setItem('gdl.device.v1', 'dev-1');
  const { repository, store } = makeRepository({ storage });
  store.update((state) => {
    state.profile.name = 'Gilda';
    state.profile.onboarded = true;
    state.settings.dailyGoal = 25;
    state.flags.importCount = 3;
    state.lessons.L01 = { status: 'done', scroll: 1 };
    state.sessions.push({ id: 's1', type: 'quiz', total: 5, correct: 4 });
    state.favorites.lessons.push('L01');
  });
  await repository.saveEvent({ id: 'e1', type: 'question_attempt', occurredAt: '2026-12-20T10:00:00.000Z' });

  const result = await repository.reset({ scope: 'learning', confirm: true });
  assert.equal(result.ok, true);
  assert.equal(result.scope, 'learning');
  assert.equal(result.eventsCleared, false);
  assert.equal(await repository.countEvents(), 1);
  assert.equal(result.state.profile.name, 'Gilda');
  assert.equal(result.state.settings.dailyGoal, 25);
  assert.equal(result.state.flags.importCount, 3);
  assert.deepEqual(result.state.lessons, {});
  assert.deepEqual(result.state.sessions, []);
  assert.deepEqual(result.state.favorites, { lessons: [], signs: [] });
  assert.equal(storage.getItem('gdl.device.v1'), 'dev-1');
});

test('reset events cancella solo il ledger e preserva i progressi', async () => {
  const { repository, store } = makeRepository();
  store.update((state) => { state.profile.name = 'Gilda'; state.lessons.L01 = { status: 'done' }; });
  await repository.saveEvent({ id: 'e1', type: 'question_attempt', occurredAt: '2026-12-20T10:00:00.000Z' });

  const result = await repository.reset({ scope: 'events', confirm: true });
  assert.equal(result.ok, true);
  assert.equal(result.eventsCleared, true);
  assert.equal(result.stateReset, false);
  assert.equal(await repository.countEvents(), 0);
  assert.equal(store.state.profile.name, 'Gilda');
  assert.equal(store.state.lessons.L01.status, 'done');
});

test('reset all azzera profilo e device ma non la banca contenuti', async () => {
  const storage = memoryStorage();
  storage.setItem('gdl.device.v1', 'dev-1');
  storage.setItem('gdl-db', 'banca-contenuti');
  const { repository, store } = makeRepository({ storage });
  store.update((state) => { state.profile.name = 'Gilda'; state.settings.dailyGoal = 25; });
  await repository.saveEvent({ id: 'e1', type: 'question_attempt', occurredAt: '2026-12-20T10:00:00.000Z' });

  const result = await repository.reset({ scope: 'all', confirm: true });
  assert.equal(result.ok, true);
  assert.equal(result.deviceRemoved, true);
  assert.equal(await repository.countEvents(), 0);
  assert.equal(store.state.profile.name, '');
  assert.equal(store.state.settings.dailyGoal, 10);
  assert.equal(storage.getItem('gdl.device.v1'), null);
  assert.equal(storage.getItem('gdl-db'), 'banca-contenuti');
});

test('reset rifiuta scope sconosciuti e conferme mancanti', async () => {
  const { repository } = makeRepository();
  await assert.rejects(() => repository.reset({ scope: 'learning' }), /confirm:true/);
  await assert.rejects(() => repository.reset({ scope: 'boh', confirm: true }), /Scope di reset sconosciuto/);
});

test('P0-01 update e replace rifiutano input invalidi senza toccare stato o subscriber', () => {
  const { repository, store } = makeRepository();
  repository.update((state) => {
    state.profile.name = 'Gilda';
    state.lessons.L01 = { status: 'done', scroll: 1 };
    state.favorites.lessons.push('L01');
  });
  const before = JSON.parse(JSON.stringify(store.state));
  let notifications = 0;
  repository.subscribe(() => { notifications += 1; });

  for (const invalid of [null, 'x', 42, [], { not: 'valid' }]) {
    assert.throws(
      () => repository.update(() => invalid),
      (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR
    );
    assert.deepEqual(store.state, before);
    assert.equal(notifications, 0);
    assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.VALIDATION_ERROR);
  }

  assert.throws(
    () => repository.replace({ not: 'valid' }),
    (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR
  );
  assert.deepEqual(store.state, before);
  assert.equal(notifications, 0);

  repository.update(() => undefined);
  assert.equal(store.state.profile.name, 'Gilda');
  assert.equal(store.state.lessons.L01.status, 'done');
  assert.equal(store.state.lessons.L01.scroll, 1);
  assert.deepEqual(store.state.favorites.lessons, ['L01']);
  assert.equal(repository.lastError, null);

  repository.update((state) => { state.profile.name = 'Dopo il rifiuto'; });
  assert.equal(store.state.profile.name, 'Dopo il rifiuto');
  assert.equal(notifications, 2);
});

test('P0-02 importData non dichiara successo se la persistenza fallisce e ripristina lo stato', async () => {
  const { repository, store, storage } = makeRepository();
  repository.update((state) => {
    state.profile.name = 'Prima';
    state.lessons.L01 = { status: 'done', scroll: 1 };
  });
  const backup = {
    app: 'gilda-drive-license',
    version: 1,
    state: {
      ...JSON.parse(JSON.stringify(repository.state)),
      profile: { ...repository.state.profile, name: 'Importata' }
    }
  };
  const before = JSON.parse(JSON.stringify(store.state));
  const originalSetItem = storage.setItem;
  let notifications = 0;
  repository.subscribe(() => { notifications += 1; });

  storage.setItem = (key, value) => {
    if (key !== '__gdl_probe__') throw new Error('quota import');
    originalSetItem(key, value);
  };
  const failed = await repository.importData(backup);
  assert.equal(failed.ok, false);
  assert.equal(failed.error.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);
  assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);
  assert.deepEqual(store.state, before);
  assert.equal(notifications, 0);

  storage.setItem = originalSetItem;
  const ok = await repository.importData(backup);
  assert.equal(ok.ok, true);
  assert.equal(store.state.profile.name, 'Importata');
  assert.equal(repository.lastError, null);
  assert.equal(notifications, 1);

  const reloaded = makeRepository({ storage });
  assert.equal(reloaded.store.state.profile.name, 'Importata');
  assert.equal(reloaded.store.state.lessons.L01.status, 'done');
  assert.equal(reloaded.store.state.lessons.L01.scroll, 1);
});

test('P0-02 importData rifiuta un backup malformato senza modificare lo stato', async () => {
  const { repository, store } = makeRepository();
  repository.update((state) => { state.profile.name = 'Prima'; });
  const before = JSON.parse(JSON.stringify(store.state));
  let notifications = 0;
  repository.subscribe(() => { notifications += 1; });

  const result = await repository.importData('{non-json');
  assert.equal(result.ok, false);
  assert.equal(result.error.code, REPOSITORY_ERROR_CODES.IMPORT_ERROR);
  assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.IMPORT_ERROR);
  assert.deepEqual(store.state, before);
  assert.equal(notifications, 0);

  const valid = await repository.importData({
    app: 'gilda-drive-license',
    version: 1,
    state: { ...before, profile: { ...before.profile, name: 'Dopo' } }
  });
  assert.equal(valid.ok, true);
  assert.equal(store.state.profile.name, 'Dopo');
  assert.equal(repository.lastError, null);
});

test('P0-03 flush non conta come persistito un append evento fallito', async () => {
  const eventStore = makeFakeEventStore({
    append: async () => ({ ok: false, backend: 'memory', error: 'archivio bloccato' })
  });
  const { repository } = makeRepository({ eventStore });
  const failed = await repository.saveEvent({ id: 'e1', type: 'question_attempt' });
  assert.equal(failed.ok, false);
  assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);

  const result = await repository.flush();
  assert.equal(result.ok, false);
  assert.equal(result.persisted, 0);
  assert.equal(result.error.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);
  assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);
});

test('P0-03 un update riuscito non cancella l’errore evento e flush resta fallito', async () => {
  const eventStore = makeFakeEventStore({
    append: async () => ({ ok: false, backend: 'memory', error: 'archivio bloccato' })
  });
  const { repository, store } = makeRepository({ eventStore });
  await repository.saveEvent({ id: 'e1', type: 'question_attempt' });
  repository.update((state) => { state.profile.name = 'Gilda'; });
  assert.equal(store.state.profile.name, 'Gilda');
  assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);

  const result = await repository.flush();
  assert.equal(result.ok, false);
  assert.equal(result.persisted, 0);
  assert.equal(result.error.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);
});

test('P0-03 un fallimento intermedio non viene trasformato in successo da scritture successive', async () => {
  let calls = 0;
  const eventStore = makeFakeEventStore({
    append: async (event) => {
      calls += 1;
      if (calls === 1) return { ok: false, backend: 'memory', error: 'primo fallito' };
      return { ok: true, backend: 'memory', event };
    }
  });
  const { repository } = makeRepository({ eventStore });
  await repository.saveEvent({ id: 'e1', type: 'question_attempt' });
  await repository.saveEvent({ id: 'e2', type: 'question_attempt' });

  assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);
  const result = await repository.flush();
  assert.equal(result.ok, false);
  assert.equal(result.persisted, 1);
  assert.equal(result.errors.length, 1);
  assert.equal(result.error.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);
});

test('P0-03 flush conta solo le scritture realmente persistite', async () => {
  const eventStore = makeFakeEventStore();
  const { repository } = makeRepository({ eventStore });
  await repository.saveEvent({ id: 'e1', type: 'question_attempt' });
  await repository.saveEvent({ id: 'e2', type: 'question_attempt' });

  const result = await repository.flush();
  assert.equal(result.ok, true);
  assert.equal(result.persisted, 2);
  assert.deepEqual(result.errors, []);
});

test('P0-03 flush riporta il fallimento già avvenuto e non lo nasconde con un successivo append', async () => {
  let fail = true;
  const eventStore = makeFakeEventStore({
    append: async (event) => {
      if (fail) return { ok: false, backend: 'memory', error: 'archivio bloccato' };
      return { ok: true, backend: 'memory', event };
    }
  });
  const { repository } = makeRepository({ eventStore });
  await repository.saveEvent({ id: 'e1', type: 'question_attempt' });
  assert.equal((await repository.flush()).ok, false);

  fail = false;
  await repository.saveEvent({ id: 'e2', type: 'question_attempt' });
  const result = await repository.flush();
  assert.equal(result.ok, true);
  assert.equal(result.persisted, 1);
});

test('P0-01R update rifiuta modifiche annidate invalide senza normalizzarle', () => {
  const { repository, store } = makeRepository();
  repository.update((state) => {
    state.profile.name = 'Gilda';
    state.lessons.L01 = { status: 'done', scroll: 1 };
    state.favorites.lessons.push('L01');
  });
  const before = JSON.stringify(store.state);
  let notifications = 0;
  repository.subscribe(() => { notifications += 1; });

  const invalidMutations = [
    (state) => { state.profile.name = 123; },
    (state) => { state.lessons.L01 = { status: 'boh', scroll: 1 }; },
    (state) => { state.lessons.L01 = { scroll: 1 }; },
    (state) => { state.profile = { name: 'Senza onboarded' }; },
    (state) => { state.favorites.lessons = [1]; },
    (state) => { state.activity = { '2026-12-20': { questions: 'molte', lessons: 1, minutes: 2 } }; },
    (state) => { delete state.lessons; },
    (state) => { delete state.profile; },
    (state) => { state.settings.dailyGoal = 20; state.lessons.L01 = { status: 'boh', scroll: 1 }; }
  ];

  for (const mutate of invalidMutations) {
    assert.throws(
      () => repository.update(mutate),
      (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR
    );
    assert.equal(JSON.stringify(store.state), before);
    assert.equal(notifications, 0);
    assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.VALIDATION_ERROR);
  }

  assert.throws(
    () => repository.replace({
      ...store.state,
      profile: { ...store.state.profile, name: 123 },
      lessons: { L01: { status: 'boh', scroll: 1 } }
    }),
    (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR
  );
  assert.equal(JSON.stringify(store.state), before);
  assert.equal(notifications, 0);

  repository.update((state) => { state.profile.name = 'Valida'; state.settings.dailyGoal = 20; });
  assert.equal(store.state.profile.name, 'Valida');
  assert.equal(store.state.settings.dailyGoal, 20);
  assert.equal(store.state.lessons.L01.status, 'done');
});

test('P0-01R replace accetta uno stato legacy valido e stato normalizzato', () => {
  const { repository, store } = makeRepository();
  const legacy = {
    version: 1,
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    profile: { name: 'Legacy', onboarded: true },
    questionStats: { Q1: { seen: 3, correct: 2, wrong: 1 } },
    sessions: [{ id: 'q1', type: 'quiz', total: 5, correct: 4, wrong: 1, at: '2026-12-01T10:00:00.000Z' }],
    lessons: { L01: { status: 'done' } }
  };
  repository.replace(legacy);
  assert.equal(store.state.profile.name, 'Legacy');
  assert.equal(store.state.questionStats.Q1.seen, 3);
  assert.equal(store.state.lessons.L01.status, 'done');

  repository.replace(repository.state);
  assert.equal(store.state.profile.name, 'Legacy');
});

test('P0-02R validateBackup e importData rifiutano stati incompleti senza toccare storage o subscriber', async () => {
  const { repository, store, storage } = makeRepository();
  repository.update((state) => {
    state.profile.name = 'Prima';
    state.lessons.L01 = { status: 'done', scroll: 1 };
  });
  const before = JSON.stringify(store.state);
  const stored = storage.map.get('gdl.state.v1');
  let notifications = 0;
  repository.subscribe(() => { notifications += 1; });

  const invalidBackups = [
    { app: 'gilda-drive-license' },
    { app: 'gilda-drive-license', state: {} },
    { app: 'gilda-drive-license', state: { lessons: {} } },
    { app: 'gilda-drive-license', state: { profile: { name: 'X', onboarded: true }, sessions: [] } },
    { app: 'gilda-drive-license', state: { profile: { name: 'X' }, questionStats: {}, sessions: [] } },
    { app: 'gilda-drive-license', state: { profile: { name: 123, onboarded: true }, questionStats: {}, sessions: [] } }
  ];

  for (const backup of invalidBackups) {
    const validation = await repository.validateBackup(backup);
    assert.equal(validation.ok, false);
    assert.equal(validation.error.code, REPOSITORY_ERROR_CODES.IMPORT_ERROR);

    const result = await repository.importData(backup);
    assert.equal(result.ok, false);
    assert.equal(result.error.code, REPOSITORY_ERROR_CODES.IMPORT_ERROR);
    assert.equal(JSON.stringify(store.state), before);
    assert.equal(storage.map.get('gdl.state.v1'), stored);
    assert.equal(notifications, 0);
    assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.IMPORT_ERROR);
  }

  const full = await repository.exportData();
  assert.equal((await repository.validateBackup(full)).ok, true);
  assert.equal((await repository.importData(full)).ok, true);

  const unsupported = await repository.importData({ ...full, version: 2 });
  assert.equal(unsupported.ok, false);
  assert.equal(unsupported.error.code, REPOSITORY_ERROR_CODES.UNSUPPORTED_VERSION);
});

test('P0-02R un backup minimo con campi opzionali assenti resta valido', async () => {
  const { repository, store } = makeRepository();
  const minimal = {
    version: 1,
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    profile: { name: 'Minima', onboarded: true },
    questionStats: { Q1: { seen: 1, correct: 1, wrong: 0 } },
    sessions: [],
    lessons: { L01: { status: 'done' } }
  };
  assert.equal((await repository.validateBackup({ app: 'gilda-drive-license', state: minimal })).ok, true);
  const result = await repository.importData({ app: 'gilda-drive-license', state: minimal });
  assert.equal(result.ok, true);
  assert.equal(store.state.profile.name, 'Minima');
  assert.equal(store.state.lessons.L01.status, 'done');
  assert.deepEqual(store.state.scenarioStats, {});
});

test('P0-04R reset all segnala il fallimento della rimozione device come esito parziale', async () => {
  const storage = memoryStorage();
  storage.setItem('gdl.device.v1', 'dev-1');
  const { repository, store } = makeRepository({ storage });
  store.update((state) => {
    state.profile.name = 'Prima';
    state.lessons.L01 = { status: 'done', scroll: 1 };
  });
  store.removeKey = () => false;

  const result = await repository.reset({ scope: 'all', confirm: true });
  assert.equal(result.ok, false);
  assert.equal(result.deviceRemoved, false);
  assert.equal(result.stateReset, true);
  assert.equal(result.eventsCleared, true);
  assert.equal(storage.map.get('gdl.device.v1'), 'dev-1');
  assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);
});

test('P0-04R reset all riuscito rimuove il device e conserva un risultato positivo', async () => {
  const storage = memoryStorage();
  storage.setItem('gdl.device.v1', 'dev-1');
  const { repository, store } = makeRepository({ storage });
  store.update((state) => { state.profile.name = 'Prima'; });

  const result = await repository.reset({ scope: 'all', confirm: true });
  assert.equal(result.ok, true);
  assert.equal(result.deviceRemoved, true);
  assert.equal(result.stateReset, true);
  assert.equal(result.eventsCleared, true);
  assert.equal(storage.map.get('gdl.device.v1'), undefined);
  assert.equal(repository.lastError, null);
});

test('P0-04R reset all con removeItem che lancia resta un fallimento parziale', async () => {
  const storage = memoryStorage();
  storage.setItem('gdl.device.v1', 'dev-1');
  const originalRemove = storage.removeItem;
  storage.removeItem = (key) => {
    if (key === 'gdl.device.v1') throw new Error('device bloccato');
    return originalRemove(key);
  };
  const { repository, store } = makeRepository({ storage });
  store.update((state) => { state.profile.name = 'Prima'; });

  const result = await repository.reset({ scope: 'all', confirm: true });
  assert.equal(result.ok, false);
  assert.equal(result.deviceRemoved, false);
  assert.equal(result.stateReset, true);
  assert.equal(result.eventsCleared, true);
  assert.equal(storage.map.get('gdl.device.v1'), 'dev-1');
  assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);
});

test('B1-02c update e replace rifiutano metadati obbligatori mancanti o invalidi', () => {
  const { repository, store } = makeRepository();
  const before = JSON.stringify(store.state);
  let notifications = 0;
  repository.subscribe(() => { notifications += 1; });

  const mutations = [
    (state) => { delete state.version; },
    (state) => { delete state.createdAt; },
    (state) => { delete state.updatedAt; },
    (state) => { state.version = 2; },
    (state) => { state.createdAt = 'non-una-data'; },
    (state) => { state.updatedAt = null; }
  ];
  for (const mutate of mutations) {
    assert.throws(
      () => repository.update(mutate),
      (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR
    );
    assert.equal(JSON.stringify(store.state), before);
    assert.equal(notifications, 0);
    assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.VALIDATION_ERROR);
  }

  for (const field of ['version', 'createdAt', 'updatedAt']) {
    const invalid = { ...store.state };
    delete invalid[field];
    assert.throws(
      () => repository.replace(invalid),
      (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR
    );
    assert.equal(JSON.stringify(store.state), before);
    assert.equal(notifications, 0);
  }
});

test('B1-02c validateBackup e importData rifiutano ciascun metadato mancante', async () => {
  const { repository, store, storage } = makeRepository();
  repository.update((state) => { state.profile.name = 'Prima'; });
  const before = JSON.stringify(store.state);
  const stored = storage.map.get('gdl.state.v1');
  let notifications = 0;
  repository.subscribe(() => { notifications += 1; });
  const full = await repository.exportData();

  for (const field of ['version', 'createdAt', 'updatedAt']) {
    const invalidState = { ...full.state };
    delete invalidState[field];
    const backup = { ...full, state: invalidState };
    const validation = await repository.validateBackup(backup);
    assert.equal(validation.ok, false);
    assert.equal(validation.error.code, REPOSITORY_ERROR_CODES.IMPORT_ERROR);
    const result = await repository.importData(backup);
    assert.equal(result.ok, false);
    assert.equal(result.error.code, REPOSITORY_ERROR_CODES.IMPORT_ERROR);
    assert.equal(JSON.stringify(store.state), before);
    assert.equal(storage.map.get('gdl.state.v1'), stored);
    assert.equal(notifications, 0);
    assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.IMPORT_ERROR);
    const textResult = store.importText(JSON.stringify(backup));
    assert.equal(textResult.ok, false);
    assert.equal(textResult.code, REPOSITORY_ERROR_CODES.IMPORT_ERROR);
  }
});

test('B1-02c unknown top-level fields sono rifiutati; extensions valide sono preservate', async () => {
  const { repository, store } = makeRepository();
  let notifications = 0;
  repository.subscribe(() => { notifications += 1; });

  assert.throws(
    () => repository.update((state) => { state.futureField = { keep: true }; }),
    (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR
  );
  assert.equal(notifications, 0);
  assert.equal(store.state.futureField, undefined);

  repository.update((state) => {
    state.extensions = { future: { x: 1 }, nested: [{ keep: true }] };
  });
  assert.deepEqual(store.state.extensions, { future: { x: 1 }, nested: [{ keep: true }] });
  assert.equal(notifications, 1);

  repository.replace({ ...store.state, extensions: { replaced: { ok: true } } });
  assert.deepEqual(store.state.extensions, { replaced: { ok: true } });
  repository.update((state) => { state.extensions = { future: { x: 1 }, nested: [{ keep: true }] }; });

  const exported = await repository.exportData();
  assert.deepEqual(exported.state.extensions, store.state.extensions);
  await repository.importData(exported);
  assert.deepEqual(store.state.extensions, { future: { x: 1 }, nested: [{ keep: true }] });

  assert.throws(
    () => repository.update((state) => { state.extensions = []; }),
    (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR
  );
  assert.throws(
    () => repository.update((state) => { state.extensions = { bad: undefined }; }),
    (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR
  );
  assert.deepEqual(store.state.extensions, { future: { x: 1 }, nested: [{ keep: true }] });

  const unknownState = { ...store.state, futureField: { keep: true } };
  const unknownValidation = await repository.validateBackup({ app: 'gilda-drive-license', state: unknownState });
  assert.equal(unknownValidation.ok, false);
  assert.deepEqual(unknownValidation.unknownKeys, ['futureField']);
  assert.equal((await repository.importData({ app: 'gilda-drive-license', state: unknownState })).ok, false);
  assert.equal((await repository.importData({ app: 'gilda-drive-license', state: { ...store.state, version: '1' } })).ok, false);
  assert.equal((await repository.importData({ app: 'gilda-drive-license', state: { ...store.state, updatedAt: 'non-data' } })).ok, false);
});

test('B1-02d un backup legacy ambiguo senza metadati viene rifiutato', async () => {
  const { repository, store } = makeRepository();
  const before = JSON.stringify(store.state);
  const legacy = {
    app: 'gilda-drive-license',
    version: 1,
    exportedAt: '2026-12-20T10:00:00.000Z',
    state: {
      profile: { name: 'Vecchia', onboarded: true },
      settings: { theme: 'auto', dailyGoal: 10, motivational: true },
      lessons: {},
      questionStats: {},
      sessions: []
    }
  };
  const validation = await repository.validateBackup(legacy);
  assert.equal(validation.ok, false);
  assert.equal(validation.error.code, REPOSITORY_ERROR_CODES.IMPORT_ERROR);
  assert.deepEqual(validation.unknownKeys, []);
  const result = await repository.importData(legacy);
  assert.equal(result.ok, false);
  assert.equal(result.error.code, REPOSITORY_ERROR_CODES.IMPORT_ERROR);
  assert.equal(JSON.stringify(store.state), before);
});

test('B1-02d un backup 2.7.1 reale con metadati resta importabile', async () => {
  const { repository, store } = makeRepository();
  const legacy = {
    app: 'gilda-drive-license',
    version: 1,
    exportedAt: '2026-12-20T10:00:00.000Z',
    state: {
      version: 1,
      createdAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
      profile: { name: 'Vecchia', onboarded: true },
      lessons: {},
      questionStats: {},
      sessions: []
    }
  };
  const validation = await repository.validateBackup(legacy);
  assert.equal(validation.ok, true);
  const result = await repository.importData(legacy);
  assert.equal(result.ok, true);
  assert.equal(store.state.profile.name, 'Vecchia');
  assert.equal(store.state.createdAt, '2026-01-01T10:00:00.000Z');
});

test('B1-02c reset all verifica il read-back del device e non dichiara successo se removeItem non rimuove', async () => {
  const storage = memoryStorage();
  storage.setItem('gdl.device.v1', 'dev-1');
  storage.removeItem = () => false;
  const { repository, store } = makeRepository({ storage });
  store.update((state) => { state.profile.name = 'Prima'; });

  const result = await repository.reset({ scope: 'all', confirm: true });
  assert.equal(result.ok, false);
  assert.equal(result.deviceRemoved, false);
  assert.equal(result.stateReset, true);
  assert.equal(result.eventsCleared, true);
  assert.equal(storage.map.get('gdl.device.v1'), 'dev-1');
  assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);
});

test('B1-02c reset all tratta un errore di lettura del device come fallimento', async () => {
  const storage = memoryStorage();
  storage.setItem('gdl.device.v1', 'dev-1');
  const originalGet = storage.getItem;
  storage.getItem = (key) => {
    if (key === 'gdl.device.v1') throw new Error('lettura device bloccata');
    return originalGet(key);
  };
  const { repository } = makeRepository({ storage });
  const result = await repository.reset({ scope: 'all', confirm: true });
  assert.equal(result.ok, false);
  assert.equal(result.deviceRemoved, false);
  assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);
});

test('B1-02c reset all e reset events riportano clear eventi fallito o lanciato', async () => {
  for (const clear of [
    async () => ({ ok: false, backend: 'memory', error: 'ledger bloccato' }),
    async () => { throw new Error('ledger esploso'); }
  ]) {
    const storage = memoryStorage();
    storage.setItem('gdl.device.v1', 'dev-1');
    const eventStore = makeFakeEventStore();
    eventStore.clear = clear;
    const { repository } = makeRepository({ storage, eventStore });

    const all = await repository.reset({ scope: 'all', confirm: true });
    assert.equal(all.ok, false);
    assert.equal(all.eventsCleared, false);
    assert.equal(all.deviceRemoved, true);
    assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);

    const events = await repository.reset({ scope: 'events', confirm: true });
    assert.equal(events.ok, false);
    assert.equal(events.eventsCleared, false);
    assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);

    const legacy = await repository.reset();
    assert.equal(legacy.ok, false);
    assert.equal(legacy.eventsCleared, false);
    assert.equal(repository.lastError.code, REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE);
  }
});


test('B1-02d valida rigorosamente date ISO UTC e calendario', async () => {
  const { repository, store } = makeRepository();
  const valid = [
    '2026-01-01T00:00:00.000Z',
    '2024-02-29T23:59:59.999Z',
    '2026-12-31T12:30:45Z'
  ];
  for (const value of valid) assert.equal(isDateString(value), true, value);

  const invalid = [
    '2026-02-30T00:00:00.000Z',
    '2026-04-31T00:00:00.000Z',
    '2026-13-01T00:00:00.000Z',
    '2026-00-01T00:00:00.000Z',
    '2026-01-00T00:00:00.000Z',
    '2026-01-01T24:00:00.000Z',
    '2026-01-01T00:60:00.000Z',
    '2026-01-01T00:00:60.000Z',
    '2026-01-01T00:00:00+00:00',
    '2026-01-01',
    '',
    null,
    123
  ];
  for (const value of invalid) {
    assert.equal(isDateString(value), false, String(value));
    assert.throws(() => repository.update((state) => { state.createdAt = value; }), (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR);
    assert.throws(() => repository.replace({ ...store.state, updatedAt: value }), (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR);
  }

  const badBackup = await repository.validateBackup({
    app: 'gilda-drive-license',
    version: 1,
    exportedAt: '2026-02-30T00:00:00.000Z',
    state: store.state
  });
  assert.equal(badBackup.ok, false);
  assert.equal(badBackup.error.code, REPOSITORY_ERROR_CODES.IMPORT_ERROR);
  const badImport = await repository.importData({
    app: 'gilda-drive-license',
    version: 1,
    exportedAt: '2026-02-30T00:00:00.000Z',
    state: store.state
  });
  assert.equal(badImport.ok, false);
});
test('B1-02d rifiuta campi sconosciuti annidati senza scartarli silenziosamente', async () => {
  const { repository, store } = makeRepository();
  const mutations = [
    (state) => { state.profile.foo = 1; },
    (state) => { state.settings.foo = 1; },
    (state) => { state.lessons.L01 = { status: 'done', scroll: 1, foo: 1 }; },
    (state) => { state.questionStats.Q1 = { seen: 1, correct: 1, wrong: 0, foo: 1 }; },
    (state) => { state.sessions.push({ id: 's1', type: 'quiz', total: 1, correct: 1, foo: 1 }); },
    (state) => { state.meta.foo = 1; }
  ];
  for (const mutate of mutations) {
    assert.throws(
      () => repository.update(mutate),
      (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR
    );
  }
  const invalidState = { ...store.state, profile: { ...store.state.profile, foo: 1 } };
  assert.equal(validateState(invalidState).some((error) => error.includes('state.profile.foo')), true);
  assert.throws(() => repository.replace(invalidState), (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR);
  const imported = await repository.importData({ app: 'gilda-drive-license', state: invalidState });
  assert.equal(imported.ok, false);
  assert.equal(repository.state.profile.foo, undefined);
});
test('B1-02d valida date annidate e schema di tutte le sezioni canoniche', () => {
  const base = defaultState(NOW);
  const withDate = (mutate) => {
    const state = structuredClone(base);
    mutate(state);
    return state;
  };
  const invalidDates = [
    withDate((state) => { state.lessons.L01 = { status: 'done', completedAt: '2026-02-30T00:00:00.000Z' }; }),
    withDate((state) => { state.questionStats.Q1 = { seen: 1, correct: 1, wrong: 0, lastSeen: '2026-04-31T00:00:00.000Z' }; }),
    withDate((state) => { state.sessions.push({ id: 's1', type: 'quiz', total: 1, correct: 1, at: '2026-02-30T00:00:00.000Z' }); }),
    withDate((state) => { state.meta.lastOpen = '2026-02-30T00:00:00.000Z'; }),
    withDate((state) => { state.activity['2026-02-30'] = { questions: 1, lessons: 0, minutes: 0 }; }),
    withDate((state) => { state.streak.lastDay = '2026-02-30'; })
  ];
  for (const state of invalidDates) assert.ok(validateState(state).length > 0);

  const unknownSections = [
    ['state.scenarioStats.X.foo', (state) => { state.scenarioStats.X = { seen: 1, correct: 1, wrong: 0, foo: 1 }; }],
    ['state.topicStats.t.foo', (state) => { state.topicStats.t = { seen: 1, correct: 1, wrong: 0, foo: 1 }; }],
    ['state.activity.2026-01-01.foo', (state) => { state.activity['2026-01-01'] = { questions: 1, lessons: 0, minutes: 0, foo: 1 }; }],
    ['state.streak.foo', (state) => { state.streak.foo = 1; }],
    ['state.favorites.foo', (state) => { state.favorites.foo = []; }],
    ['state.flags.foo', (state) => { state.flags.foo = true; }],
    ['state.questionStats.Q1.srs.foo', (state) => { state.questionStats.Q1 = { seen: 1, correct: 1, wrong: 0, srs: { dueAt: '2026-01-01T00:00:00.000Z', foo: 1 } }; }],
    ['state.questionStats.Q1.confidenceCounts.foo', (state) => { state.questionStats.Q1 = { seen: 1, correct: 1, wrong: 0, confidenceCounts: { low: 0, medium: 0, high: 0, foo: 1 } }; }],
    ['state.questionStats.Q1.confidenceLog[0].foo', (state) => { state.questionStats.Q1 = { seen: 1, correct: 1, wrong: 0, confidenceLog: [{ value: 'low', at: '2026-01-01T00:00:00.000Z', foo: 1 }] }; }]
  ];
  for (const [path, mutate] of unknownSections) {
    const errors = validateState(withDate(mutate));
    assert.ok(errors.some((error) => error.includes(path)), `${path}: ${errors.join(' | ')}`);
  }
});

test('B1-02d extensions accetta solo JSON-safe e isola le mutazioni esterne', async () => {
  const { repository, store } = makeRepository();
  const invalid = [
    new Date('2026-01-01T00:00:00.000Z'),
    new Map([['a', 1]]),
    new Set([1]),
    /x/,
    () => 1,
    undefined,
    NaN,
    Infinity
  ];
  for (const value of invalid) {
    assert.throws(
      () => repository.update((state) => { state.extensions = { value }; }),
      (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR
    );
  }
  const cyclic = {};
  cyclic.self = cyclic;
  assert.throws(
    () => repository.update((state) => { state.extensions = { cyclic }; }),
    (error) => error.code === REPOSITORY_ERROR_CODES.VALIDATION_ERROR
  );

  const source = { nested: { value: 1 }, list: [{ value: 2 }], nullable: null };
  repository.update((state) => { state.extensions = source; });
  source.nested.value = 99;
  source.list[0].value = 99;
  assert.deepEqual(store.state.extensions, { nested: { value: 1 }, list: [{ value: 2 }], nullable: null });
  const exported = await repository.exportData();
  await repository.importData(exported);
  assert.deepEqual(store.state.extensions, { nested: { value: 1 }, list: [{ value: 2 }], nullable: null });
  const snapshot = repository.state;
  snapshot.extensions.nested.value = 77;
  assert.equal(store.state.extensions.nested.value, 1);
});
test('B1-02d load da localStorage conserva unknown top-level con warning', () => {
  const storage = memoryStorage();
  const legacy = { ...defaultState(NOW), futureField: { keep: true } };
  storage.setItem('gdl.state.v1', JSON.stringify(legacy));
  const store = createStore({ storage, now: () => NOW });
  assert.ok(store.loadWarnings.some((warning) => warning.includes('__legacyUnknownTopLevel')));
  assert.deepEqual(store.state.extensions.__legacyUnknownTopLevel, { futureField: { keep: true } });
});
test('B1-02d unknownKeys riporta top-level, stato, nested e non i metadati mancanti', async () => {
  const { repository } = makeRepository();
  const full = await repository.exportData();
  const top = await repository.validateBackup({ ...full, futureField: 1 });
  assert.deepEqual(top.unknownKeys, ['futureField']);
  const state = await repository.validateBackup({ ...full, state: { ...full.state, futureField: 1 } });
  assert.deepEqual(state.unknownKeys, ['futureField']);
  const nested = await repository.validateBackup({ ...full, state: { ...full.state, profile: { ...full.state.profile, foo: 1 } } });
  assert.deepEqual(nested.unknownKeys, ['state.profile.foo']);
  const missingState = { ...full.state };
  delete missingState.version;
  const missing = await repository.validateBackup({ ...full, state: missingState });
  assert.deepEqual(missing.unknownKeys, []);
});
test('B1-02d reset distingue stateReset da statePersisted', async () => {
  const storage = memoryStorage({ failWrites: true });
  const { repository } = makeRepository({ storage });
  const result = await repository.reset({ scope: 'learning', confirm: true });
  assert.equal(result.ok, false);
  assert.equal(result.stateReset, true);
  assert.equal(result.statePersisted, false);
});
