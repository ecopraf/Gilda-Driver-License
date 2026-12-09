import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pickScenarios, summarizeScenarios, recordScenarioAnswer, scenarioTopicCounts } from '../assets/js/core/scenarios.js';
import { hasDiagram } from '../assets/js/diagrams.js';

const root = process.cwd();
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const bank = read('data/scenarios/scenarios.json');
const config = read('data/config/app.json');
const lessons = read('data/lessons/index.json').files.map((file) => read(`data/lessons/${file}`));
const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
const topicIds = new Set(config.topics.map((topic) => topic.id));

test('la raccolta contiene 30 scenari originali e completi', () => {
  assert.equal(bank.source, 'original');
  assert.equal(bank.scenarios.length, 30);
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
    assert.ok(scenario.choices.length >= 3);
    assert.equal(new Set(scenario.choices.map((choice) => choice.id)).size, scenario.choices.length);
    assert.ok(scenario.choices.some((choice) => choice.id === scenario.answer), `${scenario.id}: risposta assente`);
    assert.ok(scenario.explanation.length > 80);
    for (const choice of scenario.choices) {
      if (choice.id !== scenario.answer) assert.ok(scenario.whyWrong?.[choice.id], `${scenario.id}: manca il perché per ${choice.id}`);
    }
    if (scenario.diagram) assert.ok(hasDiagram(scenario.diagram), `${scenario.id}: diagramma mancante ${scenario.diagram}`);
  }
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
