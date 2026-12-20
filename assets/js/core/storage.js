import { clamp } from './format.js';
import { CONFIDENCE, normalizeSrs } from './srs.js';

export const APP_ID = 'gilda-drive-license';
export const STATE_VERSION = 1;
export const DEFAULT_KEY = 'gdl.state.v1';

const clone = (value) => {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
};

const asObject = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
const asArray = (value) => (Array.isArray(value) ? value : []);
const asString = (value, fallback = '') => (typeof value === 'string' ? value : fallback);
const asNumber = (value, fallback = 0) => (Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : fallback);
const asBool = (value, fallback = false) => (typeof value === 'boolean' ? value : fallback);

export function defaultState(now = Date.now()) {
  return {
    version: STATE_VERSION,
    createdAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString(),
    profile: { name: '', onboarded: false },
    settings: { theme: 'auto', dailyGoal: 10, motivational: true },
    lessons: {},
    questionStats: {},
    scenarioStats: {},
    topicStats: {},
    sessions: [],
    activity: {},
    streak: { current: 0, best: 0, lastDay: null },
    favorites: { lessons: [], signs: [] },
    flags: { importCount: 0, installHintDismissed: false, lastBank: null },
    meta: { lastOpen: new Date(now).toISOString(), version: STATE_VERSION }
  };
}

function sanitizeLesson(value) {
  const entry = asObject(value);
  const status = entry.status === 'done' || entry.status === 'started' ? entry.status : 'started';
  return {
    status,
    scroll: clamp(Number(entry.scroll) || 0, 0, 1),
    completedAt: asString(entry.completedAt) || null,
    startedAt: asString(entry.startedAt) || null,
    activeMs: Math.max(0, Math.round(Number(entry.activeMs) || 0)),
    updatedAt: asString(entry.updatedAt) || null
  };
}

function sanitizeConfidenceCounts(value) {
  const entry = asObject(value);
  return {
    low: Math.round(asNumber(entry.low)),
    medium: Math.round(asNumber(entry.medium)),
    high: Math.round(asNumber(entry.high))
  };
}

function sanitizeConfidenceLog(value) {
  return asArray(value)
    .map((item) => {
      const entry = asObject(item);
      const confidence = CONFIDENCE[entry.value] ? entry.value : null;
      const at = asString(entry.at);
      return confidence && Number.isFinite(Date.parse(at)) ? { value: confidence, at } : null;
    })
    .filter(Boolean)
    .slice(-8);
}

function sanitizeQuestionStat(value, now) {
  const entry = asObject(value);
  const seen = Math.round(asNumber(entry.seen));
  const correct = Math.round(asNumber(entry.correct));
  const wrong = Math.round(asNumber(entry.wrong));
  const lastSeen = asString(entry.lastSeen) || null;
  const lastCorrect = typeof entry.lastCorrect === 'boolean' ? entry.lastCorrect : null;
  return {
    seen,
    correct,
    wrong,
    lastCorrect,
    lastSeen,
    flagged: asBool(entry.flagged),
    confidenceCounts: sanitizeConfidenceCounts(entry.confidenceCounts),
    confidenceLog: sanitizeConfidenceLog(entry.confidenceLog),
    slowCount: Math.round(asNumber(entry.slowCount)),
    responseMsTotal: Math.round(asNumber(entry.responseMsTotal)),
    responseCount: Math.round(asNumber(entry.responseCount)),
    srs: normalizeSrs(entry.srs, {
      now,
      fallback: seen > 0 ? { seen, correct, wrong, lastSeen, lastCorrect } : null
    })
  };
}

function sanitizeSession(value) {
  const entry = asObject(value);
  const total = Math.round(asNumber(entry.total));
  if (!total) return null;
  const correct = Math.round(asNumber(entry.correct));
  return {
    id: asString(entry.id) || `s_${Math.random().toString(36).slice(2, 9)}`,
    type: ['exam', 'custom-exam', 'scenario'].includes(entry.type) ? entry.type : 'quiz',
    custom: asBool(entry.custom),
    mode: asString(entry.mode, 'quiz'),
    at: asString(entry.at) || new Date().toISOString(),
    total,
    correct,
    wrong: Math.max(0, Math.round(asNumber(entry.wrong, total - correct))),
    unanswered: Math.round(asNumber(entry.unanswered)),
    passed: typeof entry.passed === 'boolean' ? entry.passed : null,
    durationMs: Math.round(asNumber(entry.durationMs)),
    topics: asObject(entry.topics)
  };
}

