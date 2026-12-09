import test from 'node:test';
import assert from 'node:assert/strict';
import { buildVisualQuiz, similarSigns, signTokens } from '../assets/js/core/sign-study.js';

const signs = [
  { id: 'sosta', name: 'Divieto di sosta', category: 'divieto', shape: 'cerchio', lesson: 'L05', meaning: 'Vieta la sosta.' },
  { id: 'fermata', name: 'Divieto di fermata', category: 'divieto', shape: 'cerchio', lesson: 'L05', meaning: 'Vieta fermata e sosta.' },
  { id: 'sorpasso', name: 'Divieto di sorpasso', category: 'divieto', shape: 'cerchio', lesson: 'L15', meaning: 'Vieta il sorpasso.' },
  { id: 'stop', name: 'STOP', category: 'precedenza', shape: 'ottagono', lesson: 'L17', meaning: 'Impone l’arresto.' },
  { id: 'dare', name: 'Dare precedenza', category: 'precedenza', shape: 'triangolo', lesson: 'L17', meaning: 'Impone di cedere il passo.' },
  { id: 'rotonda', name: 'Rotatoria', category: 'obbligo', shape: 'cerchio', lesson: 'L18', meaning: 'Impone il senso rotatorio.' },
  { id: 'curva', name: 'Curva a destra', category: 'pericolo', shape: 'triangolo', lesson: 'L02', meaning: 'Annuncia una curva.' },
  { id: 'dosso', name: 'Dosso', category: 'pericolo', shape: 'triangolo', lesson: 'L02', meaning: 'Annuncia un dosso.' },
  { id: 'lavori', name: 'Lavori', category: 'pericolo', shape: 'triangolo', lesson: 'L10', meaning: 'Annuncia un cantiere.' },
  { id: 'nebbia', name: 'Nebbia', category: 'pericolo', shape: 'triangolo', lesson: 'L02', meaning: 'Annuncia nebbia.' },
  { id: 'parcheggio', name: 'Parcheggio', category: 'indicazione', shape: 'rettangolo', lesson: 'L09', meaning: 'Indica un parcheggio.' },
  { id: 'ospedale', name: 'Ospedale', category: 'indicazione', shape: 'rettangolo', lesson: 'L09', meaning: 'Indica un ospedale.' }
];

test('similarSigns non restituisce il segnale stesso e rispetta il limite', () => {
  const similar = similarSigns(signs, signs[0], 3);
  assert.equal(similar.length, 3);
  assert.ok(similar.every((sign) => sign.id !== 'sosta'));
  assert.ok(similar.some((sign) => sign.id === 'fermata'));
});

test('signTokens normalizza accenti e parole corte', () => {
  assert.ok(signTokens('Divieto di sosta').has('divieto'));
  assert.ok(!signTokens('Divieto di sosta').has('di'));
  assert.ok(signTokens('Pericolo è').has('pericolo'));
});

test('buildVisualQuiz crea dieci domande con quattro opzioni uniche', () => {
  const questions = buildVisualQuiz(signs, { count: 10, random: () => 0.42 });
  assert.equal(questions.length, 10);
  assert.equal(new Set(questions.map((question) => question.sign.id)).size, 10);
  for (const question of questions) {
    assert.equal(question.options.length, 4);
    assert.equal(new Set(question.options.map((option) => option.name)).size, 4);
    assert.ok(question.options.some((option) => option.id === question.sign.id));
    assert.ok(question.options.every((option) => option.meaning));
  }
});

test('buildVisualQuiz restituisce un elenco vuoto con meno di quattro segnali', () => {
  assert.deepEqual(buildVisualQuiz(signs.slice(0, 3)), []);
});
