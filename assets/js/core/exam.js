import { shuffle } from './rng.js';
import { uniqueById } from './quiz.js';

export const EXAM = {
  questionCount: 30,
  durationMs: 20 * 60 * 1000,
  maxErrors: 3
};

export const CUSTOM_EXAM = {
  counts: [10, 20, 30],
  minutes: [10, 15, 20, 30]
};

export function customExamMaxErrors(questionCount) {
  const count = Math.max(1, Number(questionCount) || 0);
  return Math.min(EXAM.maxErrors, Math.max(1, Math.ceil(count / 10)));
}

export function buildExam(bank, { count = EXAM.questionCount, rng = Math.random } = {}) {
  const pool = uniqueById(bank);
  if (!pool.length) return [];

  const targetTrue = Math.floor(count / 2);
  const targetFalse = count - targetTrue;
  const picked = [];
  const used = new Set();

  const take = (source, quota) => {
    const topicSeen = new Set(picked.map((q) => q.topic || 'altro'));
    const candidates = shuffle(source, rng);
    for (const question of candidates) {
      if (quota <= 0) break;
      const topic = question.topic || 'altro';
      if (used.has(question.id) || topicSeen.has(topic)) continue;
      picked.push(question);
      used.add(question.id);
      topicSeen.add(topic);
      quota -= 1;
    }
    for (const question of candidates) {
      if (quota <= 0) break;
      if (used.has(question.id)) continue;
      picked.push(question);
      used.add(question.id);
      quota -= 1;
    }
  };

  take(pool.filter((q) => q.answer === true), targetTrue);
  take(pool.filter((q) => q.answer === false), targetFalse);

  if (picked.length < count) {
    for (const question of shuffle(pool, rng)) {
      if (picked.length >= count) break;
      if (!used.has(question.id)) {
        picked.push(question);
        used.add(question.id);
      }
    }
  }

  return shuffle(picked, rng).slice(0, count);
}

export function customExamPool(bank, { topics = [] } = {}) {
  const pool = uniqueById(bank);
  if (!topics.length) return pool;
  const selected = new Set(topics);
  return pool.filter((question) => selected.has(question.topic));
}

export function buildCustomExam(bank, { topics = [], count = 10, rng = Math.random } = {}) {
  const pool = customExamPool(bank, { topics });
  if (!pool.length) return [];
  return buildExam(pool, { count: Math.min(count, pool.length), rng });
}

export function evaluateExam(questions, answers, { maxErrors = EXAM.maxErrors } = {}) {
  let correct = 0;
  let unanswered = 0;
  const wrongList = [];

  for (const question of questions) {
    const given = answers[question.id];
    if (typeof given !== 'boolean') {
      unanswered += 1;
      wrongList.push({ question, given: null, unanswered: true });
      continue;
    }
    if (given === question.answer) correct += 1;
    else wrongList.push({ question, given, unanswered: false });
  }

  const wrong = questions.length - correct;
  const percentage = questions.length ? correct / questions.length : 0;

  return {
    total: questions.length,
    correct,
    wrong,
    unanswered,
    percentage,
    passed: wrong <= maxErrors,
    maxErrors,
    wrongList
  };
}

export function topicDistribution(questions) {
  const out = {};
  for (const question of questions) {
    const key = question.topic || 'altro';
    out[key] = (out[key] || 0) + 1;
  }
  return out;
}

export class Countdown {
  constructor({ durationMs = EXAM.durationMs, now = () => Date.now(), startedAt = null } = {}) {
    this.durationMs = durationMs;
    this.now = now;
    this.startedAt = startedAt ?? now();
  }

  elapsedMs() {
    return Math.max(0, this.now() - this.startedAt);
  }

  remainingMs() {
    return Math.max(0, this.durationMs - this.elapsedMs());
  }

  isExpired() {
    return this.remainingMs() <= 0;
  }

  reset(startedAt = this.now()) {
    this.startedAt = startedAt;
  }
}
