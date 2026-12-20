import { createIdentity } from './identity.js';
import { REPOSITORY_SCHEMA_VERSION } from '../core/app-meta.js';

export function createLocalRepository({
  identity = createIdentity(),
  store,
  eventStore,
  now = () => Date.now()
} = {}) {
  if (!store) throw new Error('LocalRepository richiede uno store locale.');
  if (!eventStore) throw new Error('LocalRepository richiede un event store.');

  async function load() {
    return store.state;
  }

  async function saveAttempt(attempt) {
    return eventStore.append(attempt);
  }

  async function saveSession(session) {
    return eventStore.append(session);
  }

  async function saveScenarioAttempt(attempt) {
    return eventStore.append(attempt);
  }

  async function saveLessonProgress(event) {
    return eventStore.append(event);
  }

  async function saveConfidence(event) {
    return eventStore.append(event);
  }

  async function listEvents(options = {}) {
    return eventStore.all(options);
  }

  async function countEvents(options = {}) {
    return eventStore.count(options);
  }

  async function exportData() {
    return store.exportData();
  }

  function exportText() {
    return store.exportText();
  }

  async function importData(backup) {
    const text = typeof backup === 'string' ? backup : JSON.stringify(backup);
    return store.importText(text);
  }

  async function reset() {
    const events = await eventStore.clear();
    const state = store.resetLearningData();
    return {
      state,
      eventsCleared: events.ok === true,
      eventBackend: events.backend || eventStore.backend,
      eventError: events.error || null
    };
  }

  return {
    schemaVersion: REPOSITORY_SCHEMA_VERSION,
    kind: 'local',
    identity,
    eventBackend: eventStore.backend,
    get state() {
      return store.state;
    },
    update(mutator, options) {
      return store.update(mutator, options);
    },
    replace(next, options) {
      return store.replace(next, options);
    },
    subscribe(listener) {
      return store.subscribe(listener);
    },
    load,
    saveAttempt,
    saveSession,
    saveScenarioAttempt,
    saveLessonProgress,
    saveConfidence,
    listEvents,
    countEvents,
    exportData,
    exportText,
    importData,
    reset,
    now
  };
}
