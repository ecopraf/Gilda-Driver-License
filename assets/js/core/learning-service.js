import { recordAnswer, recordConfidence, recordLessonActivity, recordSession } from './stats.js';
import { recordScenarioAnswer } from './scenarios.js';
import {
  createConfidenceRating,
  createEventId,
  createLearningSession,
  createLessonProgressEvent,
  createQuestionAttempt,
  createScenarioAttempt
} from '../events/model.js';

function safeEventSave(promise) {
  Promise.resolve(promise).catch((error) => {
    console.warn('Evento didattico non salvato.', error);
  });
}

export function createLearningService({
  repository,
  now = () => Date.now(),
  appVersion = 'unknown',
  getContentVersion = () => 'unknown'
} = {}) {
  if (!repository) throw new Error('LearningService richiede un repository.');

  const contentVersion = () => String(getContentVersion?.() || 'unknown');

  function answerQuestion(question, isCorrect, {
    responseMs = null,
    mode = 'quiz',
    sessionId = null,
    confidence = null,
    answerGiven = null
  } = {}) {
    const at = now();
    repository.update((state) => recordAnswer(state, question, isCorrect, at, { responseMs }));
    const given = typeof answerGiven === 'boolean'
      ? answerGiven
      : isCorrect
        ? question?.answer
        : !question?.answer;
    const event = createQuestionAttempt({
      question,
      sessionId,
      mode,
      answerGiven: given,
      answerCorrect: isCorrect,
      responseMs,
      confidence,
      occurredAt: at,
      appVersion,
      contentVersion: contentVersion()
    });
    safeEventSave(repository.saveAttempt(event));
    return event;
  }

  function rateQuestion(question, confidence, { sessionId = null } = {}) {
    const at = now();
    repository.update((state) => recordConfidence(state, question, confidence, at));
    const event = createConfidenceRating({
      question,
      confidence,
      sessionId,
      occurredAt: at,
      appVersion,
      contentVersion: contentVersion()
    });
    safeEventSave(repository.saveConfidence(event));
    return event;
  }

  function addSession(session) {
    const prefix = session.type === 'exam' ? 'exam' : session.type === 'custom-exam' ? 'custom' : session.type === 'scenario' ? 'scenario' : 'quiz';
    const id = session.id || createEventId(prefix);
    const at = session.at || new Date(now()).toISOString();
    const record = { ...session, id, at };
    repository.update((state) => recordSession(state, record));
    const event = createLearningSession({
      id,
      type: session.type || 'quiz',
      mode: session.mode || 'quiz',
      startedAt: session.startedAt || null,
      finishedAt: at,
      durationMs: session.durationMs || 0,
      total: session.total || 0,
      correct: session.correct || 0,
      wrong: session.wrong || 0,
      unanswered: session.unanswered || 0,
      passed: session.passed,
      topics: session.topics || {},
      appVersion,
      contentVersion: contentVersion()
    });
    safeEventSave(repository.saveSession(event));
    return id;
  }

  function answerScenario(scenario, choiceId, isCorrect, { responseMs = null, sessionId = null } = {}) {
    const at = now();
    repository.update((state) => recordScenarioAnswer(state, scenario, choiceId, isCorrect, at));
    const event = createScenarioAttempt({
      scenario,
      sessionId,
      selectedChoice: choiceId,
      isCorrect,
      responseMs,
      occurredAt: at,
      appVersion,
      contentVersion: contentVersion()
    });
    safeEventSave(repository.saveScenarioAttempt(event));
    return event;
  }

  function startLesson(lessonId) {
    if (repository.state.lessons[lessonId]) return;
    const at = now();
    const iso = new Date(at).toISOString();
    repository.update((state) => {
      state.lessons[lessonId] = { status: 'started', scroll: 0, completedAt: null, startedAt: iso, updatedAt: iso };
    }, { silent: true });
    safeEventSave(repository.saveLessonProgress(createLessonProgressEvent({
      lessonId,
      eventType: 'started',
      occurredAt: at,
      elapsedMs: 0,
      appVersion,
      contentVersion: contentVersion()
    })));
  }

  function saveLessonScroll(lessonId, scroll) {
    repository.update((state) => {
      const entry = state.lessons[lessonId] || { status: 'started', completedAt: null };
      state.lessons[lessonId] = {
        ...entry,
        status: entry.status === 'done' ? 'done' : 'started',
        scroll: Math.min(1, Math.max(0, scroll)),
        startedAt: entry.startedAt || null,
        updatedAt: new Date(now()).toISOString()
      };
    }, { silent: true });
  }

  function completeLesson(lessonId) {
    const current = repository.state.lessons[lessonId];
    const alreadyDone = current?.status === 'done';
    const at = now();
    const startedAt = current?.startedAt ? Date.parse(current.startedAt) : null;
    const elapsedMs = Number.isFinite(startedAt) ? Math.max(0, at - startedAt) : 0;
    repository.update((state) => {
      const entry = state.lessons[lessonId] || { scroll: 1 };
      state.lessons[lessonId] = {
        ...entry,
        status: 'done',
        scroll: 1,
        startedAt: entry.startedAt || null,
        completedAt: entry.completedAt || new Date(at).toISOString(),
        updatedAt: new Date(at).toISOString()
      };
      if (!alreadyDone) recordLessonActivity(state, lessonId, at);
    });
    safeEventSave(repository.saveLessonProgress(createLessonProgressEvent({
      lessonId,
      eventType: 'completed',
      occurredAt: at,
      elapsedMs,
      appVersion,
      contentVersion: contentVersion()
    })));
    return !alreadyDone;
  }

  function reopenLesson(lessonId) {
    const at = now();
    repository.update((state) => {
      if (state.lessons[lessonId]) state.lessons[lessonId].status = 'started';
    });
    safeEventSave(repository.saveLessonProgress(createLessonProgressEvent({
      lessonId,
      eventType: 'reopened',
      occurredAt: at,
      elapsedMs: 0,
      appVersion,
      contentVersion: contentVersion()
    })));
  }

  return {
    answerQuestion,
    rateQuestion,
    addSession,
    answerScenario,
    startLesson,
    saveLessonScroll,
    completeLesson,
    reopenLesson
  };
}
