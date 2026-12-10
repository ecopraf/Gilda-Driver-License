import { dayKey, isYesterday, lastNDays } from './date.js';
import { clamp } from './format.js';
import { SRS, applyConfidence, dueCount, reviewSrs } from './srs.js';

export const MASTERY = {
  new: { id: 'new', label: 'Da iniziare', tone: 'muted', hint: 'Nessuna domanda svolta su questo argomento.' },
  learning: { id: 'learning', label: 'In apprendimento', tone: 'warn', hint: 'Hai iniziato: continua con almeno 5 domande.' },
  review: { id: 'review', label: 'Da consolidare', tone: 'danger', hint: 'Precisione sotto il 65%: rileggi la lezione e allenati.' },
  good: { id: 'good', label: 'Buona preparazione', tone: 'primary', hint: 'Precisione tra 65% e 85%: ci siamo quasi.' },
  excellent: { id: 'excellent', label: 'Ottima preparazione', tone: 'success', hint: 'Precisione sopra l’85%: argomento solido.' }
};

export function accuracyOf(stat) {
  const seen = Number(stat?.seen) || 0;
  const correct = Number(stat?.correct) || 0;
  if (!seen) return null;
  return clamp(correct / seen, 0, 1);
}

export function masteryOf(stat) {
  const seen = Number(stat?.seen) || 0;
  if (!seen) return MASTERY.new;
  const accuracy = accuracyOf(stat);
  if (seen < 5) return MASTERY.learning;
  if (accuracy < 0.65) return MASTERY.review;
  if (accuracy < 0.85) return MASTERY.good;
  return MASTERY.excellent;
}

export function recordAnswer(state, question, isCorrect, ts = Date.now(), { responseMs = null } = {}) {
  const qid = question.id;
  const qs = state.questionStats[qid] || {
    seen: 0,
    correct: 0,
    wrong: 0,
    lastCorrect: null,
    lastSeen: null,
    flagged: false,
    confidenceCounts: { low: 0, medium: 0, high: 0 },
    confidenceLog: [],
    slowCount: 0,
    responseMsTotal: 0,
    responseCount: 0
  };
  qs.seen += 1;
  if (isCorrect) qs.correct += 1;
  else qs.wrong += 1;
  qs.lastCorrect = Boolean(isCorrect);
  qs.lastSeen = new Date(ts).toISOString();
  const response = Number(responseMs);
  if (Number.isFinite(response) && response >= 0) {
    qs.responseCount = (Number(qs.responseCount) || 0) + 1;
    qs.responseMsTotal = (Number(qs.responseMsTotal) || 0) + Math.round(response);
    if (isCorrect && response > SRS.slowMs) qs.slowCount = (Number(qs.slowCount) || 0) + 1;
  }
  qs.srs = reviewSrs(qs.srs, {
    isCorrect,
    responseMs,
    difficulty: question.difficulty,
    now: ts
  });
  state.questionStats[qid] = qs;

  const topic = question.topic || 'altro';
  const tsStat = state.topicStats[topic] || { seen: 0, correct: 0, wrong: 0, lastSeen: null };
  tsStat.seen += 1;
  if (isCorrect) tsStat.correct += 1;
  else tsStat.wrong += 1;
  tsStat.lastSeen = new Date(ts).toISOString();
  state.topicStats[topic] = tsStat;

  const day = dayKey(ts);
  const activity = state.activity[day] || { questions: 0, lessons: 0, minutes: 0 };
  activity.questions += 1;
  activity.minutes = Math.round((activity.minutes + 0.35) * 10) / 10;
  state.activity[day] = activity;

  touchDay(state, ts);
  return state;
}

export function recordConfidence(state, question, confidence, ts = Date.now()) {
  const stat = state.questionStats[question.id];
  if (!stat?.srs) return state;
  const previous = stat.srs.confidence;
  stat.srs = applyConfidence(stat.srs, confidence, { now: ts });
  const applied = stat.srs.confidence && stat.srs.confidence !== previous;
  if (applied) {
    stat.confidenceCounts = stat.confidenceCounts || { low: 0, medium: 0, high: 0 };
    stat.confidenceCounts[stat.srs.confidence] = (Number(stat.confidenceCounts[stat.srs.confidence]) || 0) + 1;
    stat.confidenceLog = [...(Array.isArray(stat.confidenceLog) ? stat.confidenceLog : []), {
      value: stat.srs.confidence,
      at: new Date(ts).toISOString()
    }].slice(-8);
  }
  return state;
}

