import { clamp } from './format.js';
import { APP_VERSION } from './app-meta.js';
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

const STATE_METADATA_KEYS = Object.freeze(['version', 'createdAt', 'updatedAt']);
const STATE_REQUIRED_KEYS = Object.freeze(['profile', 'questionStats', 'sessions']);
const STATE_CANONICAL_KEYS = Object.freeze([
  ...STATE_METADATA_KEYS, 'profile', 'settings', 'lessons', 'questionStats',
  'scenarioStats', 'topicStats', 'sessions', 'activity', 'streak',
  'favorites', 'flags', 'meta'
]);
export const STATE_ALLOWED_KEYS = Object.freeze([...STATE_CANONICAL_KEYS, 'extensions']);
const LEGACY_STATE_MODERN_KEYS = Object.freeze([
  'scenarioStats', 'topicStats', 'activity', 'streak', 'favorites', 'flags', 'meta', 'extensions'
]);
const SESSION_TYPES = Object.freeze(['quiz', 'exam', 'custom-exam', 'scenario']);
const LESSON_STATUSES = Object.freeze(['started', 'done']);
const THEMES = Object.freeze(['auto', 'light', 'dark']);
const SRS_STATES = Object.freeze(['new', 'learning', 'review', 'relearning']);

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isJsonPlainObject(value) {
  if (!isPlainObject(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isNonNegativeNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

const ISO_UTC_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z$/;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year, month) {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  if ([4, 6, 9, 11].includes(month)) return 30;
  return 31;
}

function isValidCalendarParts(year, month, day, hour = 0, minute = 0, second = 0, millisecond = 0) {
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > daysInMonth(year, month)) return false;
  if (hour < 0 || hour > 23) return false;
  if (minute < 0 || minute > 59) return false;
  if (second < 0 || second > 59) return false;
  if (millisecond < 0 || millisecond > 999) return false;
  return true;
}

export function isDateString(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_UTC_RE.exec(value);
  if (!match) return false;
  const [, year, month, day, hour, minute, second, fraction] = match;
  const millisecond = fraction ? Number(fraction.padEnd(3, '0')) : 0;
  return isValidCalendarParts(+year, +month, +day, +hour, +minute, +second, millisecond);
}

function isDateOnly(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const [, year, month, day] = match;
  return isValidCalendarParts(+year, +month, +day);
}

function isNullableDate(value) {
  return value === null || isDateString(value);
}

function rejectUnknownKeys(value, allowed, path, errors) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) errors.push(`${path}.${key}: campo sconosciuto`);
  }
}

function validateSrs(value, path, errors) {
  if (!isPlainObject(value)) {
    errors.push(`${path}: atteso un oggetto`);
    return;
  }
  rejectUnknownKeys(value, ['ease', 'intervalDays', 'repetitions', 'lapses', 'dueAt', 'lastReviewedAt', 'lastResponseMs', 'confidence', 'lastConfidence', 'state'], path, errors);
  if (value.ease !== undefined && (typeof value.ease !== 'number' || !Number.isFinite(value.ease) || value.ease < 1.3 || value.ease > 2.8)) {
    errors.push(`${path}.ease: numero fuori scala`);
  }
  for (const key of ['intervalDays', 'repetitions', 'lapses']) {
    if (value[key] !== undefined && !isNonNegativeNumber(value[key])) errors.push(`${path}.${key}: numero non valido`);
  }
  if (value.dueAt !== undefined && !isDateString(value.dueAt)) errors.push(`${path}.dueAt: data non valida`);
  if (value.lastReviewedAt !== undefined && !isNullableDate(value.lastReviewedAt)) errors.push(`${path}.lastReviewedAt: data non valida`);
  if (value.lastResponseMs !== undefined && value.lastResponseMs !== null && !isNonNegativeNumber(value.lastResponseMs)) errors.push(`${path}.lastResponseMs: numero non valido`);
  for (const key of ['confidence', 'lastConfidence']) {
    if (value[key] !== undefined && value[key] !== null && !CONFIDENCE[value[key]]) errors.push(`${path}.${key}: valore non valido`);
  }
  if (value.state !== undefined && !SRS_STATES.includes(value.state)) errors.push(`${path}.state: stato non valido`);
}

function validateLesson(value, path, errors) {
  if (!isPlainObject(value)) {
    errors.push(`${path}: attesa una lezione`);
    return;
  }
  rejectUnknownKeys(value, ['status', 'scroll', 'completedAt', 'startedAt', 'activeMs', 'updatedAt'], path, errors);
  if (!LESSON_STATUSES.includes(value.status)) errors.push(`${path}.status: stato non valido`);
  if (value.scroll !== undefined && (typeof value.scroll !== 'number' || !Number.isFinite(value.scroll) || value.scroll < 0 || value.scroll > 1)) {
    errors.push(`${path}.scroll: numero fuori scala`);
  }
  for (const key of ['completedAt', 'startedAt', 'updatedAt']) {
    if (value[key] !== undefined && !isNullableDate(value[key])) errors.push(`${path}.${key}: data non valida`);
  }
  if (value.activeMs !== undefined && !isNonNegativeNumber(value.activeMs)) errors.push(`${path}.activeMs: numero non valido`);
}

function validateQuestionStat(value, path, errors) {
  if (!isPlainObject(value)) {
    errors.push(`${path}: statistica non valida`);
    return;
  }
  rejectUnknownKeys(value, ['seen', 'correct', 'wrong', 'lastCorrect', 'lastSeen', 'flagged', 'confidenceCounts', 'confidenceLog', 'slowCount', 'responseMsTotal', 'responseCount', 'srs'], path, errors);
  for (const key of ['seen', 'correct', 'wrong']) {
    if (!isNonNegativeNumber(value[key])) errors.push(`${path}.${key}: numero non valido`);
  }
  for (const key of ['slowCount', 'responseMsTotal', 'responseCount']) {
    if (value[key] !== undefined && !isNonNegativeNumber(value[key])) errors.push(`${path}.${key}: numero non valido`);
  }
  if (value.lastCorrect !== undefined && value.lastCorrect !== null && typeof value.lastCorrect !== 'boolean') errors.push(`${path}.lastCorrect: booleano non valido`);
  if (value.lastSeen !== undefined && !isNullableDate(value.lastSeen)) errors.push(`${path}.lastSeen: data non valida`);
  if (value.flagged !== undefined && typeof value.flagged !== 'boolean') errors.push(`${path}.flagged: booleano non valido`);
  if (value.confidenceCounts !== undefined) {
    if (!isPlainObject(value.confidenceCounts)) {
      errors.push(`${path}.confidenceCounts: atteso un oggetto`);
    } else {
      rejectUnknownKeys(value.confidenceCounts, ['low', 'medium', 'high'], `${path}.confidenceCounts`, errors);
      for (const key of ['low', 'medium', 'high']) {
        if (!isNonNegativeNumber(value.confidenceCounts[key])) errors.push(`${path}.confidenceCounts.${key}: numero non valido`);
      }
    }
  }
  if (value.confidenceLog !== undefined) {
    if (!Array.isArray(value.confidenceLog)) {
      errors.push(`${path}.confidenceLog: atteso un array`);
    } else {
      value.confidenceLog.forEach((entry, index) => {
        const logPath = `${path}.confidenceLog[${index}]`;
        if (!isPlainObject(entry)) errors.push(`${logPath}: voce non valida`);
        else {
          rejectUnknownKeys(entry, ['value', 'at'], logPath, errors);
          if (!CONFIDENCE[entry.value]) errors.push(`${logPath}.value: valore non valido`);
          if (!isDateString(entry.at)) errors.push(`${logPath}.at: data non valida`);
        }
      });
    }
  }
  if (value.srs !== undefined) validateSrs(value.srs, `${path}.srs`, errors);
}

