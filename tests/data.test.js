import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildExam } from '../assets/js/core/exam.js';
import { seededRng } from '../assets/js/core/rng.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const config = readJSON('data/config/app.json');
const index = readJSON('data/lessons/index.json');
const lessons = index.files.map((file) => readJSON(`data/lessons/${file}`));
const bank = readJSON('data/quizzes/bank.json');
const official = readJSON('data/quizzes/official.json');
const signsData = readJSON('data/signs/signs.json');
const manifest = readJSON('manifest.json');

test('la configurazione definisce 25 argomenti e 4 parti', () => {
  assert.equal(config.topics.length, 25);
  assert.equal(config.parts.length, 4);
  assert.equal(config.exam.questions, 30);
  assert.equal(config.exam.minutes, 20);
  assert.equal(config.exam.maxErrors, 3);
  assert.equal(new Set(config.topics.map((topic) => topic.id)).size, 25);
});

test('esistono 25 moduli con ordine e id coerenti', () => {
  assert.equal(lessons.length, 25);
  assert.deepEqual(lessons.map((lesson) => lesson.order), Array.from({ length: 25 }, (_, i) => i + 1));
  assert.equal(new Set(lessons.map((lesson) => lesson.id)).size, 25);
  assert.equal(new Set(lessons.map((lesson) => lesson.topic)).size, 25);
});

test('ogni modulo ha struttura didattica completa', () => {
  const requiredKinds = ['intro', 'concept', 'errors', 'trick', 'summary'];
  for (const lesson of lessons) {
    assert.ok(lesson.title.length > 5, `${lesson.id}: titolo`);
    assert.ok(lesson.subtitle.length > 10, `${lesson.id}: sottotitolo`);
    assert.ok(lesson.objectives.length >= 2, `${lesson.id}: obiettivi`);
    assert.ok(lesson.miniQuiz.length === 5, `${lesson.id}: mini quiz`);
    assert.ok(lesson.minutes > 0, `${lesson.id}: durata`);
    for (const kind of requiredKinds) {
      assert.ok(lesson.sections.some((section) => section.kind === kind), `${lesson.id}: manca ${kind}`);
    }
    const text = lesson.sections.map((section) => section.html || '').join(' ');
    assert.ok(text.length > 1200, `${lesson.id}: contenuto troppo breve (${text.length})`);
    assert.ok(!/lorem ipsum|\bTODO\b|\bplaceholder\b/i.test(text), `${lesson.id}: segnaposto`);
  }
});

test('i moduli coprono esattamente gli argomenti della configurazione', () => {
  const configTopics = new Set(config.topics.map((topic) => topic.id));
  for (const lesson of lessons) {
    assert.ok(configTopics.has(lesson.topic), `${lesson.id}: argomento sconosciuto ${lesson.topic}`);
  }
  assert.deepEqual(new Set(lessons.map((lesson) => lesson.topic)), configTopics);
});

test('la banca dati contiene 305 domande originali, almeno 12 per argomento', () => {
  assert.equal(bank.questions.length, 305);
  assert.equal(bank.source, 'original');
  const counts = new Map();
  for (const question of bank.questions) {
    counts.set(question.topic, (counts.get(question.topic) || 0) + 1);
  }
  assert.equal(counts.size, 25);
  for (const [topic, count] of counts) {
    assert.ok(count >= 12, `${topic}: solo ${count} domande`);
    assert.ok(count <= 14, `${topic}: troppe ${count} domande`);
  }
});

test('le correzioni normative 1.6.1 sono applicate', () => {
  const lesson = (id) => lessons.find((item) => item.id === id);
  const text = (id) => lesson(id).sections.map((section) => section.html || '').join(' ');

  const l13 = text('L13');
  assert.match(l13, /105 kW/);
  assert.match(l13, /primi tre anni/);
  assert.match(l13, /14 dicembre 2024/);
  assert.doesNotMatch(l13, /105 kW[^<]{0,80}12 mesi/i);

  const l23 = text('L23');
  assert.match(l23, /revisione della patente/);
  assert.match(l23, /non viene revocata automaticamente/);
  assert.match(l23, /meno di 20 punti/);
  assert.doesNotMatch(l23, /punti arrivano a zero, la patente viene revocata/i);

  const l05 = text('L05');
  assert.match(l05, /Non esiste una distanza generale di 5 metri dalle strisce/);
  assert.match(l05, /prolungamento del bordo più vicino/);
  assert.doesNotMatch(l05, /5 metri da incroci, attraversamenti pedonali, curve e dossi/i);

  const q5 = bank.questions.find((question) => question.id === 'Q-SOS-05');
  const q6 = bank.questions.find((question) => question.id === 'Q-SOS-06');
  assert.match(q5.question, /strisce pedonali/);
  assert.equal(q5.answer, true);
  assert.match(q6.question, /quando gli spazi non sono delimitati/);
  assert.equal(q6.answer, true);
});

