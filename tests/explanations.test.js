import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const official = readJSON('data/quizzes/official.json');
const explanations = readJSON('data/quizzes/explanations.json');
const meta = readJSON('data/quizzes/explanations-meta.json');

const officialById = new Map(official.questions.map((question) => [question.id, question]));
const entries = Object.entries(explanations.explanations);

test('lo strato editoriale copre tutte le 7.011 domande ufficiali', () => {
  assert.equal(explanations.version, '2.0.0');
  assert.equal(explanations.updatedAt, '2026-12-19');
  assert.equal(explanations.source, 'editorial');
  assert.equal(explanations.coverage.official, official.questions.length);
  assert.equal(explanations.coverage.explained, official.questions.length);
  assert.equal(entries.length, official.questions.length);
  assert.deepEqual(explanations.scope, Array.from({ length: 25 }, (_, index) => `L${String(index + 1).padStart(2, '0')}`));
});

test('il file meta per il caricamento differito è coerente e leggero', () => {
  assert.equal(meta.version, explanations.version);
  assert.equal(meta.updatedAt, explanations.updatedAt);
  assert.deepEqual(meta.scope, explanations.scope);
  assert.deepEqual(meta.coverage, explanations.coverage);
  assert.ok(!Object.hasOwn(meta, 'explanations'), 'il meta non deve duplicare la banca');
  const bytes = fs.statSync(path.join(root, 'data/quizzes/explanations-meta.json')).size;
  assert.ok(bytes < 50_000, `meta troppo grande: ${bytes} byte`);
});

test('non esistono spiegazioni orfane e nessuna domanda resta scoperta', () => {
  const officialIds = new Set(official.questions.map((question) => question.id));
  const explanationIds = new Set(Object.keys(explanations.explanations));
  const missing = [...officialIds].filter((id) => !explanationIds.has(id));
  const orphan = [...explanationIds].filter((id) => !officialIds.has(id));
  assert.deepEqual(missing, [], `domande senza spiegazione: ${missing.slice(0, 5).join(', ')}`);
  assert.deepEqual(orphan, [], `spiegazioni orfane: ${orphan.slice(0, 5).join(', ')}`);
});

test('ogni voce ha testo, stato, metodo e riferimenti coerenti', () => {
  for (const [id, entry] of entries) {
    assert.ok(officialById.has(id), `${id}: domanda ufficiale inesistente`);
    assert.ok(entry.text.length >= 60, `${id}: spiegazione troppo breve`);
    assert.doesNotMatch(entry.text, /lorem ipsum|\bTODO\b|\bplaceholder\b/i, `${id}: segnaposto`);
    assert.ok(Array.isArray(entry.normRefs) && entry.normRefs.length >= 1, `${id}: riferimenti mancanti`);
    assert.ok(entry.normRefs.every((ref) => /artt?\.\s*\d+/i.test(ref)), `${id}: riferimento non valido`);
    assert.equal(entry.source, 'editorial', `${id}: fonte`);
    assert.ok(['verified', 'synthetic'].includes(entry.status), `${id}: stato`);
    if (entry.status === 'verified') {
      assert.match(entry.reviewedAt, /^\d{4}-\d{2}-\d{2}$/, `${id}: data revisione`);
    } else {
      assert.ok(['retrieval', 'module-link'].includes(entry.method), `${id}: metodo sintetico`);
      if (entry.method === 'retrieval') {
        assert.equal(typeof entry.matchScore, 'number', `${id}: punteggio di corrispondenza`);
        assert.ok(entry.matchScore >= 0.2, `${id}: corrispondenza troppo bassa`);
        assert.match(entry.text, /listato/i, `${id}: confronto con il listato`);
      } else {
        assert.match(entry.text, /modulo/i, `${id}: rimando al modulo`);
      }
    }
  }
});

test('le 2240 spiegazioni verificate sono preservate e non alterano la risposta', () => {
  const verified = entries.filter(([, entry]) => entry.status === 'verified');
  assert.equal(verified.length, 2240);
  for (const [id, entry] of verified) {
    assert.ok(!Object.hasOwn(entry, 'answer'), `${id}: la spiegazione non deve ridefinire la risposta`);
    assert.ok(officialById.has(id), `${id}: domanda inesistente`);
  }
  assert.equal(explanations.coverage.verified, 2240);
  assert.equal(explanations.coverage.synthetic, entries.length - 2240);
  assert.equal(explanations.coverage.moduleLink, 0);
  assert.equal(entries.filter(([, entry]) => entry.method === 'module-link').length, 0);
  const verifiedLessons = new Set(verified.map(([id]) => officialById.get(id).lessonId));
  assert.equal(verifiedLessons.size, 25, 'tutti i 25 moduli devono avere almeno una spiegazione verificata');
  assert.equal(
    explanations.coverage.retrieved + explanations.coverage.moduleLink,
    explanations.coverage.synthetic,
  );
});

test('i riferimenti normativi di L14 e L17 restano pertinenti', () => {
  const l14 = entries.filter(([id]) => officialById.get(id).lessonId === 'L14');
  assert.equal(l14.length, 133);
  for (const [id, entry] of l14) {
    assert.ok(entry.normRefs.some((ref) => /art\. (149|140|173)/.test(ref)), `${id}: manca un riferimento pertinente`);
  }

  const l17 = entries.filter(([id]) => officialById.get(id).lessonId === 'L17');
  assert.equal(l17.length, 69);
  for (const [id, entry] of l17) {
    assert.ok(entry.normRefs.some((ref) => /art\. 145|art\. 176|art\. 39/.test(ref)), `${id}: riferimento di precedenza o segnaletica mancante`);
  }
});
