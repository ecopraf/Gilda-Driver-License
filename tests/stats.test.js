import test from 'node:test';
import assert from 'node:assert/strict';
import {
  recordAnswer, recordConfidence, recordSession, masteryOf, accuracyOf, overallAccuracy, lessonsDone, completion,
  readiness, levelInfo, weakTopics, recommendedLesson, dailyProgress, examStats, bestExam,
  totalAnswered, touchDay, MASTERY, scenarioSummary, sessionTrend, sessionTypeLabel, SESSION_TYPES
} from '../assets/js/core/stats.js';
import { defaultState } from '../assets/js/core/storage.js';
import { dayKey } from '../assets/js/core/date.js';

const day = 86400000;

const lessons = Array.from({ length: 10 }, (_, i) => ({
  id: `L${i + 1}`, topic: `topic-${i}`, topicLabel: `Argomento ${i}`, order: i + 1
}));

function question(id, topic, answer = true) {
  return { id, topic, answer, difficulty: 'easy' };
}

test('recordAnswer aggiorna domanda, argomento, attività e streak', () => {
  const state = defaultState();
  const q = question('Q1', 'alfa');
  recordAnswer(state, q, true, new Date(2026, 0, 10, 12).getTime());
  recordAnswer(state, q, false, new Date(2026, 0, 10, 12).getTime());
  assert.equal(state.questionStats.Q1.seen, 2);
  assert.equal(state.questionStats.Q1.correct, 1);
  assert.equal(state.questionStats.Q1.wrong, 1);
  assert.equal(state.questionStats.Q1.lastCorrect, false);
  assert.ok(state.questionStats.Q1.srs);
  assert.equal(state.questionStats.Q1.srs.state, 'relearning');
  assert.equal(state.topicStats.alfa.seen, 2);
  assert.equal(state.topicStats.alfa.correct, 1);
  assert.equal(state.activity['2026-01-10'].questions, 2);
  assert.equal(state.streak.current, 1);
  assert.equal(state.streak.lastDay, '2026-01-10');
  assert.equal(totalAnswered(state), 2);
  assert.equal(overallAccuracy(state), 0.5);
});

test('recordConfidence calibra solo il piano e non riconta la risposta', () => {
  const state = defaultState();
  const q = question('Q1', 'alfa');
  const start = new Date(2026, 0, 10, 12).getTime();
  recordAnswer(state, q, true, start, { responseMs: 12000 });
  recordAnswer(state, q, true, start + 86400000, { responseMs: 12000 });
  const seen = state.questionStats.Q1.seen;
  const correct = state.questionStats.Q1.correct;
  const repetitions = state.questionStats.Q1.srs.repetitions;
  assert.equal(recordConfidence(state, q, 'high', start + 86400000), state);
  assert.equal(state.questionStats.Q1.seen, seen);
  assert.equal(state.questionStats.Q1.correct, correct);
  assert.equal(state.questionStats.Q1.srs.repetitions, repetitions);
  assert.equal(state.questionStats.Q1.srs.confidence, 'high');
  assert.equal(state.questionStats.Q1.srs.intervalDays, 4);
});

test('recordAnswer conserva tempi di risposta e risposte corrette lente', () => {
  const state = defaultState();
  const q = question('Q1', 'alfa');
  const start = new Date(2026, 0, 10, 12).getTime();
  recordAnswer(state, q, true, start, { responseMs: 30000 });
  recordAnswer(state, q, true, start + 1000, { responseMs: 5000 });
  recordAnswer(state, q, false, start + 2000, { responseMs: 30000 });
  const entry = state.questionStats.Q1;
  assert.equal(entry.responseCount, 3);
  assert.equal(entry.responseMsTotal, 65000);
  assert.equal(entry.slowCount, 1);
});

test('recordConfidence aggiorna conteggi e storico senza doppioni', () => {
  const state = defaultState();
  const q = question('Q1', 'alfa');
  const start = new Date(2026, 0, 10, 12).getTime();
  recordAnswer(state, q, true, start, { responseMs: 5000 });
  recordConfidence(state, q, 'low', start + 1000);
  recordConfidence(state, q, 'high', start + 2000);
  assert.deepEqual(state.questionStats.Q1.confidenceCounts, { low: 1, medium: 0, high: 0 });
  assert.equal(state.questionStats.Q1.confidenceLog.length, 1);
  assert.equal(state.questionStats.Q1.confidenceLog[0].value, 'low');

  recordAnswer(state, q, false, start + day, { responseMs: 5000 });
  recordConfidence(state, q, 'medium', start + day + 1000);
  assert.deepEqual(state.questionStats.Q1.confidenceCounts, { low: 1, medium: 1, high: 0 });
  assert.equal(state.questionStats.Q1.confidenceLog.length, 2);
  assert.equal(state.questionStats.Q1.confidenceLog[1].value, 'medium');
});

