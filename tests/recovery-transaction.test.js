import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createStore,
  defaultState,
  RECOVERY_KEY
} from '../assets/js/core/storage.js';
import { createEventStore } from '../assets/js/events/event-store.js';
import { createLocalRepository } from '../assets/js/storage/local-repository.js';
import { INDIVIDUAL_IDENTITY } from '../assets/js/storage/identity.js';

const KEY = 'gdl.state.v1';
const NOW = 1700000000000;

function invalidRaw(extra = {}) {
  return JSON.stringify({
    ...defaultState(NOW),
    profile: { name: 'Gilda', onboarded: true, foo: 'bar' },
    ...extra
  });
}

function validRaw(extra = {}) {
  return JSON.stringify({
    ...defaultState(NOW),
    profile: { name: 'Gilda', onboarded: true },
    ...extra
  });
}

function makeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  const storage = {
    map,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); }
  };
  return storage;
}

function makeStore(raw, storage = makeStorage({ [KEY]: raw })) {
  return { storage, store: createStore({ storage, now: () => NOW }) };
}

function partialSetup() {
  const { storage, store } = makeStore(invalidRaw());
  const result = store.recover();
  assert.equal(result.status, 'partial');
  assert.equal(store.recovery?.canAccept, true);
  const originalRaw = quarantineRaw(storage);
  return { storage, store, originalRaw };
}

function quarantineRaw(storage) {
  const parsed = JSON.parse(storage.map.get(RECOVERY_KEY));
  return parsed.items[0].raw;
}

test('B1-02f accept: stato persistito mancante non rimuove la quarantena', () => {
  const { storage, store, originalRaw } = partialSetup();
  storage.map.delete(KEY);
  const result = store.acceptRecovery();
  assert.equal(result.ok, false);
  assert.equal(result.status, 'state_missing');
  assert.equal(storage.map.get(KEY), undefined);
  assert.equal(quarantineRaw(storage), originalRaw);
});

test('B1-02f accept: stato persistito malformato non rimuove la quarantena', () => {
  const { storage, store, originalRaw } = partialSetup();
  storage.map.set(KEY, '{stato-non-json');
  const result = store.acceptRecovery();
  assert.equal(result.ok, false);
  assert.equal(result.status, 'state_malformed');
  assert.equal(storage.map.get(KEY), '{stato-non-json');
  assert.equal(quarantineRaw(storage), originalRaw);
});

test('B1-02f accept: stato persistito semanticamente invalido non rimuove la quarantena', () => {
  const { storage, store, originalRaw } = partialSetup();
  storage.map.set(KEY, JSON.stringify({ version: 1 }));
  const result = store.acceptRecovery();
  assert.equal(result.ok, false);
  assert.equal(result.status, 'state_invalid');
  assert.equal(quarantineRaw(storage), originalRaw);
});

test('B1-02f accept: stato persistito diverso dal recupero non viene accettato', () => {
  const { storage, store, originalRaw } = partialSetup();
  storage.map.set(KEY, validRaw({ profile: { name: 'Altra persona', onboarded: true } }));
  const result = store.acceptRecovery();
  assert.equal(result.ok, false);
  assert.equal(result.status, 'state_mismatch');
  assert.equal(quarantineRaw(storage), originalRaw);
});

test('B1-02f accept: quarantena rimossa prima dell’accettazione viene ripristinata', () => {
  const { storage, store, originalRaw } = partialSetup();
  storage.map.delete(RECOVERY_KEY);
  const result = store.acceptRecovery();
  assert.equal(result.ok, false);
  assert.equal(result.status, 'quarantine_missing');
  assert.equal(quarantineRaw(storage), originalRaw);
});

test('B1-02f accept: quarantena modificata non viene rimossa', () => {
  const { storage, store, originalRaw } = partialSetup();
  const quarantine = JSON.parse(storage.map.get(RECOVERY_KEY));
  quarantine.items[0].raw = '{"other":true}';
  storage.map.set(RECOVERY_KEY, JSON.stringify(quarantine));
  const result = store.acceptRecovery();
  assert.equal(result.ok, false);
  assert.equal(result.status, 'quarantine_missing');
  const items = JSON.parse(storage.map.get(RECOVERY_KEY)).items;
  assert.ok(items.some((item) => item.raw === originalRaw));
});

test('B1-02f accept: read-back incoerente non rimuove la quarantena', () => {
  const { storage, store, originalRaw } = partialSetup();
  let mismatch = false;
  let stateReads = 0;
  const originalGetItem = storage.getItem;
  storage.getItem = (key) => {
    if (key === KEY && mismatch) {
      stateReads += 1;
      const value = originalGetItem(key);
      return stateReads === 1 ? value : `${value}x`;
    }
    return originalGetItem(key);
  };
  mismatch = true;
  const result = store.acceptRecovery();
  assert.equal(result.ok, false);
  assert.equal(result.status, 'readback_mismatch');
  assert.equal(quarantineRaw(storage), originalRaw);
});