function validateScenarioStat(value, path, errors) {
  if (!isPlainObject(value)) {
    errors.push(`${path}: statistica non valida`);
    return;
  }
  rejectUnknownKeys(value, ['seen', 'correct', 'wrong', 'lastSeen', 'lastCorrect', 'lastChoice'], path, errors);
  for (const key of ['seen', 'correct', 'wrong']) {
    if (!isNonNegativeNumber(value[key])) errors.push(`${path}.${key}: numero non valido`);
  }
  if (value.lastSeen !== undefined && !isNullableDate(value.lastSeen)) errors.push(`${path}.lastSeen: data non valida`);
  if (value.lastCorrect !== undefined && value.lastCorrect !== null && typeof value.lastCorrect !== 'boolean') errors.push(`${path}.lastCorrect: booleano non valido`);
  if (value.lastChoice !== undefined && value.lastChoice !== null && typeof value.lastChoice !== 'string') errors.push(`${path}.lastChoice: stringa non valida`);
}

function validateSession(value, path, errors) {
  if (!isPlainObject(value)) {
    errors.push(`${path}: sessione non valida`);
    return;
  }
  rejectUnknownKeys(value, ['id', 'type', 'custom', 'mode', 'at', 'total', 'correct', 'wrong', 'unanswered', 'passed', 'durationMs', 'topics', 'maxErrors'], path, errors);
  if (!isNonNegativeNumber(value.total) || value.total <= 0) errors.push(`${path}.total: numero positivo richiesto`);
  for (const key of ['correct', 'wrong', 'unanswered', 'durationMs']) {
    if (value[key] !== undefined && !isNonNegativeNumber(value[key])) errors.push(`${path}.${key}: numero non valido`);
  }
  if (value.id !== undefined && typeof value.id !== 'string') errors.push(`${path}.id: stringa non valida`);
  if (value.type !== undefined && !SESSION_TYPES.includes(value.type)) errors.push(`${path}.type: tipo non valido`);
  if (value.at !== undefined && !isDateString(value.at)) errors.push(`${path}.at: data non valida`);
  if (value.custom !== undefined && typeof value.custom !== 'boolean') errors.push(`${path}.custom: booleano non valido`);
  if (value.mode !== undefined && typeof value.mode !== 'string') errors.push(`${path}.mode: stringa non valida`);
  if (value.passed !== undefined && value.passed !== null && typeof value.passed !== 'boolean') errors.push(`${path}.passed: booleano non valido`);
  if (value.maxErrors !== undefined && value.maxErrors !== null && (!isNonNegativeNumber(value.maxErrors) || value.maxErrors < 1)) errors.push(`${path}.maxErrors: numero positivo non valido`);
  if (value.topics !== undefined) {
    if (!isPlainObject(value.topics)) errors.push(`${path}.topics: atteso un oggetto`);
    else for (const [topic, count] of Object.entries(value.topics)) {
      if (!isNonNegativeNumber(count)) errors.push(`${path}.topics.${topic}: numero non valido`);
    }
  }
}

export function validateExtensionValue(value, path, errors, seen = new WeakSet(), depth = 0) {
  if (depth > 64) {
    errors.push(`${path}: annidamento eccessivo`);
    return;
  }
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) errors.push(`${path}: numero non valido`);
    return;
  }
  if (typeof value !== 'object') {
    errors.push(`${path}: tipo non serializzabile`);
    return;
  }
  if (seen.has(value)) {
    errors.push(`${path}: riferimento circolare`);
    return;
  }
  if (Array.isArray(value)) {
    seen.add(value);
    value.forEach((entry, index) => validateExtensionValue(entry, `${path}[${index}]`, errors, seen, depth + 1));
    return;
  }
  if (!isJsonPlainObject(value)) {
    errors.push(`${path}: oggetto JSON non valido`);
    return;
  }
  seen.add(value);
  for (const [key, entry] of Object.entries(value)) {
    validateExtensionValue(entry, `${path}.${key}`, errors, seen, depth + 1);
  }
}

