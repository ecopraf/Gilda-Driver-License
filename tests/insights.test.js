import test from 'node:test';
import assert from 'node:assert/strict';
import { FRAGILITY, confidenceStats, fragileCount, fragileQuestions, fragilityOf } from '../assets/js/core/insights.js';
import { defaultState } from '../assets/js/core/storage.js';

const NOW = new Date('2026-01-10T12:00:00Z').getTime();
const day = 86400000;
const iso = (offset) => new Date(NOW + offset).toISOString();

function stat(patch = {}) {
  return {
    seen: 3,
    correct: 2,
    wrong: 1,
    lastCorrect: false,
    confidenceCounts: { low: 0, medium: 0, high: 0 },
    confidenceLog: [],
    slowCount: 0,
    srs: { intervalDays: 0, lapses: 1, dueAt: iso(0), confidence: null },
    ...patch
  };
}

test('fragilityOf riconosce una domanda sbagliata come non conosciuta', () => {
  const insight = fragilityOf(stat(), NOW);
  assert.equal(insight.category, 'unknown');
  assert.ok(insight.score >= 55);
  assert.equal(insight.due, true);
});

test('fragilityOf distingue instabile, incerta e consolidata', () => {
  const unstable = fragilityOf(stat({
    seen: 5, correct: 3, wrong: 2, lastCorrect: true,
    srs: { intervalDays: 5, lapses: 2, dueAt: iso(5 * day), confidence: 'medium' }
  }), NOW);
  assert.equal(unstable.category, 'unstable');

  const uncertain = fragilityOf(stat({
    seen: 3, correct: 3, wrong: 0, lastCorrect: true,
    confidenceCounts: { low: 1, medium: 0, high: 0 },
    srs: { intervalDays: 1, lapses: 0, dueAt: iso(day), confidence: 'low' }
  }), NOW);
  assert.equal(uncertain.category, 'uncertain');
  assert.ok(uncertain.score >= 15);

  const consolidated = fragilityOf(stat({
    seen: 5, correct: 5, wrong: 0, lastCorrect: true,
    confidenceCounts: { low: 0, medium: 0, high: 1 },
    srs: { intervalDays: 30, lapses: 0, dueAt: iso(30 * day), confidence: 'high' }
  }), NOW);
  assert.equal(consolidated.category, 'consolidated');
  assert.equal(consolidated.score, 0);
});

test('fragileQuestions esclude nuove e consolidate e ordina per priorità', () => {
  const bank = [
    { id: 'Q1', topic: 'alfa', question: 'Errata' },
    { id: 'Q2', topic: 'beta', question: 'Incerta' },
    { id: 'Q3', topic: 'alfa', question: 'Consolidata' },
    { id: 'Q4', topic: 'beta', question: 'Mai vista' }
  ];
  const state = defaultState();
  state.questionStats.Q1 = stat();
  state.questionStats.Q2 = stat({
    seen: 3, correct: 3, wrong: 0, lastCorrect: true,
    confidenceCounts: { low: 1, medium: 0, high: 0 },
    srs: { intervalDays: 1, lapses: 0, dueAt: iso(day), confidence: 'low' }
  });
  state.questionStats.Q3 = stat({
    seen: 5, correct: 5, wrong: 0, lastCorrect: true,
    confidenceCounts: { low: 0, medium: 0, high: 1 },
    srs: { intervalDays: 30, lapses: 0, dueAt: iso(30 * day), confidence: 'high' }
  });

  const rows = fragileQuestions(state, bank, { limit: 10, now: NOW });
  assert.deepEqual(rows.map((row) => row.question.id), ['Q1', 'Q2']);
  assert.equal(fragileCount(state, bank, { now: NOW }), 2);
  assert.deepEqual(fragileQuestions(state, bank, { topic: 'beta', now: NOW }).map((row) => row.question.id), ['Q2']);
});

test('confidenceStats aggrega valutazioni e sicurezza corrente', () => {
  const state = defaultState();
  state.questionStats.Q1 = stat({ confidenceCounts: { low: 2, medium: 1, high: 0 }, srs: { confidence: 'low' } });
  state.questionStats.Q2 = stat({ confidenceCounts: { low: 0, medium: 0, high: 3 }, srs: { confidence: 'high' } });
  state.questionStats.Q3 = stat({ confidenceCounts: { low: 0, medium: 0, high: 0 }, srs: { confidence: null } });

  const stats = confidenceStats(state);
  assert.equal(stats.low, 2);
  assert.equal(stats.medium, 1);
  assert.equal(stats.high, 3);
  assert.equal(stats.total, 6);
  assert.equal(stats.ratedQuestions, 2);
  assert.equal(stats.lowRate, 2 / 6);
  assert.deepEqual(stats.current, { low: 1, medium: 0, high: 1 });
  assert.ok(FRAGILITY.unknown);
});