export function recordLessonActivity(state, lessonId, ts = Date.now()) {
  const day = dayKey(ts);
  const activity = state.activity[day] || { questions: 0, lessons: 0, minutes: 0 };
  activity.lessons += 1;
  activity.minutes = Math.round((activity.minutes + 4) * 10) / 10;
  state.activity[day] = activity;
  touchDay(state, ts);
  const entry = state.lessons[lessonId] || { status: 'started', scroll: 0 };
  state.lessons[lessonId] = { ...entry, updatedAt: new Date(ts).toISOString() };
  return state;
}

export function touchDay(state, ts = Date.now()) {
  const today = dayKey(ts);
  const streak = state.streak;
  if (streak.lastDay === today) return state;
  streak.current = isYesterday(streak.lastDay, today) ? streak.current + 1 : 1;
  streak.best = Math.max(streak.best, streak.current);
  streak.lastDay = today;
  return state;
}

export function recordSession(state, session) {
  state.sessions.push(session);
  if (state.sessions.length > 250) state.sessions = state.sessions.slice(-250);
  return state;
}

export function totalAnswered(state) {
  return Object.values(state.questionStats).reduce((sum, q) => sum + (Number(q.seen) || 0), 0);
}

export function overallAccuracy(state) {
  let seen = 0;
  let correct = 0;
  for (const q of Object.values(state.questionStats)) {
    seen += Number(q.seen) || 0;
    correct += Number(q.correct) || 0;
  }
  return seen ? correct / seen : null;
}

export const SESSION_TYPES = {
  quiz: { id: 'quiz', label: 'Quiz' },
  exam: { id: 'exam', label: 'Esame ministeriale' },
  'custom-exam': { id: 'custom', label: 'Esame personalizzato' },
  scenario: { id: 'scenario', label: 'Scenari' }
};

export function sessionTypeLabel(type) {
  return SESSION_TYPES[type]?.label || 'Sessione';
}

export function scenarioSummary(state, totalScenarios = 0) {
  let seen = 0;
  let correct = 0;
  let completed = 0;
  for (const stat of Object.values(state.scenarioStats || {})) {
    const attempts = Number(stat?.seen) || 0;
    seen += attempts;
    correct += Number(stat?.correct) || 0;
    if (attempts > 0) completed += 1;
  }
  const total = Math.max(0, Number(totalScenarios) || 0);
  return {
    seen,
    correct,
    wrong: Math.max(0, seen - correct),
    accuracy: seen ? correct / seen : null,
    completed,
    total,
    remaining: Math.max(0, total - completed)
  };
}

export function lessonsDone(state, lessons) {
  return lessons.filter((lesson) => state.lessons[lesson.id]?.status === 'done').length;
}

export function completion(state, lessons) {
  if (!lessons.length) return 0;
  return clamp(lessonsDone(state, lessons) / lessons.length, 0, 1);
}

export function examSessions(state) {
  return state.sessions.filter((s) => s.type === 'exam');
}

export function bestExam(state) {
  const exams = examSessions(state);
  if (!exams.length) return null;
  return exams.reduce((best, exam) => {
    const ratio = exam.total ? exam.correct / exam.total : 0;
    const bestRatio = best.total ? best.correct / best.total : -1;
    return ratio > bestRatio ? exam : best;
  }, exams[0]);
}

function examRatio(exam) {
  return exam.total ? clamp(exam.correct / exam.total, 0, 1) : 0;
}

function recentExamSummary(state) {
  const exams = examSessions(state).slice(-5);
  const sample = exams.length;
  const weights = exams.map((_, index) => index + 1);
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
  const weightedRatio = weightTotal
    ? exams.reduce((sum, exam, index) => sum + examRatio(exam) * weights[index], 0) / weightTotal
    : 0;
  const passed = exams.filter((exam) => exam.passed).length;
  const passRate = sample ? passed / sample : 0;
  const sampleFactor = sample ? Math.min(1, sample / 3) : 0;
  const normalized = clamp(weightedRatio / 0.9, 0, 1);
  const part = (normalized * 0.8 + passRate * 0.2) * sampleFactor;
  return { sample, weightedRatio, passRate, sampleFactor, part };
}

