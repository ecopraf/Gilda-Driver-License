import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, defaultState, normalizeState, APP_ID } from '../assets/js/core/storage.js';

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

test('defaultState contiene tutte le sezioni attese', () => {
  const state = defaultState(1700000000000);
  assert.equal(state.version, 1);
  assert.equal(state.profile.onboarded, false);
  assert.equal(state.settings.dailyGoal, 10);
  assert.deepEqual(state.favorites, { lessons: [], signs: [] });
  assert.deepEqual(state.sessions, []);
  assert.equal(state.createdAt, new Date(1700000000000).toISOString());
});

test('normalizeState gestisce dati corrotti e valori fuori scala', () => {
  const state = normalizeState({
    settings: { dailyGoal: 999, theme: 'viola' },
    lessons: { L01: { status: 'boh', scroll: 4 } },
    questionStats: { Q1: { seen: -3, correct: '2', wrong: 1, flagged: 'si', confidenceCounts: { low: -2, high: '3' }, confidenceLog: [{ value: 'high', at: '2026-01-10T12:00:00Z' }, { value: 'boh', at: '2026-01-10T12:00:00Z' }], slowCount: '2', responseMsTotal: 40000, responseCount: '2' } },
    sessions: [{ total: 10, correct: 8, type: 'exam', passed: true }, { total: 0 }, null],
    streak: { current: -5, best: '7' }
  });
  assert.equal(state.settings.dailyGoal, 100);
  assert.equal(state.settings.theme, 'auto');
  assert.equal(state.lessons.L01.status, 'started');
  assert.equal(state.lessons.L01.scroll, 1);
  assert.equal(state.questionStats.Q1.seen, 0);
  assert.equal(state.questionStats.Q1.flagged, false);
  assert.deepEqual(state.questionStats.Q1.confidenceCounts, { low: 0, medium: 0, high: 3 });
  assert.equal(state.questionStats.Q1.confidenceLog.length, 1);
  assert.equal(state.questionStats.Q1.confidenceLog[0].value, 'high');
  assert.equal(state.questionStats.Q1.slowCount, 2);
  assert.equal(state.questionStats.Q1.responseMsTotal, 40000);
  assert.equal(state.questionStats.Q1.responseCount, 2);
  assert.equal(state.sessions.length, 1);
  assert.equal(state.streak.best, 7);
});

test('normalizeState conserva i progressi 2.0.2 senza scenarioStats', () => {
  const state = normalizeState({
    profile: { name: 'Gilda', onboarded: true },
    questionStats: { Q1: { seen: 3, correct: 2, wrong: 1 } },
    sessions: [{ id: 'q1', type: 'quiz', total: 5, correct: 4, wrong: 1, at: '2026-12-01T10:00:00.000Z' }]
  });
  assert.equal(state.profile.name, 'Gilda');
  assert.equal(state.questionStats.Q1.seen, 3);
  assert.equal(state.sessions.length, 1);
  assert.deepEqual(state.scenarioStats, {});
});

test('salva e ricarica i progressi', () => {
  const storage = memoryStorage();
  const store = createStore({ storage, now: () => 1000 });
  store.update((state) => {
    state.profile.name = 'Gilda';
    state.lessons.L01 = { status: 'done', scroll: 1, activeMs: 45000 };
  });
  const reloaded = createStore({ storage, now: () => 2000 });
  assert.equal(reloaded.state.profile.name, 'Gilda');
  assert.equal(reloaded.state.lessons.L01.status, 'done');
  assert.equal(reloaded.state.lessons.L01.activeMs, 45000);
  assert.equal(storage.size, 1);
});

test('esporta e importa un backup completo', () => {
  const storage = memoryStorage();
  const store = createStore({ storage });
  store.update((state) => {
    state.profile.name = 'Gilda';
    state.sessions.push({ id: 's1', type: 'quiz', total: 5, correct: 4, at: new Date().toISOString() });
    state.scenarioStats.S01 = {
      seen: 2, correct: 1, wrong: 1, lastCorrect: false, lastChoice: 'b', lastSeen: new Date().toISOString()
    };
    state.questionStats.Q1 = {
      seen: 1, correct: 1, wrong: 0, lastCorrect: true, flagged: false, lastSeen: new Date().toISOString(),
      confidenceCounts: { low: 1, medium: 0, high: 2 },
      confidenceLog: [{ value: 'high', at: new Date().toISOString() }],
      slowCount: 1, responseMsTotal: 30000, responseCount: 1,
      srs: { ease: 2.5, intervalDays: 1, repetitions: 1, lapses: 0, dueAt: new Date(Date.now() + 86400000).toISOString(), state: 'learning', confidence: 'high', lastConfidence: 'medium' }
    };
  });
  const text = store.exportText();
  const parsed = JSON.parse(text);
  assert.equal(parsed.app, APP_ID);
  assert.equal(parsed.state.profile.name, 'Gilda');
  assert.equal(parsed.state.questionStats.Q1.srs.intervalDays, 1);
  assert.equal(parsed.state.questionStats.Q1.srs.confidence, 'high');
  assert.deepEqual(parsed.state.questionStats.Q1.confidenceCounts, { low: 1, medium: 0, high: 2 });
  assert.equal(parsed.state.questionStats.Q1.confidenceLog.length, 1);
  assert.equal(parsed.state.questionStats.Q1.slowCount, 1);
  assert.equal(parsed.state.scenarioStats.S01.seen, 2);

  const other = createStore({ storage: memoryStorage() });
  const result = other.importText(text);
  assert.equal(result.ok, true);
  assert.equal(other.state.profile.name, 'Gilda');
  assert.equal(other.state.scenarioStats.S01.correct, 1);
  assert.equal(other.state.sessions.length, 1);
  assert.equal(other.state.questionStats.Q1.srs.state, 'learning');
  assert.deepEqual(other.state.questionStats.Q1.confidenceCounts, { low: 1, medium: 0, high: 2 });
  assert.equal(other.state.questionStats.Q1.confidenceLog[0].value, 'high');
  assert.equal(other.state.questionStats.Q1.srs.intervalDays, 1);
  assert.equal(other.state.questionStats.Q1.srs.confidence, 'high');
  assert.equal(other.state.questionStats.Q1.srs.lastConfidence, 'medium');
});

test('rifiuta backup non validi', () => {
  const store = createStore({ storage: memoryStorage() });
  assert.equal(store.importText('non-json').ok, false);
  assert.equal(store.importText('{"foo":1}').ok, false);
  assert.equal(store.importText(JSON.stringify({ app: 'altra-app', state: { lessons: {} } })).ok, false);
});

test('reset riporta allo stato iniziale', () => {
  const store = createStore({ storage: memoryStorage() });
  store.update((state) => { state.profile.name = 'X'; state.lessons.L01 = { status: 'done' }; });
  store.reset();
  assert.equal(store.state.profile.name, '');
  assert.deepEqual(store.state.lessons, {});
});

test('funziona anche senza localStorage disponibile', () => {
  const broken = {
    getItem() { throw new Error('no'); },
    setItem() { throw new Error('no'); },
    removeItem() { throw new Error('no'); }
  };
  const store = createStore({ storage: broken });
  assert.equal(store.available, false);
  store.update((state) => { state.profile.name = 'Gilda'; });
  assert.equal(store.state.profile.name, 'Gilda');
});