export function validateState(value, { requireCanonical = false } = {}) {
  const errors = [];
  if (!isPlainObject(value)) return ['state: atteso un oggetto'];
  const requiredKeys = requireCanonical ? STATE_CANONICAL_KEYS : STATE_REQUIRED_KEYS;
  for (const key of requiredKeys) {
    if (!(key in value)) errors.push(`state.${key}: mancante`);
  }
  for (const key of Object.keys(value)) {
    if (!STATE_ALLOWED_KEYS.includes(key)) errors.push(`state.${key}: campo sconosciuto`);
  }
  if (typeof value.version !== 'number' || value.version !== STATE_VERSION) {
    errors.push('state.version: versione non supportata');
  }
  for (const key of ['createdAt', 'updatedAt']) {
    if (!isDateString(value[key])) errors.push(`state.${key}: data non valida`);
  }
  if ('extensions' in value) {
    if (!isJsonPlainObject(value.extensions)) errors.push('state.extensions: atteso un oggetto JSON');
    else validateExtensionValue(value.extensions, 'state.extensions', errors);
  }
  if (value.profile !== undefined) {
    if (!isPlainObject(value.profile)) errors.push('state.profile: atteso un oggetto');
    else {
      rejectUnknownKeys(value.profile, ['name', 'onboarded'], 'state.profile', errors);
      if (typeof value.profile.name !== 'string') errors.push('state.profile.name: stringa richiesta');
      if (typeof value.profile.onboarded !== 'boolean') errors.push('state.profile.onboarded: booleano richiesto');
    }
  }
  if (value.settings !== undefined) {
    if (!isPlainObject(value.settings)) errors.push('state.settings: atteso un oggetto');
    else {
      rejectUnknownKeys(value.settings, ['theme', 'dailyGoal', 'motivational'], 'state.settings', errors);
      if (!THEMES.includes(value.settings.theme)) errors.push('state.settings.theme: tema non valido');
      if (!isNonNegativeNumber(value.settings.dailyGoal) || value.settings.dailyGoal < 1 || value.settings.dailyGoal > 100) errors.push('state.settings.dailyGoal: valore fuori scala');
      if (typeof value.settings.motivational !== 'boolean') errors.push('state.settings.motivational: booleano richiesto');
    }
  }
  if (value.lessons !== undefined) {
    if (!isPlainObject(value.lessons)) errors.push('state.lessons: atteso un oggetto');
    else for (const [id, lesson] of Object.entries(value.lessons)) {
      if (!id) errors.push('state.lessons: chiave vuota');
      validateLesson(lesson, `state.lessons.${id}`, errors);
    }
  }
  if (!isPlainObject(value.questionStats)) errors.push('state.questionStats: atteso un oggetto');
  else for (const [id, stat] of Object.entries(value.questionStats)) validateQuestionStat(stat, `state.questionStats.${id}`, errors);
  if (value.scenarioStats !== undefined) {
    if (!isPlainObject(value.scenarioStats)) errors.push('state.scenarioStats: atteso un oggetto');
    else for (const [id, stat] of Object.entries(value.scenarioStats)) validateScenarioStat(stat, `state.scenarioStats.${id}`, errors);
  }
  if (value.topicStats !== undefined) {
    if (!isPlainObject(value.topicStats)) errors.push('state.topicStats: atteso un oggetto');
    else for (const [topic, stat] of Object.entries(value.topicStats)) {
      if (!isPlainObject(stat)) errors.push(`state.topicStats.${topic}: statistica non valida`);
      else {
        rejectUnknownKeys(stat, ['seen', 'correct', 'wrong', 'lastSeen'], `state.topicStats.${topic}`, errors);
        for (const key of ['seen', 'correct', 'wrong']) {
          if (!isNonNegativeNumber(stat[key])) errors.push(`state.topicStats.${topic}.${key}: numero non valido`);
        }
        if (stat.lastSeen !== undefined && !isNullableDate(stat.lastSeen)) errors.push(`state.topicStats.${topic}.lastSeen: data non valida`);
      }
    }
  }
  if (!Array.isArray(value.sessions)) errors.push('state.sessions: atteso un array');
  else value.sessions.forEach((session, index) => validateSession(session, `state.sessions[${index}]`, errors));
  if (value.activity !== undefined) {
    if (!isPlainObject(value.activity)) errors.push('state.activity: atteso un oggetto');
    else for (const [day, entry] of Object.entries(value.activity)) {
      if (!isDateOnly(day)) errors.push(`state.activity.${day}: chiave data non valida`);
      if (!isPlainObject(entry)) errors.push(`state.activity.${day}: voce non valida`);
      else {
        rejectUnknownKeys(entry, ['questions', 'lessons', 'minutes'], `state.activity.${day}`, errors);
        for (const key of ['questions', 'lessons', 'minutes']) {
          if (!isNonNegativeNumber(entry[key])) errors.push(`state.activity.${day}.${key}: numero non valido`);
        }
      }
    }
  }
  if (value.streak !== undefined) {
    if (!isPlainObject(value.streak)) errors.push('state.streak: atteso un oggetto');
    else {
      rejectUnknownKeys(value.streak, ['current', 'best', 'lastDay'], 'state.streak', errors);
      if (!isNonNegativeNumber(value.streak.current) || !isNonNegativeNumber(value.streak.best)) errors.push('state.streak: numeri non validi');
      if (value.streak.lastDay !== null && !isDateOnly(value.streak.lastDay)) errors.push('state.streak.lastDay: data non valida');
    }
  }
  if (value.favorites !== undefined) {
    if (!isPlainObject(value.favorites)) errors.push('state.favorites: atteso un oggetto');
    else {
      rejectUnknownKeys(value.favorites, ['lessons', 'signs'], 'state.favorites', errors);
      for (const key of ['lessons', 'signs']) {
        if (!Array.isArray(value.favorites[key]) || value.favorites[key].some((id) => typeof id !== 'string')) errors.push(`state.favorites.${key}: array di stringhe richiesto`);
      }
    }
  }
  if (value.flags !== undefined) {
    if (!isPlainObject(value.flags)) errors.push('state.flags: atteso un oggetto');
    else {
      rejectUnknownKeys(value.flags, ['importCount', 'installHintDismissed', 'lastBank'], 'state.flags', errors);
      if (!isNonNegativeNumber(value.flags.importCount)) errors.push('state.flags.importCount: numero non valido');
      if (typeof value.flags.installHintDismissed !== 'boolean') errors.push('state.flags.installHintDismissed: booleano richiesto');
      if (value.flags.lastBank !== null && typeof value.flags.lastBank !== 'string') errors.push('state.flags.lastBank: stringa o null richiesti');
    }
  }
  if (value.meta !== undefined) {
    if (!isPlainObject(value.meta)) errors.push('state.meta: atteso un oggetto');
    else {
      rejectUnknownKeys(value.meta, ['lastOpen', 'version'], 'state.meta', errors);
      if (!isDateString(value.meta.lastOpen)) errors.push('state.meta.lastOpen: data non valida');
      if (typeof value.meta.version !== 'number' || value.meta.version !== STATE_VERSION) errors.push('state.meta.version: versione non supportata');
    }
  }
  return errors;
}


function invalidState(operation, errors = []) {
  return createRepositoryError(
    REPOSITORY_ERROR_CODES.VALIDATION_ERROR,
    `${operation}: stato non valido.`,
    { details: { operation, errors } }
  );
}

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
    completedAt: isNullableDate(entry.completedAt) ? entry.completedAt : null,
    startedAt: isNullableDate(entry.startedAt) ? entry.startedAt : null,
    activeMs: Math.max(0, Math.round(Number(entry.activeMs) || 0)),
    updatedAt: isNullableDate(entry.updatedAt) ? entry.updatedAt : null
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
      return confidence && isDateString(at) ? { value: confidence, at } : null;
    })
    .filter(Boolean)
    .slice(-8);
}

