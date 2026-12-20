import { EVENT_SCHEMA_VERSION } from '../core/app-meta.js';

export const EVENT_TYPES = Object.freeze({
  QUESTION_ATTEMPT: 'question_attempt',
  LEARNING_SESSION: 'learning_session',
  SCENARIO_ATTEMPT: 'scenario_attempt',
  LESSON_PROGRESS: 'lesson_progress',
  CONFIDENCE_RATING: 'confidence_rating'
});

const CONFIDENCE_VALUES = new Set(['low', 'medium', 'high']);

function randomPart() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createEventId(prefix = 'evt') {
  return `${prefix}_${randomPart()}`;
}

export function toIso(value = Date.now()) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : new Date().toISOString();
}

function nonNegative(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number) : null;
}

function confidenceValue(value) {
  return CONFIDENCE_VALUES.has(value) ? value : null;
}

export function createQuestionAttempt({
  question,
  sessionId = null,
  mode = 'quiz',
  answerGiven,
  answerCorrect,
  responseMs = null,
  confidence = null,
  occurredAt = Date.now(),
  appVersion = 'unknown',
  contentVersion = 'unknown'
} = {}) {
  const given = typeof answerGiven === 'boolean' ? answerGiven : null;
  return {
    schemaVersion: EVENT_SCHEMA_VERSION,
    type: EVENT_TYPES.QUESTION_ATTEMPT,
    id: createEventId('attempt'),
    questionId: question?.id || null,
    topicId: question?.topic || 'altro',
    sessionId: sessionId || null,
    mode: String(mode || 'quiz'),
    answerGiven: given,
    answerCorrect: given === null ? null : typeof answerCorrect === 'boolean' ? answerCorrect : null,
    responseMs: nonNegative(responseMs),
    occurredAt: toIso(occurredAt),
    confidence: confidenceValue(confidence),
    appVersion,
    contentVersion
  };
}

export function createLearningSession({
  id,
  type = 'quiz',
  mode = 'quiz',
  startedAt,
  finishedAt,
  durationMs = 0,
  total = 0,
  correct = 0,
  wrong = 0,
  unanswered = 0,
  passed = null,
  topics = {},
  appVersion = 'unknown',
  contentVersion = 'unknown'
} = {}) {
  const finish = toIso(finishedAt);
  const finishMs = Date.parse(finish);
  const start = startedAt ? toIso(startedAt) : toIso(finishMs - Math.max(0, Number(durationMs) || 0));
  return {
    schemaVersion: EVENT_SCHEMA_VERSION,
    type: EVENT_TYPES.LEARNING_SESSION,
    id: id || createEventId('session'),
    sessionType: String(type || 'quiz'),
    mode: String(mode || 'quiz'),
    startedAt: start,
    finishedAt: finish,
    durationMs: nonNegative(durationMs) ?? 0,
    total: nonNegative(total) ?? 0,
    correct: nonNegative(correct) ?? 0,
    wrong: nonNegative(wrong) ?? 0,
    unanswered: nonNegative(unanswered) ?? 0,
    passed: typeof passed === 'boolean' ? passed : null,
    topics: topics && typeof topics === 'object' ? topics : {},
    appVersion,
    contentVersion
  };
}

export function createScenarioAttempt({
  scenario,
  sessionId = null,
  selectedChoice,
  isCorrect,
  responseMs = null,
  occurredAt = Date.now(),
  appVersion = 'unknown',
  contentVersion = 'unknown'
} = {}) {
  return {
    schemaVersion: EVENT_SCHEMA_VERSION,
    type: EVENT_TYPES.SCENARIO_ATTEMPT,
    id: createEventId('scenario-attempt'),
    scenarioId: scenario?.id || null,
    topicId: scenario?.topic || 'altro',
    sessionId: sessionId || null,
    selectedChoice: selectedChoice == null ? null : String(selectedChoice),
    isCorrect: Boolean(isCorrect),
    responseMs: nonNegative(responseMs),
    occurredAt: toIso(occurredAt),
    appVersion,
    contentVersion
  };
}

export function createLessonProgressEvent({
  lessonId,
  eventType,
  occurredAt = Date.now(),
  elapsedMs = 0,
  sessionId = null,
  appVersion = 'unknown',
  contentVersion = 'unknown'
} = {}) {
  return {
    schemaVersion: EVENT_SCHEMA_VERSION,
    type: EVENT_TYPES.LESSON_PROGRESS,
    id: createEventId('lesson-event'),
    lessonId: lessonId || null,
    sessionId: sessionId || null,
    eventType: String(eventType || 'progress'),
    occurredAt: toIso(occurredAt),
    elapsedMs: nonNegative(elapsedMs) ?? 0,
    appVersion,
    contentVersion
  };
}

export function createConfidenceRating({
  question,
  confidence,
  sessionId = null,
  occurredAt = Date.now(),
  appVersion = 'unknown',
  contentVersion = 'unknown'
} = {}) {
  return {
    schemaVersion: EVENT_SCHEMA_VERSION,
    type: EVENT_TYPES.CONFIDENCE_RATING,
    id: createEventId('confidence'),
    questionId: question?.id || null,
    topicId: question?.topic || 'altro',
    sessionId: sessionId || null,
    confidence: confidenceValue(confidence),
    occurredAt: toIso(occurredAt),
    appVersion,
    contentVersion
  };
}