export function normalizeState(raw, now = Date.now()) {
  const base = defaultState(now);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const data = asObject(raw);

  const profile = asObject(data.profile);
  const settings = asObject(data.settings);
  const streak = asObject(data.streak);
  const favorites = asObject(data.favorites);
  const flags = asObject(data.flags);

  const lessons = {};
  for (const [id, value] of Object.entries(asObject(data.lessons))) {
    if (id) lessons[id] = sanitizeLesson(value);
  }

  const questionStats = {};
  for (const [id, value] of Object.entries(asObject(data.questionStats))) {
    if (id) questionStats[id] = sanitizeQuestionStat(value, now);
  }

  const scenarioStats = {};
  for (const [id, value] of Object.entries(asObject(data.scenarioStats))) {
    if (!id) continue;
    const entry = asObject(value);
    scenarioStats[id] = {
      seen: Math.round(asNumber(entry.seen)),
      correct: Math.round(asNumber(entry.correct)),
      wrong: Math.round(asNumber(entry.wrong)),
      lastSeen: asString(entry.lastSeen) || null,
      lastCorrect: typeof entry.lastCorrect === 'boolean' ? entry.lastCorrect : null,
      lastChoice: asString(entry.lastChoice) || null
    };
  }

  const topicStats = {};
  for (const [topic, value] of Object.entries(asObject(data.topicStats))) {
    if (!topic) continue;
    const entry = asObject(value);
    topicStats[topic] = {
      seen: Math.round(asNumber(entry.seen)),
      correct: Math.round(asNumber(entry.correct)),
      wrong: Math.round(asNumber(entry.wrong)),
      lastSeen: asString(entry.lastSeen) || null
    };
  }

  const sessions = asArray(data.sessions)
    .map(sanitizeSession)
    .filter(Boolean)
    .slice(-250);

  const activity = {};
  for (const [day, value] of Object.entries(asObject(data.activity))) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const entry = asObject(value);
    activity[day] = {
      questions: Math.round(asNumber(entry.questions)),
      lessons: Math.round(asNumber(entry.lessons)),
      minutes: Math.round(asNumber(entry.minutes))
    };
  }

  const state = {
    ...base,
    version: STATE_VERSION,
    createdAt: asString(data.createdAt) || base.createdAt,
    updatedAt: asString(data.updatedAt) || base.updatedAt,
    profile: {
      name: asString(profile.name).slice(0, 40),
      onboarded: asBool(profile.onboarded)
    },
    settings: {
      theme: ['auto', 'light', 'dark'].includes(settings.theme) ? settings.theme : 'auto',
      dailyGoal: Math.round(clamp(asNumber(settings.dailyGoal, 10), 1, 100)),
      motivational: asBool(settings.motivational, true)
    },
    lessons,
    questionStats,
    scenarioStats,
    topicStats,
    sessions,
    activity,
    streak: {
      current: Math.round(asNumber(streak.current)),
      best: Math.round(asNumber(streak.best)),
      lastDay: /^\d{4}-\d{2}-\d{2}$/.test(asString(streak.lastDay)) ? streak.lastDay : null
    },
    favorites: {
      lessons: [...new Set(asArray(favorites.lessons).filter((id) => typeof id === 'string'))],
      signs: [...new Set(asArray(favorites.signs).filter((id) => typeof id === 'string'))]
    },
    flags: {
      importCount: Math.round(asNumber(flags.importCount)),
      installHintDismissed: asBool(flags.installHintDismissed),
      lastBank: asString(flags.lastBank) || null
    },
    meta: {
      lastOpen: new Date(now).toISOString(),
      version: STATE_VERSION
    }
  };

  return state;
}

export function createStore({ storage, key = DEFAULT_KEY, now = () => Date.now() } = {}) {
  let available = true;
  let lastPersistError = null;
  try {
    const probe = '__gdl_probe__';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
  } catch {
    available = false;
  }

  let state;
  try {
    const raw = available ? storage.getItem(key) : null;
    state = normalizeState(raw ? JSON.parse(raw) : null, now());
  } catch {
    state = defaultState(now());
  }

  const listeners = new Set();
  const notify = () => {
    for (const listener of listeners) {
      try {
        listener(state);
      } catch (error) {
        console.error('store listener error', error);
      }
    }
  };

  const persist = () => {
    if (!available) return false;
    try {
      state.updatedAt = new Date(now()).toISOString();
      storage.setItem(key, JSON.stringify(state));
      lastPersistError = null;
      return true;
    } catch (error) {
      lastPersistError = error;
      console.warn('Impossibile salvare i progressi (spazio esaurito?).', error);
      return false;
    }
  };

  return {
    key,
    available,
    get state() {
      return state;
    },
    get lastPersistError() {
      return lastPersistError;
    },
    update(mutator, { silent = false } = {}) {
      const draft = clone(state);
      const result = mutator(draft);
      state = normalizeState(result === undefined ? draft : result, now());
      persist();
      if (!silent) notify();
      return state;
    },
    replace(next, { silent = false } = {}) {
      state = normalizeState(next, now());
      persist();
      if (!silent) notify();
      return state;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    resetLearningData() {
      const current = state;
      state = normalizeState({
        ...current,
        lessons: {},
        questionStats: {},
        scenarioStats: {},
        topicStats: {},
        sessions: [],
        activity: {},
        streak: { current: 0, best: 0, lastDay: null },
        favorites: { lessons: [], signs: [] }
      }, now());
      persist();
      notify();
      return state;
    },
    reset() {
      state = defaultState(now());
      persist();
      notify();
      return state;
    },
    exportData() {
      return {
        app: APP_ID,
        version: STATE_VERSION,
        exportedAt: new Date(now()).toISOString(),
        state: clone(state)
      };
    },
    exportText() {
      return JSON.stringify(this.exportData(), null, 2);
    },
    importText(text) {
      let parsed;
      try {
        parsed = JSON.parse(String(text));
      } catch {
        return { ok: false, error: 'Il file non contiene un JSON valido.' };
      }
      const candidate = parsed && typeof parsed === 'object' && parsed.state ? parsed.state : parsed;
      if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
        return { ok: false, error: 'Il file non contiene progressi riconoscibili.' };
      }
      const hasKnownKey = ['lessons', 'questionStats', 'sessions', 'activity', 'profile', 'settings'].some((k) => k in candidate);
      if (!hasKnownKey) {
        return { ok: false, error: 'Il file non sembra un backup di Gilda Drive License.' };
      }
      if (parsed.app && parsed.app !== APP_ID) {
        return { ok: false, error: `Backup di un'altra applicazione (${parsed.app}).` };
      }
      state = normalizeState(candidate, now());
      persist();
      notify();
      return { ok: true, state };
    }
  };
}
