import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQuiz, availableFor, summarizeQuiz, uniqueById } from '../assets/js/core/quiz.js';
import { defaultState } from '../assets/js/core/storage.js';
import { seededRng } from '../assets/js/core/rng.js';

function makeBank(count = 30, topics = ['alfa', 'beta', 'gamma']) {
  return Array.from({ length: count }, (_, i) => ({
    id: `Q${String(i + 1).padStart(3, '0')}`,
    topic: topics[i % topics.length],
    answer: i % 2 === 0,
    difficulty: ['easy', 'medium', 'hard'][i % 3],
    explanation: `Spiegazione ${i}`,
    question: `Domanda ${i}`
  }));
}

test('quiz rapido: 5 domande uniche', () => {
  const bank = makeBank();
  const result = buildQuiz(bank, { mode: 'rapido', state: defaultState(), rng: seededRng(1) });
  assert.equal(result.questions.length, 5);
  assert.equal(new Set(result.questions.map((q) => q.id)).size, 5);
});

test('quiz standard e lungo rispettano il numero richiesto', () => {
  const bank = makeBank(40);
  const state = defaultState();
  assert.equal(buildQuiz(bank, { mode: 'standard', state, rng: seededRng(2) }).questions.length, 10);
  assert.equal(buildQuiz(bank, { mode: 'lungo', state, rng: seededRng(3) }).questions.length, 20);
});

test('quiz per argomento filtra correttamente', () => {
  const bank = makeBank(30);
  const result = buildQuiz(bank, { mode: 'argomento', topic: 'beta', state: defaultState(), rng: seededRng(4) });
  assert.equal(result.questions.length, 10);
  assert.ok(result.questions.every((q) => q.topic === 'beta'));
});

test('ripasso errori seleziona solo le domande sbagliate', () => {
  const bank = makeBank(10);
  const state = defaultState();
  state.questionStats.Q001 = { seen: 2, correct: 1, wrong: 1, lastCorrect: false, flagged: false };
  state.questionStats.Q002 = { seen: 1, correct: 1, wrong: 0, lastCorrect: true, flagged: false };
  state.questionStats.Q003 = { seen: 1, correct: 0, wrong: 1, lastCorrect: false, flagged: false };
  const result = buildQuiz(bank, { mode: 'errori', state, rng: seededRng(5) });
  assert.deepEqual(result.questions.map((q) => q.id).sort(), ['Q001', 'Q003']);
  assert.equal(availableFor(bank, state, 'errori'), 2);
});

test('domande mai viste e salvate', () => {
  const bank = makeBank(10);
  const state = defaultState();
  state.questionStats.Q001 = { seen: 1, correct: 1, wrong: 0, lastCorrect: true, flagged: true };
  const unseen = buildQuiz(bank, { mode: 'nuove', state, rng: seededRng(6) });
  assert.equal(unseen.questions.length, 9);
  assert.ok(!unseen.questions.some((q) => q.id === 'Q001'));
  const flagged = buildQuiz(bank, { mode: 'segnalibri', state, rng: seededRng(7) });
  assert.deepEqual(flagged.questions.map((q) => q.id), ['Q001']);
});

test('allenamento adattivo restituisce domande uniche', () => {
  const bank = makeBank(50);
  const state = defaultState();
  state.topicStats.alfa = { seen: 10, correct: 3, wrong: 7, lastSeen: new Date().toISOString() };
  state.questionStats.Q001 = { seen: 3, correct: 0, wrong: 3, lastCorrect: false, flagged: false };
  const result = buildQuiz(bank, { mode: 'adattivo', state, rng: seededRng(8) });
  assert.equal(result.questions.length, 10);
  assert.equal(new Set(result.questions.map((q) => q.id)).size, 10);
});

test('il ripasso programmato seleziona solo le domande scadute', () => {
  const bank = makeBank(10);
  const state = defaultState();
  const now = Date.now();
  state.questionStats.Q001 = { seen: 1, correct: 1, wrong: 0, srs: { dueAt: new Date(now - 2000).toISOString() } };
  state.questionStats.Q002 = { seen: 1, correct: 1, wrong: 0, srs: { dueAt: new Date(now + 60000).toISOString() } };
  state.questionStats.Q003 = { seen: 1, correct: 0, wrong: 1, srs: { dueAt: new Date(now - 1000).toISOString() } };
  const result = buildQuiz(bank, { mode: 'programmato', state, rng: seededRng(11) });
  assert.deepEqual(result.questions.map((q) => q.id), ['Q001', 'Q003']);
  assert.equal(availableFor(bank, state, 'programmato'), 2);
});

test('il ripasso programmato vuoto non inventa domande', () => {
  const bank = makeBank(10);
  const state = defaultState();
  state.questionStats.Q001 = { seen: 1, correct: 1, wrong: 0, srs: { dueAt: new Date(Date.now() + 60000).toISOString() } };
  const result = buildQuiz(bank, { mode: 'programmato', state, rng: seededRng(12) });
  assert.deepEqual(result.questions, []);
  assert.equal(result.fallback, true);
});

