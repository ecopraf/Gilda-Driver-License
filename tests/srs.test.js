import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newSrs, normalizeSrs, reviewSrs, applyConfidence, confidenceLabel, CONFIDENCE,
  isDue, dueEntries, dueCount, dueQuestionIds, nextDueAt, scheduledCount, reviewLabel, SRS
} from '../assets/js/core/srs.js';
import { normalizeState } from '../assets/js/core/storage.js';

const NOW = Date.UTC(2026, 0, 10, 12, 0, 0);
const DAY = SRS.dayMs;

test('una domanda nuova parte con il piano vuoto', () => {
  const srs = newSrs(NOW);
  assert.equal(srs.state, 'new');
  assert.equal(srs.repetitions, 0);
  assert.equal(srs.intervalDays, 0);
  assert.equal(srs.ease, SRS.initialEase);
  assert.equal(Date.parse(srs.dueAt), NOW);
});

test('una risposta sbagliata torna dopo pochi minuti e riparte dall’apprendimento', () => {
  const srs = reviewSrs(newSrs(NOW), { isCorrect: false, now: NOW });
  assert.equal(srs.state, 'relearning');
  assert.equal(srs.repetitions, 0);
  assert.equal(srs.intervalDays, 0);
  assert.equal(srs.lapses, 1);
  assert.equal(srs.ease, 2.3);
  assert.equal(Date.parse(srs.dueAt) - NOW, SRS.wrongDelayMs);
});

test('le risposte corrette allontanano progressivamente la revisione', () => {
  const first = reviewSrs(newSrs(NOW), { isCorrect: true, responseMs: 12000, now: NOW });
  assert.equal(first.state, 'learning');
  assert.equal(first.repetitions, 1);
  assert.equal(first.intervalDays, 1);
  assert.equal(Date.parse(first.dueAt) - NOW, DAY);

  const second = reviewSrs(first, { isCorrect: true, responseMs: 12000, now: NOW + DAY });
  assert.equal(second.repetitions, 2);
  assert.equal(second.intervalDays, 3);
  assert.equal(Date.parse(second.dueAt) - (NOW + DAY), 3 * DAY);

  const third = reviewSrs(second, { isCorrect: true, responseMs: 12000, now: NOW + 4 * DAY });
  assert.equal(third.repetitions, 3);
  assert.equal(third.state, 'review');
  assert.equal(third.intervalDays, 8);
});

test('una risposta veloce allunga l’intervallo, una lenta lo accorcia', () => {
  const base = {
    ease: 2.5, intervalDays: 3, repetitions: 2, lapses: 0,
    dueAt: new Date(NOW).toISOString(), lastReviewedAt: null, lastResponseMs: null, state: 'learning'
  };
  const fast = reviewSrs(base, { isCorrect: true, responseMs: 4000, now: NOW });
  const slow = reviewSrs(base, { isCorrect: true, responseMs: 25000, now: NOW });
  assert.ok(fast.intervalDays > slow.intervalDays);
  assert.ok(fast.ease > slow.ease);
  assert.ok(slow.intervalDays >= 1);
});

test('una domanda difficile non allunga troppo la revisione', () => {
  const base = {
    ease: 2.5, intervalDays: 3, repetitions: 2, lapses: 0,
    dueAt: new Date(NOW).toISOString(), lastReviewedAt: null, lastResponseMs: null, state: 'learning'
  };
  const normal = reviewSrs(base, { isCorrect: true, responseMs: 12000, now: NOW });
  const hard = reviewSrs(base, { isCorrect: true, difficulty: 'hard', now: NOW });
  assert.ok(hard.intervalDays < normal.intervalDays);
  assert.ok(hard.ease < normal.ease);
});

test('il piano espone solo le domande viste e scadute', () => {
  const past = new Date(NOW - 60000).toISOString();
  const future = new Date(NOW + 60000).toISOString();
  const state = {
    questionStats: {
      Q1: { seen: 1, srs: { dueAt: past } },
      Q2: { seen: 1, srs: { dueAt: future } },
      Q3: { seen: 0, srs: { dueAt: past } },
      Q4: { seen: 1, srs: { dueAt: new Date(NOW - 120000).toISOString() } }
    }
  };
  assert.equal(dueCount(state, NOW), 2);
  assert.deepEqual(dueQuestionIds(state, NOW), ['Q4', 'Q1']);
  assert.equal(nextDueAt(state, NOW), future);
  assert.equal(scheduledCount(state), 3);
  assert.equal(isDue(state.questionStats.Q1, NOW), true);
  assert.equal(isDue(state.questionStats.Q2, NOW), false);
  assert.equal(dueEntries(state, NOW).length, 2);
});

test('le etichette della prossima revisione sono leggibili', () => {
  assert.equal(reviewLabel({ dueAt: new Date(NOW).toISOString() }, NOW), 'da ripassare ora');
  assert.equal(reviewLabel({ dueAt: new Date(NOW + 10 * 60000).toISOString() }, NOW), 'tra 10 minuti');
  assert.equal(reviewLabel({ dueAt: new Date(NOW + DAY).toISOString() }, NOW), 'domani');
  assert.equal(reviewLabel({ dueAt: new Date(NOW + 3 * DAY).toISOString() }, NOW), 'tra 3 giorni');
});

