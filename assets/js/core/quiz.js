import { sample, shuffle, weightedSample } from './rng.js';
import { dueQuestionIds } from './srs.js';
import { fragileQuestions } from './insights.js';

export const QUIZ_MODES = {
  rapido: { id: 'rapido', label: 'Quiz rapido', count: 5, description: '5 domande per scaldare la memoria.' },
  standard: { id: 'standard', label: 'Quiz da 10', count: 10, description: 'Dieci domande miste su tutto il programma.' },
  lungo: { id: 'lungo', label: 'Quiz da 20', count: 20, description: 'Venti domande per una sessione più seria.' },
  argomento: { id: 'argomento', label: 'Quiz per argomento', count: 10, description: 'Concentrati su un singolo argomento.' },
  misto: { id: 'misto', label: 'Quiz misto', count: 10, description: 'Domande da tutti gli argomenti, senza ripetizioni.' },
  errori: { id: 'errori', label: 'Ripassa gli errori', count: 10, description: 'Ricomincia dalle domande che hai sbagliato.' },
  nuove: { id: 'nuove', label: 'Domande mai viste', count: 10, description: 'Esplora le domande che non hai ancora affrontato.' },
  adattivo: { id: 'adattivo', label: 'Allenamento adattivo', count: 10, description: 'Il sistema sceglie le domande più utili per te.' },
  segnalibri: { id: 'segnalibri', label: 'Domande salvate', count: 10, description: 'Le domande che hai messo da parte.' },
  programmato: { id: 'programmato', label: 'Ripasso programmato', count: 10, description: 'Le domande che il piano di memoria ha programmato per oggi.' },
  intelligente: { id: 'intelligente', label: 'Ripasso intelligente', count: 10, description: 'Combina scadenze, errori e sicurezza percepita.' },
  fragili: { id: 'fragili', label: 'Domande fragili', count: 10, description: 'Le domande che conosci meno stabilmente.' },
  ripasso: { id: 'ripasso', label: 'Ripasso mirato', count: 0, description: 'Ripeti solo le domande di una sessione.' }
};

const difficultyWeight = { easy: 1, medium: 1.15, hard: 1.35 };

