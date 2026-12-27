import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_ID, createStore } from '../assets/js/core/storage.js';
import { createEventStore } from '../assets/js/events/event-store.js';
import { createLocalRepository } from '../assets/js/storage/local-repository.js';
import { createLearningRepository } from '../assets/js/storage/repository-factory.js';
import { createIdentity, INDIVIDUAL_IDENTITY } from '../assets/js/storage/identity.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    clear: () => map.clear(),
    get size() { return map.size; }
  };
}

function makeRepository({ storage = memoryStorage(), now = () => 1700000000000 } = {}) {
  const store = createStore({ storage, now });
  const eventStore = createEventStore({ indexedDB: null, now });
  const repository = createLocalRepository({ identity: INDIVIDUAL_IDENTITY, store, eventStore, now });
  return { store, eventStore, repository };
}

test('LocalRepository carica lo stato e accoda i tentativi', async () => {
  const { store, repository } = makeRepository();
  store.update((state) => { state.profile.name = 'Gilda'; });
  const loaded = await repository.load();
  assert.equal(loaded.profile.name, 'Gilda');

  await repository.saveAttempt({ id: 'a1', type: 'question_attempt', occurredAt: '2026-12-20T10:00:00.000Z' });
  await repository.saveSession({ id: 's1', type: 'learning_session', occurredAt: '2026-12-20T10:01:00.000Z' });
  await repository.saveScenarioAttempt({ id: 'sc1', type: 'scenario_attempt', occurredAt: '2026-12-20T10:02:00.000Z' });
  await repository.saveLessonProgress({ id: 'l1', type: 'lesson_progress', occurredAt: '2026-12-20T10:03:00.000Z' });
  await repository.saveConfidence({ id: 'c1', type: 'confidence_rating', occurredAt: '2026-12-20T10:04:00.000Z' });

  assert.equal(await repository.countEvents(), 5);
  assert.equal((await repository.listEvents({ type: 'question_attempt' })).length, 1);
  assert.equal(repository.identity.kind, 'individual');
  assert.equal(repository.kind, 'local');
});

test('LocalRepository esporta e reimporta un backup compatibile', async () => {
  const { store, repository } = makeRepository();
  store.update((state) => {
    state.profile.name = 'Gilda';
    state.settings.dailyGoal = 20;
    state.lessons.L01 = { status: 'done', scroll: 1, completedAt: '2026-12-20T10:00:00.000Z' };
    state.questionStats.Q1 = { seen: 2, correct: 1, wrong: 1 };
  });

  const backup = await repository.exportData();
  assert.equal(backup.app, APP_ID);
  assert.equal(backup.state.profile.name, 'Gilda');

  const target = makeRepository();
  const result = await target.repository.importData(backup);
  assert.equal(result.ok, true);
  assert.equal(target.store.state.profile.name, 'Gilda');
  assert.equal(target.store.state.settings.dailyGoal, 20);
  assert.equal(target.store.state.lessons.L01.status, 'done');
});

test('i backup 2.7.1 restano importabili', async () => {
  const { repository, store } = makeRepository();
  const legacy = JSON.stringify({
    app: APP_ID,
    version: 1,
    exportedAt: '2026-12-20T10:00:00.000Z',
    state: {
      version: 1,
      createdAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
      profile: { name: 'Vecchia utente', onboarded: true },
      settings: { theme: 'dark', dailyGoal: 15, motivational: false },
      lessons: { L02: { status: 'started', scroll: 0.4 } },
      questionStats: { Q1: { seen: 4, correct: 3, wrong: 1 } },
      sessions: [{ id: 's1', type: 'quiz', total: 5, correct: 4, at: '2026-12-01T10:00:00.000Z' }]
    }
  });
  const result = await repository.importData(legacy);
  assert.equal(result.ok, true);
  assert.equal(store.state.profile.name, 'Vecchia utente');
  assert.equal(store.state.settings.theme, 'dark');
  assert.equal(store.state.questionStats.Q1.seen, 4);
});

test('reset circoscritto conserva profilo, impostazioni e flag e svuota gli eventi', async () => {
  const { store, repository } = makeRepository();
  store.update((state) => {
    state.profile.name = 'Gilda';
    state.profile.onboarded = true;
    state.settings.dailyGoal = 25;
    state.flags.importCount = 3;
    state.lessons.L01 = { status: 'done', scroll: 1 };
    state.questionStats.Q1 = { seen: 2, correct: 1, wrong: 1 };
    state.sessions.push({ id: 's1', type: 'quiz', total: 5, correct: 4 });
    state.favorites.lessons.push('L01');
  });

  await repository.saveAttempt({ id: 'a1', type: 'question_attempt', occurredAt: '2026-12-20T10:00:00.000Z' });
  assert.equal(await repository.countEvents(), 1);

  const result = await repository.reset();
  const state = result.state;
  assert.equal(result.eventsCleared, true);
  assert.equal(result.eventBackend, 'memory');
  assert.equal(await repository.countEvents(), 0);
  assert.equal(state.profile.name, 'Gilda');
  assert.equal(state.profile.onboarded, true);
  assert.equal(state.settings.dailyGoal, 25);
  assert.equal(state.flags.importCount, 3);
  assert.deepEqual(state.lessons, {});
  assert.deepEqual(state.questionStats, {});
  assert.deepEqual(state.sessions, []);
  assert.deepEqual(state.favorites, { lessons: [], signs: [] });
});

test('il reset segnala un errore di cancellazione degli eventi senza perdere i progressi', async () => {
  const store = createStore({ storage: memoryStorage() });
  const eventStore = {
    backend: 'indexeddb',
    clear: async () => ({ ok: false, backend: 'indexeddb', error: 'archivio bloccato' })
  };
  const repository = createLocalRepository({ identity: INDIVIDUAL_IDENTITY, store, eventStore });
  const result = await repository.reset();
  assert.equal(result.eventsCleared, false);
  assert.equal(result.eventBackend, 'indexeddb');
  assert.equal(result.eventError, 'archivio bloccato');
  assert.ok(result.state);
});

test('lo store segnala gli errori di scrittura senza perdere lo stato in memoria', () => {
  const map = new Map();
  const storage = {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      if (key === '__gdl_probe__') {
        map.set(key, value);
        return;
      }
      throw new Error('quota superata');
    },
    removeItem: (key) => map.delete(key)
  };
  const store = createStore({ storage });
  assert.equal(store.available, true);
  store.update((state) => { state.profile.name = 'Gilda'; });
  assert.equal(store.state.profile.name, 'Gilda');
  assert.ok(store.lastPersistError instanceof Error);
});

test('il factory rifiuta identità non ancora supportate', () => {
  const school = createIdentity({ kind: 'school', tenantId: 't1', userId: 'u1' });
  assert.equal(school.key, 'school:t1:u1');
  assert.throws(() => createLearningRepository({ identity: school }), /non ancora disponibile/);
  assert.throws(() => createLocalRepository({}), /richiede uno store/);
});
