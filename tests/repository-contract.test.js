import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../assets/js/core/storage.js';
import { createEventStore } from '../assets/js/events/event-store.js';
import { createLocalRepository } from '../assets/js/storage/local-repository.js';
import { INDIVIDUAL_IDENTITY } from '../assets/js/storage/identity.js';
import {
  REPOSITORY_CONTRACT_VERSION,
  assertLearningRepository,
  assertRepositoryContract,
  describeRepositoryContract
} from '../packages/repository-contract/index.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key)
  };
}

function makeRepository() {
  const store = createStore({ storage: memoryStorage(), now: () => 1700000000000 });
  const eventStore = createEventStore({ indexedDB: null, now: () => 1700000000000 });
  return createLocalRepository({ identity: INDIVIDUAL_IDENTITY, store, eventStore, now: () => 1700000000000 });
}

test('LocalRepository implementa il contratto completo', () => {
  const repository = makeRepository();
  assert.equal(assertRepositoryContract(repository), repository);
  assert.equal(REPOSITORY_CONTRACT_VERSION, 1);
  assert.equal(describeRepositoryContract().version, 1);
});

test('un repository didattico minimo implementa il contratto LearningService', () => {
  const fake = {
    state: {},
    update() {},
    saveAttempt: async () => ({ ok: true }),
    saveSession: async () => ({ ok: true }),
    saveScenarioAttempt: async () => ({ ok: true }),
    saveLessonProgress: async () => ({ ok: true }),
    saveConfidence: async () => ({ ok: true })
  };
  assert.equal(assertLearningRepository(fake), fake);
  assert.throws(() => assertRepositoryContract(fake), /manca il metodo "load"/);
});

test('il contratto segnala metodi mancanti e repository non validi', () => {
  assert.throws(() => assertLearningRepository(null), /repository non valido/);
  assert.throws(() => assertLearningRepository({ state: {} }), /manca il metodo "update"/);
  assert.throws(() => assertRepositoryContract({ state: {} }), /manca il metodo "update"/);
});
