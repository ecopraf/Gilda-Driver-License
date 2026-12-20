import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../assets/js/core/storage.js';
import { createLearningService } from '../assets/js/core/learning-service.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key)
  };
}

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function makeService() {
  let now = Date.parse('2026-12-20T10:00:00.000Z');
  const store = createStore({ storage: memoryStorage(), now: () => now });
  const saved = { attempts: [], sessions: [], scenarios: [], lessons: [], confidence: [] };
  const repository = {
    get state() { return store.state; },
    update: (mutator, options) => store.update(mutator, options),
    saveAttempt: async (event) => { saved.attempts.push(event); return { ok: true }; },
    saveSession: async (event) => { saved.sessions.push(event); return { ok: true }; },
    saveScenarioAttempt: async (event) => { saved.scenarios.push(event); return { ok: true }; },
    saveLessonProgress: async (event) => { saved.lessons.push(event); return { ok: true }; },
    saveConfidence: async (event) => { saved.confidence.push(event); return { ok: true }; }
  };
  const service = createLearningService({
    repository,
    now: () => now,
    appVersion: '2.8.0',
    getContentVersion: () => '2026-12-20'
  });
  return { store, service, saved, advance: (ms) => { now += ms; } };
}

test('answerQuestion aggiorna gli aggregati e registra QuestionAttempt', async () => {
  const { store, service, saved } = makeService();
  const question = { id: 'Q1', topic: 'precedenza', answer: true };
  service.answerQuestion(question, true, { responseMs: 1200, mode: 'exam', sessionId: 'session_1' });
  await flush();

  assert.equal(store.state.questionStats.Q1.seen, 1);
  assert.equal(store.state.questionStats.Q1.correct, 1);
  assert.equal(store.state.topicStats.precedenza.seen, 1);
  assert.equal(saved.attempts.length, 1);
  assert.equal(saved.attempts[0].sessionId, 'session_1');
  assert.equal(saved.attempts[0].mode, 'exam');
  assert.equal(saved.attempts[0].answerGiven, true);
  assert.equal(saved.attempts[0].responseMs, 1200);
  assert.equal(saved.attempts[0].appVersion, '2.8.0');
  assert.equal(saved.attempts[0].contentVersion, '2026-12-20');
});

test('answerQuestion deriva la risposta data per una risposta sbagliata', async () => {
  const { service, saved } = makeService();
  const question = { id: 'Q2', topic: 'divieto', answer: true };
  service.answerQuestion(question, false, { responseMs: 500 });
  await flush();
  assert.equal(saved.attempts[0].answerGiven, false);
  assert.equal(saved.attempts[0].answerCorrect, false);
});

test('una domanda non risposta resta distinta da una risposta errata', async () => {
  const { store, service, saved } = makeService();
  const question = { id: 'Q4', topic: 'precedenza', answer: false };
  service.answerQuestion(question, false, {
    mode: 'exam',
    sessionId: 'session_unanswered',
    answerGiven: null,
    answerCorrect: null
  });
  await flush();

  assert.equal(saved.attempts[0].answerGiven, null);
  assert.equal(saved.attempts[0].answerCorrect, null);
  assert.equal(saved.attempts[0].responseMs, null);
  assert.equal(store.state.questionStats.Q4.seen, 1);
  assert.equal(store.state.questionStats.Q4.wrong, 1);
});

test('rateQuestion registra la sicurezza senza alterare la correttezza', async () => {
  const { store, service, saved } = makeService();
  const question = { id: 'Q3', topic: 'sosta', answer: false };
  service.answerQuestion(question, true, { responseMs: 900 });
  service.rateQuestion(question, 'high');
  await flush();

  assert.equal(store.state.questionStats.Q3.correct, 1);
  assert.equal(store.state.questionStats.Q3.srs.confidence, 'high');
  assert.equal(saved.confidence.length, 1);
  assert.equal(saved.confidence[0].confidence, 'high');
});