export function readiness(state, lessons, { questionTotal = 0, topics = [], now = Date.now() } = {}) {
  const lessonPart = completion(state, lessons);
  const accuracyPart = overallAccuracy(state) ?? 0;
  const exams = recentExamSummary(state);
  const score = lessonPart * 0.4 + accuracyPart * 0.4 + exams.part * 0.2;

  const seenQuestions = Object.values(state.questionStats).filter((stat) => Number(stat.seen) > 0);
  const distinctQuestions = seenQuestions.length;
  const coverage = questionTotal > 0 ? clamp(distinctQuestions / questionTotal, 0, 1) : null;
  const topicCoverage = topics.length
    ? clamp(topics.filter((topic) => Number(state.topicStats[topic.id]?.seen) > 0).length / topics.length, 0, 1)
    : null;
  const recentSeen = seenQuestions.filter((stat) => {
    const ts = Date.parse(stat.lastSeen || '');
    return Number.isFinite(ts) && now - ts <= 14 * 24 * 60 * 60 * 1000;
  }).length;
  const recencyPart = distinctQuestions ? recentSeen / distinctQuestions : 0;
  const reliabilityParts = [
    { value: coverage, weight: 0.35 },
    { value: topicCoverage, weight: 0.25 },
    { value: exams.part, weight: 0.25 },
    { value: recencyPart, weight: 0.15 }
  ].filter((part) => part.value != null);
  const reliabilityWeight = reliabilityParts.reduce((sum, part) => sum + part.weight, 0);
  const reliability = reliabilityWeight
    ? reliabilityParts.reduce((sum, part) => sum + part.value * part.weight, 0) / reliabilityWeight
    : 0;

  return {
    score: Math.round(clamp(score, 0, 1) * 100),
    lessonPart: Math.round(lessonPart * 100),
    accuracyPart: Math.round(accuracyPart * 100),
    examPart: Math.round(exams.part * 100),
    reliability: Math.round(clamp(reliability, 0, 1) * 100),
    distinctQuestions,
    coverage: coverage == null ? null : Math.round(coverage * 100),
    topicCoverage: topicCoverage == null ? null : Math.round(topicCoverage * 100),
    recentExamPart: Math.round(exams.weightedRatio * 100),
    recentPassRate: Math.round(exams.passRate * 100),
    examSample: exams.sample,
    examProvisional: exams.sample < 3,
    recencyPart: Math.round(recencyPart * 100),
    recentExams: exams.sample
  };
}

export function levelInfo(state, lessons) {
  const comp = completion(state, lessons);
  const accuracy = overallAccuracy(state) ?? 0;
  const exams = recentExamSummary(state);
  const recent = examSessions(state).slice(-5);
  const recentPassed = recent.filter((exam) => exam.passed).length;
  const seen = totalAnswered(state);
  const examReady = exams.sample >= 3 && recentPassed >= 2 && exams.weightedRatio >= 0.9 && exams.passRate >= 0.6;

  if (comp >= 0.9 && accuracy >= 0.85 && examReady) {
    return { level: 4, name: 'Preparazione all’esame', short: 'Livello 4', description: 'Sei pronta: mantieni il ritmo con simulazioni complete.', next: 'Fai una simulazione d’esame a giorni alterni.' };
  }
  if (comp >= 0.6 && accuracy >= 0.72 && (recent.length || seen >= 30)) {
    return { level: 3, name: 'Avanzato', short: 'Livello 3', description: 'Affronti domande simili a quelle dell’esame. Rifinisci i dettagli.', next: 'Completa le lezioni rimaste e prova l’esame completo.' };
  }
  if ((comp >= 0.25 || seen >= 30) && accuracy >= 0.55) {
    return { level: 2, name: 'Intermedio', short: 'Livello 2', description: 'Le basi ci sono. Ora aggiungi situazioni pratiche e quiz da 10.', next: 'Allenati sui 3 argomenti più deboli.' };
  }
  return { level: 1, name: 'Principiante', short: 'Livello 1', description: 'Parti dalle basi: lezioni brevi, quiz da 5 e spiegazioni.', next: 'Completa le prime 3 lezioni e un quiz rapido.' };
}

export function dailyProgress(state, goal = 10, ts = Date.now()) {
  const day = dayKey(ts);
  const activity = state.activity[day] || { questions: 0, lessons: 0, minutes: 0 };
  return {
    done: activity.questions,
    goal: Math.max(1, goal),
    ratio: clamp(activity.questions / Math.max(1, goal), 0, 1),
    lessons: activity.lessons,
    minutes: activity.minutes
  };
}

export function topicBreakdown(state, topics) {
  return topics.map((topic) => {
    const stat = state.topicStats[topic.id] || { seen: 0, correct: 0, wrong: 0, lastSeen: null };
    return {
      ...topic,
      seen: stat.seen,
      correct: stat.correct,
      wrong: stat.wrong,
      accuracy: accuracyOf(stat),
      mastery: masteryOf(stat),
      lastSeen: stat.lastSeen
    };
  });
}

