import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCustomExam, customExamPool, CUSTOM_EXAM } from '../assets/js/core/exam.js';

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
  assert.equal(CUSTOM_EXAM.maxErrors, 3);
  assert.equal(customExamPool(bank, { topics: ['velocita'] }).length, 8);
  assert.equal(customExamPool(bank).length, bank.length);
  assert.deepEqual(buildCustomExam(bank, { topics: ['inesistente'], count: 10 }), []);
});