test('addSession salva la sessione aggregata e LearningSession', async () => {
  const { store, service, saved } = makeService();
  const id = service.addSession({
    type: 'quiz',
    mode: 'rapido',
    total: 5,
    correct: 4,
    wrong: 1,
    unanswered: 0,
    durationMs: 30000,
    topics: { precedenza: 5 }
  });
  await flush();

  assert.ok(id);
  assert.equal(store.state.sessions.length, 1);
  assert.equal(store.state.sessions[0].id, id);
  assert.equal(saved.sessions.length, 1);
  assert.equal(saved.sessions[0].id, id);
  assert.equal(saved.sessions[0].sessionType, 'quiz');
  assert.equal(saved.sessions[0].total, 5);
  assert.equal(saved.sessions[0].durationMs, 30000);
});

test('answerScenario aggiorna scenarioStats e registra ScenarioAttempt', async () => {
  const { store, service, saved } = makeService();
  const scenario = { id: 'S1', topic: 'incroci' };
  service.answerScenario(scenario, 'b', false, { responseMs: 700, sessionId: 'ss1' });
  await flush();

  assert.equal(store.state.scenarioStats.S1.seen, 1);
  assert.equal(store.state.scenarioStats.S1.wrong, 1);
  assert.equal(saved.scenarios.length, 1);
  assert.equal(saved.scenarios[0].scenarioId, 'S1');
  assert.equal(saved.scenarios[0].selectedChoice, 'b');
  assert.equal(saved.scenarios[0].sessionId, 'ss1');
});

test('le lezioni registrano started/completed con tempo effettivo', async () => {
  const { store, service, saved, advance } = makeService();
  service.startLesson('L01');
  await flush();
  assert.equal(store.state.lessons.L01.status, 'started');
  assert.ok(store.state.lessons.L01.startedAt);
  assert.equal(saved.lessons[0].eventType, 'started');

  advance(60000);
  const isNew = service.completeLesson('L01');
  await flush();
  assert.equal(isNew, true);
  assert.equal(store.state.lessons.L01.status, 'done');
  assert.equal(store.state.activity['2026-12-20'].lessons, 1);
  assert.equal(saved.lessons[1].eventType, 'completed');
  assert.equal(saved.lessons[1].elapsedMs, 60000);
});

test('le lezioni non conteggiano la pausa tra due aperture', async () => {
  const { store, service, saved, advance } = makeService();
  service.startLesson('L01');
  advance(5 * 60 * 1000);
  service.saveLessonScroll('L01', 0.5);
  service.endLessonSession('L01');

  advance(2 * 24 * 60 * 60 * 1000);
  service.startLesson('L01');
  advance(3 * 60 * 1000);
  service.completeLesson('L01');
  await flush();

  const completed = saved.lessons.filter((event) => event.eventType === 'completed').at(-1);
  assert.equal(completed.elapsedMs, 8 * 60 * 1000);
  assert.equal(store.state.lessons.L01.activeMs, 8 * 60 * 1000);
});

test('startLesson ripetuto non azzera né duplica la sessione', async () => {
  const { store, service, advance } = makeService();
  service.startLesson('L01');
  advance(10000);
  service.startLesson('L01');
  advance(5000);
  service.completeLesson('L01');
  await flush();
  assert.equal(store.state.lessons.L01.activeMs, 15000);
});

test('la pausa in background non conteggia il tempo nascosto', async () => {
  const { store, service, saved, advance } = makeService();
  service.startLesson('L02');
  advance(30000);
  assert.equal(service.pauseLessonSession('L02'), 30000);
  advance(60 * 60 * 1000);
  service.completeLesson('L02');
  await flush();

  const completed = saved.lessons.filter((event) => event.eventType === 'completed').at(-1);
  assert.equal(completed.elapsedMs, 30000);
  assert.equal(store.state.lessons.L02.activeMs, 30000);
});

