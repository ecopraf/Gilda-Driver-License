import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, defaultState, RECOVERY_KEY } from '../assets/js/core/storage.js';

const NOW = 1700000000000;
const KEY = 'gdl.state.v1';

function memoryStorage({ failKeys = new Set(), failQuarantine = false } = {}) {
  const map = new Map();
  return {
    map,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      if (key === '__gdl_probe__') {
        map.set(key, String(value));
        return;
      }
      if (failQuarantine && key === RECOVERY_KEY) throw new Error('quota quarantena');
      if (failKeys.has(key)) throw new Error(`quota ${key}`);
      map.set(key, String(value));
    },
    removeItem: (key) => map.delete(key)
  };
}

function rawState(overrides = {}) {
  return JSON.stringify({ ...defaultState(NOW), ...overrides });
}

function readQuarantine(storage) {
  return JSON.parse(storage.map.get(RECOVERY_KEY));
}

test('B1-02e recovery: campo sconosciuto annidato resta nel raw e blocca markOpen/update', () => {
  const raw = rawState({ profile: { name: 'Gilda', onboarded: true, foo: 'bar' } });
  const storage = memoryStorage();
  storage.map.set(KEY, raw);
  const store = createStore({ storage, now: () => NOW });

  assert.equal(store.recovery.active, true);
  assert.equal(store.recovery.raw, raw);
  assert.equal(store.lastError.code, 'INTEGRITY_ERROR');
  assert.equal(readQuarantine(storage).items[0].raw, raw);
  assert.equal(storage.map.get(KEY), raw);
  assert.throws(() => store.update((state) => { state.profile.name = 'Mai scritto'; }), (error) => error.code === 'INTEGRITY_ERROR');
  assert.equal(storage.map.get(KEY), raw);
  assert.ok(store.loadWarnings.some((warning) => warning.includes('state.profile.foo')));
});

test('B1-02e recovery: campo top-level sconosciuto è preservato in extensions senza scrivere', () => {
  const raw = rawState({ futureField: { keep: true } });
  const storage = memoryStorage();
  storage.map.set(KEY, raw);
  const store = createStore({ storage, now: () => NOW });

  assert.equal(store.recovery.active, true);
  assert.deepEqual(store.state.extensions.__legacyUnknownTopLevel, { futureField: { keep: true } });
  assert.equal(storage.map.get(KEY), raw);
  assert.equal(readQuarantine(storage).items[0].raw, raw);
});

test('B1-02e recovery: data non valida non viene normalizzata né sovrascritta', () => {
  const raw = rawState({ createdAt: '2026-02-30T00:00:00.000Z' });
  const storage = memoryStorage();
  storage.map.set(KEY, raw);
  const store = createStore({ storage, now: () => NOW });

  assert.equal(store.recovery.active, true);
  assert.equal(storage.map.get(KEY), raw);
  const result = store.recover();
  assert.equal(result.status, 'partial');
  assert.equal(storage.map.get(KEY).includes('2026-02-30'), false);
  assert.equal(readQuarantine(storage).items[0].raw, raw);
});

test('B1-02e recovery: lesson status non valido e metadati mancanti restano recuperabili', () => {
  const storage = memoryStorage();
  const lessonRaw = rawState({ lessons: { L01: { status: 'boh' } } });
  storage.map.set(KEY, lessonRaw);
  const lessonStore = createStore({ storage, now: () => NOW });
  assert.equal(lessonStore.recovery.active, true);
  assert.equal(storage.map.get(KEY), lessonRaw);

  const missing = defaultState(NOW);
  delete missing.version;
  delete missing.createdAt;
  const missingRaw = JSON.stringify(missing);
  const second = memoryStorage();
  second.map.set(KEY, missingRaw);
  const missingStore = createStore({ storage: second, now: () => NOW });
  assert.equal(missingStore.recovery.active, true);
  assert.equal(second.map.get(KEY), missingRaw);
  assert.ok(missingStore.loadWarnings.some((warning) => warning.includes('version')));
});

