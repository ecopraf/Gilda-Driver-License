import { createStore } from './core/storage.js';
import { recordAnswer, recordConfidence, recordLessonActivity, recordSession, touchDay } from './core/stats.js';
import { recordScenarioAnswer } from './core/scenarios.js';
import { makeId } from './core/format.js';

export const store = createStore({ storage: window.localStorage });

export function markOpen() {
  store.update((state) => touchDay(state), { silent: true });
}

export function answerQuestion(question, isCorrect, { responseMs = null } = {}) {
  store.update((state) => recordAnswer(state, question, isCorrect, Date.now(), { responseMs }));
}

export function rateQuestion(question, confidence) {
  store.update((state) => recordConfidence(state, question, confidence));
}

export function addSession(session) {
  const prefix = session.type === 'exam' ? 'exam' : session.type === 'custom-exam' ? 'custom' : session.type === 'scenario' ? 'scenario' : 'quiz';
  const id = session.id || makeId(prefix);
  store.update((state) => recordSession(state, { ...session, id }));
  return id;
}

export function saveQuizSession({ mode, questions, summary, durationMs, at = new Date().toISOString() }) {
  return addSession({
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

export function answerScenario(scenario, choiceId, isCorrect) {
  store.update((state) => recordScenarioAnswer(state, scenario, choiceId, isCorrect, Date.now()));
}

export function saveScenarioSession({ scenarios, summary, durationMs, at = new Date().toISOString() }) {
  return addSession({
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
  const current = store.state.lessons[lessonId];
  if (current) return;
  store.update((state) => {
    state.lessons[lessonId] = { status: 'started', scroll: 0, completedAt: null, updatedAt: new Date().toISOString() };
  }, { silent: true });
}

export function saveLessonScroll(lessonId, scroll) {
  store.update((state) => {
    const entry = state.lessons[lessonId] || { status: 'started', completedAt: null };
    state.lessons[lessonId] = {
      ...entry,
      status: entry.status === 'done' ? 'done' : 'started',
      scroll: Math.min(1, Math.max(0, scroll)),
      updatedAt: new Date().toISOString()
    };
  }, { silent: true });
}

export function completeLesson(lessonId) {
  const alreadyDone = store.state.lessons[lessonId]?.status === 'done';
  store.update((state) => {
    const entry = state.lessons[lessonId] || { scroll: 1 };
    state.lessons[lessonId] = {
      ...entry,
      status: 'done',
      scroll: 1,
      completedAt: entry.completedAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (!alreadyDone) recordLessonActivity(state, lessonId);
  });
  return !alreadyDone;
}

export function reopenLesson(lessonId) {
  store.update((state) => {
    if (state.lessons[lessonId]) state.lessons[lessonId].status = 'started';
  });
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
  store.reset();
}

export function setFlag(name, value) {
  store.update((state) => {
    state.flags[name] = value;
  }, { silent: true });
}