test('lo streak aumenta nei giorni consecutivi e riparte dopo un giorno saltato', () => {
  const state = defaultState();
  touchDay(state, new Date(2026, 0, 10, 9).getTime());
  touchDay(state, new Date(2026, 0, 11, 9).getTime());
  touchDay(state, new Date(2026, 0, 12, 9).getTime());
  assert.equal(state.streak.current, 3);
  assert.equal(state.streak.best, 3);
  touchDay(state, new Date(2026, 0, 15, 9).getTime());
  assert.equal(state.streak.current, 1);
  assert.equal(state.streak.best, 3);
});

test('masteryOf distingue i livelli', () => {
  assert.equal(masteryOf({ seen: 0 }).id, 'new');
  assert.equal(masteryOf({ seen: 2, correct: 2 }).id, 'learning');
  assert.equal(masteryOf({ seen: 10, correct: 5 }).id, 'review');
  assert.equal(masteryOf({ seen: 10, correct: 7 }).id, 'good');
  assert.equal(masteryOf({ seen: 10, correct: 9 }).id, 'excellent');
  assert.equal(accuracyOf({ seen: 4, correct: 3 }), 0.75);
  assert.equal(accuracyOf({ seen: 0, correct: 0 }), null);
});

test('completion e lessonsDone contano i moduli completati', () => {
  const state = defaultState();
  state.lessons.L1 = { status: 'done' };
  state.lessons.L2 = { status: 'started' };
  assert.equal(lessonsDone(state, lessons), 1);
  assert.equal(completion(state, lessons), 0.1);
});

test('readiness combina moduli, precisione ed esame', () => {
  const state = defaultState();
  for (const lesson of lessons.slice(0, 5)) state.lessons[lesson.id] = { status: 'done' };
  for (let i = 0; i < 20; i++) state.questionStats[`Q${i}`] = { seen: 1, correct: 1, wrong: 0 };
  for (let i = 20; i < 30; i++) state.questionStats[`Q${i}`] = { seen: 1, correct: 0, wrong: 1 };
  const ready = readiness(state, lessons);
  assert.equal(ready.lessonPart, 50);
  assert.equal(ready.accuracyPart, 67);
  assert.equal(ready.examPart, 0);
  assert.equal(ready.score, 47);
  assert.equal(ready.distinctQuestions, 30);
  assert.equal(ready.reliability, 0);

  state.sessions.push({ type: 'exam', total: 30, correct: 30, wrong: 0, passed: true, at: new Date().toISOString() });
  const withExam = readiness(state, lessons);
  assert.equal(withExam.examPart, 33);
  assert.equal(withExam.examSample, 1);
  assert.equal(withExam.examProvisional, true);
  assert.ok(withExam.score > ready.score);
});

test('readiness misura affidabilità, copertura e simulazioni recenti', () => {
  const state = defaultState();
  const now = Date.now();
  for (const lesson of lessons.slice(0, 5)) state.lessons[lesson.id] = { status: 'done' };
  for (let i = 0; i < 30; i++) {
    state.questionStats[`Q${i}`] = { seen: 1, correct: 1, wrong: 0, lastSeen: new Date(now - 1000).toISOString() };
  }
  for (let i = 0; i < 5; i++) {
    state.topicStats[`topic-${i}`] = { seen: 6, correct: 5, wrong: 1 };
  }
  state.sessions.push(
    { type: 'exam', total: 30, correct: 27, wrong: 3, passed: true, at: new Date(now - 2000).toISOString() },
    { type: 'exam', total: 30, correct: 24, wrong: 6, passed: false, at: new Date(now - 1000).toISOString() }
  );
  const ready = readiness(state, lessons, {
    questionTotal: 100,
    topics: Array.from({ length: 10 }, (_, i) => ({ id: `topic-${i}` })),
    now
  });
  assert.equal(ready.distinctQuestions, 30);
  assert.equal(ready.coverage, 30);
  assert.equal(ready.topicCoverage, 50);
  assert.equal(ready.recentExamPart, 83);
  assert.equal(ready.recentPassRate, 50);
  assert.equal(ready.examSample, 2);
  assert.equal(ready.examProvisional, true);
  assert.equal(ready.examPart, 56);
  assert.equal(ready.recencyPart, 100);
  assert.equal(ready.recentExams, 2);
  assert.ok(ready.reliability > 0 && ready.reliability < 100);
});