function sanitizeQuestionStat(value, now) {
  const entry = asObject(value);
  const seen = Math.round(asNumber(entry.seen));
  const correct = Math.round(asNumber(entry.correct));
  const wrong = Math.round(asNumber(entry.wrong));
  const lastSeen = isNullableDate(entry.lastSeen) ? entry.lastSeen : null;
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
    at: isDateString(entry.at) ? entry.at : new Date().toISOString(),
    total,
    correct,
    wrong: Math.max(0, Math.round(asNumber(entry.wrong, total - correct))),
    unanswered: Math.round(asNumber(entry.unanswered)),
    passed: typeof entry.passed === 'boolean' ? entry.passed : null,
    durationMs: Math.round(asNumber(entry.durationMs)),
    topics: asObject(entry.topics),
    maxErrors: Number.isFinite(Number(entry.maxErrors)) && Number(entry.maxErrors) >= 1
      ? Math.round(Number(entry.maxErrors))
      : null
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
      lastSeen: isNullableDate(entry.lastSeen) ? entry.lastSeen : null,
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
      lastSeen: isNullableDate(entry.lastSeen) ? entry.lastSeen : null
    };
  }

  const sessions = asArray(data.sessions)
    .map(sanitizeSession)
    .filter(Boolean)
    .slice(-250);

  const activity = {};
  for (const [day, value] of Object.entries(asObject(data.activity))) {
    if (!isDateOnly(day)) continue;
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
    createdAt: isDateString(data.createdAt) ? data.createdAt : base.createdAt,
    updatedAt: isDateString(data.updatedAt) ? data.updatedAt : base.updatedAt,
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
      lastDay: isDateOnly(streak.lastDay) ? streak.lastDay : null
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
  if (isPlainObject(data.extensions)) state.extensions = clone(data.extensions);

  return state;
}

export const RECOVERY_KEY = 'gdl.recovery.v1';
export const RECOVERY_VERSION = 1;

function fingerprintRaw(raw) {
  let hash = 2166136261;
  for (let index = 0; index < raw.length; index += 1) {
    hash ^= raw.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `${raw.length}-${(hash >>> 0).toString(16)}`;
}

function recoveryItem(raw, key, errors, warnings, malformed, now) {
  return {
    id: `${key}:${fingerprintRaw(raw)}`,
    key,
    raw,
    fingerprint: fingerprintRaw(raw),
    detectedAt: new Date(now()).toISOString(),
    appVersion: APP_VERSION,
    reason: malformed ? 'malformed_json' : 'invalid_state',
    malformed: Boolean(malformed),
    errors: [...errors],
    warnings: [...warnings],
    status: 'pending'
  };
}

function readRecovery(storage) {
  let raw;
  try {
    raw = storage.getItem(RECOVERY_KEY);
  } catch (error) {
    return { ok: false, error, items: [], absent: false, corruptReason: `La quarantena locale non è accessibile: ${error?.message || error}` };
  }
  if (raw === null || raw === undefined) return { ok: true, items: [], absent: true };
  if (typeof raw !== 'string' || !raw.trim()) {
    return { ok: false, error: 'La quarantena locale è vuota.', items: [], absent: false, corruptReason: 'La quarantena locale è vuota.' };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    return { ok: false, error, items: [], absent: false, corruptReason: `La quarantena locale non è JSON valido: ${error?.message || error}` };
  }
  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'La quarantena locale non è un oggetto.', items: [], absent: false, corruptReason: 'La quarantena locale non è un oggetto.' };
  }
  if (parsed.version !== RECOVERY_VERSION) {
    return { ok: false, error: 'Versione della quarantena non supportata.', items: [], absent: false, corruptReason: `Versione della quarantena non supportata: ${parsed.version}.` };
  }
  if (!Array.isArray(parsed.items)) {
    return { ok: false, error: 'La quarantena locale non contiene un elenco di entry.', items: [], absent: false, corruptReason: 'La quarantena locale non contiene un elenco di entry.' };
  }
  if (parsed.items.length === 0) {
    return { ok: false, error: 'La quarantena locale è vuota.', items: [], absent: false, corruptReason: 'La quarantena locale è presente ma non contiene entry.' };
  }

  const items = [];
  const reasons = [];
  for (const [index, item] of parsed.items.entries()) {
    if (!isPlainObject(item)) {
      reasons.push(`entry ${index + 1}: non è un oggetto`);
      continue;
    }
    if (typeof item.raw !== 'string') {
      reasons.push(`entry ${index + 1}: raw mancante o non testuale`);
      continue;
    }
    if (typeof item.key !== 'string' || !item.key) {
      reasons.push(`entry ${index + 1}: chiave di origine mancante`);
    }
    if (item.status !== undefined && !['pending', 'applied_partial'].includes(item.status)) {
      reasons.push(`entry ${index + 1}: stato non riconosciuto`);
    }
    items.push(clone(item));
  }
  if (reasons.length) {
    return {
      ok: false,
      error: 'La quarantena locale è incompleta o corrotta.',
      items,
      absent: false,
      corruptReason: reasons.join('; ')
    };
  }
  return { ok: true, items, absent: false };
}

function writeRecovery(storage, items) {
  const payload = JSON.stringify({ version: RECOVERY_VERSION, items });
  storage.setItem(RECOVERY_KEY, payload);
  if (storage.getItem(RECOVERY_KEY) !== payload) throw new Error('Verifica della quarantena fallita.');
}

function preserveUnknownTopLevel(parsed) {
  if (!isPlainObject(parsed)) return parsed;
  const unknownTopLevel = Object.keys(parsed).filter((key) => !STATE_ALLOWED_KEYS.includes(key));
  if (!unknownTopLevel.length) return parsed;
  const previousExtensions = isJsonPlainObject(parsed.extensions) ? parsed.extensions : {};
  const previousUnknown = isJsonPlainObject(previousExtensions.__legacyUnknownTopLevel)
    ? previousExtensions.__legacyUnknownTopLevel
    : {};
  return {
    ...parsed,
    extensions: {
      ...previousExtensions,
      __legacyUnknownTopLevel: {
        ...previousUnknown,
        ...Object.fromEntries(unknownTopLevel.map((key) => [key, parsed[key]]))
      }
    }
  };
}

function recoveryCandidate(raw, now) {
  let decoded;
  try {
    decoded = JSON.parse(raw);
  } catch {
    return { ok: false, reason: 'Il payload originale non è JSON valido.' };
  }
  const candidateRaw = isPlainObject(decoded) && isPlainObject(decoded.state) ? decoded.state : decoded;
  if (!isPlainObject(candidateRaw)) return { ok: false, reason: 'Il payload originale non contiene uno stato recuperabile.' };
  const originalErrors = validateState(candidateRaw);
  const candidate = normalizeState(preserveUnknownTopLevel(candidateRaw), now);
  const canonicalErrors = validateState(candidate, { requireCanonical: true });
  if (canonicalErrors.length) return { ok: false, reason: canonicalErrors[0], errors: canonicalErrors };
  return { ok: true, candidate, originalErrors };
}

