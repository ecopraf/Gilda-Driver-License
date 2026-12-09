import test from 'node:test';
import assert from 'node:assert/strict';
import { recurringMistakes } from '../assets/js/core/mistakes.js';

const questions = new Map([
  ['Q1', { id: 'Q1', topic: 'precedenza', question: 'Domanda precedenza' }],
  ['Q2', { id: 'Q2', topic: 'precedenza', question: 'Altra precedenza' }],
  ['Q3', { id: 'Q3', topic: 'velocita', question: 'Domanda velocità' }]
]);
const topics = [
  { id: 'precedenza', label: 'Norme sulla precedenza', short: 'Precedenza' },
  { id: 'velocita', label: 'Limiti di velocità', short: 'Velocità' }
];

test('errori ricorrenti: ordina per numero di errori e aggrega gli argomenti', () => {
  const state = {
    questionStats: {
      Q1: { seen: 4, correct: 1, wrong: 3, lastSeen: '2026-12-09T10:00:00.000Z' },
      Q2: { seen: 3, correct: 1, wrong: 2, lastSeen: '2026-12-08T10:00:00.000Z' },
      Q3: { seen: 5, correct: 4, wrong: 1, lastSeen: '2026-12-09T09:00:00.000Z' }
    }
  };
  const insight = recurringMistakes(state, questions, topics, { limit: 5 });
  assert.equal(insight.hasData, true);
  assert.equal(insight.totalWrong, 6);
  assert.equal(insight.repeatedCount, 2);
  assert.deepEqual(insight.questions.map((row) => row.question.id), ['Q1', 'Q2', 'Q3']);
  assert.equal(insight.topics[0].id, 'precedenza');
  assert.equal(insight.topics[0].wrong, 5);
  assert.equal(insight.topics[0].seen, 7);
  assert.equal(insight.topics[0].label, 'Precedenza');
  assert.equal(insight.topTopic.id, 'precedenza');
});

test('errori ricorrenti: nessun dato non inventa righe', () => {
  const insight = recurringMistakes({ questionStats: {} }, questions, topics);
  assert.equal(insight.hasData, false);
  assert.equal(insight.totalWrong, 0);
  assert.equal(insight.repeatedCount, 0);
  assert.equal(insight.topTopic, null);
  assert.deepEqual(insight.questions, []);
});

test('errori ricorrenti: ignora domande non più presenti nella banca', () => {
  const state = { questionStats: { Q404: { seen: 2, correct: 0, wrong: 2 } } };
  const insight = recurringMistakes(state, questions, topics);
  assert.equal(insight.hasData, false);
});
