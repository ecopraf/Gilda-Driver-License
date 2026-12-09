import test from 'node:test';
import assert from 'node:assert/strict';
import { answerExplanation } from '../assets/js/ui.js';

test('le domande ministeriali mostrano la risposta ufficiale, non una finta spiegazione', () => {
  const html = answerExplanation({
    source: 'official',
    explanation: 'Domanda del listato ministeriale. La risposta corretta è quella ufficiale; per il ragionamento ripassa il modulo collegato.'
  });
  assert.match(html, /Risposta ufficiale/);
  assert.match(html, /non contiene una spiegazione didattica/);
  assert.doesNotMatch(html, /Domanda del listato ministeriale/);
});

test('le domande originali mostrano la spiegazione didattica', () => {
  const html = answerExplanation({
    source: 'original',
    explanation: 'Spiegazione didattica verificabile.'
  });
  assert.match(html, /Spiegazione didattica verificabile/);
  assert.doesNotMatch(html, /Risposta ufficiale/);
});
