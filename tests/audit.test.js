import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const files = JSON.parse(readFileSync(new URL('../data/lessons/index.json', import.meta.url))).files;
const lessons = files.map((file) => JSON.parse(readFileSync(new URL(`../data/lessons/${file}`, import.meta.url))));

test('ogni modulo dichiara fonti e stato di verifica', () => {
  assert.equal(lessons.length, 25);
  for (const lesson of lessons) {
    assert.ok(Array.isArray(lesson.references) && lesson.references.length >= 2, `${lesson.id}: references mancanti`);
    for (const ref of lesson.references) {
      assert.ok(ref.label && ref.url, `${lesson.id}: riferimento incompleto`);
      assert.match(ref.url, /^https:\/\//, `${lesson.id}: URL non HTTPS`);
    }
    assert.ok(['reviewed', 'sourced'].includes(lesson.audit?.status), `${lesson.id}: stato audit non valido`);
    assert.ok(lesson.audit.normativeCutoff, `${lesson.id}: data di taglio normativo mancante`);
    if (lesson.audit.status === 'reviewed') {
      assert.ok(lesson.audit.verifiedAt, `${lesson.id}: modulo verificato senza data`);
      assert.ok(lesson.audit.notes, `${lesson.id}: modulo verificato senza note`);
    } else {
      assert.equal(lesson.audit.verifiedAt, null, `${lesson.id}: modulo solo “sourced” con data di verifica`);
    }
  }
});

test('tutti i 25 moduli sono stati riletti', () => {
  const reviewed = lessons.filter((lesson) => lesson.audit.status === 'reviewed');
  assert.equal(reviewed.length, 25, `solo ${reviewed.length} moduli verificati`);
  for (const id of ['L01', 'L13', 'L14', 'L15', 'L17', 'L18', 'L20', 'L22', 'L23', 'L24', 'L25']) {
    assert.equal(lessons.find((lesson) => lesson.id === id)?.audit.status, 'reviewed', `${id} non verificato`);
  }
});

test('le correzioni dell’audit restano nel contenuto', () => {
  const byId = Object.fromEntries(lessons.map((lesson) => [lesson.id, lesson]));
  const text = (lesson) => lesson.sections.map((section) => section.html || '').join(' ');
  assert.doesNotMatch(text(byId.L20), /Anabbaglianti<\/strong>: obbligatori fuori dai centri abitati sia di giorno sia di notte/);
  assert.match(text(byId.L20), /se il veicolo non ha luci diurne/);
  assert.match(text(byId.L23), /4,25 t/);
  assert.match(text(byId.L18), /non è ancora in vigore/);
});