test('le correzioni normative 1.6.2 sono applicate', () => {
  const lesson = (id) => lessons.find((item) => item.id === id);
  const text = (id) => lesson(id).sections.map((section) => section.html || '').join(' ');

  const l24 = text('L24');
  assert.match(l24, /sentenza n\. 10\/2026/);
  assert.match(l24, /liquidi corporei/);
  assert.match(l24, /assuntore medio/);
  assert.match(l24, /non basta una positività qualsiasi/);
  assert.ok(lesson('L24').references.some((ref) => /10\/2026/.test(ref.label)));

  const l23 = text('L23');
  assert.match(l23, /4\.250 kg/);
  assert.match(l23, /almeno due anni/);
  assert.match(l23, /senza rimorchio/);
  assert.match(l23, /trasporto di merci/);
  assert.match(l23, /batterie o dei serbatoi/);
  assert.match(l23, /6\.450\.000/);
  assert.match(l23, /1\.300\.000/);
  assert.match(l23, /contrassegno cartaceo/);
  assert.match(l23, /certificato di assicurazione/);
  assert.doesNotMatch(l23, /774\.685/);

  const qVel = bank.questions.find((question) => question.id === 'Q-VEL-05');
  assert.match(qVel.explanation, /primi tre anni/);
  assert.match(qVel.explanation, /non soltanto per i primi dodici mesi/);
  assert.doesNotMatch(qVel.explanation, /Nei primi 12 mesi il limite di potenza massima/);

  const qGui = bank.questions.find((question) => question.id === 'Q-GUI-04');
  assert.match(qGui.explanation, /10\/2026/);
  assert.match(qGui.explanation, /liquidi corporei/);
  assert.match(qGui.explanation, /assuntore medio/);
});

