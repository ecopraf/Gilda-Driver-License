import { clamp } from './format.js';

export const SRS = {
  dayMs: 24 * 60 * 60 * 1000,
  wrongDelayMs: 10 * 60 * 1000,
  initialEase: 2.5,
  minEase: 1.3,
  maxEase: 2.8,
  maxIntervalDays: 120,
  fastMs: 8000,
  slowMs: 20000
};

const round2 = (value) => Math.round(value * 100) / 100;
const iso = (ts) => new Date(ts).toISOString();
const validTs = (value) => {
  const ts = Date.parse(String(value || ''));
  return Number.isFinite(ts) ? ts : null;
};

export function newSrs(now = Date.now()) {
  return {
    ease: SRS.initialEase,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
    dueAt: iso(now),
    lastReviewedAt: null,
    lastResponseMs: null,
    state: 'new'
  };
}

function migrateLegacy(stat, now) {
  const base = newSrs(now);
  const seenAt = validTs(stat?.lastSeen);
  if (seenAt == null) return base;
  const correct = Math.max(0, Math.round(Number(stat?.correct) || 0));
  const wrong = Math.max(0, Math.round(Number(stat?.wrong) || 0));
  const lastCorrect = stat?.lastCorrect === true;
  base.lastReviewedAt = iso(seenAt);
  base.repetitions = lastCorrect && correct > 0 ? 1 : 0;
  base.intervalDays = lastCorrect ? 1 : 0;
  base.lapses = wrong;
  base.state = lastCorrect ? 'learning' : 'relearning';
  base.dueAt = iso(lastCorrect
    ? Math.max(now, seenAt + SRS.dayMs)
    : Math.max(now, seenAt + SRS.wrongDelayMs));
  return base;
}

export function normalizeSrs(value, { now = Date.now(), fallback = null } = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return fallback ? migrateLegacy(fallback, now) : newSrs(now);
  }
  const dueTs = validTs(value.dueAt);
  const lastTs = validTs(value.lastReviewedAt);
  const response = Number(value.lastResponseMs);
  return {
    ease: clamp(Number(value.ease) || SRS.initialEase, SRS.minEase, SRS.maxEase),
    intervalDays: Math.round(clamp(Number(value.intervalDays) || 0, 0, SRS.maxIntervalDays)),
    repetitions: Math.max(0, Math.round(Number(value.repetitions) || 0)),
    lapses: Math.max(0, Math.round(Number(value.lapses) || 0)),
    dueAt: dueTs == null ? iso(now) : iso(dueTs),
    lastReviewedAt: lastTs == null ? null : iso(lastTs),
    lastResponseMs: Number.isFinite(response) && response >= 0 ? Math.round(response) : null,
    state: ['new', 'learning', 'review', 'relearning'].includes(value.state) ? value.state : 'new'
  };
}

export function reviewSrs(previous, { isCorrect, responseMs = null, difficulty = 'medium', now = Date.now() } = {}) {
  const srs = normalizeSrs(previous, { now });
  const response = Number.isFinite(Number(responseMs)) && Number(responseMs) >= 0 ? Number(responseMs) : null;
  let { ease, intervalDays, repetitions, lapses } = srs;
  let state;
  let dueAt;

  if (!isCorrect) {
    ease = clamp(ease - 0.2, SRS.minEase, SRS.maxEase);
    repetitions = 0;
    intervalDays = 0;
    lapses += 1;
    state = 'relearning';
    dueAt = now + SRS.wrongDelayMs;
  } else {
    const slow = difficulty === 'hard' || (response != null && response > SRS.slowMs);
    const fast = !slow && response != null && response > 0 && response <= SRS.fastMs;

    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 3;
    else intervalDays = Math.max(2, Math.round(Math.max(1, intervalDays) * ease));

    if (slow) {
      ease = clamp(ease - 0.15, SRS.minEase, SRS.maxEase);
      intervalDays = Math.max(1, Math.round(intervalDays * 0.7));
    } else if (fast) {
      ease = clamp(ease + 0.1, SRS.minEase, SRS.maxEase);
      intervalDays = Math.round(intervalDays * 1.15);
    }

    intervalDays = Math.round(clamp(intervalDays, 1, SRS.maxIntervalDays));
    repetitions += 1;
    state = repetitions >= 3 ? 'review' : 'learning';
    dueAt = now + intervalDays * SRS.dayMs;
  }

  return {
    ease: round2(ease),
    intervalDays,
    repetitions,
    lapses,
    dueAt: iso(dueAt),
    lastReviewedAt: iso(now),
    lastResponseMs: response,
    state
  };
}

export function isDue(stat, now = Date.now()) {
  const srs = stat?.srs || stat;
  const dueTs = validTs(srs?.dueAt);
  return dueTs != null && dueTs <= now;
}

const dueTsOf = (stat) => validTs(stat?.srs?.dueAt ?? stat?.dueAt) ?? Infinity;

export function dueEntries(state, now = Date.now()) {
  return Object.entries(state?.questionStats || {})
    .filter(([, stat]) => (Number(stat?.seen) || 0) > 0 && isDue(stat, now))
    .sort((a, b) => dueTsOf(a[1]) - dueTsOf(b[1]));
}

export function dueQuestionIds(state, now = Date.now()) {
  return dueEntries(state, now).map(([id]) => id);
}

export function dueCount(state, now = Date.now()) {
  return dueEntries(state, now).length;
}

export function scheduledCount(state) {
  return Object.values(state?.questionStats || {}).filter((stat) => Number(stat?.seen) > 0 && stat?.srs?.dueAt).length;
}

export function nextDueAt(state, now = Date.now()) {
  let next = null;
  for (const stat of Object.values(state?.questionStats || {})) {
    if (!(Number(stat?.seen) > 0)) continue;
    const ts = validTs(stat?.srs?.dueAt);
    if (ts == null || ts <= now) continue;
    if (next == null || ts < next) next = ts;
  }
  return next == null ? null : iso(next);
}

export function reviewLabel(srs, now = Date.now()) {
  const dueTs = validTs(srs?.dueAt);
  if (dueTs == null) return '';
  const diff = dueTs - now;
  if (diff <= 0) return 'da ripassare ora';
  const minutes = Math.max(1, Math.round(diff / 60000));
  if (minutes < 60) return `tra ${minutes} ${minutes === 1 ? 'minuto' : 'minuti'}`;
  const hours = Math.max(1, Math.round(diff / 3600000));
  if (hours < 24) return `tra ${hours} ${hours === 1 ? 'ora' : 'ore'}`;
  const days = Math.max(1, Math.round(diff / SRS.dayMs));
  if (days === 1) return 'domani';
  if (days < 30) return `tra ${days} giorni`;
  const weeks = Math.round(days / 7);
  return `tra ${weeks} ${weeks === 1 ? 'settimana' : 'settimane'}`;
}
