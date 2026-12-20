import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEventId,
  createLearningSession,
  createLessonProgressEvent,
  createQuestionAttempt,
  createScenarioAttempt,
  toIso
} from '../assets/js/events/model.js';
import { createEventStore } from '../assets/js/events/event-store.js';

const question = { id: 'Q0001', topic: 'precedenza', answer: true };
const scenario = { id: 'S01', topic: 'incroci' };

test('gli ID evento sono univoci e hanno un prefisso leggibile', () => {
  const ids = new Set(Array.from({ length: 100 }, () => createEventId('attempt')));
  assert.equal(ids.size, 100);
  for (const id of ids) assert.match(id, /^attempt_[A-Za-z0-9_-]+$/);
});

test('toIso normalizza date valide e non valide', () => {
  assert.equal(toIso('2026-12-20T10:00:00.000Z'), '2026-12-20T10:00:00.000Z');
  assert.match(toIso('non-una-data'), /^\d{4}-\d{2}-\d{2}T/);
});

test('QuestionAttempt conserva risposta, tempo, sessione e versione contenuti', () => {
  const event = createQuestionAttempt({
    question,
    sessionId: 'session_1',
    mode: 'exam',
    answerGiven: true,
    answerCorrect: true,
    responseMs: 1234.6,
    confidence: 'high',
    occurredAt: '2026-12-20T10:00:00.000Z',
    appVersion: '2.8.0',
    contentVersion: '2026-12-20'
  });
  assert.equal(event.type, 'question_attempt');
  assert.equal(event.questionId, 'Q0001');
  assert.equal(event.topicId, 'precedenza');
  assert.equal(event.sessionId, 'session_1');
  assert.equal(event.mode, 'exam');
  assert.equal(event.answerGiven, true);
  assert.equal(event.answerCorrect, true);
  assert.equal(event.responseMs, 1235);
  assert.equal(event.occurredAt, '2026-12-20T10:00:00.000Z');
  assert.equal(event.confidence, 'high');
  assert.equal(event.appVersion, '2.8.0');
  assert.equal(event.contentVersion, '2026-12-20');
});

test('QuestionAttempt non inventa tempi o confidence non validi', () => {
  const event = createQuestionAttempt({
    question,
    answerGiven: false,
    answerCorrect: false,
    responseMs: -4,
    confidence: 'boh'
  });
  assert.equal(event.responseMs, null);
  assert.equal(event.confidence, null);
});

test('QuestionAttempt distingue una domanda non risposta', () => {
  const event = createQuestionAttempt({
    question,
    answerGiven: null,
    answerCorrect: null,
    responseMs: null,
    mode: 'exam'
  });
  assert.equal(event.answerGiven, null);
  assert.equal(event.answerCorrect, null);
  assert.equal(event.responseMs, null);

  const inconsistent = createQuestionAttempt({ question, answerGiven: null, answerCorrect: false });
  assert.equal(inconsistent.answerGiven, null);
  assert.equal(inconsistent.answerCorrect, null);
});

test('LearningSession calcola startedAt da finishedAt e durationMs', () => {
  const event = createLearningSession({
    id: 'session_2',
    type: 'exam',
    mode: 'exam',
    finishedAt: '2026-12-20T10:20:00.000Z',
    durationMs: 1200000,
    total: 30,
    correct: 27,
    wrong: 3,
    passed: true,
    appVersion: '2.8.0',
    contentVersion: '2026-12-20'
  });
  assert.equal(event.startedAt, '2026-12-20T10:00:00.000Z');
  assert.equal(event.finishedAt, '2026-12-20T10:20:00.000Z');
  assert.equal(event.total, 30);
  assert.equal(event.wrong, 3);
  assert.equal(event.passed, true);
});

test('ScenarioAttempt e LessonProgressEvent mantengono i campi didattici', () => {
  const scenarioEvent = createScenarioAttempt({
    scenario,
    sessionId: 'session_3',
    selectedChoice: 'b',
    isCorrect: false,
    responseMs: 800,
    occurredAt: '2026-12-20T10:00:00.000Z'
  });
  assert.equal(scenarioEvent.scenarioId, 'S01');
  assert.equal(scenarioEvent.selectedChoice, 'b');
  assert.equal(scenarioEvent.isCorrect, false);

  const lessonEvent = createLessonProgressEvent({
    lessonId: 'L01',
    eventType: 'completed',
    elapsedMs: 45000,
    occurredAt: '2026-12-20T10:00:00.000Z'
  });
  assert.equal(lessonEvent.lessonId, 'L01');
  assert.equal(lessonEvent.eventType, 'completed');
  assert.equal(lessonEvent.elapsedMs, 45000);
});

test('event store in memoria accoda, filtra, conta ed esporta', async () => {
  const store = createEventStore({ indexedDB: null, now: () => 1700000000000 });
  assert.equal(store.backend, 'memory');
  await store.append({ id: 'e1', type: 'question_attempt', sessionId: 's1', occurredAt: '2026-12-20T10:00:00.000Z' });
  await store.append({ id: 'e2', type: 'question_attempt', sessionId: 's2', occurredAt: '2026-12-20T10:01:00.000Z' });
  await store.append({ id: 'e3', type: 'learning_session', sessionId: 's1', occurredAt: '2026-12-20T10:02:00.000Z' });

  assert.equal(await store.count(), 3);
  assert.equal(await store.count({ type: 'question_attempt' }), 2);
  assert.equal((await store.all({ sessionId: 's1' })).length, 2);
  assert.equal((await store.all({ limit: 1 }))[0].id, 'e3');

  const exported = await store.exportAll();
  assert.equal(exported.events.length, 3);
  assert.equal(exported.app, 'gilda-drive-license-events');

  const cleared = await store.clear();
  assert.equal(cleared.ok, true);
  assert.equal(cleared.backend, 'memory');
  assert.equal(await store.count(), 0);
});
