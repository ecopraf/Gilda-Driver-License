import { dayKey } from './date.js';
import { shuffle } from './rng.js';
import { touchDay } from './stats.js';

export const SCENARIO_SESSION_SIZE = 5;

export function scenarioPool(scenarios, { topic = null } = {}) {
  if (!topic) return [...scenarios];
  return scenarios.filter((scenario) => scenario.topic === topic);
}

export function scenarioTopicCounts(scenarios) {
  const counts = new Map();
  for (const scenario of scenarios) counts.set(scenario.topic, (counts.get(scenario.topic) || 0) + 1);
  return [...counts.entries()].map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
}

export function shuffleScenarioChoices(scenario, rng = Math.random) {
  const choices = shuffle(scenario.choices, rng);
  if (choices.length > 1 && choices.every((choice, index) => choice.id === scenario.choices[index].id)) {
    choices.push(choices.shift());
  }
  return { ...scenario, choices };
}

export function pickScenarios(scenarios, { count = SCENARIO_SESSION_SIZE, topic = null, ids = null, rng = Math.random } = {}) {
  const pool = scenarioPool(scenarios, { topic });
  let picked;
  if (ids?.length) {
    const byId = new Map(pool.map((scenario) => [scenario.id, scenario]));
    picked = [...new Set(ids)].map((id) => byId.get(id)).filter(Boolean).slice(0, count);
  } else {
    picked = shuffle(pool, rng).slice(0, Math.max(0, count));
  }
  return picked.map((scenario) => shuffleScenarioChoices(scenario, rng));
}

export function summarizeScenarios(results) {
  const total = results.length;
  const correct = results.filter((result) => result.correct).length;
  return {
    total,
    correct,
    wrong: total - correct,
    ratio: total ? correct / total : 0,
    mistakes: results.filter((result) => !result.correct)
  };
}

export function recordScenarioAnswer(state, scenario, choiceId, isCorrect, ts = Date.now()) {
  const stat = state.scenarioStats[scenario.id] || {
    seen: 0,
    correct: 0,
    wrong: 0,
    lastSeen: null,
    lastCorrect: null,
    lastChoice: null
  };
  stat.seen += 1;
  if (isCorrect) stat.correct += 1;
  else stat.wrong += 1;
  stat.lastSeen = new Date(ts).toISOString();
  stat.lastCorrect = Boolean(isCorrect);
  stat.lastChoice = choiceId;
  state.scenarioStats[scenario.id] = stat;

  const topicStat = (state.topicStats ||= {})[scenario.topic] || { seen: 0, correct: 0, wrong: 0, lastSeen: null };
  topicStat.seen += 1;
  if (isCorrect) topicStat.correct += 1;
  else topicStat.wrong += 1;
  topicStat.lastSeen = new Date(ts).toISOString();
  state.topicStats[scenario.topic] = topicStat;

  const day = dayKey(ts);
  const activity = state.activity[day] || { questions: 0, lessons: 0, minutes: 0 };
  activity.questions += 1;
  activity.minutes = Math.round((activity.minutes + 0.5) * 10) / 10;
  state.activity[day] = activity;
  touchDay(state, ts);
  return state;
}
