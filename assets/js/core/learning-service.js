import { recordAnswer, recordConfidence, recordLessonActivity, recordSession } from './stats.js';
import { assertLearningRepository } from './storage.js';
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
  Promise.resolve(promise)
    .then((result) => {
      if (result && result.ok === false) {
        console.warn('Evento didattico non salvato.', result.error || result);
      }
    })
    .catch((error) => {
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
  assertLearningRepository(repository, { label: 'LearningService' });

  const contentVersion = () => String(getContentVersion?.() || 'unknown');
  const lessonSessions = new Map();

  function flushLessonSession(lessonId, at) {
    const session = lessonSessions.get(lessonId);
    if (!session || !session.active) return 0;
    const elapsed = Math.max(0, at - session.startedAt);
    session.startedAt = at;
    return elapsed;
  }

  function addLessonActiveMs(lessonId, at, elapsed) {
    if (elapsed <= 0) return;
    repository.update((state) => {
      const entry = state.lessons[lessonId];
      if (!entry) return;
      entry.activeMs = Math.max(0, Math.round((Number(entry.activeMs) || 0) + elapsed));
      entry.updatedAt = new Date(at).toISOString();
    }, { silent: true });
  }

  function answerQuestion(question, isCorrect, {
    responseMs = null,
    mode = 'quiz',
    sessionId = null,
    confidence = null,
    answerGiven,
    answerCorrect
  } = {}) {
    const at = now();
    const correct = typeof answerCorrect === 'boolean'
      ? answerCorrect
      : answerCorrect === null
        ? null
        : typeof isCorrect === 'boolean'
          ? isCorrect
          : null;
    const given = typeof answerGiven === 'boolean'
      ? answerGiven
      : answerGiven === null
        ? null
        : typeof correct === 'boolean'
          ? correct
            ? question?.answer
            : !question?.answer
          : null;
    const finalCorrect = given === null ? null : correct;
    repository.update((state) => recordAnswer(state, question, finalCorrect === true, at, { responseMs }));
    const event = createQuestionAttempt({
      question,
      sessionId,
      mode,
      answerGiven: given,
      answerCorrect: finalCorrect,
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
    const at = now();
    const existing = repository.state.lessons[lessonId];
    if (existing) {
      if (existing.status === 'done') return false;
      if (!lessonSessions.has(lessonId)) lessonSessions.set(lessonId, { startedAt: at, active: true });
      return true;
    }
    const iso = new Date(at).toISOString();
    repository.update((state) => {
      state.lessons[lessonId] = { status: 'started', scroll: 0, completedAt: null, startedAt: iso, activeMs: 0, updatedAt: iso };
    }, { silent: true });
    lessonSessions.set(lessonId, { startedAt: at, active: true });
    safeEventSave(repository.saveLessonProgress(createLessonProgressEvent({
      lessonId,
      eventType: 'started',
      occurredAt: at,
      elapsedMs: 0,
      appVersion,
      contentVersion: contentVersion()
    })));
    return true;
  }

  function saveLessonScroll(lessonId, scroll) {
    const at = now();
    const elapsed = flushLessonSession(lessonId, at);
    repository.update((state) => {
      const entry = state.lessons[lessonId] || { status: 'started', completedAt: null, startedAt: null, activeMs: 0 };
      state.lessons[lessonId] = {
        ...entry,
        status: entry.status === 'done' ? 'done' : 'started',
        scroll: Math.min(1, Math.max(0, scroll)),
        startedAt: entry.startedAt || null,
        activeMs: Math.max(0, Math.round((Number(entry.activeMs) || 0) + elapsed)),
        updatedAt: new Date(at).toISOString()
      };
    }, { silent: true });
  }

  function completeLesson(lessonId) {
    const at = now();
    const current = repository.state.lessons[lessonId];
    const alreadyDone = current?.status === 'done';
    if (alreadyDone) {
      lessonSessions.delete(lessonId);
      return false;
    }
    const elapsed = flushLessonSession(lessonId, at);
    const activeMs = Math.max(0, Math.round((Number(current?.activeMs) || 0) + elapsed));
    repository.update((state) => {
      const entry = state.lessons[lessonId] || { scroll: 1 };
      state.lessons[lessonId] = {
        ...entry,
        status: 'done',
        scroll: 1,
        startedAt: entry.startedAt || null,
        activeMs,
        completedAt: entry.completedAt || new Date(at).toISOString(),
        updatedAt: new Date(at).toISOString()
      };
      if (!alreadyDone) recordLessonActivity(state, lessonId, at);
    });
    lessonSessions.delete(lessonId);
    safeEventSave(repository.saveLessonProgress(createLessonProgressEvent({
      lessonId,
      eventType: 'completed',
      occurredAt: at,
      elapsedMs: activeMs,
      appVersion,
      contentVersion: contentVersion()
    })));
    return !alreadyDone;
  }

  function pauseLessonSession(lessonId) {
    const at = now();
    const session = lessonSessions.get(lessonId);
    if (!session || !session.active) return 0;
    const elapsed = Math.max(0, at - session.startedAt);
    session.active = false;
    session.startedAt = null;
    addLessonActiveMs(lessonId, at, elapsed);
    return elapsed;
  }

  function resumeLessonSession(lessonId) {
    const at = now();
    const entry = repository.state.lessons[lessonId];
    if (!entry || entry.status === 'done') return false;
    const session = lessonSessions.get(lessonId);
    if (session) {
      if (session.active) return false;
      session.active = true;
      session.startedAt = at;
      return true;
    }
    lessonSessions.set(lessonId, { startedAt: at, active: true });
    return true;
  }

  function endLessonSession(lessonId) {
    const at = now();
    const elapsed = flushLessonSession(lessonId, at);
    addLessonActiveMs(lessonId, at, elapsed);
    lessonSessions.delete(lessonId);
    return elapsed;
  }

  function reopenLesson(lessonId) {
    const at = now();
    const elapsed = flushLessonSession(lessonId, at);
    repository.update((state) => {
      const entry = state.lessons[lessonId];
      if (!entry) return;
      entry.status = 'started';
      entry.activeMs = Math.max(0, Math.round((Number(entry.activeMs) || 0) + elapsed));
      entry.updatedAt = new Date(at).toISOString();
    });
    lessonSessions.set(lessonId, { startedAt: at, active: true });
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
    pauseLessonSession,
    resumeLessonSession,
    endLessonSession,
    completeLesson,
    reopenLesson
  };
}