export function weakTopics(state, topics, limit = 3) {
  const rows = topicBreakdown(state, topics)
    .filter((row) => row.seen >= 3)
    .sort((a, b) => (a.accuracy ?? 1) - (b.accuracy ?? 1));
  return rows.slice(0, limit);
}

export function recommendedLesson(state, lessons) {
  if (!lessons.length) return null;
  const started = lessons.find((lesson) => state.lessons[lesson.id]?.status === 'started');
  if (started) return { lesson: started, reason: 'Riprendi da dove avevi lasciato.' };

  const weak = weakTopics(state, lessons.map((l) => ({ id: l.topic, label: l.topicLabel || l.topic })), 1)[0];
  if (weak) {
    const match = lessons.find((lesson) => lesson.topic === weak.id);
    if (match) return { lesson: match, reason: `Rinforza «${weak.label}»: precisione ${Math.round((weak.accuracy || 0) * 100)}%.` };
  }

  const next = lessons.find((lesson) => state.lessons[lesson.id]?.status !== 'done');
  if (next) return { lesson: next, reason: 'È il prossimo passo del tuo percorso.' };

  return { lesson: lessons[lessons.length - 1], reason: 'Ripassa l’ultimo modulo per consolidare.' };
}

export function studyPlan(state, lessons, topics) {
  const rec = recommendedLesson(state, lessons);
  const weak = weakTopics(state, topics, 1)[0];
  const daily = dailyProgress(state, state.settings.dailyGoal);
  const due = dueCount(state);
  const plan = [];

  if (due) {
    plan.push({
      kind: 'review',
      icon: 'clock',
      title: `Ripasso programmato: ${due} ${due === 1 ? 'domanda' : 'domande'}`,
      detail: 'Sono arrivate le revisioni previste dal tuo piano di memoria.',
      action: 'Ripassa ora',
      href: '#/quiz/avvia/programmato'
    });
  }

  if (rec) {
    plan.push({
      kind: 'lesson',
      icon: 'book',
      title: rec.lesson.title,
      detail: rec.reason,
      action: 'Apri la lezione',
      href: `#/lezione/${rec.lesson.id}`
    });
  }

  if (weak) {
    plan.push({
      kind: 'quiz',
      icon: 'target',
      title: `Quiz mirato: ${weak.label}`,
      detail: `Precisione attuale ${Math.round((weak.accuracy || 0) * 100)}% · ${weak.seen} domande svolte`,
      action: 'Allena l’argomento',
      href: `#/quiz/avvia/argomento/${weak.id}`
    });
  } else {
    plan.push({
      kind: 'quiz',
      icon: 'target',
      title: 'Quiz rapido da 5 domande',
      detail: 'Un assaggio veloce per scaldare la memoria.',
      action: 'Inizia il quiz',
      href: '#/quiz/avvia/rapido'
    });
  }

  if (daily.done < daily.goal) {
    plan.push({
      kind: 'goal',
      icon: 'flame',
      title: `Ti mancano ${daily.goal - daily.done} domande per l’obiettivo`,
      detail: `Obiettivo giornaliero: ${daily.goal} domande.`,
      action: 'Continua ad allenarti',
      href: '#/allenati'
    });
  } else {
    plan.push({
      kind: 'exam',
      icon: 'award',
      title: 'Obiettivo di oggi raggiunto',
      detail: 'Se ti senti pronta, mettiti alla prova con una simulazione.',
      action: 'Vai all’esame',
      href: '#/esame'
    });
  }

  return plan;
}

export function sessionTrend(state, limit = 12) {
  return state.sessions.slice(-limit).map((session) => ({
    id: session.id,
    at: session.at,
    type: session.type,
    ratio: session.total ? session.correct / session.total : 0,
    correct: session.correct,
    total: session.total
  }));
}

export function weeklyActivity(state, days = 7, from = Date.now()) {
  return lastNDays(days, from).map((day) => ({
    day,
    ...(state.activity[day] || { questions: 0, lessons: 0, minutes: 0 })
  }));
}

export function examStats(state) {
  const exams = examSessions(state);
  const passed = exams.filter((exam) => exam.passed).length;
  return { total: exams.length, passed, failed: exams.length - passed };
}

export function suggestedReview(state, lessons, limit = 3) {
  const weak = weakTopics(state, lessons.map((l) => ({ id: l.topic, label: l.topicLabel || l.topic })), limit);
  if (!weak.length) {
    return lessons.filter((lesson) => state.lessons[lesson.id]?.status !== 'done').slice(0, limit);
  }
  return weak
    .map((topic) => lessons.find((lesson) => lesson.topic === topic.id))
    .filter(Boolean)
    .slice(0, limit);
}
