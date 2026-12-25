import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuestionAttempt, createLearningSession } from '../assets/js/events/model.js';
import {
  EVENT_ENVELOPE_FIELDS,
  fromEventEnvelope,
  isEventEnvelope,
  toEventEnvelope,
  validateEventEnvelope
} from '../packages/learning-events/envelope.js';

const question = { id: 'Q1', topic: 'precedenza' };

test('l’envelope canonico contiene tutti i campi previsti', () => {
  const event = createQuestionAttempt({
    question,
    answerGiven: true,
    answerCorrect: true,
    responseMs: 120,
    occurredAt: '2026-12-20T10:00:00.000Z',
    appVersion: '2.8.2',
    contentVersion: '2026-12-20'
  });
  const envelope = toEventEnvelope(event, {
    userId: 'u1',
    workspaceId: 'w1',
    deviceId: 'd1',
    clientSeq: 7,
    assignmentId: 'a1'
  });
  assert.deepEqual(Object.keys(envelope), [...EVENT_ENVELOPE_FIELDS]);
  assert.equal(envelope.eventId, event.id);
  assert.equal(envelope.eventType, 'question_attempt');
  assert.equal(envelope.eventVersion, 1);
  assert.equal(envelope.userId, 'u1');
  assert.equal(envelope.workspaceId, 'w1');
  assert.equal(envelope.deviceId, 'd1');
  assert.equal(envelope.clientSeq, 7);
  assert.equal(envelope.assignmentId, 'a1');
  assert.equal(envelope.receivedAt, null);
  assert.equal(envelope.payload.questionId, 'Q1');
  assert.equal(envelope.payload.answerGiven, true);
});

test('receivedAt è server-only e non viene copiato dall’evento client', () => {
  const event = createQuestionAttempt({ question, answerGiven: true, answerCorrect: true, occurredAt: '2026-12-20T10:00:00.000Z' });
  event.receivedAt = '2026-12-20T10:00:01.000Z';
  const envelope = toEventEnvelope(event);
  assert.equal(envelope.receivedAt, null);
  const server = toEventEnvelope(event, { receivedAt: '2026-12-20T10:00:01.000Z' });
  assert.equal(server.receivedAt, '2026-12-20T10:00:01.000Z');
});

test('envelope e evento legacy sono reversibili', () => {
  const event = createQuestionAttempt({
    question,
    sessionId: 's1',
    answerGiven: false,
    answerCorrect: false,
    occurredAt: '2026-12-20T10:00:00.000Z',
    appVersion: '2.8.2',
    contentVersion: '2026-12-20'
  });
  const legacy = fromEventEnvelope(toEventEnvelope(event));
  assert.equal(legacy.id, event.id);
  assert.equal(legacy.type, event.type);
  assert.equal(legacy.questionId, event.questionId);
  assert.equal(legacy.sessionId, 's1');
  assert.equal(legacy.answerGiven, false);
  assert.equal(legacy.appVersion, '2.8.2');
});

test('LearningSession usa finishedAt come occurredAt quando manca occurredAt', () => {
  const session = createLearningSession({
    id: 'session_1',
    finishedAt: '2026-12-20T10:20:00.000Z',
    durationMs: 1200000,
    total: 30,
    correct: 27,
    wrong: 3
  });
  const envelope = toEventEnvelope(session);
  assert.equal(envelope.occurredAt, '2026-12-20T10:20:00.000Z');
  assert.equal(envelope.payload.total, 30);
  assert.equal(envelope.payload.finishedAt, '2026-12-20T10:20:00.000Z');
});

test('la validazione rifiuta envelope incompleti', () => {
  assert.equal(isEventEnvelope({}), false);
  const invalid = validateEventEnvelope({ eventId: 'x', eventType: 'question_attempt' });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.some((error) => error.includes('eventVersion')));
});
