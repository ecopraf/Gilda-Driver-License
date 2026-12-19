import test from 'node:test';
import assert from 'node:assert/strict';
import { answerExplanation, confidencePicker, reviewLessonLink } from '../assets/js/ui.js';

test('le domande ministeriali mostrano la risposta ufficiale, non una finta spiegazione', () => {
  const html = answerExplanation({
    source: 'official',
    explanation: 'Domanda del listato ministeriale. La risposta corretta è quella ufficiale; per il ragionamento ripassa il modulo collegato.'
  });
  assert.match(html, /Risposta ufficiale/);
  assert.match(html, /non contiene una spiegazione didattica/);
  assert.doesNotMatch(html, /Domanda del listato ministeriale/);
});

test('le domande ufficiali con spiegazione verificata mostrano il badge e i riferimenti', () => {
  const html = answerExplanation({
    source: 'official',
    explanation: 'Testo generico del listato.',
    editorialExplanation: 'La distanza deve permettere l’arresto tempestivo.',
    explanationStatus: 'verified',
    normRefs: ['art. 149, comma 1 CdS']
  });
  assert.match(html, /Spiegazione didattica/);
  assert.match(html, /non ministeriale/);
  assert.match(html, /arresto tempestivo/);
  assert.match(html, /art\. 149/);
  assert.match(html, /risposta VERO\/FALSO è quella ufficiale/);
  assert.doesNotMatch(html, /Testo generico del listato/);
});

test('le spiegazioni sintetiche sono etichettate come da verificare', () => {
  const html = answerExplanation({
    source: 'official',
    editorialExplanation: 'La frase è corretta. In una domanda collegata del listato, si legge questa affermazione corretta.',
    explanationStatus: 'synthetic',
    explanationMethod: 'retrieval',
    normRefs: ['Codice della Strada, artt. 39-49']
  });
  assert.match(html, /Spiegazione sintetica/);
  assert.match(html, /da verificare/);
  assert.match(html, /Confronto automatico/);
});

test('i quesiti senza spiegazione specifica mostrano il ripasso guidato', () => {
  const html = answerExplanation({
    source: 'official',
    editorialExplanation: 'La frase è errata. La risposta ufficiale è FALSO. Apri il modulo e confronta la frase con la regola.',
    explanationStatus: 'synthetic',
    explanationMethod: 'module-link',
    normRefs: ['Codice della Strada, artt. 39-49']
  });
  assert.match(html, /Ripasso guidato/);
  assert.match(html, /apri il modulo/);
  assert.match(html, /in preparazione/);
});

test('le domande originali mostrano la spiegazione didattica', () => {
  const html = answerExplanation({
    source: 'original',
    explanation: 'Spiegazione didattica verificabile.'
  });
  assert.match(html, /Spiegazione didattica verificabile/);
  assert.doesNotMatch(html, /Risposta ufficiale/);
});

test('le domande collegate a un modulo mostrano il pulsante di ripasso', () => {
  const html = reviewLessonLink({ lessonId: 'L17' });
  assert.match(html, /Ripassa il modulo/);
  assert.match(html, /#\/lezione\/L17/);
  assert.equal(reviewLessonLink({}), '');
});


test('il selettore di sicurezza compare dopo risposte corrette e sbagliate', () => {
  const correct = confidencePicker({ confidence: null }, { correct: true });
  assert.match(correct, /Quanto ti sentivi sicura/);
  assert.match(correct, /data-confidence="low"/);
  assert.match(correct, /data-confidence="high"/);
  const wrong = confidencePicker({ confidence: null }, { correct: false });
  assert.match(wrong, /Quanto eri sicura prima di rispondere/);
  assert.match(wrong, /resta da rivedere tra 10 minuti/);
  assert.match(wrong, /data-confidence="low"/);
  assert.equal(confidencePicker(null, { correct: true }), '');
});

test('il selettore mostra la sicurezza già registrata', () => {
  const html = confidencePicker({ confidence: 'high' }, { correct: true });
  assert.match(html, /Sicurezza registrata/);
  assert.match(html, /Molto sicura/);
  assert.doesNotMatch(html, /data-confidence/);
});