test('B1-02f accept: errore storage non rimuove la quarantena', () => {
  const { storage, store, originalRaw } = partialSetup();
  const originalGetItem = storage.getItem;
  let throwOnState = false;
  storage.getItem = (key) => {
    if (key === KEY && throwOnState) throw new Error('storage rotto');
    return originalGetItem(key);
  };
  throwOnState = true;
  const result = store.acceptRecovery();
  assert.equal(result.ok, false);
  assert.equal(result.status, 'storage_unavailable');
  assert.equal(quarantineRaw(storage), originalRaw);
});

test('B1-02f accept: errore di rimozione conserva e ripristina la quarantena', () => {
  const { storage, store, originalRaw } = partialSetup();
  const originalRemoveItem = storage.removeItem;
  storage.removeItem = (key) => {
    if (key === RECOVERY_KEY) throw new Error('remove rotto');
    originalRemoveItem(key);
  };
  const result = store.acceptRecovery();
  assert.equal(result.ok, false);
  assert.equal(result.status, 'cleanup_failed');
  assert.equal(quarantineRaw(storage), originalRaw);
});

test('B1-02f accept: doppio click e chiamate concorrenti non dichiarano due successi', () => {
  const { storage, store } = partialSetup();
  const first = store.acceptRecovery();
  const second = store.acceptRecovery();
  assert.equal(first.ok, true);
  assert.equal(second.ok, false);
  assert.equal(second.status, 'not_applied');
  assert.equal(storage.map.get(RECOVERY_KEY), undefined);
});

test('B1-02f accept: dopo un fallimento il recupero può essere riapplicato e accettato', () => {
  const { storage, store } = partialSetup();
  storage.map.delete(KEY);
  assert.equal(store.acceptRecovery().status, 'state_missing');
  const recovered = store.recover();
  assert.equal(recovered.ok, true);
  assert.equal(recovered.status, 'partial');
  const result = store.acceptRecovery();
  assert.equal(result.ok, true);
  assert.equal(storage.map.get(RECOVERY_KEY), undefined);
});

test('B1-02f accept: accettazione normale rimuove solo la quarantena verificata', () => {
  const { storage, store } = partialSetup();
  const result = store.acceptRecovery();
  assert.equal(result.ok, true);
  assert.equal(storage.map.get(RECOVERY_KEY), undefined);
  assert.ok(storage.map.get(KEY));
});

test('B1-02f quarantine: chiave assente non attiva recovery; chiave presente vuota o corrotta sì', () => {
  const cases = [
    ['absent', null, false],
    ['empty', '', true],
    ['malformed', '{bad', true],
    ['array', '[]', true],
    ['no-items', '{"version":1}', true],
    ['empty-items', '{"version":1,"items":[]}', true],
    ['future-version', '{"version":2,"items":[]}', true],
    ['missing-key', '{"version":1,"items":[{"raw":"{}"}]}', true],
    ['wrong-raw', '{"version":1,"items":[{"key":"gdl.state.v1","raw":42}]}', true],
    ['unknown-status', '{"version":1,"items":[{"key":"gdl.state.v1","raw":"{}","status":"weird"}]}', true]
  ];
  for (const [name, quarantine, expectedActive] of cases) {
    const storage = makeStorage({ [KEY]: validRaw() });
    if (quarantine !== null) storage.map.set(RECOVERY_KEY, quarantine);
    const store = createStore({ storage, now: () => NOW });
    assert.equal(Boolean(store.recovery?.active), expectedActive, name);
    if (expectedActive) {
      assert.equal(store.recovery.status, 'corrupt', name);
      assert.equal(store.recovery.writeBlocked, true, name);
    }
  }
});

test('B1-02f quarantine: il raw di una quarantena corrotta resta esportabile', () => {
  const storage = makeStorage({
    [KEY]: validRaw(),
    [RECOVERY_KEY]: '{quarantena-non-json'
  });
  const store = createStore({ storage, now: () => NOW });
  assert.equal(store.recovery?.active, true);
  assert.equal(store.recovery?.status, 'corrupt');
  assert.equal(store.recovery?.quarantineRaw, '{quarantena-non-json');
  assert.equal(store.exportRecoveryRaw(), '{quarantena-non-json');
  assert.equal(store.recovery?.canApply, false);
});

test('B1-02f quarantine: entry raw valida resta esportabile ma è bloccante se incompleta', () => {
  const storage = makeStorage({
    [KEY]: validRaw(),
    [RECOVERY_KEY]: '{"version":1,"items":[{"raw":"{\\"foo\\":1}"}]}'
  });
  const store = createStore({ storage, now: () => NOW });
  assert.equal(store.recovery?.active, true);
  assert.equal(store.recovery?.quarantineCorrupt, true);
  assert.equal(store.recovery?.raw, '{"foo":1}');
  assert.equal(store.recovery?.canApply, false);
});

