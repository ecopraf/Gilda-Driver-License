import { createStore } from './core/storage.js';
import { createLearningService } from './core/learning-service.js';
import { createEventStore } from './events/event-store.js';
import { createLearningRepository } from './storage/repository-factory.js';
import { INDIVIDUAL_IDENTITY } from './storage/identity.js';
import { APP_VERSION, CONTENT_VERSION_FALLBACK } from './core/app-meta.js';
import { data } from './data.js';
import { touchDay } from './core/stats.js';

export const store = createStore({ storage: window.localStorage });
export const eventStore = createEventStore({ isWriteBlocked: () => Boolean(store.recovery?.active) });
export const repository = createLearningRepository({
  identity: INDIVIDUAL_IDENTITY,
  store,
  eventStore
});
export const learningService = createLearningService({
  repository,
  appVersion: APP_VERSION,
  getContentVersion: () => data.config?.contentUpdated || CONTENT_VERSION_FALLBACK
});

export function markOpen() {
  if (store.recovery?.active) return false;
  store.update((state) => touchDay(state), { silent: true });
  return true;
}

export function answerQuestion(question, isCorrect, options = {}) {
  return learningService.answerQuestion(question, isCorrect, options);
}

export function rateQuestion(question, confidence, options = {}) {
  return learningService.rateQuestion(question, confidence, options);
}

export function addSession(session) {
  return learningService.addSession(session);
}

export function saveQuizSession({ id = null, mode, questions, summary, durationMs, at = new Date().toISOString() }) {
  return addSession({
    id,
    type: 'quiz',
    mode,
    at,
    total: summary.total,
    correct: summary.correct,
    wrong: summary.wrong,
    unanswered: summary.unanswered || 0,
    passed: null,
    durationMs,
    topics: questions.reduce((acc, question) => {
      acc[question.topic] = (acc[question.topic] || 0) + 1;
      return acc;
    }, {})
  });
}

export function answerScenario(scenario, choiceId, isCorrect, options = {}) {
  return learningService.answerScenario(scenario, choiceId, isCorrect, options);
}

export function saveScenarioSession({ id = null, scenarios, summary, durationMs, at = new Date().toISOString() }) {
  return addSession({
    id,
    type: 'scenario',
    mode: 'scenario',
    at,
    total: summary.total,
    correct: summary.correct,
    wrong: summary.wrong,
    unanswered: 0,
    passed: null,
    durationMs,
    topics: scenarios.reduce((acc, scenario) => {
      acc[scenario.topic] = (acc[scenario.topic] || 0) + 1;
      return acc;
    }, {})
  });
}

export function startLesson(lessonId) {
  return learningService.startLesson(lessonId);
}

export function saveLessonScroll(lessonId, scroll) {
  return learningService.saveLessonScroll(lessonId, scroll);
}

export function pauseLessonSession(lessonId) {
  return learningService.pauseLessonSession(lessonId);
}

export function resumeLessonSession(lessonId) {
  return learningService.resumeLessonSession(lessonId);
}

export function endLessonSession(lessonId) {
  return learningService.endLessonSession(lessonId);
}

export function completeLesson(lessonId) {
  return learningService.completeLesson(lessonId);
}

export function reopenLesson(lessonId) {
  return learningService.reopenLesson(lessonId);
}

export function toggleFavorite(kind, id) {
  store.update((state) => {
    const list = state.favorites[kind] || [];
    const index = list.indexOf(id);
    if (index >= 0) list.splice(index, 1);
    else list.push(id);
    state.favorites[kind] = list;
  });
  const list = store.state.favorites[kind];
  return list.includes(id);
}

export function isFavorite(kind, id) {
  return (store.state.favorites[kind] || []).includes(id);
}

export function toggleFlag(questionId) {
  store.update((state) => {
    const stat = state.questionStats[questionId] || { seen: 0, correct: 0, wrong: 0, lastCorrect: null, lastSeen: null, flagged: false };
    stat.flagged = !stat.flagged;
    state.questionStats[questionId] = stat;
  });
  return Boolean(store.state.questionStats[questionId]?.flagged);
}

export function updateSettings(patch) {
  store.update((state) => {
    state.settings = { ...state.settings, ...patch };
  });
}

export function updateProfile(patch) {
  store.update((state) => {
    state.profile = { ...state.profile, ...patch };
  });
}

export function resetProgress() {
  return repository.reset();
}

export function setFlag(name, value) {
  store.update((state) => {
    state.flags[name] = value;
  }, { silent: true });
}