test('levelInfo cresce con corso e precisione', () => {
  const state = defaultState();
  assert.equal(levelInfo(state, lessons).level, 1);
  for (let i = 0; i < 30; i++) state.questionStats[`Q${i}`] = { seen: 1, correct: 1, wrong: 0 };
  assert.equal(levelInfo(state, lessons).level, 2);
  for (const lesson of lessons.slice(0, 7)) state.lessons[lesson.id] = { status: 'done' };
  assert.equal(levelInfo(state, lessons).level, 3);
  for (const lesson of lessons) state.lessons[lesson.id] = { status: 'done' };
  state.sessions.push(
    { type: 'exam', total: 30, correct: 28, wrong: 2, passed: true, at: new Date().toISOString() },
    { type: 'exam', total: 30, correct: 28, wrong: 2, passed: true, at: new Date().toISOString() },
    { type: 'exam', total: 30, correct: 28, wrong: 2, passed: true, at: new Date().toISOString() }
  );
  assert.equal(levelInfo(state, lessons).level, 4);
});

test('un solo esame perfetto non basta per il livello massimo', () => {
  const state = defaultState();
  for (const lesson of lessons) state.lessons[lesson.id] = { status: 'done' };
  for (let i = 0; i < 30; i++) state.questionStats[`Q${i}`] = { seen: 1, correct: 1, wrong: 0 };
  state.sessions.push({ type: 'exam', total: 30, correct: 30, wrong: 0, passed: true, at: new Date().toISOString() });
  const one = readiness(state, lessons);
  assert.equal(one.score, 87);
  assert.equal(one.examPart, 33);
  assert.equal(one.examProvisional, true);
  assert.equal(levelInfo(state, lessons).level, 3);
  state.sessions.push(
    { type: 'exam', total: 30, correct: 30, wrong: 0, passed: true, at: new Date().toISOString() },
    { type: 'exam', total: 30, correct: 30, wrong: 0, passed: true, at: new Date().toISOString() }
  );
  const three = readiness(state, lessons);
  assert.equal(three.score, 100);
  assert.equal(three.examPart, 100);
  assert.equal(three.examProvisional, false);
  assert.equal(levelInfo(state, lessons).level, 4);
});

test('readiness pesa di più le simulazioni recenti', () => {
  const state = defaultState();
  const perfect = { type: 'exam', total: 30, correct: 30, wrong: 0, passed: true, at: new Date().toISOString() };
  const weak = { type: 'exam', total: 30, correct: 18, wrong: 12, passed: false, at: new Date().toISOString() };
  state.sessions.push(perfect, weak);
  const improvingDown = readiness(state, lessons);
  state.sessions = [weak, perfect];
  const improvingUp = readiness(state, lessons);
  assert.ok(improvingUp.recentExamPart > improvingDown.recentExamPart);
  assert.ok(improvingUp.examPart > improvingDown.examPart);
});

test('weakTopics ordina per precisione più bassa', () => {
  const state = defaultState();
  state.topicStats = {
    'topic-0': { seen: 10, correct: 9, wrong: 1 },
    'topic-1': { seen: 10, correct: 4, wrong: 6 },
    'topic-2': { seen: 10, correct: 6, wrong: 4 },
    'topic-3': { seen: 1, correct: 0, wrong: 1 }
  };
  const topics = lessons.map((lesson) => ({ id: lesson.topic, label: lesson.topicLabel }));
  const weak = weakTopics(state, topics, 3);
  assert.deepEqual(weak.map((topic) => topic.id), ['topic-1', 'topic-2', 'topic-0']);
});

test('recommendedLesson riprende una lezione iniziata', () => {
  const state = defaultState();
  state.lessons.L3 = { status: 'started' };
  const rec = recommendedLesson(state, lessons);
  assert.equal(rec.lesson.id, 'L3');
});

test('dailyProgress calcola il rapporto giornaliero', () => {
  const state = defaultState();
  state.activity[dayKey()] = { questions: 4, lessons: 1, minutes: 10 };
  const daily = dailyProgress(state, 10);
  assert.equal(daily.done, 4);
  assert.equal(daily.goal, 10);
  assert.equal(daily.ratio, 0.4);
});

test('bestExam e examStats riassumono lo storico', () => {
  const state = defaultState();
  state.sessions.push(
    { type: 'exam', total: 30, correct: 24, wrong: 6, passed: false, at: new Date().toISOString() },
    { type: 'exam', total: 30, correct: 29, wrong: 1, passed: true, at: new Date().toISOString() },
    { type: 'quiz', total: 5, correct: 5, wrong: 0, at: new Date().toISOString() }
  );
  const best = bestExam(state);
  assert.equal(best.correct, 29);
  assert.deepEqual(examStats(state), { total: 2, passed: 1, failed: 1 });
});