function comparableState(value) {
  const copy = clone(value);
  if (isPlainObject(copy.meta)) delete copy.meta.lastOpen;
  return copy;
}

function sameRecoveredState(left, right) {
  try {
    return JSON.stringify(comparableState(left)) === JSON.stringify(comparableState(right));
  } catch {
    return false;
  }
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

  const loadWarnings = [];
  let raw = null;
  let parsed = null;
  let parseError = null;
  if (available) {
    try {
      raw = storage.getItem(key);
      if (raw === undefined) raw = null;
    } catch (error) { available = false; loadWarnings.push(`Storage locale non leggibile: ${error?.message || error}`); }
  }
  if (raw !== null) {
    try { parsed = JSON.parse(raw); }
    catch (error) { parseError = error; }
  }
  const rawErrors = raw === null ? [] : parseError
    ? ['Stato locale illeggibile: il payload non è JSON valido.']
    : !isPlainObject(parsed)
      ? ['Stato locale: atteso un oggetto JSON.']
      : validateState(parsed);

  const recoveryRead = available ? readRecovery(storage) : { ok: true, items: [], absent: true };
  let recoveryItems = recoveryRead.items.slice();
  let recoveryCorrupt = recoveryRead.ok ? null : String(recoveryRead.corruptReason || recoveryRead.error?.message || recoveryRead.error);
  let quarantinePersisted = true;
  let rawIsInvalid = rawErrors.length > 0;
  if (rawIsInvalid) {
    loadWarnings.push(...rawErrors);
    if (!recoveryRead.ok) {
      quarantinePersisted = false;
      loadWarnings.push(`Quarantena precedente non leggibile: ${recoveryCorrupt}. Le scritture sono bloccate.`);
    } else {
      const existing = recoveryItems.find((item) => item.key === key && item.raw === raw);
      if (existing?.status === 'applied_partial') {
        const reopened = { ...existing, status: 'pending', reopenedAt: new Date(now()).toISOString() };
        const next = recoveryItems.map((item) => (item === existing ? reopened : item));
        recoveryItems = next;
        try { writeRecovery(storage, next); quarantinePersisted = true; }
        catch (error) {
          quarantinePersisted = false;
          loadWarnings.push(`Quarantena non aggiornata: ${error?.message || error}. Le scritture sono bloccate.`);
        }
      } else if (!existing) {
        const item = recoveryItem(raw, key, rawErrors, loadWarnings, Boolean(parseError), now);
        const next = [item, ...recoveryItems];
        try { writeRecovery(storage, next); recoveryItems = next; }
        catch (error) {
          quarantinePersisted = false;
          recoveryItems = next;
          loadWarnings.push(`Quarantena non salvata: ${error?.message || error}. Le scritture sono bloccate.`);
        }
      }
    }
  }

  let state;
  if (raw !== null && !parseError && isPlainObject(parsed)) {
    const unknownTopLevel = Object.keys(parsed).filter((key) => !STATE_ALLOWED_KEYS.includes(key));
    if (unknownTopLevel.length) loadWarnings.push(`Campi locali sconosciuti preservati in extensions.__legacyUnknownTopLevel: ${unknownTopLevel.join(', ')}.`);
    state = normalizeState(preserveUnknownTopLevel(parsed), now());
  } else {
    state = defaultState(now());
  }
  if (recoveryItems.length && !rawIsInvalid) loadWarnings.push('Esiste una quarantena locale non ancora risolta. Le scritture sono bloccate.');
  if (recoveryCorrupt) loadWarnings.push('La quarantena locale è illeggibile. Le scritture sono bloccate.');

  let lastPersistedAt = available ? (state.updatedAt || null) : null;
  let recovery = null;
  let writeBlocked = false;
  const listeners = new Set();

  function buildRecovery() {
    let quarantineRaw = null;
    try { quarantineRaw = available ? storage.getItem(RECOVERY_KEY) : null; }
    catch { quarantineRaw = null; }
    const corruptFallback = recoveryCorrupt && typeof quarantineRaw === 'string' ? {
      key,
      raw: quarantineRaw,
      fingerprint: fingerprintRaw(quarantineRaw),
      detectedAt: new Date(now()).toISOString(),
      appVersion: APP_VERSION,
      reason: 'corrupt_quarantine',
      malformed: false,
      errors: [recoveryCorrupt],
      warnings: loadWarnings.slice(),
      status: 'pending'
    } : null;
    const current = recoveryItems[0] || (rawIsInvalid ? {
      key, raw,
      fingerprint: raw ? fingerprintRaw(raw) : null,
      detectedAt: new Date(now()).toISOString(),
      appVersion: APP_VERSION,
      reason: parseError ? 'malformed_json' : 'invalid_state',
      malformed: Boolean(parseError),
      errors: rawErrors.slice(),
      warnings: loadWarnings.slice(),
      status: 'pending'
    } : corruptFallback);
    const active = Boolean(recoveryItems.length || recoveryCorrupt || (rawIsInvalid && !quarantinePersisted));
    if (!active) {
      recovery = null;
      writeBlocked = false;
      return;
    }
    const persisted = Boolean(quarantinePersisted && current && recoveryItems.some((item) => item.key === current.key && item.raw === current.raw));
    const candidate = current?.raw && !recoveryCorrupt ? recoveryCandidate(current.raw, now()) : null;
    const candidateMatchesState = Boolean(candidate?.ok && sameRecoveredState(candidate.candidate, state));
    recovery = {
      active: true,
      status: recoveryCorrupt ? 'corrupt' : (current?.status || 'pending'),
      raw: current?.raw ?? quarantineRaw ?? null,
      quarantineRaw,
      current: current ? clone(current) : null,
      items: clone(recoveryItems),
      warnings: [...new Set([...loadWarnings, ...(current?.warnings || []), ...(recoveryCorrupt ? [recoveryCorrupt] : [])])],
      errors: current?.errors ? [...current.errors] : rawErrors.slice(),
      malformed: Boolean(current?.malformed),
      quarantinePersisted: persisted,
      quarantineCorrupt: Boolean(recoveryCorrupt),
      corruptionReason: recoveryCorrupt,
      detectedAt: current?.detectedAt || null,
      appVersion: current?.appVersion || APP_VERSION,
      writeBlocked: true,
      canApply: Boolean(candidate?.ok && !current?.malformed && (current?.status !== 'applied_partial' || raw === null)),
      canAccept: current?.status === 'applied_partial' && !rawIsInvalid && !recoveryCorrupt && raw !== null && candidateMatchesState
    };
    writeBlocked = true;
  }
  buildRecovery();

  const notify = () => {
    for (const listener of listeners) {
      try { listener(clone(state)); }
      catch (error) { console.error('store listener error', error); }
    }
  };

  function recoveryRequired(operation) {
    const error = new Error(`Recupero locale richiesto prima di ${operation}.`);
    error.name = 'RecoveryRequiredError';
    error.code = 'INTEGRITY_ERROR';
    error.recovery = true;
    return error;
  }
  function assertWritable(operation) {
    if (writeBlocked) throw recoveryRequired(operation);
  }

  const persist = () => {
    if (writeBlocked) throw recoveryRequired('salvare i progressi');
    if (!available) {
      lastPersistError = new Error('Storage locale non disponibile.');
      return false;
    }
    try {
      state.updatedAt = new Date(now()).toISOString();
      storage.setItem(key, JSON.stringify(state));
      lastPersistError = null;
      lastPersistedAt = state.updatedAt;
      return true;
    } catch (error) {
      lastPersistError = error;
      console.warn('Impossibile salvare i progressi (spazio esaurito?).', error);
      return false;
    }
  };

  function removeRecoveryItem(item) {
    if (!recoveryItems.some((entry) => entry.key === item.key && entry.raw === item.raw)) {
      throw new Error('La quarantena da rimuovere non corrisponde a una entry attiva.');
    }
    const remaining = recoveryItems.filter((entry) => !(entry.key === item.key && entry.raw === item.raw));
    if (remaining.length) writeRecovery(storage, remaining);
    else {
      storage.removeItem(RECOVERY_KEY);
      if (storage.getItem(RECOVERY_KEY) !== null) throw new Error('Rimozione della quarantena non verificata.');
    }
    recoveryItems = remaining;
    rawIsInvalid = false;
    buildRecovery();
  }

  function recover() {
    if (recoveryCorrupt) return { ok: false, status: 'quarantine_corrupt', error: recoveryCorrupt };
    const target = recoveryItems[0] || (rawIsInvalid ? { key, raw, malformed: Boolean(parseError), errors: rawErrors.slice(), warnings: loadWarnings.slice() } : null);
    if (!target || !target.raw) return { ok: false, status: 'unavailable', error: 'Nessun payload raw da recuperare.' };
    if (target.malformed) return { ok: false, status: 'unrecoverable', error: 'Il payload originale non è JSON valido.', raw: target.raw };

    const decoded = recoveryCandidate(target.raw, now());
    if (!decoded.ok) return { ok: false, status: 'unrecoverable', error: decoded.reason, errors: decoded.errors, raw: target.raw };
    const candidate = decoded.candidate;
    const originalErrors = decoded.originalErrors;
    if (!available) return { ok: false, status: 'storage_unavailable', error: 'Storage locale non disponibile.', raw: target.raw };

    const storedRecovery = readRecovery(storage);
    const targetStored = storedRecovery.ok && storedRecovery.items.some((item) => item.key === target.key && item.raw === target.raw);
    if (!targetStored) {
      const existing = recoveryItems.find((item) => item.key === target.key && item.raw === target.raw);
      const item = existing || recoveryItem(target.raw, key, target.errors || rawErrors, target.warnings || loadWarnings, Boolean(target.malformed), now);
      const next = existing ? recoveryItems : [item, ...recoveryItems];
      try { writeRecovery(storage, next); recoveryItems = next; quarantinePersisted = true; }
      catch (error) { return { ok: false, status: 'quarantine_write_failed', error: 'Impossibile conservare il payload originale.', cause: error, raw: target.raw }; }
    }

    let previousRaw = null;
    try { previousRaw = storage.getItem(key); }
    catch (error) { return { ok: false, status: 'storage_unavailable', error: 'Impossibile leggere lo stato precedente.', cause: error, raw: target.raw }; }
    const previousState = state;
    const previousPersistedAt = lastPersistedAt;
    const serialized = JSON.stringify(candidate);
    try {
      storage.setItem(key, serialized);
      const readback = storage.getItem(key);
      if (readback !== serialized) throw new Error('La verifica del nuovo stato non corrisponde al payload scritto.');
      const verified = JSON.parse(readback);
      const verifyErrors = validateState(verified, { requireCanonical: true });
      if (verifyErrors.length) throw new Error(verifyErrors[0]);
      state = normalizeState(verified, now());
      lastPersistedAt = state.updatedAt;
    } catch (error) {
      state = previousState;
      lastPersistedAt = previousPersistedAt;
      try {
        if (previousRaw === null) storage.removeItem(key);
        else storage.setItem(key, previousRaw);
      } catch { /* quarantena conserva il raw */ }
      return { ok: false, status: 'write_failed', error: error?.message || String(error), raw: target.raw, stateRecovered: false };
    }

    const partial = originalErrors.length > 0;
    const targetItem = recoveryItems.find((item) => item.key === target.key && item.raw === target.raw);
    if (partial && targetItem) {
      const updated = { ...targetItem, status: 'applied_partial', appliedAt: new Date(now()).toISOString() };
      const next = recoveryItems.map((item) => (item === targetItem ? updated : item));
      try {
        writeRecovery(storage, next);
        recoveryItems = next;
        quarantinePersisted = true;
        rawIsInvalid = false;
        buildRecovery();
        notify();
        return { ok: true, status: 'partial', applied: true, quarantineRetained: true, excluded: [...originalErrors], warnings: [...loadWarnings], raw: target.raw };
      } catch (error) {
        rawIsInvalid = false;
        buildRecovery();
        return { ok: false, status: 'applied_unclean', applied: true, stateRecovered: true, quarantineRetained: true, error: 'Stato recuperato, ma la quarantena non è stata aggiornata.', cause: error, raw: target.raw };
      }
    }

    try {
      removeRecoveryItem(targetItem || target);
      notify();
      return { ok: true, status: 'recovered', applied: true, quarantineRetained: false, excluded: [], raw: target.raw };
    } catch (error) {
      buildRecovery();
      return { ok: false, status: 'applied_unclean', applied: true, stateRecovered: true, quarantineRetained: true, error: 'Stato recuperato, ma la quarantena non è stata rimossa.', cause: error, raw: target.raw };
    }
  }

  function readPersistedState() {
    let first;
    let second;
    try {
      first = storage.getItem(key);
      second = storage.getItem(key);
    } catch (error) {
      return { ok: false, status: 'storage_unavailable', error: `Impossibile leggere lo stato persistito: ${error?.message || error}` };
    }
    if (first === null || first === undefined) return { ok: false, status: 'state_missing', error: 'Lo stato recuperato non è presente in localStorage.' };
    if (first !== second) return { ok: false, status: 'readback_mismatch', error: 'Il read-back dello stato persistito non è coerente.' };
    let parsed;
    try {
      parsed = JSON.parse(first);
    } catch {
      return { ok: false, status: 'state_malformed', error: 'Lo stato persistito non è JSON valido.' };
    }
    const errors = validateState(parsed, { requireCanonical: true });
    if (errors.length) return { ok: false, status: 'state_invalid', error: errors[0], errors };
    return { ok: true, raw: first, state: parsed };
  }

  function acceptFailure(status, error, details = {}) {
    buildRecovery();
    return { ok: false, status, error, code: REPOSITORY_ERROR_CODES.INTEGRITY_ERROR, ...details };
  }

  function restoreAcceptanceQuarantine(items, target) {
    const restored = items.map((item) => (
      item.key === target.key && item.raw === target.raw
        ? { ...item, status: 'pending', reopenedAt: new Date(now()).toISOString() }
        : item
    ));
    recoveryItems = restored;
    rawIsInvalid = false;
    try {
      writeRecovery(storage, restored);
      quarantinePersisted = true;
    } catch (error) {
      quarantinePersisted = false;
      loadWarnings.push(`Ripristino della quarantena non riuscito: ${error?.message || error}.`);
    }
    buildRecovery();
    return { quarantinePersisted };
  }

  function acceptRecovery() {
    const target = recoveryItems[0];
    if (!target || target.status !== 'applied_partial') return { ok: false, status: 'not_applied', error: 'Il recupero parziale non è ancora stato applicato.' };
    if (rawIsInvalid) return { ok: false, status: 'state_not_applied', error: 'Lo stato locale non è più valido: applica di nuovo il recupero prima di chiudere la quarantena.' };
    if (recoveryCorrupt) return acceptFailure('quarantine_corrupt', recoveryCorrupt);

    const storedRecovery = readRecovery(storage);
    if (!storedRecovery.ok) return acceptFailure('quarantine_corrupt', storedRecovery.corruptReason || 'La quarantena locale non è leggibile.');
    const storedTarget = storedRecovery.items.find((item) => item.key === target.key && item.raw === target.raw);
    if (!storedTarget) {
      const restored = [target, ...storedRecovery.items];
      recoveryItems = restored;
      try { writeRecovery(storage, restored); quarantinePersisted = true; }
      catch { quarantinePersisted = false; }
      buildRecovery();
      return acceptFailure('quarantine_missing', 'La quarantena non corrisponde più alla recovery attiva.');
    }
    if (storedTarget.status !== 'applied_partial') {
      return acceptFailure('quarantine_not_applied', 'La quarantena non è nello stato applied_partial.');
    }

    const errors = validateState(state, { requireCanonical: true });
    if (errors.length) return acceptFailure('invalid_state', errors[0], { errors });
    const persisted = readPersistedState();
    if (!persisted.ok) return acceptFailure(persisted.status, persisted.error, { errors: persisted.errors });
    if (!sameRecoveredState(persisted.state, state)) {
      return acceptFailure('state_mismatch', 'Lo stato persistito non corrisponde al risultato del recupero.');
    }

    const previousItems = recoveryItems.slice();
    try {
      removeRecoveryItem(target);
    } catch (error) {
      restoreAcceptanceQuarantine(previousItems, target);
      return acceptFailure('cleanup_failed', error?.message || String(error));
    }

    const post = readPersistedState();
    if (!post.ok || !sameRecoveredState(post.state, state)) {
      restoreAcceptanceQuarantine(previousItems, target);
      return acceptFailure(post.ok ? 'post_accept_state_mismatch' : post.status, post.ok ? 'Lo stato persistito è cambiato durante l’accettazione.' : post.error);
    }

    notify();
    return { ok: true, status: 'accepted', remaining: recoveryItems.length };
  }

  return {
    key,
    available,
    get state() { return clone(state); },
    get lastPersistError() { return lastPersistError; },
    get lastError() { return writeBlocked ? recoveryRequired('caricare i dati locali') : lastPersistError; },
    get lastPersistedAt() { return lastPersistedAt; },
    get loadWarnings() { return loadWarnings.slice(); },
    get recovery() { return recovery ? clone(recovery) : null; },
    get recoveryRaw() { return recovery?.raw ?? null; },
    exportRecoveryRaw() { return recovery?.raw ?? null; },
    recover,
    applyRecovery: recover,
    acceptRecovery,
    removeKey(targetKey) {
      if (writeBlocked) throw recoveryRequired('rimuovere chiavi locali');
      try { storage.removeItem(targetKey); return storage.getItem(targetKey) === null; }
      catch { return false; }
    },
    update(mutator, { silent = false } = {}) {
      assertWritable('aggiornare lo stato');
      const draft = clone(state);
      const result = mutator(draft);
      const candidate = result === undefined ? draft : result;
      const errors = validateState(candidate, { requireCanonical: true });
      if (errors.length) throw invalidState('update', errors);
      state = normalizeState(candidate, now());
      persist();
      if (!silent) notify();
      return clone(state);
    },
    replace(next, { silent = false } = {}) {
      assertWritable('sostituire lo stato');
      const errors = validateState(next);
      if (errors.length) throw invalidState('replace', errors);
      state = normalizeState(next, now());
      persist();
      if (!silent) notify();
      return clone(state);
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    resetLearningData() {
      assertWritable('azzerare i progressi');
      const current = state;
      state = normalizeState({
        ...current, lessons: {}, questionStats: {}, scenarioStats: {}, topicStats: {}, sessions: [], activity: {},
        streak: { current: 0, best: 0, lastDay: null }, favorites: { lessons: [], signs: [] }
      }, now());
      persist();
      notify();
      return clone(state);
    },
    reset() {
      assertWritable('azzerare lo stato');
      state = defaultState(now());
      persist();
      notify();
      return clone(state);
    },
    exportData() {
      if (writeBlocked) throw recoveryRequired('esportare i progressi normali');
      return { app: APP_ID, version: STATE_VERSION, exportedAt: new Date(now()).toISOString(), state: clone(state) };
    },
    exportText() { return JSON.stringify(this.exportData(), null, 2); },
    importText(text) {
      if (writeBlocked) return { ok: false, code: 'INTEGRITY_ERROR', error: 'Recupero locale richiesto prima di importare un backup.', state: clone(state) };
      let parsedImport;
      try { parsedImport = JSON.parse(String(text)); }
      catch { return { ok: false, error: 'Il file non contiene un JSON valido.' }; }
      const candidate = parsedImport && typeof parsedImport === 'object' && parsedImport.state ? parsedImport.state : parsedImport;
      if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return { ok: false, error: 'Il file non contiene progressi riconoscibili.' };
      const hasKnownKey = ['lessons', 'questionStats', 'sessions', 'activity', 'profile', 'settings'].some((k) => k in candidate);
      if (!hasKnownKey) return { ok: false, error: 'Il file non sembra un backup di Gilda Drive License.' };
      if (parsedImport.exportedAt !== undefined && !isDateString(parsedImport.exportedAt)) return { ok: false, code: 'IMPORT_ERROR', error: 'Backup non valido: exportedAt non è una data ISO UTC valida.', state: clone(state) };
      if (parsedImport.app && parsedImport.app !== APP_ID) return { ok: false, error: `Backup di un'altra applicazione (${parsedImport.app}).` };
      if (parsedImport.state && parsedImport.version !== undefined && Number(parsedImport.version) !== STATE_VERSION) return { ok: false, code: 'UNSUPPORTED_VERSION', error: `Versione backup non supportata: ${parsedImport.version}.`, state: clone(state) };
      const validationErrors = validateState(candidate);
      if (validationErrors.length) return { ok: false, code: 'IMPORT_ERROR', error: `Backup non valido: ${validationErrors[0]}`, details: { errors: validationErrors }, state: clone(state) };
      const previous = state;
      state = normalizeState(candidate, now());
      if (!persist()) {
        state = previous;
        return { ok: false, code: 'STORAGE_UNAVAILABLE', error: lastPersistError?.message || 'Salvataggio locale non disponibile.', cause: lastPersistError, state: clone(previous) };
      }
      notify();
      return { ok: true, state: clone(state) };
    }
  };
}


/* Contract runtime (B1-02). Vive qui per essere incluso nella build Individual senza nuovi moduli. */

export const REPOSITORY_CONTRACT_VERSION = 1;

export const REPOSITORY_ERROR_CODES = Object.freeze({
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  STORAGE_UNAVAILABLE: 'STORAGE_UNAVAILABLE',
  UNSUPPORTED_VERSION: 'UNSUPPORTED_VERSION',
  IMPORT_ERROR: 'IMPORT_ERROR',
  INTEGRITY_ERROR: 'INTEGRITY_ERROR',
  RECOVERY_ACTIVE: 'RECOVERY_ACTIVE',
  PERMISSION_ERROR: 'PERMISSION_ERROR',
  OPERATION_ABORTED: 'OPERATION_ABORTED'
});

const RECOVERABLE_CODES = new Set([
  REPOSITORY_ERROR_CODES.CONFLICT,
  REPOSITORY_ERROR_CODES.STORAGE_UNAVAILABLE,
  REPOSITORY_ERROR_CODES.RECOVERY_ACTIVE,
  REPOSITORY_ERROR_CODES.OPERATION_ABORTED
]);

export class RepositoryError extends Error {
  constructor(code, message, {
    recoverable = RECOVERABLE_CODES.has(code),
    details = undefined,
    cause = undefined,
    stateChanged = false,
    persisted = false
  } = {}) {
    super(String(message || code));
    this.name = 'RepositoryError';
    this.code = String(code);
    this.recoverable = Boolean(recoverable);
    this.details = details;
    this.cause = cause;
    this.stateChanged = Boolean(stateChanged);
    this.persisted = Boolean(persisted);
    if (Error.captureStackTrace) Error.captureStackTrace(this, RepositoryError);
  }

  toJSON() {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      recoverable: this.recoverable,
      details: this.details,
      stateChanged: this.stateChanged,
      persisted: this.persisted
    };
  }
}

