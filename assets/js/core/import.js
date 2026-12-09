import { normalizeText } from './format.js';

const TRUTHY = new Set(['v', 'vero', 'true', '1', 'si', 'sì', 'yes']);
const FALSY = new Set(['f', 'falso', 'false', '0', 'no']);

function parseAnswer(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1 ? true : value === 0 ? false : null;
  if (typeof value === 'string') {
    const key = normalizeText(value);
    if (TRUTHY.has(key)) return true;
    if (FALSY.has(key)) return false;
  }
  return null;
}

export function slugifyTopic(value) {
  const normalized = normalizeText(value);
  if (!normalized) return 'altro';
  return normalized.replace(/\s+/g, '-').slice(0, 60);
}

export function normalizeQuestion(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const question = raw.question ?? raw.domanda ?? raw.testo ?? raw.q;
  const answer = parseAnswer(raw.answer ?? raw.risposta ?? raw.correct ?? raw.esito);
  const explanation = raw.explanation ?? raw.spiegazione ?? raw.motivazione ?? '';
  if (!question || typeof question !== 'string' || !question.trim()) return null;
  if (answer === null) return null;

  const topicRaw = raw.topic ?? raw.argomento ?? raw.categoria ?? 'altro';
  const difficultyRaw = normalizeText(raw.difficulty ?? raw.difficolta ?? raw.livello ?? 'medium');
  const difficulty = ['easy', 'facile'].includes(difficultyRaw)
    ? 'easy'
    : ['hard', 'difficile'].includes(difficultyRaw)
      ? 'hard'
      : 'medium';

  const source = raw.source ?? raw.fonte ?? 'imported';
  const id = String(raw.id ?? raw.code ?? raw.codice ?? `IMP-${index + 1}`).trim();

  return {
    id,
    topic: slugifyTopic(topicRaw),
    topicLabel: typeof raw.topicLabel === 'string' ? raw.topicLabel : undefined,
    difficulty,
    question: question.trim(),
    image: typeof raw.image === 'string' ? raw.image : null,
    answer,
    explanation: String(explanation || 'Spiegazione non fornita dalla fonte importata.').trim(),
    whyWrong: String(raw.whyWrong ?? raw.percheErrata ?? raw.spiegazioneAlternativa ?? '').trim() || null,
    source: String(source),
    sourceVersion: String(raw.sourceVersion ?? raw.versione ?? 'importata'),
    tags: Array.isArray(raw.tags) ? raw.tags.filter((t) => typeof t === 'string') : [],
    lessonId: typeof raw.lessonId === 'string' ? raw.lessonId : undefined
  };
}

export function validateBank(payload, { max = 20000 } = {}) {
  const errors = [];
  let list = null;
  let meta = {};

  if (Array.isArray(payload)) list = payload;
  else if (payload && typeof payload === 'object') {
    list = payload.questions ?? payload.domande ?? payload.quiz ?? payload.data ?? null;
    meta = {
      source: payload.source ?? payload.fonte ?? 'imported',
      sourceVersion: payload.sourceVersion ?? payload.versione ?? 'importata',
      updatedAt: payload.updatedAt ?? payload.aggiornato ?? null
    };
  }

  if (!Array.isArray(list)) {
    return { ok: false, error: 'Formato non riconosciuto: serve un array di domande o un oggetto con la proprietà "questions".', questions: [] };
  }
  if (list.length === 0) {
    return { ok: false, error: 'Il file non contiene domande.', questions: [] };
  }
  if (list.length > max) {
    return { ok: false, error: `Il file contiene troppe domande (${list.length}). Limite: ${max}.`, questions: [] };
  }

  const seen = new Set();
  const questions = [];
  list.forEach((raw, index) => {
    const normalized = normalizeQuestion(raw, index);
    if (!normalized) {
      errors.push(`Domanda ${index + 1}: manca il testo o la risposta Vero/Falso.`);
      return;
    }
    let id = normalized.id;
    while (seen.has(id)) id = `${normalized.id}-${index + 1}`;
    seen.add(id);
    questions.push({ ...normalized, id });
  });

  if (!questions.length) {
    return { ok: false, error: 'Nessuna domanda valida trovata nel file.', errors, questions: [] };
  }

  return {
    ok: true,
    questions,
    errors,
    meta: {
      source: meta.source || questions[0].source || 'imported',
      sourceVersion: meta.sourceVersion || questions[0].sourceVersion || 'importata',
      updatedAt: meta.updatedAt || null,
      count: questions.length
    }
  };
}

export function mergeBanks(base, extra) {
  const used = new Set(base.map((q) => q.id));
  const merged = base.slice();
  let renamed = 0;
  for (const question of extra) {
    let id = question.id;
    if (used.has(id)) {
      id = `IMP-${id}`;
      renamed += 1;
      let n = 2;
      while (used.has(id)) id = `IMP-${question.id}-${n++}`;
    }
    used.add(id);
    merged.push(id === question.id ? question : { ...question, id });
  }
  return { questions: merged, renamed };
}
