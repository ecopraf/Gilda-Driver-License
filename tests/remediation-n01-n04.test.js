import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createStore, defaultState } from '../assets/js/core/storage.js';
import { createEventStore } from '../assets/js/events/event-store.js';
import { createLocalRepository } from '../assets/js/storage/local-repository.js';
import { INDIVIDUAL_IDENTITY } from '../assets/js/storage/identity.js';

const NOW = 1700000000000;
const ISO = new Date(NOW).toISOString();
const root = process.cwd();

function memoryStorage() {
  const map = new Map();
  return { map, getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
}
function makeRepository() {
  const storage = memoryStorage();
  const store = createStore({ storage, now: () => NOW });
  const eventStore = createEventStore({ indexedDB: null, now: () => NOW });
  return { storage, store, eventStore, repository: createLocalRepository({ identity: INDIVIDUAL_IDENTITY, store, eventStore, now: () => NOW }) };
}
const progressBackup = (state) => JSON.stringify({ app: 'gilda-drive-license', version: 1, exportedAt: ISO, state });
const event = (id, payload = {}) => ({ id, type: 'session.completed', at: ISO, payload });
const eventArchive = (events) => JSON.stringify({ app: 'gilda-drive-license-events', events });

// ---------------- N-01: contratto testo-semplice di confirmDialog ----------------

const uiSource = readFileSync(join(root, 'assets/js/ui.js'), 'utf8');

test('N-01: confirmDialog non interpola message nell’HTML e usa un nodo con textContent', () => {
  const start = uiSource.indexOf('export function confirmDialog(');
  const body = uiSource.slice(start, uiSource.indexOf('\n}\n', start));
  assert.ok(start > -1, 'confirmDialog non trovato');
  assert.doesNotMatch(body, /body:\s*`/, 'il corpo non deve essere una stringa HTML');
  assert.doesNotMatch(body, /\$\{message\}/, 'message non deve essere interpolato nell’HTML');
  assert.match(body, /document\.createElement\('p'\)/, 'il corpo deve essere un nodo DOM');
  assert.match(body, /textContent\s*=\s*String\(message/, 'il testo deve passare da textContent');
  assert.match(body, /title:\s*escapeHtml\(/, 'il titolo deve essere escapato');
});

test('N-01: nessun chiamante di confirmDialog passa HTML intenzionale', () => {
  const dir = join(root, 'assets/js');
  const files = [];
  const walk = (path) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const full = join(path, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.js')) files.push(full);
    }
  };
  walk(dir);
  let calls = 0;
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    let index = source.indexOf('confirmDialog({');
    while (index > -1) {
      const isDefinition = source.slice(Math.max(0, index - 30), index).includes('function ');
      if (isDefinition) { index = source.indexOf('confirmDialog({', index + 1); continue; }
      const end = source.indexOf('});', index);
      const call = source.slice(index, end);
      calls += 1;
      assert.doesNotMatch(call, /<[a-zA-Z/]/, `HTML intenzionale in confirmDialog: ${file}`);
      index = source.indexOf('confirmDialog({', index + 1);
    }
  }
  assert.ok(calls >= 6, `chiamanti trovati: ${calls}`);
});

test('N-01: escapeHtml neutralizza i metacaratteri HTML', async () => {
  const { escapeHtml } = await import('../assets/js/core/format.js');
  const payload = 'x<img src=x onerror="window.__pwned=1">.json';
  const escaped = escapeHtml(payload);
  assert.ok(!escaped.includes('<'), 'il payload non deve contenere < dopo l’escape');
  assert.ok(!escaped.includes('>'), 'il payload non deve contenere > dopo l’escape');
  assert.ok(escaped.includes('&lt;img'), 'i metacaratteri devono essere codificati');
  assert.ok(escaped.includes('.json'), 'il testo leggibile deve restare');
});

// ---------------- N-02: contratto del risultato di importazione ----------------

test('N-02: importData restituisce unknownKeys vuoto su backup valido', async () => {
  const { repository } = makeRepository();
  const result = await repository.importData(progressBackup({ ...defaultState(NOW), profile: { name: 'N02', onboarded: true } }));
  assert.equal(result.ok, true);
  assert.deepEqual(result.unknownKeys, []);
  assert.equal(result.state.profile.name, 'N02');
});

test('N-02: importData riporta le chiavi sconosciute anche quando il backup viene rifiutato', async () => {
  const { repository, storage } = makeRepository();
  const withUnknown = { ...defaultState(NOW), profile: { name: 'X', onboarded: true }, futureField: 1 };
  const result = await repository.importData(progressBackup(withUnknown));
  assert.equal(result.ok, false);
  assert.deepEqual(result.unknownKeys, ['futureField']);
  assert.equal(storage.map.get('gdl.state.v1'), undefined, 'un backup rifiutato non deve scrivere');
});

test('N-02: importData include unknownKeys in tutte le varianti di risultato', async () => {
  const { repository } = makeRepository();
  const invalid = await repository.importData('{"app":"altra-app"}');
  assert.equal(invalid.ok, false);
  assert.deepEqual(Object.keys(invalid).sort(), ['error', 'ok', 'state', 'unknownKeys', 'warnings']);
  assert.deepEqual(invalid.unknownKeys, []);
});

test('N-02: importEvents restituisce esattamente la forma documentata', async () => {
  const { repository } = makeRepository();
  const result = await repository.importEvents(eventArchive([event('n02-1'), event('n02-2')]));
  assert.deepEqual(Object.keys(result).sort(), ['duplicateEvents', 'importedEvents', 'ok', 'warnings']);
  assert.equal(result.ok, true);
  assert.equal(result.importedEvents, 2);
});

test('N-02: nessun campo dichiara un commit multi-dominio inesistente', async () => {
  const { repository } = makeRepository();
  const data = await repository.importData(progressBackup({ ...defaultState(NOW), profile: { name: 'Y', onboarded: true } }));
  for (const key of ['stateCommitted', 'eventsCommitted', 'rollback']) {
    assert.equal(key in data, false, `importData non deve dichiarare ${key}`);
  }
  const events = await repository.importEvents(eventArchive([event('n02-3')]));
  for (const key of ['stateCommitted', 'eventsCommitted', 'rollback']) {
    assert.equal(key in events, false, `importEvents non deve dichiarare ${key}`);
  }
});

// ---------------- N-04: idempotenza per id, non per contenuto ----------------

test('N-04: stesso id e contenuto identico è un duplicato, non una riscrittura', async () => {
  const { repository, eventStore } = makeRepository();
  await repository.saveEvent(event('dup-1', { n: 1 }));
  const result = await repository.importEvents(eventArchive([event('dup-1', { n: 1 })]));
  assert.equal(result.importedEvents, 0);
  assert.equal(result.duplicateEvents, 1);
  assert.equal(await eventStore.count(), 1);
});

test('N-04: stesso id con payload diverso è un conflitto senza sovrascrittura', async () => {
  const { repository, eventStore } = makeRepository();
  await repository.saveEvent(event('dup-2', { n: 'originale' }));
  await assert.rejects(
    () => repository.importEvents(eventArchive([event('dup-2', { n: 'diverso' })])),
    (error) => error.code === 'CONFLICT'
  );
  const stored = await eventStore.get('dup-2');
  assert.equal(stored.payload.n, 'originale');
  assert.equal(await eventStore.count(), 1);
});

test('N-04: id diversi con contenuto identico vengono importati entrambi (nessuna deduplica per contenuto)', async () => {
  const { repository, eventStore } = makeRepository();
  const base = { type: 'session.completed', at: ISO, payload: { same: true } };
  const result = await repository.importEvents(eventArchive([{ ...base, id: 'same-a' }, { ...base, id: 'same-b' }]));
  assert.equal(result.importedEvents, 2);
  assert.equal(result.duplicateEvents, 0);
  assert.equal(await eventStore.count(), 2);
});