export function isRepositoryError(error) {
  return error instanceof RepositoryError || error?.name === 'RepositoryError';
}

export function createRepositoryError(code, message, options = {}) {
  return new RepositoryError(code, message, options);
}

export const LEARNING_REPOSITORY_METHODS = Object.freeze([
  'update',
  'saveAttempt',
  'saveSession',
  'saveScenarioAttempt',
  'saveLessonProgress',
  'saveConfidence'
]);

export const REPOSITORY_METHODS = Object.freeze([
  'load',
  ...LEARNING_REPOSITORY_METHODS,
  'saveEvent',
  'replace',
  'subscribe',
  'listEvents',
  'countEvents',
  'exportEvents',
  'importEvents',
  'deleteEvents',
  'validateBackup',
  'exportData',
  'exportText',
  'importData',
  'reset',
  'flush'
]);

export const REPOSITORY_REQUIRED_MEMBERS = Object.freeze([
  'state',
  'lastError',
  'lastPersistedAt'
]);

export const REPOSITORY_OPTIONAL_MEMBERS = Object.freeze([
  'schemaVersion',
  'contractVersion',
  'kind',
  'identity',
  'eventBackend',
  'now'
]);

function requireObject(repository, label) {
  if (!repository || typeof repository !== 'object') {
    throw new TypeError(`${label}: repository non valido.`);
  }
}