test('B1-02e recovery: JSON malformato è in quarantena e non è recuperabile automaticamente', () => {
  const raw = '{non-json';
  const storage = memoryStorage();
  storage.map.set(KEY, raw);
  const store = createStore({ storage, now: () => NOW });

  assert.equal(store.recovery.active, true);
  assert.equal(store.recovery.malformed, true);
  assert.equal(readQuarantine(storage).items[0].raw, raw);
  assert.equal(store.recover().status, 'unrecoverable');
  assert.equal(storage.map.get(KEY), raw);
  assert.equal(readQuarantine(storage).items[0].raw, raw);
});

test('B1-02e recovery: payload semanticamente invalido viene gestito come recupero parziale', () => {
  const raw = rawState({ sessions: [{ total: 0 }] });
  const storage = memoryStorage();
  storage.map.set(KEY, raw);
  const store = createStore({ storage, now: () => NOW });

  assert.equal(store.recovery.active, true);
  const result = store.recover();
  assert.equal(result.status, 'partial');
  assert.equal(readQuarantine(storage).items[0].raw, raw);
});

test('B1-02e recovery: più anomalie contemporanee mantengono il raw completo', () => {
  const raw = rawState({
    createdAt: '2026-02-30T00:00:00.000Z',
    lessons: { L01: { status: 'boh', foo: 1 } },
    sessions: [{ total: 0 }],
    profile: { name: 'Gilda', onboarded: true, extra: true }
  });
  const storage = memoryStorage();
  storage.map.set(KEY, raw);
  const store = createStore({ storage, now: () => NOW });

  assert.equal(store.recovery.active, true);
  assert.equal(readQuarantine(storage).items[0].raw, raw);
  assert.ok(store.recovery.errors.length >= 3);
});

test('B1-02e recovery: la quarantena non viene duplicata al reload', () => {
  const raw = rawState({ profile: { name: 'Gilda', onboarded: true, foo: 'bar' } });
  const storage = memoryStorage();
  storage.map.set(KEY, raw);
  const first = createStore({ storage, now: () => NOW });
  const firstPayload = storage.map.get(RECOVERY_KEY);
  const second = createStore({ storage, now: () => NOW });

  assert.equal(first.recovery.active, true);
  assert.equal(second.recovery.active, true);
  assert.equal(storage.map.get(RECOVERY_KEY), firstPayload);
  assert.equal(readQuarantine(storage).items.length, 1);
});

test('B1-02e recovery: un reload durante il recupero parziale conserva raw e stato applicato', () => {
  const raw = rawState({ profile: { name: 'Gilda', onboarded: true, foo: 'bar' } });
  const storage = memoryStorage();
  storage.map.set(KEY, raw);
  const first = createStore({ storage, now: () => NOW });
  assert.equal(first.recover().status, 'partial');
  const recoveredRaw = storage.map.get(KEY);

  const second = createStore({ storage, now: () => NOW });
  assert.equal(second.recovery.active, true);
  assert.equal(second.recovery.canAccept, true);
  assert.equal(readQuarantine(storage).items[0].raw, raw);
  assert.equal(storage.map.get(KEY), recoveredRaw);
  assert.equal(second.state.profile.name, 'Gilda');
  assert.equal(second.acceptRecovery().ok, true);
  assert.equal(storage.map.has(RECOVERY_KEY), false);
});

test('B1-02e recovery: se la quarantena non può essere scritta nessuna scrittura distruttiva avviene', () => {
  const raw = rawState({ profile: { name: 'Gilda', onboarded: true, foo: 'bar' } });
  const storage = memoryStorage({ failQuarantine: true });
  storage.map.set(KEY, raw);
  const store = createStore({ storage, now: () => NOW });

  assert.equal(store.recovery.active, true);
  assert.equal(store.recovery.quarantinePersisted, false);
  assert.throws(() => store.update(() => {}), (error) => error.code === 'INTEGRITY_ERROR');
  const result = store.recover();
  assert.equal(result.status, 'quarantine_write_failed');
  assert.equal(storage.map.get(KEY), raw);
  assert.equal(storage.map.has(RECOVERY_KEY), false);
});