test('recordSession mantiene lo storico entro il limite', () => {
  const state = defaultState();
  for (let i = 0; i < 260; i++) recordSession(state, { id: `s${i}`, type: 'quiz', total: 5, correct: 5 });
  assert.equal(state.sessions.length, 250);
  assert.equal(state.sessions[0].id, 's10');
});

test('le etichette dei livelli di padronanza sono definite', () => {
  assert.equal(MASTERY.new.label, 'Da iniziare');
  assert.equal(MASTERY.excellent.label, 'Ottima preparazione');
});

test('scenarioSummary separa le metriche degli scenari dalle domande', () => {
  const state = defaultState();
  assert.deepEqual(scenarioSummary(state, 34), {
    seen: 0, correct: 0, wrong: 0, accuracy: null, completed: 0, total: 34, remaining: 34
  });
  state.scenarioStats = {
    S01: { seen: 2, correct: 1, wrong: 1 },
    S02: { seen: 1, correct: 1, wrong: 0 },
    S03: { seen: 0, correct: 0, wrong: 0 }
  };
  assert.deepEqual(scenarioSummary(state, 34), {
    seen: 3, correct: 2, wrong: 1, accuracy: 2 / 3, completed: 2, total: 34, remaining: 32
  });
  state.scenarioStats.S04 = { seen: 1, correct: 0, wrong: 1 };
  assert.equal(scenarioSummary(state, 34).accuracy, 0.5);
  assert.equal(scenarioSummary(state, 34).completed, 3);
  assert.equal(scenarioSummary(state, 0).remaining, 0);
});

test('sessionTypeLabel riconosce le quattro tipologie e i dati incompleti', () => {
  assert.equal(sessionTypeLabel('quiz'), 'Quiz');
  assert.equal(sessionTypeLabel('exam'), 'Esame ministeriale');
  assert.equal(sessionTypeLabel('custom-exam'), 'Esame personalizzato');
  assert.equal(sessionTypeLabel('scenario'), 'Scenari');
  assert.equal(sessionTypeLabel('altro'), 'Sessione');
  assert.deepEqual(Object.values(SESSION_TYPES).map((type) => type.id), ['quiz', 'exam', 'custom', 'scenario']);
});

test('sessionTrend mantiene tipo e ordine cronologico', () => {
  const state = defaultState();
  state.sessions = [
    { id: 'Q1', type: 'quiz', at: '2026-01-01T10:00:00.000Z', correct: 4, total: 5 },
    { id: 'E1', type: 'exam', at: '2026-01-02T10:00:00.000Z', correct: 27, total: 30 },
    { id: 'C1', type: 'custom-exam', at: '2026-01-03T10:00:00.000Z', correct: 9, total: 10 },
    { id: 'S1', type: 'scenario', at: '2026-01-04T10:00:00.000Z', correct: 3, total: 5 }
  ];
  const trend = sessionTrend(state, 12);
  assert.deepEqual(trend.map((row) => row.type), ['quiz', 'exam', 'custom-exam', 'scenario']);
  assert.equal(trend[1].ratio, 0.9);
  assert.equal(sessionTrend(state, 2).length, 2);
  assert.deepEqual(sessionTrend(defaultState()), []);
});

test('le metriche quiz e scenari restano indipendenti', () => {
  const state = defaultState();
  state.questionStats = {
    Q1: { seen: 2, correct: 1, wrong: 1 },
    Q2: { seen: 2, correct: 2, wrong: 0 }
  };
  assert.equal(overallAccuracy(state), 0.75);
  assert.equal(scenarioSummary(state, 34).accuracy, null);
  state.scenarioStats = {
    S01: { seen: 2, correct: 0, wrong: 2 },
    S02: { seen: 1, correct: 1, wrong: 0 }
  };
  assert.equal(overallAccuracy(state), 0.75);
  assert.equal(scenarioSummary(state, 34).accuracy, 1 / 3);
  state.scenarioStats.S99 = { seen: 'x', correct: 'y', wrong: null };
  assert.equal(scenarioSummary(state, 34).seen, 3);
  assert.equal(scenarioSummary(state, 34).correct, 1);
  assert.equal(scenarioSummary(state, 34).remaining, 32);
  delete state.scenarioStats;
  assert.deepEqual(scenarioSummary(state, 34), {
    seen: 0, correct: 0, wrong: 0, accuracy: null, completed: 0, total: 34, remaining: 34
  });
});
