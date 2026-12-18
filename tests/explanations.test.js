import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const official = readJSON('data/quizzes/official.json');
const explanations = readJSON('data/quizzes/explanations.json');

const officialById = new Map(official.questions.map((question) => [question.id, question]));

test('il pilota copre tutte le domande ufficiali di L14 e L17', () => {
  assert.equal(explanations.version, '1.0.0');
  assert.equal(explanations.updatedAt, '2026-12-18');
  const expected = official.questions
    .filter((question) => ['L14', 'L17'].includes(question.lessonId))
    .map((question) => question.id)
    .sort();
  assert.equal(expected.length, 202);
  assert.deepEqual(Object.keys(explanations.explanations).sort(), expected);
  assert.deepEqual(explanations.scope, ['L14', 'L17']);
  assert.equal(explanations.source, 'editorial');
});

test('ogni spiegazione è editoriale, verificata e con riferimenti', () => {
  for (const [id, entry] of Object.entries(explanations.explanations)) {
    assert.ok(officialById.has(id), `${id}: domanda ufficiale inesistente`);
    assert.ok(entry.text.length >= 40, `${id}: spiegazione troppo breve`);
    assert.doesNotMatch(entry.text, /lorem ipsum|\bTODO\b|\bplaceholder\b|domanda del listato ministeriale/i, `${id}: segnaposto`);
    assert.ok(Array.isArray(entry.normRefs) && entry.normRefs.length >= 1, `${id}: riferimenti mancanti`);
    assert.ok(entry.normRefs.every((ref) => /art\.\s*\d+/i.test(ref)), `${id}: riferimento non valido`);
    assert.equal(entry.source, 'editorial', `${id}: fonte`);
    assert.equal(entry.status, 'verified', `${id}: stato`);
    assert.match(entry.reviewedAt, /^\d{4}-\d{2}-\d{2}$/, `${id}: data revisione`);
  }
});

test('le spiegazioni non alterano la risposta ufficiale', () => {
  for (const id of Object.keys(explanations.explanations)) {
    const question = officialById.get(id);
    assert.equal(typeof question.answer, 'boolean', `${id}: risposta ufficiale mancante`);
    assert.ok(!Object.hasOwn(explanations.explanations[id], 'answer'), `${id}: la spiegazione non deve ridefinire la risposta`);
  }
});

test('i riferimenti normativi principali sono coerenti con i moduli', () => {
  const l14 = Object.entries(explanations.explanations).filter(([id]) => officialById.get(id).lessonId === 'L14');
  assert.equal(l14.length, 133);
  for (const [id, entry] of l14) {
    assert.ok(entry.normRefs.some((ref) => /art\. (149|140|173)/.test(ref)), `${id}: manca un riferimento pertinente`);
  }

  const l17 = Object.entries(explanations.explanations).filter(([id]) => officialById.get(id).lessonId === 'L17');
  assert.equal(l17.length, 69);
  for (const [id, entry] of l17) {
    assert.ok(entry.normRefs.some((ref) => /art\. 145|art\. 176|art\. 39/.test(ref)), `${id}: riferimento di precedenza o segnaletica mancante`);
  }
});
