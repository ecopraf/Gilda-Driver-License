import { clamp } from './format.js';
import { isDue } from './srs.js';

export const FRAGILITY = {
  unknown: { id: 'unknown', label: 'Non conosciuta', tone: 'danger', hint: 'Ultima risposta sbagliata o molti errori.' },
  unstable: { id: 'unstable', label: 'Instabile', tone: 'warn', hint: 'Alterni risposte corrette e sbagliate.' },
  uncertain: { id: 'uncertain', label: 'Incerta', tone: 'warn', hint: 'Corretta, ma con poca sicurezza o troppo lenta.' },
  learning: { id: 'learning', label: 'In consolidamento', tone: 'primary', hint: 'Sta migliorando, ma serve ancora pratica.' },
  consolidated: { id: 'consolidated', label: 'Consolidata', tone: 'success', hint: 'Corretta, sicura e con ripasso lontano.' }
};

function confidenceCounts(stat) {
  const counts = stat?.confidenceCounts || {};
  return {
    low: Math.max(0, Math.round(Number(counts.low) || 0)),
    medium: Math.max(0, Math.round(Number(counts.medium) || 0)),
    high: Math.max(0, Math.round(Number(counts.high) || 0))
  };
}

function accuracyOf(stat) {
  const seen = Number(stat?.seen) || 0;
  if (!seen) return null;
  return clamp((Number(stat?.correct) || 0) / seen, 0, 1);
}

export function fragilityOf(stat, now = Date.now()) {
  const seen = Number(stat?.seen) || 0;
  if (!seen) {
    return { score: 0, category: 'learning', accuracy: null, confidence: confidenceCounts(stat), slow: 0, due: false };
  }

  const srs = stat.srs || {};
  const confidence = confidenceCounts(stat);
  const accuracy = accuracyOf(stat);
  const slow = Math.max(0, Math.round(Number(stat.slowCount) || 0));
  const lapses = Math.max(0, Math.round(Number(srs.lapses) || 0));
  const interval = Math.max(0, Number(srs.intervalDays) || 0);
  const lastCorrect = stat.lastCorrect === true;
  let score = 0;

  if (stat.lastCorrect === false) score += 55;
  if (accuracy < 0.5) score += 20;
  else if (accuracy < 0.7) score += 10;
  if (lapses >= 2) score += 15;
  if (lapses >= 4) score += 10;
  if (confidence.low >= 1) score += 12;
  if (confidence.low >= 2) score += 10;
  if (slow >= 1) score += 8;
  if (slow >= 2) score += 6;
  if (lastCorrect && confidence.low > 0) score += 8;
  if (interval <= 1) score += 8;
  if (confidence.high > 0) score -= Math.min(12, confidence.high * 3);
  if (accuracy >= 0.85) score -= 10;
  if (lastCorrect && interval >= 21) score -= 8;
  score = Math.round(clamp(score, 0, 100));

  let category = 'learning';
  if (stat.lastCorrect === false && (lapses >= 1 || accuracy < 0.6)) category = 'unknown';
  else if (lapses >= 2 || (accuracy < 0.75 && (Number(stat.correct) || 0) > 0 && (Number(stat.wrong) || 0) > 0)) category = 'unstable';
  else if (confidence.low > 0 || slow > 0 || (lastCorrect && interval <= 3)) category = 'uncertain';
  else if (lastCorrect && accuracy >= 0.8 && interval >= 7 && confidence.low === 0) category = 'consolidated';

  return {
    score,
    category,
    accuracy,
    confidence,
    slow,
    lapses,
    intervalDays: interval,
    due: isDue(stat, now)
  };
}

export function fragileQuestions(state, bank, { limit = 20, topic = null, now = Date.now() } = {}) {
  const byId = new Map((bank || []).map((question) => [question.id, question]));
  const rows = [];
  for (const [id, stat] of Object.entries(state?.questionStats || {})) {
    if (!(Number(stat?.seen) > 0)) continue;
    const question = byId.get(id);
    if (!question || (topic && question.topic !== topic)) continue;
    const insight = fragilityOf(stat, now);
    if (insight.category === 'consolidated' || insight.score < 15) continue;
    rows.push({ question, stat, ...insight });
  }
  return rows
    .sort((a, b) => b.score - a.score || String(a.question.id).localeCompare(String(b.question.id)))
    .slice(0, limit);
}

export function fragileCount(state, bank, options = {}) {
  return fragileQuestions(state, bank, { ...options, limit: Infinity }).length;
}

export function confidenceStats(state) {
  const totals = { low: 0, medium: 0, high: 0 };
  let ratedQuestions = 0;
  let currentLow = 0;
  let currentMedium = 0;
  let currentHigh = 0;

  for (const stat of Object.values(state?.questionStats || {})) {
    const counts = confidenceCounts(stat);
    const total = counts.low + counts.medium + counts.high;
    if (total) ratedQuestions += 1;
    totals.low += counts.low;
    totals.medium += counts.medium;
    totals.high += counts.high;
    if (stat?.srs?.confidence === 'low') currentLow += 1;
    else if (stat?.srs?.confidence === 'medium') currentMedium += 1;
    else if (stat?.srs?.confidence === 'high') currentHigh += 1;
  }

  const total = totals.low + totals.medium + totals.high;
  return {
    ...totals,
    total,
    ratedQuestions,
    lowRate: total ? totals.low / total : 0,
    current: { low: currentLow, medium: currentMedium, high: currentHigh }
  };
}
