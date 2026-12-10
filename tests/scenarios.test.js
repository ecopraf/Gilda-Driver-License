import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  pickScenarios,
  shuffleScenarioChoices,
  summarizeScenarios,
  recordScenarioAnswer,
  scenarioTopicCounts
} from '../assets/js/core/scenarios.js';
import { hasDiagram } from '../assets/js/diagrams.js';

const root = process.cwd();
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const bank = read('data/scenarios/scenarios.json');
const config = read('data/config/app.json');
const lessons = read('data/lessons/index.json').files.map((file) => read(`data/lessons/${file}`));
const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
const topicIds = new Set(config.topics.map((topic) => topic.id));

test('la raccolta contiene 34 scenari originali e completi', () => {
  assert.equal(bank.source, 'original');
  assert.equal(bank.version, '2.0.4');
  assert.equal(bank.scenarios.length, 34);
  const ids = new Set();
  for (const scenario of bank.scenarios) {
    assert.ok(scenario.id && !ids.has(scenario.id), `id duplicato: ${scenario.id}`);
    ids.add(scenario.id);
    assert.ok(topicIds.has(scenario.topic), `argomento sconosciuto: ${scenario.topic}`);
    const lesson = lessonById.get(scenario.lessonId);
    assert.ok(lesson, `modulo mancante: ${scenario.lessonId}`);
    assert.equal(lesson.topic, scenario.topic, `${scenario.id}: modulo di un altro argomento`);
    assert.ok(scenario.title.length > 5);
    assert.ok(scenario.situation.length > 60);
    assert.deepEqual(scenario.choices.map((choice) => choice.id), ['a', 'b', 'c'], `${scenario.id}: identificativi non coerenti`);
    assert.ok(scenario.choices.some((choice) => choice.id === scenario.answer), `${scenario.id}: risposta assente`);
    assert.ok(scenario.explanation.length > 80);
    for (const choice of scenario.choices) {
      if (choice.id !== scenario.answer) assert.ok(scenario.whyWrong?.[choice.id], `${scenario.id}: manca il perché per ${choice.id}`);
    }
    if (scenario.diagram) assert.ok(hasDiagram(scenario.diagram), `${scenario.id}: diagramma mancante ${scenario.diagram}`);
  }
});

test('le risposte corrette sono distribuite tra A, B e C', () => {
  const counts = { a: 0, b: 0, c: 0 };
  for (const scenario of bank.scenarios) counts[scenario.answer] += 1;
  assert.deepEqual(counts, { a: 11, b: 11, c: 12 });
});

test('gli scenari coprono tutti i 25 argomenti', () => {
  const covered = new Set(bank.scenarios.map((scenario) => scenario.topic));
  assert.equal(covered.size, config.topics.length);
  for (const topic of config.topics) assert.ok(covered.has(topic.id), `argomento non coperto: ${topic.id}`);
});

test('estrazione senza duplicati, filtro per argomento e ordine dei richiami', () => {
  const all = pickScenarios(bank.scenarios, { count: 5, rng: () => 0.42 });
  assert.equal(all.length, 5);
  assert.equal(new Set(all.map((scenario) => scenario.id)).size, 5);
  const topic = bank.scenarios[0].topic;
  const filtered = pickScenarios(bank.scenarios, { topic, count: 20 });
  assert.ok(filtered.length > 0);
  assert.ok(filtered.every((scenario) => scenario.topic === topic));
  const ids = bank.scenarios.slice(0, 3).map((scenario) => scenario.id);
  assert.deepEqual(pickScenarios(bank.scenarios, { ids, count: 3 }).map((scenario) => scenario.id), ids);
});

test('le alternative vengono mescolate senza mutare la banca né la risposta corretta', () => {
  const original = bank.scenarios[0];
  const before = original.choices.map((choice) => choice.text);
  const shuffled = shuffleScenarioChoices(original, () => 0);
  assert.notDeepEqual(shuffled.choices.map((choice) => choice.id), original.choices.map((choice) => choice.id));
  assert.deepEqual(original.choices.map((choice) => choice.text), before);
  assert.equal(shuffled.answer, original.answer);
  assert.equal(
    shuffled.choices.find((choice) => choice.id === shuffled.answer).text,
    original.choices.find((choice) => choice.id === original.answer).text
  );
  assert.deepEqual(
    shuffled.choices.map((choice) => choice.text).sort(),
    before.slice().sort()
  );
});

test('S05 applica il metro e mezzo a tutte le strade', () => {
  const scenario = bank.scenarios.find((item) => item.id === 'S05');
  assert.ok(scenario);
  assert.match(scenario.explanation, /tutte le strade/);
  assert.match(scenario.explanation, /1,5 metri/);
  assert.match(scenario.rule, /148/);
  assert.match(scenario.choices.find((choice) => choice.id === scenario.answer).text, /1,5 metri/);
});

test('S06 non presenta i 100 metri come minimo generale per tutte le auto', () => {
  const scenario = bank.scenarios.find((item) => item.id === 'S06');
  assert.ok(scenario);
  assert.match(scenario.explanation, /art\. 149, comma 2/);
  assert.match(scenario.explanation, /spazio di arresto/);
  assert.match(scenario.explanation, /non un limite numerico generale/);
  assert.ok(!scenario.choices.some((choice) => /almeno 100 metri/.test(choice.text)));
});