function requireMembers(repository, members, label) {
  for (const member of members) {
    if (!(member in repository)) {
      throw new TypeError(`${label}: manca il membro "${member}".`);
    }
  }
}

function requireMethods(repository, methods, label) {
  for (const method of methods) {
    if (typeof repository[method] !== 'function') {
      throw new TypeError(`${label}: manca il metodo "${method}".`);
    }
  }
}

export function assertLearningRepository(repository, { label = 'repository' } = {}) {
  requireObject(repository, label);
  requireMembers(repository, ['state'], label);
  requireMethods(repository, LEARNING_REPOSITORY_METHODS, label);
  return repository;
}

export function assertRepositoryContract(repository, { label = 'repository' } = {}) {
  assertLearningRepository(repository, { label });
  requireMethods(repository, REPOSITORY_METHODS, label);
  requireMembers(repository, REPOSITORY_REQUIRED_MEMBERS, label);
  return repository;
}

export function describeRepositoryContract() {
  return Object.freeze({
    version: REPOSITORY_CONTRACT_VERSION,
    learningMethods: LEARNING_REPOSITORY_METHODS,
    methods: REPOSITORY_METHODS,
    requiredMembers: REPOSITORY_REQUIRED_MEMBERS,
    optionalMembers: REPOSITORY_OPTIONAL_MEMBERS
  });
}
