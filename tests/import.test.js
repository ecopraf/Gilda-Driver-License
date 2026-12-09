import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBank, normalizeQuestion, mergeBanks, slugifyTopic } from '../assets/js/core/import.js';

test('accetta il formato italiano con risposte Vero/Falso', () => {
  const result = validateBank({
    fonte: 'listato-demo',
    versione: '2026.1',
    domande: [
      { codice: 'D1', argomento: 'Precedenza', domanda: 'La precedenza a destra vale negli incroci non regolati?', risposta: 'Vero', spiegazione: 'Sì, salvo segnali.' },
      { codice: 'D2', argomento: 'Velocità', domanda: 'In autostrada il limite è 150 km/h?', risposta: 'Falso', spiegazione: 'Il limite ordinario è 130 km/h.' }
    ]
  });
  assert.equal(result.ok, true);
  assert.equal(result.questions.length, 2);
  assert.equal(result.questions[0].topic, 'precedenza');
  assert.equal(result.questions[0].answer, true);
  assert.equal(result.questions[1].answer, false);
  assert.equal(result.meta.sourceVersion, '2026.1');
});

test('accetta un array diretto e normalizza i campi', () => {
  const result = validateBank([
    { id: 'X1', topic: 'Sosta e fermata', question: 'La sosta è vietata a meno di 5 m da un incrocio?', answer: true, explanation: 'Sì.', difficulty: 'Facile', source: 'official' }
  ]);
  assert.equal(result.ok, true);
  assert.equal(result.questions[0].topic, 'sosta-e-fermata');
  assert.equal(result.questions[0].difficulty, 'easy');
  assert.equal(result.questions[0].source, 'official');
});

test('conserva il collegamento alla lezione nelle domande importate', () => {
  const normalized = normalizeQuestion({ id: 'L1', topic: 'precedenza', question: 'Domanda valida?', answer: true, lessonId: 'L17' });
  assert.equal(normalized.lessonId, 'L17');
});

test('scarta le domande senza testo o senza risposta valida', () => {
  const result = validateBank([
    { question: 'Valida?', answer: true, explanation: 'Sì', topic: 'test' },
    { question: '', answer: true },
    { question: 'Senza risposta', answer: 'forse' },
    null
  ]);
  assert.equal(result.ok, true);
  assert.equal(result.questions.length, 1);
  assert.equal(result.errors.length, 3);
});

test('rifiuta formati non riconosciuti e file vuoti', () => {
  assert.equal(validateBank({ foo: 'bar' }).ok, false);
  assert.equal(validateBank([]).ok, false);
  assert.equal(validateBank('stringa').ok, false);
});

test('deduplica gli id duplicati', () => {
  const result = validateBank([
    { id: 'A', question: 'Prima', answer: true, explanation: 'x', topic: 't' },
    { id: 'A', question: 'Seconda', answer: false, explanation: 'y', topic: 't' }
  ]);
  assert.equal(result.ok, true);
  assert.equal(new Set(result.questions.map((q) => q.id)).size, 2);
});

test('mergeBanks rinomina le collisioni', () => {
  const base = [{ id: 'Q1', question: 'base' }];
  const extra = [{ id: 'Q1', question: 'importata' }, { id: 'Q2', question: 'nuova' }];
  const merged = mergeBanks(base, extra);
  assert.equal(merged.questions.length, 3);
  assert.equal(merged.renamed, 1);
  assert.equal(merged.questions[1].id, 'IMP-Q1');
  assert.equal(merged.questions[2].id, 'Q2');
});

test('normalizeQuestion restituisce null per input non valido', () => {
  assert.equal(normalizeQuestion(null), null);
  assert.equal(normalizeQuestion({ question: 'Senza risposta' }), null);
  assert.equal(normalizeQuestion({ answer: true }), null);
});

test('slugifyTopic produce identificatori stabili', () => {
  assert.equal(slugifyTopic('Segnali di pericolo'), 'segnali-di-pericolo');
  assert.equal(slugifyTopic('  '), 'altro');
});

test('rispetta il limite massimo di domande', () => {
  const list = Array.from({ length: 5 }, (_, i) => ({ question: `Q${i}`, answer: true, topic: 't' }));
  const result = validateBank(list, { max: 3 });
  assert.equal(result.ok, false);
  assert.match(result.error, /troppe domande/);
});