test('S32 gestisce la nebbia con anabbaglianti e retronebbia', () => {
  const scenario = bank.scenarios.find((item) => item.id === 'S32');
  assert.ok(scenario);
  assert.equal(scenario.topic, 'luci');
  assert.equal(scenario.lessonId, 'L20');
  assert.equal(scenario.answer, 'a');
  assert.match(scenario.explanation, /50 metri/);
  assert.match(scenario.explanation, /art\. 153/);
  assert.match(scenario.explanation, /retronebbia|luce posteriore per nebbia/i);
  assert.match(scenario.choices.find((choice) => choice.id === scenario.answer).text, /anabbaglianti/i);
  assert.match(scenario.choices.find((choice) => choice.id === scenario.answer).text, /retronebbia/i);
});

test('S33 distingue la scelta prudente dall’obbligo giuridico del giubbotto', () => {
  const scenario = bank.scenarios.find((item) => item.id === 'S33');
  assert.ok(scenario);
  assert.equal(scenario.topic, 'guida-sicura');
  assert.equal(scenario.lessonId, 'L24');
  assert.equal(scenario.answer, 'b');
  assert.match(scenario.situation, /giornata è limpida/i);
  assert.match(scenario.explanation, /art\. 162, comma 4-ter/);
  assert.match(scenario.explanation, /comma 1/);
  assert.match(scenario.explanation, /scorto a sufficiente distanza/i);
  assert.match(scenario.explanation, /può non essere obbligatorio per legge/i);
  assert.match(scenario.explanation, /condotta sicura/i);
  assert.match(scenario.explanation, /art\. 176, comma 8/);
  assert.match(scenario.explanation, /triangolo non è richiesto/i);
  assert.match(scenario.explanation, /112/);
  assert.doesNotMatch(scenario.explanation, /Prima di scendere devi indossare il giubbotto/i);
  assert.match(scenario.choices.find((choice) => choice.id === scenario.answer).text, /giubbotto/i);
});

test('S34 non rimuove il casco né sposta l’infortunato senza necessità', () => {
  const scenario = bank.scenarios.find((item) => item.id === 'S34');
  assert.ok(scenario);
  assert.equal(scenario.topic, 'guida-sicura');
  assert.equal(scenario.lessonId, 'L24');
  assert.equal(scenario.answer, 'c');
  const correct = scenario.choices.find((choice) => choice.id === scenario.answer).text;
  assert.match(correct, /112/);
  assert.match(correct, /senza togliergli il casco/i);
  assert.match(correct, /pericolo immediato/i);
  assert.match(scenario.explanation, /non spostare/i);
  assert.match(scenario.explanation, /non togliere il casco/i);
  assert.match(scenario.explanation, /indispensabile/i);
  assert.ok(scenario.choices.filter((choice) => choice.id !== scenario.answer).every((choice) => /casco|sposto|bere/i.test(choice.text)));
});

test('S31 copre i limiti di potenza dei neopatentati', () => {
  const scenario = bank.scenarios.find((item) => item.id === 'S31');
  assert.ok(scenario);
  assert.equal(scenario.topic, 'documenti');
  assert.equal(scenario.lessonId, 'L23');
  assert.match(scenario.situation, /categoria M1/);
  assert.match(scenario.explanation, /categoria M1/);
  assert.match(scenario.explanation, /75 kW\/t/);
  assert.match(scenario.explanation, /105 kW/);
  assert.match(scenario.choices.find((choice) => choice.id === scenario.answer).text, /Auto A/);
  assert.match(scenario.rule, /117/);
});

test('i moduli collegati non contraddicono le correzioni normative', () => {
  const l14 = lessonById.get('L14').sections.map((section) => section.html || '').join(' ');
  const l15 = lessonById.get('L15').sections.map((section) => section.html || '').join(' ');
  const l23 = lessonById.get('L23').sections.map((section) => section.html || '').join(' ');
  assert.match(l14, /art\. 149, comma 2/);
  assert.ok(!/veicoli con massa superiore a 3,5 t devono mantenere almeno/.test(l14));
  assert.match(l15, /1,5 metri/);
  assert.match(l15, /tutte le strade/);
  assert.match(l23, /75 kW\/t/);
  assert.match(l23, /105 kW/);
});

test('riepilogo e registrazione di una risposta scenario', () => {
  const scenarios = bank.scenarios.slice(0, 3);
  const results = [
    { scenario: scenarios[0], choiceId: scenarios[0].answer, correct: true },
    { scenario: scenarios[1], choiceId: 'x', correct: false }
  ];
  const summary = summarizeScenarios(results);
  assert.equal(summary.total, 2);
  assert.equal(summary.correct, 1);
  assert.equal(summary.wrong, 1);
  assert.equal(summary.ratio, 0.5);
  assert.equal(summary.mistakes.length, 1);

  const state = { scenarioStats: {}, topicStats: {}, activity: {}, streak: { current: 0, best: 0, lastDay: null } };
  recordScenarioAnswer(state, scenarios[0], scenarios[0].answer, true, Date.UTC(2026, 11, 9, 12));
  recordScenarioAnswer(state, scenarios[0], 'x', false, Date.UTC(2026, 11, 9, 12, 1));
  assert.equal(state.scenarioStats[scenarios[0].id].seen, 2);
  assert.equal(state.scenarioStats[scenarios[0].id].correct, 1);
  assert.equal(state.scenarioStats[scenarios[0].id].wrong, 1);
  assert.equal(state.topicStats[scenarios[0].topic].seen, 2);
  assert.equal(state.topicStats[scenarios[0].topic].correct, 1);
  assert.equal(state.activity['2026-12-09'].questions, 2);
});

test('conteggio degli scenari per argomento', () => {
  const counts = scenarioTopicCounts(bank.scenarios);
  assert.equal(counts.reduce((sum, entry) => sum + entry.count, 0), bank.scenarios.length);
  assert.ok(counts.every((entry) => topicIds.has(entry.topic)));
});