test('la ripresa dopo il background continua dal tempo attivo', async () => {
  const { store, service, saved, advance } = makeService();
  service.startLesson('L02');
  advance(30000);
  service.pauseLessonSession('L02');
  advance(60 * 60 * 1000);
  assert.equal(service.resumeLessonSession('L02'), true);
  advance(20000);
  service.completeLesson('L02');
  await flush();

  const completed = saved.lessons.filter((event) => event.eventType === 'completed').at(-1);
  assert.equal(completed.elapsedMs, 50000);
  assert.equal(store.state.lessons.L02.activeMs, 50000);
});

test('visibilitychange ripetuti non raddoppiano il tempo', async () => {
  const { store, service, advance } = makeService();
  service.startLesson('L03');
  advance(10000);
  service.pauseLessonSession('L03');
  assert.equal(service.pauseLessonSession('L03'), 0);
  assert.equal(service.resumeLessonSession('L03'), true);
  assert.equal(service.resumeLessonSession('L03'), false);
  advance(5000);
  service.pauseLessonSession('L03');
  advance(60 * 60 * 1000);
  service.resumeLessonSession('L03');
  advance(5000);
  service.completeLesson('L03');
  await flush();
  assert.equal(store.state.lessons.L03.activeMs, 20000);
});

test('pagehide e cleanup non conteggiano due volte lo stesso intervallo', async () => {
  const { store, service, advance } = makeService();
  service.startLesson('L04');
  advance(15000);
  service.pauseLessonSession('L04');
  service.endLessonSession('L04');
  advance(60 * 60 * 1000);
  service.completeLesson('L04');
  await flush();
  assert.equal(store.state.lessons.L04.activeMs, 15000);
});

test('la navigazione chiude la sessione e la riapertura parte da zero', async () => {
  const { store, service, advance } = makeService();
  service.startLesson('L05');
  advance(10000);
  service.endLessonSession('L05');
  advance(2 * 60 * 60 * 1000);
  service.startLesson('L05');
  advance(5000);
  service.completeLesson('L05');
  await flush();
  assert.equal(store.state.lessons.L05.activeMs, 15000);
});

test('il completamento salva il tempo una sola volta', async () => {
  const { store, service, saved, advance } = makeService();
  service.startLesson('L06');
  advance(10000);
  assert.equal(service.completeLesson('L06'), true);
  advance(5000);
  assert.equal(service.completeLesson('L06'), false);
  await flush();

  assert.equal(saved.lessons.filter((event) => event.eventType === 'completed').length, 1);
  assert.equal(store.state.lessons.L06.activeMs, 10000);
});

test('una lezione completata non viene riaperta da startLesson o resume', async () => {
  const { store, service, advance } = makeService();
  service.startLesson('L07');
  advance(5000);
  service.completeLesson('L07');
  advance(60 * 60 * 1000);
  assert.equal(service.startLesson('L07'), false);
  assert.equal(service.resumeLessonSession('L07'), false);
  service.completeLesson('L07');
  await flush();
  assert.equal(store.state.lessons.L07.activeMs, 5000);
});

test('lo scroll mentre la scheda è nascosta non estende il conteggio', async () => {
  const { store, service, advance } = makeService();
  service.startLesson('L08');
  advance(10000);
  service.pauseLessonSession('L08');
  advance(60 * 60 * 1000);
  service.saveLessonScroll('L08', 0.75);
  assert.equal(store.state.lessons.L08.activeMs, 10000);
  service.resumeLessonSession('L08');
  advance(5000);
  service.completeLesson('L08');
  await flush();
  assert.equal(store.state.lessons.L08.activeMs, 15000);
});

test('pagehide e pageshow simulati non perdono né duplicano il tempo', async () => {
  const { store, service, advance } = makeService();
  service.startLesson('L09');
  advance(20000);
  service.pauseLessonSession('L09');
  advance(60 * 60 * 1000);
  service.resumeLessonSession('L09');
  advance(10000);
  service.completeLesson('L09');
  await flush();
  assert.equal(store.state.lessons.L09.activeMs, 30000);
});