test('normalizeSrs corregge valori fuori scala e date non valide', () => {
  const srs = normalizeSrs({ ease: 99, intervalDays: 9999, repetitions: -2, lapses: -1, dueAt: 'non-data', state: 'boh' }, { now: NOW });
  assert.equal(srs.ease, SRS.maxEase);
  assert.equal(srs.intervalDays, SRS.maxIntervalDays);
  assert.equal(srs.repetitions, 0);
  assert.equal(srs.lapses, 0);
  assert.equal(Date.parse(srs.dueAt), NOW);
  assert.equal(srs.state, 'new');
});

test('normalizeState migra le vecchie statistiche al ripasso programmato', () => {
  const state = normalizeState({
    questionStats: {
      Q1: {
        seen: 2, correct: 1, wrong: 1, lastCorrect: false, flagged: false,
        lastSeen: new Date(NOW - 1000).toISOString()
      }
    }
  }, NOW);
  assert.ok(state.questionStats.Q1.srs);
  assert.equal(state.questionStats.Q1.srs.state, 'relearning');
  assert.equal(state.questionStats.Q1.srs.lapses, 1);
  assert.ok(Date.parse(state.questionStats.Q1.srs.dueAt) >= NOW);
});


test('la sicurezza esplicita calibra l’intervallo senza duplicare la risposta', () => {
  const base = {
    ease: 2.5, intervalDays: 10, repetitions: 3, lapses: 0,
    dueAt: new Date(NOW + 10 * DAY).toISOString(), lastReviewedAt: new Date(NOW).toISOString(),
    lastResponseMs: 12000, confidence: null, lastConfidence: null, state: 'review'
  };
  const low = applyConfidence(base, 'low', { now: NOW });
  const high = applyConfidence(base, 'high', { now: NOW });
  assert.equal(low.intervalDays, 6);
  assert.equal(low.ease, 2.35);
  assert.equal(high.intervalDays, 13);
  assert.equal(high.ease, 2.6);
  assert.equal(low.repetitions, base.repetitions);
  assert.equal(low.confidence, 'low');
  assert.equal(Date.parse(low.dueAt) - NOW, 6 * DAY);
  assert.equal(Date.parse(high.dueAt) - NOW, 13 * DAY);
});

test('la sicurezza si applica una sola volta e non cambia un errore già programmato', () => {
  const base = {
    ease: 2.5, intervalDays: 10, repetitions: 3, lapses: 0,
    dueAt: new Date(NOW + 10 * DAY).toISOString(), lastReviewedAt: new Date(NOW).toISOString(),
    lastResponseMs: 12000, confidence: null, lastConfidence: null, state: 'review'
  };
  const low = applyConfidence(base, 'low', { now: NOW });
  const again = applyConfidence(low, 'high', { now: NOW });
  assert.equal(again.intervalDays, 6);
  assert.equal(again.confidence, 'low');

  const wrong = {
    ease: 2.3, intervalDays: 0, repetitions: 0, lapses: 1,
    dueAt: new Date(NOW + SRS.wrongDelayMs).toISOString(), lastReviewedAt: new Date(NOW).toISOString(),
    lastResponseMs: 12000, confidence: null, lastConfidence: null, state: 'relearning'
  };
  const ratedWrong = applyConfidence(wrong, 'high', { now: NOW });
  assert.equal(ratedWrong.intervalDays, 0);
  assert.equal(Date.parse(ratedWrong.dueAt) - NOW, SRS.wrongDelayMs);
  assert.equal(ratedWrong.confidence, 'high');
});

test('una nuova risposta azzera la sicurezza corrente e conserva quella precedente', () => {
  const base = {
    ease: 2.5, intervalDays: 3, repetitions: 2, lapses: 0,
    dueAt: new Date(NOW + 3 * DAY).toISOString(), lastReviewedAt: new Date(NOW).toISOString(),
    lastResponseMs: 12000, confidence: 'high', lastConfidence: 'high', state: 'learning'
  };
  const next = reviewSrs(base, { isCorrect: true, responseMs: 12000, now: NOW + 3 * DAY });
  assert.equal(next.confidence, null);
  assert.equal(next.lastConfidence, 'high');

  const noCurrent = { ...base, confidence: null, lastConfidence: 'low' };
  const nextWithoutRating = reviewSrs(noCurrent, { isCorrect: true, responseMs: 12000, now: NOW + 3 * DAY });
  assert.equal(nextWithoutRating.lastConfidence, 'low');
});

test('normalizeSrs conserva solo valori di sicurezza validi', () => {
  const valid = normalizeSrs({ confidence: 'high', lastConfidence: 'low' }, { now: NOW });
  assert.equal(valid.confidence, 'high');
  assert.equal(valid.lastConfidence, 'low');
  const invalid = normalizeSrs({ confidence: 'boh', lastConfidence: 42 }, { now: NOW });
  assert.equal(invalid.confidence, null);
  assert.equal(invalid.lastConfidence, null);
  assert.equal(confidenceLabel('medium'), CONFIDENCE.medium.label);
  assert.equal(confidenceLabel('boh'), '');
});
