import test from 'node:test';
import assert from 'node:assert/strict';
import { buildExam, evaluateExam, topicDistribution, Countdown, EXAM } from '../assets/js/core/exam.js';
import { seededRng } from '../assets/js/core/rng.js';

function makeBank(count = 100, topics = 10) {
  return Array.from({ length: count }, (_, i) => ({
    id: `E${String(i + 1).padStart(3, '0')}`,
    topic: `topic-${i % topics}`,
    answer: i % 2 === 0,
    difficulty: 'medium',
    explanation: 'Spiegazione',
    question: `Domanda ${i}`
  }));
}

test('la simulazione estrae 30 domande uniche', () => {
  const exam = buildExam(makeBank(100), { rng: seededRng(42) });
  assert.equal(exam.length, 30);
  assert.equal(new Set(exam.map((q) => q.id)).size, 30);
});

test('la simulazione distribuisce le domande tra gli argomenti', () => {
  const exam = buildExam(makeBank(100, 10), { rng: seededRng(7) });
  const topics = new Set(exam.map((q) => q.topic));
  assert.equal(topics.size, 10);
});

test('con meno di 30 domande restituisce quelle disponibili', () => {
  const exam = buildExam(makeBank(12), { rng: seededRng(3) });
  assert.equal(exam.length, 12);
  assert.equal(new Set(exam.map((q) => q.id)).size, 12);
});

test('banca vuota: nessuna domanda', () => {
  assert.deepEqual(buildExam([]), []);
});

test('valutazione: tutte corrette', () => {
  const questions = makeBank(30);
  const answers = Object.fromEntries(questions.map((q) => [q.id, q.answer]));
  const result = evaluateExam(questions, answers);
  assert.equal(result.correct, 30);
  assert.equal(result.wrong, 0);
  assert.equal(result.unanswered, 0);
  assert.equal(result.passed, true);
  assert.equal(result.percentage, 1);
});

test('valutazione: 3 errori sono ammessi, 4 no', () => {
  const questions = makeBank(30);
  const base = Object.fromEntries(questions.map((q) => [q.id, q.answer]));
  const threeWrong = { ...base };
  for (const question of questions.slice(0, 3)) threeWrong[question.id] = !question.answer;
  const ok = evaluateExam(questions, threeWrong);
  assert.equal(ok.wrong, 3);
  assert.equal(ok.passed, true);

  const fourWrong = { ...threeWrong };
  fourWrong[questions[3].id] = !questions[3].answer;
  const ko = evaluateExam(questions, fourWrong);
  assert.equal(ko.wrong, 4);
  assert.equal(ko.passed, false);
});

test('le risposte non date contano come errori', () => {
  const questions = makeBank(30);
  const answers = Object.fromEntries(questions.slice(0, 26).map((q) => [q.id, q.answer]));
  const result = evaluateExam(questions, answers);
  assert.equal(result.correct, 26);
  assert.equal(result.unanswered, 4);
  assert.equal(result.wrong, 4);
  assert.equal(result.passed, false);
  assert.equal(result.wrongList.length, 4);
  assert.ok(result.wrongList.every((item) => item.unanswered));
});

test('la soglia di superamento è esattamente 3 errori', () => {
  assert.equal(EXAM.maxErrors, 3);
  assert.equal(EXAM.questionCount, 30);
  assert.equal(EXAM.durationMs, 1200000);
});

test('topicDistribution conta le domande per argomento', () => {
  const questions = makeBank(30, 3);
  const dist = topicDistribution(questions);
  assert.equal(Object.values(dist).reduce((a, b) => a + b, 0), 30);
  assert.equal(Object.keys(dist).length, 3);
});

test('Countdown calcola tempo rimasto e scadenza', () => {
  let now = 1_000_000;
  const clock = new Countdown({ durationMs: 1200000, now: () => now });
  assert.equal(clock.remainingMs(), 1200000);
  now += 600000;
  assert.equal(clock.remainingMs(), 600000);
  assert.equal(clock.elapsedMs(), 600000);
  assert.equal(clock.isExpired(), false);
  now += 600000;
  assert.equal(clock.remainingMs(), 0);
  assert.equal(clock.isExpired(), true);
  now += 5000;
  assert.equal(clock.remainingMs(), 0);
});

test('Countdown riprende da un inizio salvato', () => {
  const now = 5_000_000;
  const clock = new Countdown({ durationMs: 1200000, now: () => now, startedAt: now - 300000 });
  assert.equal(clock.remainingMs(), 900000);
});

test('la simulazione bilancia vero e falso quando la banca lo consente', () => {
  const bank = [];
  for (let i = 0; i < 80; i++) bank.push({ id: `T${i}`, topic: `topic-${i % 10}`, answer: true, question: `Vera ${i}`, explanation: 'Spiegazione' });
  for (let i = 0; i < 20; i++) bank.push({ id: `F${i}`, topic: `topic-${i % 10}`, answer: false, question: `Falsa ${i}`, explanation: 'Spiegazione' });
  const exam = buildExam(bank, { rng: seededRng(11) });
  assert.equal(exam.length, 30);
  assert.equal(exam.filter((q) => q.answer).length, 15);
  assert.equal(exam.filter((q) => !q.answer).length, 15);
  assert.equal(new Set(exam.map((q) => q.id)).size, 30);
});