test('B1-02e recovery: se la scrittura dello stato recuperato fallisce il raw resta intatto', () => {
  const raw = rawState({ profile: { name: 'Gilda', onboarded: true, foo: 'bar' } });
  const storage = memoryStorage();
  storage.map.set(KEY, raw);
  const store = createStore({ storage, now: () => NOW });
  storage.setItem = (key, value) => {
    if (key === KEY) throw new Error('quota stato');
    storage.map.set(key, String(value));
  };

  const result = store.recover();
  assert.equal(result.status, 'write_failed');
  assert.equal(storage.map.get(KEY), raw);
  assert.equal(readQuarantine(storage).items[0].raw, raw);
  assert.equal(store.state.profile.name, 'Gilda');
});

test('B1-02e recovery: quota exceeded durante la scrittura dello stato non elimina la quarantena', () => {
  const raw = rawState({ profile: { name: 'Gilda', onboarded: true, foo: 'bar' } });
  const storage = memoryStorage();
  storage.map.set(KEY, raw);
  const store = createStore({ storage, now: () => NOW });
  storage.setItem = (key, value) => {
    if (key === KEY) throw new DOMException('quota', 'QuotaExceededError');
    storage.map.set(key, String(value));
  };

  const result = store.recover();
  assert.equal(result.status, 'write_failed');
  assert.equal(storage.map.get(KEY), raw);
  assert.equal(readQuarantine(storage).items[0].raw, raw);
});

test('B1-02e recovery: recupero completato e verificato rimuove la quarantena', () => {
  const storage = memoryStorage();
  const valid = rawState({ profile: { name: 'Gilda', onboarded: true } });
  storage.map.set(KEY, valid);
  storage.map.set(RECOVERY_KEY, JSON.stringify({
    version: 1,
    items: [{ id: 'old', key: KEY, raw: valid, fingerprint: 'x', detectedAt: new Date(NOW).toISOString(), appVersion: '2.8.2', malformed: false, errors: [], warnings: [], status: 'pending' }]
  }));
  const store = createStore({ storage, now: () => NOW });

  assert.equal(store.recovery.active, true);
  const result = store.recover();
  assert.equal(result.status, 'recovered');
  assert.equal(storage.map.has(RECOVERY_KEY), false);
  assert.equal(store.recovery, null);
  assert.equal(store.state.profile.name, 'Gilda');
});

test('B1-02e recovery: store.state e recovery sono snapshot difensivi', () => {
  const raw = rawState({ profile: { name: 'Gilda', onboarded: true, foo: 'bar' } });
  const storage = memoryStorage();
  storage.map.set(KEY, raw);
  const store = createStore({ storage, now: () => NOW });
  const snapshot = store.state;
  snapshot.profile.name = 'Mutato';
  const recovery = store.recovery;
  recovery.raw = 'mutato';
  assert.equal(store.state.profile.name, 'Gilda');
  assert.equal(store.recovery.raw, raw);
});

test('B1-02e recovery: una quarantena illeggibile blocca le scritture senza cancellarla', () => {
  const raw = rawState({ profile: { name: 'Gilda', onboarded: true } });
  const storage = memoryStorage();
  storage.map.set(KEY, raw);
  storage.map.set(RECOVERY_KEY, '{quarantena rotta');
  const store = createStore({ storage, now: () => NOW });

  assert.equal(store.recovery.active, true);
  assert.equal(store.recovery.quarantineCorrupt, true);
  assert.equal(storage.map.get(RECOVERY_KEY), '{quarantena rotta');
  assert.throws(() => store.update(() => {}), (error) => error.code === 'INTEGRITY_ERROR');
});
