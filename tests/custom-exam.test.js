import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCustomExam, customExamPool, customExamMaxErrors, CUSTOM_EXAM, evaluateExam } from '../assets/js/core/exam.js';
import { examStats, recordSession } from '../assets/js/core/stats.js';

const bank = [
  ...Array.from({ length: 12 }, (_, index) => ({ id: `P${index}`, topic: 'precedenza', answer: index % 2 === 0, question: `Precedenza ${index}` })),
  ...Array.from({ length: 8 }, (_, index) => ({ id: `V${index}`, topic: 'velocita', answer: index % 2 === 0, question: `Velocità ${index}` })),
  ...Array.from({ length: 5 }, (_, index) => ({ id: `S${index}`, topic: 'sorpasso', answer: index % 2 === 0, question: `Sorpasso ${index}` }))
];

test('la simulazione personalizzata filtra per argomento e non ripete domande', () => {
  const questions = buildCustomExam(bank, { topics: ['precedenza'], count: 10, rng: () => 0.37 });
  assert.equal(questions.length, 10);
  assert.equal(new Set(questions.map((question) => question.id)).size, 10);
  assert.ok(questions.every((question) => question.topic === 'precedenza'));
});

test('la simulazione personalizzata si adatta quando il pool è più piccolo', () => {
  const questions = buildCustomExam(bank, { topics: ['sorpasso'], count: 30 });
  assert.equal(questions.length, 5);
  assert.ok(questions.every((question) => question.topic === 'sorpasso'));
});

test('la simulazione personalizzata usa tutta la banca senza filtro', () => {
  const questions = buildCustomExam(bank, { count: 20 });
  assert.equal(questions.length, 20);
  assert.equal(new Set(questions.map((question) => question.id)).size, 20);
});

test('customExamPool e costanti sono coerenti', () => {
  assert.deepEqual(CUSTOM_EXAM.counts, [10, 20, 30]);
  assert.deepEqual(CUSTOM_EXAM.minutes, [10, 15, 20, 30]);
  assert.equal(customExamPool(bank, { topics: ['velocita'] }).length, 8);
  assert.equal(customExamPool(bank).length, bank.length);
  assert.deepEqual(buildCustomExam(bank, { topics: ['inesistente'], count: 10 }), []);
});

test('la soglia dell’esame personalizzato è proporzionale alle domande', () => {
  assert.equal(customExamMaxErrors(10), 1);
  assert.equal(customExamMaxErrors(20), 2);
  assert.equal(customExamMaxErrors(30), 3);
  assert.equal(customExamMaxErrors(5), 1);
  assert.equal(customExamMaxErrors(15), 2);
  assert.equal(customExamMaxErrors(35), 3);
});

test('10 domande: un errore è sufficiente, due non lo sono', () => {
  const questions = buildCustomExam(bank, { topics: ['precedenza'], count: 10, rng: () => 0.37 });
  const oneWrong = Object.fromEntries(questions.map((question, index) => [question.id, index === 0 ? !question.answer : question.answer]));
  const twoWrong = Object.fromEntries(questions.map((question, index) => [question.id, index < 2 ? !question.answer : question.answer]));
  assert.equal(evaluateExam(questions, oneWrong, { maxErrors: customExamMaxErrors(10) }).passed, true);
  assert.equal(evaluateExam(questions, twoWrong, { maxErrors: customExamMaxErrors(10) }).passed, false);
});

test('le prove personalizzate non alterano le statistiche delle simulazioni ministeriali', () => {
  const state = { sessions: [] };
  recordSession(state, { type: 'exam', total: 30, correct: 28, wrong: 2, passed: true, at: '2026-12-09T10:00:00.000Z' });
  recordSession(state, { type: 'custom-exam', total: 10, correct: 8, wrong: 2, passed: false, at: '2026-12-09T11:00:00.000Z' });
  assert.deepEqual(examStats(state), { total: 1, passed: 1, failed: 0 });
  assert.equal(state.sessions.length, 2);
});