test('la banca ufficiale contiene il listato A/B aggiornato', () => {
  assert.equal(official.source, 'official');
  assert.match(official.sourceVersion, /30\/10\/2026/);
  assert.equal(official.updatedAt, '2026-10-30');
  assert.equal(official.sourcePageUpdatedAt, '2026-10-30');
  assert.equal(official.sourceDocumentDate, '2026-10-29');
  assert.match(official.sourceDocument, /Conseguimento A-B Italiano\.pdf/);
  assert.match(official.sourceDocumentUrl, /^https:\/\//);
  assert.match(official.sourceDocumentSha256, /^[a-f0-9]{64}$/);
  assert.equal(official.sourceDocumentPages, 586);
  assert.equal(official.verifiedAt, '2026-12-10');
  assert.equal(official.verification.jsonQuestions, 7011);
  assert.equal(official.verification.pdfQuestions, 7011);
  assert.equal(official.verification.textMismatches, 0);
  assert.equal(official.verification.answerMismatches, 0);
  assert.equal(official.verification.missing, 0);
  assert.equal(official.verification.identicalPdfText, true);
  assert.ok(official.questions.length >= 7000, `solo ${official.questions.length} domande`);
  const ids = new Set();
  const topics = new Set();
  let withImage = 0;
  for (const question of official.questions) {
    assert.ok(question.id && !ids.has(question.id), `id duplicato: ${question.id}`);
    ids.add(question.id);
    assert.equal(typeof question.answer, 'boolean', `${question.id}: risposta`);
    assert.ok(question.question.length > 10, `${question.id}: testo`);
    assert.equal(question.source, 'official', `${question.id}: fonte`);
    assert.ok(question.sourceVersion, `${question.id}: versione`);
    assert.ok(config.topics.some((topic) => topic.id === question.topic), `${question.id}: argomento ${question.topic}`);
    topics.add(question.topic);
    if (question.image) {
      withImage += 1;
      assert.ok(question.image.startsWith('assets/images/official/'), `${question.id}: figura fuori archivio ${question.image}`);
      assert.ok(fs.existsSync(path.join(root, question.image.replace(/^\//, ''))), `${question.id}: immagine mancante ${question.image}`);
    }
    if (question.lessonId) {
      assert.ok(lessons.some((lesson) => lesson.id === question.lessonId), `${question.id}: lezione ${question.lessonId}`);
    }
  }
  assert.equal(topics.size, 25);
  assert.ok(withImage >= 3800, `solo ${withImage} domande con immagine`);
});

test('la banca ufficiale non contiene duplicati testo+immagine', () => {
  const keys = new Set();
  for (const question of official.questions) {
    const key = `${question.question.trim().toLowerCase()}|${question.image || ''}`;
    assert.ok(!keys.has(key), `duplicato: ${question.id}`);
    keys.add(key);
  }
});

test('ogni domanda ha campi validi e spiegazione verificabile', () => {
  const ids = new Set();
  for (const question of bank.questions) {
    assert.ok(question.id && !ids.has(question.id), `id duplicato: ${question.id}`);
    ids.add(question.id);
    assert.equal(typeof question.answer, 'boolean', `${question.id}: risposta`);
    assert.ok(question.question.length > 10, `${question.id}: testo`);
    assert.ok(question.explanation.length > 15, `${question.id}: spiegazione`);
    assert.ok(question.whyWrong.length > 10, `${question.id}: perché errata`);
    assert.ok(['easy', 'medium', 'hard'].includes(question.difficulty), `${question.id}: difficoltà`);
    assert.equal(question.source, 'original', `${question.id}: fonte`);
    assert.ok(question.sourceVersion, `${question.id}: versione`);
  }
});

test('tutte le domande originali sono collegate alla lezione del loro argomento', () => {
  const lessonByTopic = new Map(lessons.map((lesson) => [lesson.topic, lesson.id]));
  assert.equal(bank.questions.length, 305);
  for (const question of bank.questions) {
    assert.ok(question.lessonId, `${question.id}: lessonId mancante`);
    assert.equal(question.lessonId, lessonByTopic.get(question.topic), `${question.id}: lezione non coerente con ${question.topic}`);
    assert.ok(lessons.some((lesson) => lesson.id === question.lessonId), `${question.id}: lezione inesistente`);
  }
});

test('non ci sono domande duplicate nel testo', () => {
  const texts = bank.questions.map((question) => question.question.trim().toLowerCase());
  assert.equal(new Set(texts).size, texts.length);
});

test('i mini quiz dei moduli puntano a domande esistenti', () => {
  const ids = new Set(bank.questions.map((question) => question.id));
  for (const lesson of lessons) {
    for (const id of lesson.miniQuiz) assert.ok(ids.has(id), `${lesson.id}: ${id} mancante`);
  }
});

test('l’enciclopedia contiene segnali completi per tutte le categorie', () => {
  assert.ok(signsData.signs.length >= 250, `solo ${signsData.signs.length} segnali`);
  assert.equal(signsData.categories.length, 12);
  const categories = new Set(signsData.categories.map((category) => category.id));
  const used = new Set();
  const ids = new Set();
  for (const sign of signsData.signs) {
    assert.ok(!ids.has(sign.id), `id segnale duplicato: ${sign.id}`);
    ids.add(sign.id);
    used.add(sign.category);
    assert.ok(categories.has(sign.category), `${sign.id}: categoria`);
    assert.ok(sign.name && sign.shape && sign.symbol, `${sign.id}: dati base`);
    assert.ok(sign.meaning.length > 10, `${sign.id}: significato`);
    assert.ok(sign.behavior.length > 10, `${sign.id}: comportamento`);
    assert.ok(sign.example.length > 10, `${sign.id}: esempio`);
    assert.ok(Array.isArray(sign.mistakes) && sign.mistakes.length, `${sign.id}: errori tipici`);
    if (sign.lesson) {
      assert.ok(lessons.some((lesson) => lesson.id === sign.lesson), `${sign.id}: lezione ${sign.lesson}`);
    }
    if (sign.officialImage) {
      assert.ok(fs.existsSync(path.join(root, sign.officialImage.replace(/^\//, ''))), `${sign.id}: immagine ufficiale mancante`);
    }
  }
  assert.deepEqual(used, categories);
  assert.ok(signsData.signs.filter((sign) => sign.officialImage).length >= 200, 'troppe poche immagini ufficiali nei segnali');
  const spie = signsData.signs.filter((sign) => sign.category === 'spie');
  assert.ok(spie.length >= 20, `solo ${spie.length} spie`);
  for (const sign of spie) assert.ok(sign.lightColor && sign.shape === 'warning-light', `${sign.id}: colore o forma spia`);
  const incroci = signsData.signs.filter((sign) => sign.category === 'incroci');
  assert.ok(incroci.length >= 5, `solo ${incroci.length} segnali di incrocio`);
  const signMap = readJSON('data/assets/sign-map.json');
  const localImages = signsData.signs.filter((sign) => (sign.officialImage || '').startsWith('assets/images/signs/'));
  assert.ok(localImages.length >= 200, `solo ${localImages.length} immagini locali`);
  for (const sign of localImages) {
    assert.ok(fs.existsSync(path.join(root, sign.officialImage)), `${sign.id}: file immagine mancante`);
    assert.ok(signMap[sign.id], `${sign.id}: credito immagine mancante`);
    assert.ok(signMap[sign.id].license, `${sign.id}: licenza immagine mancante`);
  }
  for (const sign of signsData.signs) {
    if (sign.officialImage) assert.ok(fs.existsSync(path.join(root, sign.officialImage)), `${sign.id}: immagine mancante`);
  }
});

test('il manifest PWA punta a icone esistenti', () => {
  assert.equal(manifest.name, 'Gilda Drive License');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.ok(manifest.icons.length >= 3);
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(root, icon.src.replace(/^\.?\//, ''))), `icona mancante: ${icon.src}`);
  }
});

test('la versione app è coerente tra package, configurazione e service worker', () => {
  const pkg = readJSON('package.json');
  const sw = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
  const swVersion = sw.match(/const VERSION = "([^"]+)"/)?.[1];
  assert.equal(pkg.version, config.version);
  assert.ok(swVersion?.startsWith(`${config.version}-`), `service worker: ${swVersion}`);
});

test('il service worker precarica risorse esistenti', () => {
  const sw = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
  const match = sw.match(/const CORE = (\[[\s\S]*?\]);/);
  assert.ok(match, 'CORE non trovato');
  const urls = JSON.parse(match[1]);
  assert.ok(urls.length >= 55, `solo ${urls.length} risorse`);
  for (const url of urls) {
    const rel = url === './' ? 'index.html' : url.replace(/^\.?\//, '');
    assert.ok(fs.existsSync(path.join(root, rel)), `risorsa mancante: ${url}`);
  }
  for (const lesson of index.files) {
    assert.ok(urls.includes(`data/lessons/${lesson}`), `lezione non in cache: ${lesson}`);
  }
  const jsFiles = fs.readdirSync(path.join(root, 'assets/js'), { recursive: true })
    .filter((file) => String(file).endsWith('.js'))
    .map((file) => `assets/js/${String(file).replaceAll('\\', '/')}`);
  for (const file of jsFiles) {
    assert.ok(urls.includes(file), `modulo JS non in cache: ${file}`);
  }
});

test('index.html carica gli asset esistenti', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const refs = [...html.matchAll(/(?:href|src)="(\.\/[^"]+)"/g)].map((match) => match[1]);
  for (const ref of refs) {
    if (ref.startsWith('./#')) continue;
    assert.ok(fs.existsSync(path.join(root, ref.replace(/^\.?\//, ''))), `asset mancante: ${ref}`);
  }
});

test('le date di aggiornamento dei contenuti sono dichiarate', () => {
  assert.match(config.contentUpdated, /^\d{4}-\d{2}-\d{2}$/);
  for (const lesson of lessons) assert.match(lesson.updatedAt, /^\d{4}-\d{2}-\d{2}$/);
});

test('la simulazione usa 30 domande ufficiali uniche e distribuite', () => {
  const exam = buildExam(official.questions, { rng: seededRng(2026) });
  assert.equal(exam.length, 30);
  assert.equal(new Set(exam.map((question) => question.id)).size, 30);
  assert.ok(exam.every((question) => question.source === 'official'));
  assert.ok(new Set(exam.map((question) => question.topic)).size >= 20);
});
