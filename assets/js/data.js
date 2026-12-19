import { getImportedBank } from './db.js';
import { mergeBanks } from './core/import.js';
import { normalizeText } from './core/format.js';

export const data = {
  loaded: false,
  config: null,
  parts: [],
  topics: [],
  lessons: [],
  lessonById: new Map(),
  signs: [],
  signById: new Map(),
  signCategories: [],
  questions: [],
  builtinQuestions: [],
  officialQuestions: [],
  examQuestions: [],
  officialMeta: null,
  explanationMeta: null,
  explanations: {},
  explanationsLoaded: false,
  explanationsPromise: null,
  scenarios: [],
  scenarioById: new Map(),
  scenarioMeta: null,
  importedRecord: null,
  bankMeta: null,
  assetCatalog: null,
  sourceCounts: { original: 0, official: 0, imported: 0 }
};

async function fetchJSON(url) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Impossibile caricare ${url} (${response.status})`);
  return response.json();
}

async function fetchOptionalJSON(url, fallback) {
  try {
    return await fetchJSON(url);
  } catch {
    return fallback;
  }
}

function titleCase(value) {
  return String(value || '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function buildTopics(configTopics, questions) {
  const map = new Map();
  for (const topic of configTopics) {
    map.set(topic.id, { ...topic, dynamic: false });
  }
  for (const question of questions) {
    if (!map.has(question.topic)) {
      map.set(question.topic, {
        id: question.topic,
        label: question.topicLabel || titleCase(question.topic),
        short: question.topicLabel || titleCase(question.topic),
        icon: 'book',
        part: 0,
        dynamic: true
      });
    }
  }
  return [...map.values()];
}

function countSources(questions) {
  const counts = { original: 0, official: 0, imported: 0 };
  for (const question of questions) {
    const source = String(question.source || 'original');
    if (['official', 'ministeriale', 'ufficiale'].includes(source)) counts.official += 1;
    else if (source === 'imported') counts.imported += 1;
    else counts.original += 1;
  }
  return counts;
}

export async function loadData() {
  const [config, index, bank, officialBank, explanationMetaBank, signData, assetCatalog, scenarioData] = await Promise.all([
    fetchJSON('./data/config/app.json'),
    fetchJSON('./data/lessons/index.json'),
    fetchJSON('./data/quizzes/bank.json'),
    fetchJSON('./data/quizzes/official.json'),
    fetchOptionalJSON('./data/quizzes/explanations-meta.json', { coverage: {} }),
    fetchJSON('./data/signs/signs.json'),
    fetchJSON('./data/assets/catalog.json'),
    fetchJSON('./data/scenarios/scenarios.json')
  ]);

  const lessons = await Promise.all((index.files || []).map((file) => fetchJSON(`./data/lessons/${file}`)));
  lessons.sort((a, b) => a.order - b.order);

  data.config = config;
  data.parts = config.parts || [];
  data.lessons = lessons;
  data.lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  const officialQuestions = (officialBank.questions || []).map((question) => ({ ...question }));
  const originalQuestions = bank.questions || [];
  const questionImagesEnabled = config.questionImagesEnabled !== false;
  const publicQuestions = (questions) => questionImagesEnabled
    ? questions
    : questions.filter((question) => !question.image);
  const activeOfficial = publicQuestions(officialQuestions);
  const activeOriginal = publicQuestions(originalQuestions);
  data.officialQuestions = officialQuestions;
  data.officialMeta = {
    source: officialBank.source || 'official',
    sourceVersion: officialBank.sourceVersion || 'listato-ufficiale',
    updatedAt: officialBank.updatedAt || config.contentUpdated,
    downloadedAt: officialBank.downloadedAt || null,
    sourceUrl: officialBank.sourceUrl || null,
    count: officialQuestions.length,
    activeCount: activeOfficial.length,
    imagesEnabled: questionImagesEnabled,
    title: officialBank.title || 'Listato ufficiale patente A/B',
    notice: officialBank.notice || ''
  };
  const explanationCoverage = explanationMetaBank.coverage || {};
  data.explanationMeta = {
    version: explanationMetaBank.version || null,
    updatedAt: explanationMetaBank.updatedAt || null,
    scope: explanationMetaBank.scope || [],
    source: explanationMetaBank.source || 'editorial',
    notice: explanationMetaBank.notice || '',
    count: explanationCoverage.explained || 0,
    activeCount: explanationCoverage.explained || 0,
    verified: explanationCoverage.verified || 0,
    synthetic: explanationCoverage.synthetic || 0,
    retrieval: explanationCoverage.retrieved || 0,
    moduleLink: explanationCoverage.moduleLink || 0,
    coverage: activeOfficial.length ? (explanationCoverage.explained || 0) / activeOfficial.length : 0
  };
  data.builtinQuestions = [...activeOfficial, ...activeOriginal];
  data.bankMeta = {
    source: 'official+original',
    sourceVersion: `${data.officialMeta.sourceVersion} · ${bank.sourceVersion || config.version}`,
    updatedAt: data.officialMeta.updatedAt || bank.updatedAt || config.contentUpdated,
    count: data.builtinQuestions.length,
    officialCount: activeOfficial.length,
    archiveOfficialCount: officialQuestions.length,
    originalCount: activeOriginal.length,
    imagesEnabled: questionImagesEnabled,
    title: 'Listato ufficiale + didattica originale'
  };
  data.signs = signData.signs || [];
  data.signById = new Map(data.signs.map((sign) => [sign.id, sign]));
  data.signCategories = signData.categories || [];
  data.assetCatalog = assetCatalog;
  data.scenarios = scenarioData.scenarios || [];
  data.scenarioById = new Map(data.scenarios.map((scenario) => [scenario.id, scenario]));
  data.scenarioMeta = {
    version: scenarioData.version || config.version,
    updatedAt: scenarioData.updatedAt || config.contentUpdated,
    source: scenarioData.source || 'original',
    title: scenarioData.title || 'Scenari di guida',
    notice: scenarioData.notice || '',
    count: data.scenarios.length
  };

  await refreshImported();

  for (const lesson of data.lessons) {
    const topic = config.topics.find((item) => item.id === lesson.topic);
    lesson.topicLabel = topic?.label || lesson.topic;
  }

  data.loaded = true;
  return data;
}

function applyExplanations(questions = []) {
  for (const question of questions) {
    const entry = data.explanations[question.id];
    if (!entry?.text) continue;
    Object.assign(question, {
      editorialExplanation: entry.text,
      explanationSource: entry.source || 'editorial',
      explanationStatus: entry.status || 'draft',
      explanationMethod: entry.method || null,
      explanationMatchScore: entry.matchScore ?? null,
      explanationMatchScope: entry.matchScope || null,
      normRefs: Array.isArray(entry.normRefs) ? entry.normRefs : [],
      explanationReviewedAt: entry.reviewedAt || null
    });
  }
}

export async function loadExplanations() {
  if (data.explanationsLoaded) return data.explanations;
  if (data.explanationsPromise) return data.explanationsPromise;
  data.explanationsPromise = fetchJSON('./data/quizzes/explanations.json')
    .then((bank) => {
      data.explanations = bank.explanations || {};
      applyExplanations(data.officialQuestions);
      applyExplanations(data.questions);
      applyExplanations(data.examQuestions);
      data.explanationsLoaded = true;
      const entries = Object.values(data.explanations);
      const activeCount = data.officialQuestions.filter((question) => question.editorialExplanation).length;
      data.explanationMeta = {
        ...data.explanationMeta,
        version: bank.version || data.explanationMeta?.version,
        updatedAt: bank.updatedAt || data.explanationMeta?.updatedAt,
        scope: bank.scope || data.explanationMeta?.scope,
        source: bank.source || 'editorial',
        notice: bank.notice || '',
        count: entries.length,
        activeCount,
        verified: entries.filter((entry) => entry.status === 'verified').length,
        synthetic: entries.filter((entry) => entry.status === 'synthetic').length,
        retrieval: entries.filter((entry) => entry.method === 'retrieval').length,
        moduleLink: entries.filter((entry) => entry.method === 'module-link').length,
        coverage: data.officialQuestions.length ? activeCount / data.officialQuestions.length : 0
      };
      return data.explanations;
    })
    .catch((error) => {
      data.explanationsPromise = null;
      console.warn('Spiegazioni non caricate', error);
      return {};
    });
  return data.explanationsPromise;
}

export async function refreshImported() {
  const record = await getImportedBank();
  data.importedRecord = record || null;
  const importedQuestions = record?.questions || [];
  const merged = mergeBanks(data.builtinQuestions, importedQuestions);
  if (data.config?.questionImagesEnabled === false) {
    merged.questions = merged.questions.filter((question) => !question.image);
  }
  const lessonIdByTopic = new Map(data.lessons.map((lesson) => [lesson.topic, lesson.id]));
  const withLessonLink = (question) => {
    if (question.lessonId && data.lessonById.has(question.lessonId)) return question;
    const fallback = lessonIdByTopic.get(question.topic) || null;
    return { ...question, lessonId: fallback };
  };
  merged.questions = merged.questions.map(withLessonLink);
  data.questions = merged.questions;
  if (data.explanationsLoaded) applyExplanations(data.questions);
  data.questionsById = new Map(data.questions.map((question) => [question.id, question]));
  data.sourceCounts = countSources(data.questions);
  data.examQuestions = data.questions.filter((question) => ['official', 'ministeriale', 'ufficiale'].includes(String(question.source || '')));
  if (!data.examQuestions.length) data.examQuestions = data.questions.slice();
  data.topics = buildTopics(data.config?.topics || [], data.questions);
  return merged;
}

export function topicById(id) {
  return data.topics.find((topic) => topic.id === id) || null;
}

export function topicLabel(id) {
  return topicById(id)?.short || topicById(id)?.label || titleCase(id);
}

export function lessonByTopic(topicId) {
  return data.lessons.find((lesson) => lesson.topic === topicId) || null;
}

export function lessonsByPart(partId) {
  return data.lessons.filter((lesson) => lesson.part === partId);
}

export function questionsByTopic(topicId) {
  return data.questions.filter((question) => question.topic === topicId);
}

export function getQuestion(id) {
  return data.questionsById?.get(id) || null;
}

export function searchLessons(query) {
  const needle = normalizeText(query);
  if (!needle) return data.lessons;
  return data.lessons.filter((lesson) => {
    const haystack = normalizeText([lesson.title, lesson.subtitle, lesson.topicLabel, ...(lesson.keywords || [])].join(' '));
    return needle.split(' ').every((word) => haystack.includes(word));
  });
}

export function searchSigns(query, category = null) {
  const needle = normalizeText(query);
  let list = category ? data.signs.filter((sign) => sign.category === category) : data.signs;
  if (!needle) return list;
  return list.filter((sign) => {
    const haystack = normalizeText([sign.name, sign.meaning, sign.behavior, sign.categoryLabel, ...(sign.keywords || [])].join(' '));
    return needle.split(' ').every((word) => haystack.includes(word));
  });
}

export function signCategoryLabel(id) {
  return data.signCategories.find((category) => category.id === id)?.label || id;
}

export function bankInfo() {
  return {
    builtin: data.bankMeta,
    official: data.officialMeta,
    original: {
      count: data.bankMeta?.originalCount || 0,
      sourceVersion: data.bankMeta?.sourceVersion || ''
    },
    imported: data.importedRecord
      ? {
          count: data.importedRecord.questions?.length || 0,
          source: data.importedRecord.meta?.source || 'imported',
          sourceVersion: data.importedRecord.meta?.sourceVersion || 'importata',
          importedAt: data.importedRecord.importedAt
        }
      : null,
    counts: data.sourceCounts,
    explanations: data.explanationMeta,
    total: data.questions.length
  };
}