export function uniqueById(list) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (!item || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

export function filterByTopic(bank, topic) {
  if (!topic) return bank.slice();
  return bank.filter((q) => q.topic === topic);
}

function intelligentPool(pool, state, now = Date.now()) {
  const byId = new Map(pool.map((question) => [question.id, question]));
  const due = dueQuestionIds(state, now).map((id) => byId.get(id)).filter(Boolean);
  const wrong = pool.filter((question) => state.questionStats[question.id]?.lastCorrect === false);
  const fragile = fragileQuestions(state, pool, { limit: pool.length, now }).map((row) => row.question);
  const lowConfidence = pool.filter((question) => (state.questionStats[question.id]?.confidenceCounts?.low || 0) > 0);
  return uniqueById([...due, ...wrong, ...fragile, ...lowConfidence]);
}

export function availableFor(bank, state, mode = 'rapido', topic = null) {
  const pool = filterByTopic(bank, topic);
  switch (mode) {
    case 'errori':
      return pool.filter((q) => state.questionStats[q.id]?.lastCorrect === false).length;
    case 'nuove':
      return pool.filter((q) => !state.questionStats[q.id]?.seen).length;
    case 'segnalibri':
      return pool.filter((q) => state.questionStats[q.id]?.flagged).length;
    case 'programmato':
      const available = new Set(pool.map((q) => q.id));
      return dueQuestionIds(state).filter((id) => available.has(id)).length;
    case 'fragili':
      return fragileQuestions(state, pool, { limit: pool.length }).length;
    case 'intelligente':
      return intelligentPool(pool, state).length;
    default:
      return pool.length;
  }
}

function balancedSample(pool, target, rng) {
  const wanted = Math.min(target, pool.length);
  if (!wanted) return [];
  const truePool = shuffle(pool.filter((q) => q.answer === true), rng);
  const falsePool = shuffle(pool.filter((q) => q.answer === false), rng);
  const half = Math.floor(wanted / 2);
  const picked = [...truePool.slice(0, half), ...falsePool.slice(0, wanted - half)];
  const used = new Set(picked.map((q) => q.id));
  const rest = shuffle([...truePool, ...falsePool].filter((q) => !used.has(q.id)), rng);
  while (picked.length < wanted && rest.length) picked.push(rest.shift());
  return picked;
}

export function buildQuiz(bank, { mode = 'rapido', topic = null, state, count, rng = Math.random, ids = null } = {}) {
  const config = QUIZ_MODES[mode] || QUIZ_MODES.rapido;
  const target = Number.isFinite(count) && count > 0 ? count : config.count;
  const pool = uniqueById(filterByTopic(bank, topic));
  let questions = [];

  switch (mode) {
    case 'errori': {
      const wrong = pool
        .filter((q) => state.questionStats[q.id]?.lastCorrect === false)
        .sort((a, b) => {
          const wa = state.questionStats[a.id]?.wrong || 0;
          const wb = state.questionStats[b.id]?.wrong || 0;
          if (wb !== wa) return wb - wa;
          return String(state.questionStats[a.id]?.lastSeen || '').localeCompare(String(state.questionStats[b.id]?.lastSeen || ''));
        });
      questions = wrong.slice(0, target);
      break;
    }
    case 'nuove': {
      questions = sample(pool.filter((q) => !state.questionStats[q.id]?.seen), target, rng);
      break;
    }
    case 'segnalibri': {
      questions = sample(pool.filter((q) => state.questionStats[q.id]?.flagged), target, rng);
      break;
    }
    case 'programmato': {
      const byId = new Map(pool.map((q) => [q.id, q]));
      questions = dueQuestionIds(state)
        .map((id) => byId.get(id))
        .filter(Boolean)
        .slice(0, target);
      break;
    }
    case 'fragili': {
      questions = fragileQuestions(state, pool, { limit: target }).map((row) => row.question);
      break;
    }
    case 'intelligente': {
      const priority = intelligentPool(pool, state);
      if (priority.length) {
        questions = priority.slice(0, target);
        if (questions.length < target) {
          const used = new Set(questions.map((question) => question.id));
          const rest = pool.filter((question) => !used.has(question.id));
          questions = [...questions, ...sample(rest, target - questions.length, rng)];
        }
      }
      break;
    }
    case 'adattivo': {
      const topicStats = state.topicStats || {};
      questions = weightedSample(pool, target, (q) => {
        const ts = topicStats[q.topic] || { seen: 0, correct: 0 };
        const errorRate = ts.seen ? 1 - ts.correct / ts.seen : 0.35;
        const unseen = state.questionStats[q.id]?.seen ? 1 : 1.8;
        const recency = state.questionStats[q.id]?.lastCorrect === false ? 2.2 : 1;
        return (1 + errorRate * 3) * unseen * recency * (difficultyWeight[q.difficulty] || 1);
      }, rng);
      break;
    }
    case 'ripasso': {
      const wanted = Array.isArray(ids) ? ids : [];
      const byId = new Map(bank.map((q) => [q.id, q]));
      questions = wanted.map((id) => byId.get(id)).filter(Boolean);
      break;
    }
    default: {
      questions = balancedSample(pool, target, rng);
    }
  }

  questions = uniqueById(questions);
  if (!questions.length) {
    return { questions: [], mode, topic, requested: target, available: 0, fallback: true };
  }

  return {
    questions,
    mode,
    topic,
    requested: target,
    available: pool.length,
    fallback: questions.length < target
  };
}

export function gradeAnswer(question, given) {
  if (typeof given !== 'boolean') return null;
  return given === question.answer;
}

export function summarizeQuiz(questions, answers) {
  let correct = 0;
  let wrong = 0;
  const mistakes = [];
  for (const question of questions) {
    const given = answers[question.id];
    if (given === question.answer) correct += 1;
    else {
      wrong += 1;
      mistakes.push({ question, given: typeof given === 'boolean' ? given : null });
    }
  }
  return {
    total: questions.length,
    correct,
    wrong,
    unanswered: questions.filter((q) => typeof answers[q.id] !== 'boolean').length,
    ratio: questions.length ? correct / questions.length : 0,
    mistakes
  };
}