test('B1-02f canApply: primitive, array e malformed non offrono un recupero impossibile', () => {
  for (const raw of ['42', '[1,2]', 'null', '{bad']) {
    const { store } = makeStore(raw);
    assert.equal(store.recovery?.active, true, raw);
    assert.equal(store.recovery?.canApply, false, raw);
    assert.equal(store.recover().ok, false, raw);
  }
});

test('B1-02f dedupe: una entry applied_partial con lo stesso raw viene riaperta pending', () => {
  const { storage, store } = partialSetup();
  storage.map.set(KEY, invalidRaw());
  const reloaded = createStore({ storage, now: () => NOW });
  assert.equal(reloaded.recovery?.canApply, true);
  assert.equal(reloaded.recovery?.canAccept, false);
  assert.equal(reloaded.recovery?.items[0].status, 'pending');
});

test('B1-02f quarantena multipla: la seconda entry non viene ignorata dopo la prima', () => {
  const first = validRaw({ profile: { name: 'Prima', onboarded: true } });
  const second = validRaw({ profile: { name: 'Seconda', onboarded: true } });
  const storage = makeStorage({
    [KEY]: first,
    [RECOVERY_KEY]: JSON.stringify({
      version: 1,
      items: [
        { key: KEY, raw: first, status: 'pending' },
        { key: KEY, raw: second, status: 'pending' }
      ]
    })
  });
  const store = createStore({ storage, now: () => NOW });
  assert.equal(store.recovery?.items.length, 2);
  assert.equal(store.recover().status, 'recovered');
  assert.equal(store.recovery?.items.length, 1);
  assert.equal(store.recovery?.items[0].raw, second);
  assert.equal(store.recover().status, 'recovered');
  assert.equal(storage.map.get(RECOVERY_KEY), undefined);
});

test('B1-02f removeKey: le chiavi di stato e quarantena sono bloccate durante recovery', () => {
  const { storage, store } = partialSetup();
  assert.throws(() => store.removeKey(KEY), (error) => error.code === 'INTEGRITY_ERROR');
  assert.throws(() => store.removeKey(RECOVERY_KEY), (error) => error.code === 'INTEGRITY_ERROR');
  assert.ok(storage.map.get(KEY));
  assert.ok(storage.map.get(RECOVERY_KEY));
});

test('B1-02f repository gate: reset, delete, import e save non toccano il ledger durante recovery', async () => {
  const storage = makeStorage({ [KEY]: invalidRaw() });
  let store;
  const guard = { active: false };
  const eventStore = createEventStore({ indexedDB: null, now: () => NOW, isWriteBlocked: () => guard.active });
  await eventStore.append({ id: 'e1', type: 'question_attempt', occurredAt: new Date(NOW).toISOString() });
  store = createStore({ storage, now: () => NOW });
  guard.active = Boolean(store.recovery?.active);
  const repository = createLocalRepository({ identity: INDIVIDUAL_IDENTITY, store, eventStore, now: () => NOW });
  const stateBefore = storage.map.get(KEY);

  for (const operation of [
    () => repository.reset({ scope: 'legacy', confirm: true }),
    () => repository.reset({ scope: 'all', confirm: true }),
    () => repository.reset({ scope: 'learning', confirm: true }),
    () => repository.reset({ scope: 'events', confirm: true }),
    () => repository.deleteEvents(['e1']),
    () => repository.saveEvent({ id: 'e2', type: 'question_attempt', occurredAt: new Date(NOW).toISOString() })
  ]) {
    await assert.rejects(operation, (error) => error.code === 'RECOVERY_ACTIVE');
  }

  const imported = await repository.importData({ app: 'gilda-drive-license', state: store.state });
  assert.equal(imported.ok, false);
  assert.equal(imported.error.code, 'RECOVERY_ACTIVE');
  assert.equal((await eventStore.all()).length, 1);
  assert.equal(storage.map.get(KEY), stateBefore);
  assert.equal(store.recovery?.active, true);
});

test('B1-02f event store gate: append, deleteMany e clear sono bloccati direttamente', async () => {
  const eventStore = createEventStore({ indexedDB: null, now: () => NOW, isWriteBlocked: () => true });
  const appended = await eventStore.append({ id: 'e1', type: 'x', occurredAt: new Date(NOW).toISOString() });
  assert.equal(appended.ok, false);
  assert.equal(appended.code, 'RECOVERY_ACTIVE');
  assert.deepEqual(await eventStore.all(), []);
  const deleted = await eventStore.deleteMany(['e1']);
  assert.equal(deleted.ok, false);
  assert.equal(deleted.code, 'RECOVERY_ACTIVE');
  const cleared = await eventStore.clear();
  assert.equal(cleared.ok, false);
  assert.equal(cleared.code, 'RECOVERY_ACTIVE');
});