test('le domande fragili selezionano errori e insicurezze, non le consolidate', () => {
  const bank = makeBank(10);
  const state = defaultState();
  const now = Date.now();
  state.questionStats.Q001 = {
    seen: 3, correct: 1, wrong: 2, lastCorrect: false,
    srs: { dueAt: new Date(now - 1000).toISOString(), lapses: 2, intervalDays: 0 }
  };
  state.questionStats.Q002 = {
    seen: 3, correct: 3, wrong: 0, lastCorrect: true,
    confidenceCounts: { low: 1, medium: 0, high: 0 },
    srs: { dueAt: new Date(now + 86400000).toISOString(), lapses: 0, intervalDays: 1, confidence: 'low' }
  };
  state.questionStats.Q003 = {
    seen: 5, correct: 5, wrong: 0, lastCorrect: true,
    confidenceCounts: { low: 0, medium: 0, high: 1 },
    srs: { dueAt: new Date(now + 30 * 86400000).toISOString(), lapses: 0, intervalDays: 30, confidence: 'high' }
  };
  const result = buildQuiz(bank, { mode: 'fragili', state, rng: seededRng(13) });
  assert.deepEqual(result.questions.map((q) => q.id).sort(), ['Q001', 'Q002']);
  assert.equal(new Set(result.questions.map((q) => q.id)).size, result.questions.length);
  assert.equal(availableFor(bank, state, 'fragili'), 2);
});

test('il ripasso intelligente mette prima scadenze, errori e insicurezze', () => {
  const bank = makeBank(20);
  const state = defaultState();
  const now = Date.now();
  state.questionStats.Q001 = {
    seen: 1, correct: 1, wrong: 0, lastCorrect: true,
    srs: { dueAt: new Date(now - 5000).toISOString(), lapses: 0, intervalDays: 1 }
  };
  state.questionStats.Q002 = {
    seen: 2, correct: 1, wrong: 1, lastCorrect: false,
    srs: { dueAt: new Date(now + 60000).toISOString(), lapses: 1, intervalDays: 0 }
  };
  state.questionStats.Q003 = {
    seen: 3, correct: 3, wrong: 0, lastCorrect: true,
    confidenceCounts: { low: 1, medium: 0, high: 0 },
    srs: { dueAt: new Date(now + 60000).toISOString(), lapses: 0, intervalDays: 2, confidence: 'low' }
  };
  const result = buildQuiz(bank, { mode: 'intelligente', state, count: 5, rng: seededRng(14) });
  assert.equal(result.questions.length, 5);
  assert.equal(new Set(result.questions.map((q) => q.id)).size, 5);
  assert.deepEqual(result.questions.slice(0, 3).map((q) => q.id), ['Q001', 'Q002', 'Q003']);
  assert.equal(availableFor(bank, state, 'intelligente'), 3);
});

test('il ripasso intelligente vuoto non inventa domande', () => {
  const bank = makeBank(10);
  const result = buildQuiz(bank, { mode: 'intelligente', state: defaultState(), rng: seededRng(15) });
  assert.deepEqual(result.questions, []);
  assert.equal(result.fallback, true);
  assert.equal(availableFor(bank, defaultState(), 'intelligente'), 0);
});

test('quando le domande non bastano restituisce quelle disponibili', () => {
  const bank = makeBank(3, ['solo']);
  const result = buildQuiz(bank, { mode: 'argomento', topic: 'solo', state: defaultState(), rng: seededRng(9) });
  assert.equal(result.questions.length, 3);
  assert.equal(result.fallback, true);
});

test('la banca vuota non genera errori', () => {
  const result = buildQuiz([], { mode: 'misto', state: defaultState() });
  assert.deepEqual(result.questions, []);
  assert.equal(result.available, 0);
});

test('summarizeQuiz calcola corrette, errori e non risposte', () => {
  const questions = makeBank(4);
  const answers = { Q001: questions[0].answer, Q002: !questions[1].answer };
  const summary = summarizeQuiz(questions, answers);
  assert.equal(summary.total, 4);
  assert.equal(summary.correct, 1);
  assert.equal(summary.wrong, 3);
  assert.equal(summary.unanswered, 2);
  assert.equal(summary.mistakes.length, 3);
});

test('uniqueById elimina i duplicati preservando l’ordine', () => {
  const list = [{ id: 'a' }, { id: 'b' }, { id: 'a' }, { id: 'c' }];
  assert.deepEqual(uniqueById(list).map((item) => item.id), ['a', 'b', 'c']);
});

test('quiz misto bilancia vero e falso quando possibile', () => {
  const bank = [];
  for (let i = 0; i < 80; i++) bank.push({ id: `T${i}`, topic: 'tema', answer: true, question: `Vera ${i}`, explanation: 'Spiegazione' });
  for (let i = 0; i < 20; i++) bank.push({ id: `F${i}`, topic: 'tema', answer: false, question: `Falsa ${i}`, explanation: 'Spiegazione' });
  const result = buildQuiz(bank, { mode: 'standard', state: defaultState(), rng: seededRng(12) });
  assert.equal(result.questions.length, 10);
  assert.equal(result.questions.filter((q) => q.answer).length, 5);
  assert.equal(result.questions.filter((q) => !q.answer).length, 5);
});
