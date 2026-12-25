import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';

const root = process.cwd();
const port = Number(process.env.E2E_PORT || 4173);
const base = `http://127.0.0.1:${port}/`;
const axeSource = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const scenarioBank = JSON.parse(readFileSync('data/scenarios/scenarios.json', 'utf8'));
const routes = ['#/', '#/impara', '#/lezione/L01', '#/lezione/L23', '#/ripassa', '#/scenari', '#/scenari/avvia', '#/allenati', '#/esame', '#/esame/personalizzato', '#/progressi', '#/impostazioni', '#/crediti'];

function findChromium() {
  const candidates = [
    process.env.CHROMIUM_PATH,
    chromium.executablePath(),
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

async function startServer() {
  try {
    const response = await fetch(base);
    if (response.ok) return null;
  } catch {
    // il server non è ancora attivo
  }
  const server = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
  for (let attempt = 0; attempt < 50; attempt += 1) {
    await sleep(100);
    try {
      const response = await fetch(base);
      if (response.ok) return server;
    } catch {
      // attesa
    }
  }
  server.kill();
  throw new Error(`Server statico non avviato sulla porta ${port}`);
}

function collectErrors(page) {
  const errors = [];
  page.on('console', (message) => {
    if (process.env.E2E_TRACE_CONSOLE) console.log(`  [browser ${message.type()}] ${message.text()}`);
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('dialog', (dialog) => dialog.accept());
  return errors;
}

async function openApp(page, hash = '#/') {
  await page.goto(`${base}?e2e=${Date.now()}${hash}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
}

async function onboard(page) {
  if (await page.locator('#onb-name').count()) {
    await page.fill('#onb-name', 'Prova E2E');
    await page.click('[data-start]');
    await page.waitForTimeout(300);
  }
}

async function assertLayout(page, label) {
  const state = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    text: document.getElementById('view')?.innerText.trim() || '',
    headings: document.querySelectorAll('#view h1').length
  }));
  assert.equal(state.overflow, false, `${label}: overflow orizzontale`);
  assert.ok(state.text.length > 20, `${label}: schermata vuota`);
  assert.ok(state.headings > 0, `${label}: manca un h1`);
}

async function assertA11y(page, label) {
  await page.waitForTimeout(400);
  await page.addScriptTag({ content: axeSource });
  const result = await page.evaluate(async () => {
    return axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
  });
  const serious = result.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact));
  assert.equal(serious.length, 0, `${label}: ${serious.map((violation) => `${violation.id} (${violation.nodes.length}) ${violation.nodes.map((node) => node.target.join(' ')).join(' | ')}`).join(', ')}`);
}

async function testRoutes(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  await assertLayout(page, 'dashboard');

  const mobileChrome = await page.evaluate(() => ({
    tabbar: getComputedStyle(document.getElementById('tabbar')).display !== 'none',
    sidebar: getComputedStyle(document.getElementById('sidebar')).display !== 'none'
  }));
  assert.equal(mobileChrome.tabbar, true, 'mobile: tabbar non visibile');
  assert.equal(mobileChrome.sidebar, false, 'mobile: sidebar visibile');

  for (const route of routes) {
    await openApp(page, route);
    await assertLayout(page, route);
    await assertA11y(page, route);
  }

  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('gdl.state.v1'));
    state.settings.theme = 'dark';
    localStorage.setItem('gdl.state.v1', JSON.stringify(state));
  });
  for (const route of routes) {
    await openApp(page, route);
    await assertA11y(page, `${route} (tema scuro)`);
  }

  assert.deepEqual(errors, [], 'errori JavaScript durante la navigazione');
  await context.close();
  console.log('✓ route, responsive mobile e accessibilità chiaro/scuro');
}

async function testDesktop(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  const chrome = await page.evaluate(() => ({
    tabbar: getComputedStyle(document.getElementById('tabbar')).display !== 'none',
    sidebar: getComputedStyle(document.getElementById('sidebar')).display !== 'none'
  }));
  assert.equal(chrome.sidebar, true, 'desktop: sidebar non visibile');
  assert.equal(chrome.tabbar, false, 'desktop: tabbar visibile');
  await assertLayout(page, 'dashboard desktop');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ layout desktop');
}

async function testQuiz(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  await openApp(page, '#/quiz/avvia/rapido');
  assert.equal(await page.locator('.quiz-card').count(), 1, 'quiz non avviato');

  for (let index = 0; index < 5; index += 1) {
    const question = await page.locator('.quiz-q').innerText();
    assert.ok(question.trim().length > 10, `domanda ${index + 1} vuota`);
    const tags = await page.locator('.quiz-tags .badge').allInnerTexts();
    assert.ok(tags.some((tag) => /Ministeriale|Didattica originale/.test(tag)), `domanda ${index + 1}: provenienza non visibile`);
    await page.click('[data-choice="true"]');
    await page.waitForSelector('.feedback');
    const feedback = await page.locator('.feedback').innerText();
    assert.match(feedback, /Risposta (corretta|sbagliata)/);
    assert.match(feedback, /Risposta data/);
    if (index === 0) await assertA11y(page, 'quiz con feedback');
    await page.click('[data-next]');
    if (index < 4) await page.waitForSelector('.quiz-q');
  }

  await page.waitForSelector('#quiz-summary .card');
  const summary = await page.locator('#quiz-summary').innerText();
  assert.match(summary, /corrette su 5/);
  assert.match(summary, /Nuovo quiz/);
  await assertA11y(page, 'riepilogo quiz');
  const quizSessions = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('gdl.state.v1'));
    return state.sessions.filter((session) => session.type === 'quiz').length;
  });
  assert.ok(quizSessions >= 1, 'sessione quiz non salvata');
  await page.waitForFunction(async () => (await window.__GDL__.eventStore.count({ type: 'question_attempt' })) >= 5, null, { timeout: 5000 });
  const quizEvents = await page.evaluate(async () => {
    const attempts = await window.__GDL__.eventStore.all({ type: 'question_attempt' });
    const sessions = await window.__GDL__.eventStore.all({ type: 'learning_session' });
    return {
      attempts: attempts.map((event) => ({ sessionId: event.sessionId, mode: event.mode, responseMs: event.responseMs })),
      sessions: sessions.map((event) => ({ sessionType: event.sessionType, id: event.id }))
    };
  });
  assert.equal(quizEvents.attempts.length, 5, 'tentativi quiz non registrati');
  assert.ok(quizEvents.attempts.every((event) => event.sessionId && event.mode === 'rapido'), 'tentativi quiz senza sessione o modalità');
  assert.ok(quizEvents.attempts.every((event) => Number.isFinite(event.responseMs) && event.responseMs >= 0), 'tempi di risposta quiz non validi');
  assert.ok(quizEvents.sessions.some((event) => event.sessionType === 'quiz' && quizEvents.attempts.some((attempt) => attempt.sessionId === event.id)), 'LearningSession quiz non collegata ai tentativi');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ quiz completo, feedback, spiegazioni, salvataggio e accessibilità');
}

async function testReset(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  await page.evaluate(async () => {
    await window.__GDL__.eventStore.append({
      id: 'e2e-reset-event',
      type: 'question_attempt',
      occurredAt: new Date().toISOString()
    });
  });
  assert.ok(await page.evaluate(async () => (await window.__GDL__.eventStore.count()) > 0), 'evento di prova non creato');

  await openApp(page, '#/impostazioni');
  await page.click('#reset-progress');
  await page.waitForSelector('.modal [data-ok]');
  await page.click('.modal [data-ok]');
  await page.waitForTimeout(1800);
  await page.waitForLoadState('networkidle');
  const result = await page.evaluate(async () => ({
    events: await window.__GDL__.eventStore.count(),
    profile: JSON.parse(localStorage.getItem('gdl.state.v1')).profile.name
  }));
  assert.equal(result.events, 0, 'il reset non ha svuotato l’archivio eventi');
  assert.equal(result.profile, 'Prova E2E', 'il reset ha cancellato il profilo');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ reset progressi: eventi cancellati, profilo preservato');
}

async function testExam(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  await openApp(page, '#/esame/run');
  assert.equal(await page.locator('[data-jump]').count(), 30, 'l’esame non ha 30 domande');

  const timer1 = await page.locator('#exam-timer span').innerText();
  assert.match(timer1, /^\d{2}:\d{2}$/);
  await page.waitForTimeout(1200);
  const timer2 = await page.locator('#exam-timer span').innerText();
  assert.notEqual(timer2, timer1, 'il timer non avanza');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  assert.equal(await page.locator('[data-jump]').count(), 30, 'la prova non riprende dopo il reload');
  const timer3 = await page.locator('#exam-timer span').innerText();
  assert.notEqual(timer3, '20:00', 'il timer è stato azzerato dal reload');

  await page.click('[data-choice="true"]');
  await page.click('#exam-submit');
  await page.waitForSelector('[data-ok]');
  assert.match(await page.locator('.modal').innerText(), /Consegnare/);
  await page.click('[data-ok]');
  await page.waitForFunction(() => location.hash.startsWith('#/esame/esito/'), null, { timeout: 10000 });
  await page.waitForTimeout(400);
  const result = await page.locator('#view').innerText();
  assert.match(result, /ESAME (SUPERATO|NON SUPERATO)/i);
  assert.match(result, /30/);
  await assertA11y(page, 'esito esame');
  const examSessions = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('gdl.state.v1'));
    return state.sessions.filter((session) => session.type === 'exam').length;
  });
  assert.ok(examSessions >= 1, 'sessione esame non salvata');
  await page.waitForFunction(async () => (await window.__GDL__.eventStore.count({ type: 'question_attempt' })) >= 30, null, { timeout: 5000 });
  const examEvents = await page.evaluate(async () => {
    const attempts = await window.__GDL__.eventStore.all({ type: 'question_attempt' });
    const sessions = await window.__GDL__.eventStore.all({ type: 'learning_session' });
    return {
      attempts: attempts.map((event) => ({
        sessionId: event.sessionId,
        mode: event.mode,
        answerGiven: event.answerGiven,
        answerCorrect: event.answerCorrect,
        responseMs: event.responseMs
      })),
      sessions: sessions.map((event) => ({ sessionType: event.sessionType, id: event.id }))
    };
  });
  assert.equal(examEvents.attempts.length, 30, 'tentativi esame non registrati');
  assert.ok(examEvents.attempts.every((event) => event.sessionId && event.mode === 'exam'), 'tentativi esame senza sessione o modalità');
  assert.ok(examEvents.sessions.some((event) => event.sessionType === 'exam' && examEvents.attempts.some((attempt) => attempt.sessionId === event.id)), 'LearningSession esame non collegata ai tentativi');
  const unanswered = examEvents.attempts.filter((event) => event.answerGiven === null);
  assert.equal(unanswered.length, 29, 'le domande non risposte non sono registrate come tali');
  assert.ok(unanswered.every((event) => event.answerCorrect === null && event.responseMs === null), 'una domanda non risposta ha una risposta o un tempo inventati');
  const answered = examEvents.attempts.filter((event) => typeof event.answerGiven === 'boolean');
  assert.equal(answered.length, 1, 'la risposta data non è registrata');
  assert.ok(answered.every((event) => typeof event.answerCorrect === 'boolean'), 'la risposta data non ha una correttezza booleana');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ esame 30 domande, timer persistente, consegna, esito e salvataggio');
}

async function testScenarios(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  await openApp(page, '#/scenari/avvia');
  assert.equal(await page.locator('.scenario-choice').count(), 3, 'lo scenario non ha tre scelte');

  for (let index = 0; index < 5; index += 1) {
    const title = (await page.locator('.quiz-card h2').innerText()).trim();
    const scenario = scenarioBank.scenarios.find((item) => item.title === title);
    assert.ok(scenario, `scenario non trovato: ${title}`);
    const wrong = scenario.choices.find((choice) => choice.id !== scenario.answer).id;
    const choiceId = index === 1 ? wrong : scenario.answer;
    await page.locator(`[data-choice="${choiceId}"]`).click();
    await page.waitForSelector('.feedback');
    const feedback = await page.locator('.feedback').innerText();
    assert.match(feedback, /La scelta corretta è/);
    assert.match(feedback, index === 1 ? /Scelta da rivedere/ : /Scelta corretta/);
    if (index === 0) await assertA11y(page, 'scenario con feedback');
    await page.click('[data-next]');
    await page.waitForTimeout(150);
  }

  await page.waitForTimeout(300);
  const summary = await page.locator('#view').innerText();
  assert.match(summary, /corrette su 5/);
  assert.match(summary, /1 errore/);
  assert.match(await page.locator('.topbar').innerText(), /Riepilogo scenari/);

  await page.click('[data-retry]');
  await page.waitForSelector('.quiz-card');
  assert.match(await page.locator('#scenario-count').innerText(), /^1 \/ 1$/);
  const retryTitle = (await page.locator('.quiz-card h2').innerText()).trim();
  const retryScenario = scenarioBank.scenarios.find((item) => item.title === retryTitle);
  assert.ok(retryScenario);
  await page.locator(`[data-choice="${retryScenario.answer}"]`).click();
  await page.click('[data-next]');
  await page.waitForTimeout(300);
  assert.match(await page.locator('#view').innerText(), /1 corrette su 1/);

  const scenarioSessions = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('gdl.state.v1'));
    return state.sessions.filter((session) => session.type === 'scenario').length;
  });
  assert.ok(scenarioSessions >= 2, 'sessioni scenario non salvate');
  await page.waitForFunction(async () => (await window.__GDL__.eventStore.count({ type: 'scenario_attempt' })) >= 6, null, { timeout: 5000 });
  const scenarioEvents = await page.evaluate(async () => {
    const attempts = await window.__GDL__.eventStore.all({ type: 'scenario_attempt' });
    const sessions = await window.__GDL__.eventStore.all({ type: 'learning_session' });
    return {
      attempts: attempts.map((event) => ({ sessionId: event.sessionId, responseMs: event.responseMs })),
      sessions: sessions.map((event) => ({ sessionType: event.sessionType, id: event.id }))
    };
  });
  assert.equal(scenarioEvents.attempts.length, 6, 'tentativi scenario non registrati');
  assert.ok(scenarioEvents.attempts.every((event) => event.sessionId), 'tentativi scenario senza sessione');
  assert.ok(scenarioEvents.sessions.some((event) => event.sessionType === 'scenario' && scenarioEvents.attempts.some((attempt) => attempt.sessionId === event.id)), 'LearningSession scenario non collegata ai tentativi');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ scenari: risposta corretta/errata, ripasso errori e salvataggio');
}

async function testCustomExam(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  await openApp(page, '#/esame/personalizzato');
  assert.equal(await page.locator('#custom-topic').count(), 1, 'manca il selettore argomento');
  await page.click('[data-count="20"]');
  assert.match(await page.locator('#custom-availability').innerText(), /massimo 2 errori/);
  await page.click('[data-count="30"]');
  assert.match(await page.locator('#custom-availability').innerText(), /massimo 3 errori/);
  await page.click('[data-count="10"]');
  assert.match(await page.locator('#custom-availability').innerText(), /massimo 1 errore/);
  await page.click('[data-minutes="10"]');
  await page.click('#custom-start');
  await page.waitForSelector('#exam-timer');
  assert.equal(await page.locator('[data-jump]').count(), 10, 'la prova personalizzata non ha 10 domande');
  assert.match(await page.locator('.exam-bar').innerText(), /Simulazione personalizzata/);
  assert.match(await page.locator('.exam-bar').innerText(), /Max 1 errore/);
  assert.match(await page.locator('#exam-timer span').innerText(), /^(09:\d{2}|10:00)$/);
  await page.click('#exam-submit');
  await page.waitForSelector('[data-ok]');
  await page.click('[data-ok]');
  await page.waitForFunction(() => location.hash.startsWith('#/esame/esito/'), null, { timeout: 10000 });
  await page.waitForTimeout(400);
  const result = await page.locator('#view').innerText();
  assert.match(result, /SIMULAZIONE (SUPERATA|NON SUPERATA)/i);
  assert.match(await page.locator('.topbar').innerText(), /Simulazione (superata|non superata)/i);
  assert.match(result, /0\/10|\d+\/10/);
  assert.match(result, /Soglia: max 1 errore/);
  const customSessions = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('gdl.state.v1'));
    return state.sessions.filter((session) => session.type === 'custom-exam').length;
  });
  assert.ok(customSessions >= 1, 'sessione personalizzata non salvata');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ esame personalizzato: argomenti, 10 domande, timer, esito e salvataggio');
}

async function testProgressInsights(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('gdl.state.v1'));
    state.sessions = [
      { id: 'quiz-1', type: 'quiz', at: '2026-12-01T10:00:00.000Z', total: 5, correct: 4, wrong: 1 },
      { id: 'exam-1', type: 'exam', at: '2026-12-02T10:00:00.000Z', total: 30, correct: 27, wrong: 3, passed: true },
      { id: 'custom-1', type: 'custom-exam', at: '2026-12-03T10:00:00.000Z', total: 10, correct: 9, wrong: 1 },
      { id: 'scenario-1', type: 'scenario', at: '2026-12-04T10:00:00.000Z', total: 5, correct: 3, wrong: 2 }
    ];
    state.scenarioStats = {
      S01: { seen: 1, correct: 1, wrong: 0, lastSeen: '2026-12-04T10:00:00.000Z', lastCorrect: true, lastChoice: 'a' },
      S02: { seen: 1, correct: 0, wrong: 1, lastSeen: '2026-12-04T10:01:00.000Z', lastCorrect: false, lastChoice: 'b' }
    };
    localStorage.setItem('gdl.state.v1', JSON.stringify(state));
  });
  await openApp(page, '#/progressi');
  const text = await page.locator('#view').innerText();
  assert.match(text, /Precisione sulle domande/);
  assert.match(text, /scenari esclusi/i);
  assert.match(text, /Scenari di guida/);
  assert.match(text, /Metriche separate/);
  assert.match(text, /2\/34/);
  assert.match(text, /50%/);
  assert.equal(await page.locator('.chart__dot--quiz').count(), 1, 'punto quiz assente');
  assert.equal(await page.locator('.chart__dot--exam').count(), 1, 'punto esame assente');
  assert.equal(await page.locator('.chart__dot--custom').count(), 1, 'punto esame personalizzato assente');
  assert.equal(await page.locator('.chart__dot--scenario').count(), 1, 'punto scenario assente');
  const legend = await page.locator('.legend').innerText();
  for (const label of ['Quiz', 'Esame ministeriale', 'Esame personalizzato', 'Scenari']) {
    assert.match(legend, new RegExp(label));
  }
  const aria = await page.locator('.chart[role="img"]').getAttribute('aria-label');
  assert.match(aria, /tipologia/i);
  await assertA11y(page, 'progressi con grafico tipologie');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ progressi: metriche scenari separate, grafico a quattro tipologie e legenda accessibile');
}

async function testOffline(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'allow' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await page.goto(base, { waitUntil: 'networkidle' });
  await onboard(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  let cache = { keys: [], count: 0 };
  for (let attempt = 0; attempt < 60; attempt += 1) {
    cache = await page.evaluate(async () => {
      const keys = await caches.keys();
      if (!keys.length) return { keys, count: 0 };
      const entries = await (await caches.open(keys[0])).keys();
      return { keys, count: entries.length };
    });
    if (cache.count > 1000) break;
    await sleep(250);
  }
  assert.ok(cache.keys.length > 0, 'nessuna cache del service worker');
  assert.ok(cache.count > 1000, `precache incompleta: ${cache.count} risorse`);

  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(900);
  await assertLayout(page, 'dashboard offline');
  assert.match(await page.locator('#view').innerText(), /Oggi|Dashboard|Gilda/);
  assert.match(await page.locator('.topbar').innerText(), /Offline/);
  assert.deepEqual(errors, []);
  await context.setOffline(false);
  await context.close();
  console.log(`✓ PWA offline con ${cache.count} risorse in cache`);
}

async function testPerformance(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const started = Date.now();
  await page.goto(`${base}?perf=${Date.now()}`, { waitUntil: 'networkidle' });
  const wallMs = Date.now() - started;
  const metrics = await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    const origin = location.origin;
    return {
      domContentLoaded: navigation.domContentLoadedEventEnd,
      resources: resources.length,
      encodedBytes: resources.reduce((total, resource) => total + (resource.encodedBodySize || 0), 0),
      external: resources.map((resource) => resource.name).filter((name) => new URL(name).origin !== origin),
      imagesWithoutAlt: document.querySelectorAll('img:not([alt])').length
    };
  });
  assert.ok(metrics.domContentLoaded < 3000, `DOMContentLoaded lento: ${Math.round(metrics.domContentLoaded)} ms`);
  assert.ok(metrics.resources < 120, `troppe richieste iniziali: ${metrics.resources}`);
  assert.ok(metrics.encodedBytes < 8_000_000, `payload iniziale troppo grande: ${Math.round(metrics.encodedBytes / 1024)} KB`);
  assert.equal(metrics.external.length, 0, `richieste esterne: ${metrics.external.join(', ')}`);
  assert.equal(metrics.imagesWithoutAlt, 0, 'immagini senza attributo alt');
  assert.ok(wallMs < 8000, `primo caricamento lento: ${wallMs} ms`);
  await context.close();
  console.log(`✓ performance: ${Math.round(metrics.domContentLoaded)} ms DCL, ${metrics.resources} richieste, ${Math.round(metrics.encodedBytes / 1024)} KB`);
}

async function testLessonSignThumbnails(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  const issues = [];
  for (let index = 1; index <= 25; index += 1) {
    const id = `L${String(index).padStart(2, '0')}`;
    await openApp(page, `#/lezione/${id}`);
    if (await page.locator('#segnali-modulo').count()) {
      await page.locator('#segnali-modulo').scrollIntoViewIfNeeded();
      await page.evaluate(() => {
        for (const image of document.querySelectorAll('.sign-ref__art img')) image.loading = 'eager';
      });
      await page.waitForFunction(() => [...document.querySelectorAll('.sign-ref__art img')].every((img) => img.complete));
    }
    const rows = await page.evaluate(() => [...document.querySelectorAll('.sign-ref')].map((button) => {
      const art = button.querySelector('.sign-ref__art');
      const media = art?.querySelector('img, svg');
      if (!art || !media) return null;
      const artBox = art.getBoundingClientRect();
      const mediaBox = media.getBoundingClientRect();
      return {
        name: button.querySelector('.sign-ref__name')?.textContent?.trim() || 'senza nome',
        overflowTop: Math.max(0, artBox.top - mediaBox.top),
        overflowLeft: Math.max(0, artBox.left - mediaBox.left),
        overflowBottom: Math.max(0, mediaBox.bottom - artBox.bottom),
        overflowRight: Math.max(0, mediaBox.right - artBox.right)
      };
    }).filter(Boolean));
    for (const row of rows) {
      if (Math.max(row.overflowTop, row.overflowLeft, row.overflowBottom, row.overflowRight) > 1) {
        issues.push(`${id} ${row.name}`);
      }
    }
  }
  assert.deepEqual(issues, [], `miniature fuori dal riquadro: ${issues.join(', ')}`);
  assert.deepEqual(errors, [], 'errori JavaScript nelle miniature dei moduli');
  await context.close();
  console.log('✓ miniature dei segnali contenute nei moduli');
}

async function testLessonLifecycle(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  await openApp(page, '#/lezione/L01');
  await page.waitForFunction(() => Boolean(window.__GDL__.store.state.lessons.L01));

  const activeMs = () => page.evaluate(() => window.__GDL__.store.state.lessons.L01?.activeMs || 0);
  const setVisibility = (hidden) => page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (value ? 'hidden' : 'visible') });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

  await page.waitForTimeout(400);
  await setVisibility(true);
  const paused = await activeMs();
  assert.ok(paused > 0, 'la lezione non ha registrato tempo attivo prima della pausa');
  await page.waitForTimeout(700);
  assert.equal(await activeMs(), paused, 'il tempo è avanzato con la scheda nascosta');

  await setVisibility(false);
  await page.waitForTimeout(400);
  await setVisibility(true);
  const resumed = await activeMs();
  assert.ok(resumed > paused, 'il conteggio non è ripreso dopo il ritorno visibile');

  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.waitForTimeout(500);
  assert.equal(await activeMs(), resumed, 'pagehide ha aggiunto tempo nascosto');
  await setVisibility(false);
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
  await page.waitForTimeout(400);
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const afterBfcache = await activeMs();
  assert.ok(afterBfcache > resumed, 'pageshow non ha ripreso il conteggio');

  await openApp(page, '#/impara');
  const afterNavigation = await activeMs();
  assert.ok(afterNavigation >= afterBfcache, 'la navigazione ha perso il tempo accumulato');
  assert.ok(afterNavigation - afterBfcache < 3000, 'la navigazione ha aggiunto tempo non attivo');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ tempo lezione: pausa in background, ripresa, pagehide/pageshow e navigazione');
}

async function testEditorialExplanations(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  await page.evaluate(() => sessionStorage.setItem('gdl.retry.ids', JSON.stringify(['OFF-22527', 'OFF-23042'])));
  await openApp(page, '#/quiz/avvia/ripasso');

  for (const [index, lessonId] of ['L14', 'L17'].entries()) {
    await page.click('[data-choice="true"]');
    await page.waitForSelector('.answer-note--editorial');
    const feedback = await page.locator('.feedback').innerText();
    assert.match(feedback, /Spiegazione didattica/i);
    assert.match(feedback, /non ministeriale/i);
    assert.match(feedback, /Riferimenti:/);
    assert.match(feedback, /Ripassa il modulo/);
    assert.equal(await page.locator(`.feedback a[href="#/lezione/${lessonId}"]`).count(), 1, `manca il modulo ${lessonId}`);
    if (index === 0) await assertA11y(page, 'spiegazione editoriale');
    await page.click('[data-next]');
    if (index === 0) await page.waitForSelector('.quiz-q');
  }

  await page.waitForSelector('#quiz-summary .card');
  assert.match(await page.locator('#quiz-summary').innerText(), /corrette su 2/);
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ spiegazioni editoriali, badge non ministeriale e link ai moduli');
}

async function testVerifiedCoverage(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  await page.evaluate(() => sessionStorage.setItem('gdl.retry.ids', JSON.stringify(['OFF-20141', 'OFF-20187'])));
  await openApp(page, '#/quiz/avvia/ripasso');

  await page.click('[data-choice="false"]');
  await page.waitForSelector('.answer-note--editorial');
  let feedback = await page.locator('.feedback').innerText();
  assert.match(feedback, /Spiegazione didattica/i);
  assert.match(feedback, /non ministeriale/i);
  assert.equal(await page.locator('.feedback a[href="#/lezione/L01"]').count(), 1, 'manca il modulo L01');
  await page.click('[data-next]');
  await page.waitForSelector('.quiz-q');

  await page.click('[data-choice="true"]');
  await page.waitForSelector('.answer-note--editorial');
  feedback = await page.locator('.feedback').innerText();
  assert.match(feedback, /Spiegazione didattica/i);
  assert.match(feedback, /non ministeriale/i);
  assert.equal(await page.locator('.feedback a[href="#/lezione/L06"]').count(), 1, 'manca il modulo L06');
  if (await page.locator('[data-next]').count()) await page.click('[data-next]');
  await page.waitForSelector('#quiz-summary .card');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ copertura verificata L01 e L06');
}

async function testRecovery(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  await page.evaluate(() => {
    const raw = localStorage.getItem('gdl.state.v1');
    const state = JSON.parse(raw);
    state.profile.foo = 'bar';
    localStorage.setItem('gdl.state.v1', JSON.stringify(state));
    localStorage.removeItem('gdl.recovery.v1');
  });
  const original = await page.evaluate(() => localStorage.getItem('gdl.state.v1'));
  await openApp(page);
  await page.waitForSelector('#recovery-screen');
  const recovery = await page.evaluate(() => ({
    raw: localStorage.getItem('gdl.state.v1'),
    quarantine: JSON.parse(localStorage.getItem('gdl.recovery.v1')),
    hasDiagnostics: Boolean(window.__GDL__)
  }));
  assert.equal(recovery.raw, original, 'il payload originale è stato modificato al boot');
  assert.equal(recovery.quarantine.items[0].raw, original, 'la quarantena non conserva il raw esatto');
  assert.equal(recovery.hasDiagnostics, false, 'window.__GDL__ è stata esposta durante il recovery');
  const recoveryText = await page.locator('#recovery-screen').innerText();
  assert.match(recoveryText, /Recupero dei dati locali/);
  assert.match(recoveryText, /state\.profile\.foo/);

  const downloadPromise = page.waitForEvent('download');
  await page.click('#recovery-export');
  const download = await downloadPromise;
  assert.match(download.suggestedFilename(), /gilda-recovery-raw/);
  assert.equal(readFileSync(await download.path(), 'utf8'), original, 'il download non contiene il raw esatto');

  await page.click('#recovery-apply');
  await page.waitForTimeout(300);
  assert.match(await page.locator('#recovery-screen').innerText(), /parziale/i);
  const afterPartial = await page.evaluate(() => ({
    state: JSON.parse(localStorage.getItem('gdl.state.v1')),
    quarantine: JSON.parse(localStorage.getItem('gdl.recovery.v1'))
  }));
  assert.equal(afterPartial.state.profile.foo, undefined, 'il campo non valido è rimasto nello stato recuperato');
  assert.equal(afterPartial.quarantine.items[0].raw, original, 'il recupero parziale ha eliminato il raw originale');

  await page.click('#recovery-accept');
  await page.waitForTimeout(1300);
  await page.waitForLoadState('networkidle');
  assert.equal(await page.locator('#recovery-screen').count(), 0, 'la schermata di recovery non è stata chiusa');
  assert.equal(await page.evaluate(() => localStorage.getItem('gdl.recovery.v1')), null, 'la quarantena non è stata rimossa dopo l’accettazione');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ recovery: raw preservato, nessuna scrittura automatica, export e recupero parziale');
}

async function testRecoveryAcceptMissingState(browser) {
  console.log('  [recovery-accept] start');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  console.log('  [recovery-accept] onboarded');
  await page.evaluate(() => {
    const raw = localStorage.getItem('gdl.state.v1');
    const state = JSON.parse(raw);
    state.profile.foo = 'bar';
    localStorage.setItem('gdl.state.v1', JSON.stringify(state));
    localStorage.removeItem('gdl.recovery.v1');
  });
  console.log('  [recovery-accept] corrupted');
  await openApp(page);
  await page.waitForSelector('#recovery-screen');
  console.log('  [recovery-accept] recovery visible');
  await page.click('#recovery-apply');
  await page.waitForTimeout(300);
  const original = await page.evaluate(() => JSON.parse(localStorage.getItem('gdl.recovery.v1')).items[0].raw);
  console.log('  [recovery-accept] applied');
  await page.evaluate(() => localStorage.removeItem('gdl.state.v1'));
  console.log('  [recovery-accept] state removed');
  await page.click('#recovery-accept');
  await page.waitForTimeout(300);
  console.log('  [recovery-accept] accept clicked');
  const after = await page.evaluate(() => ({
    state: localStorage.getItem('gdl.state.v1'),
    quarantine: localStorage.getItem('gdl.recovery.v1'),
    status: document.querySelector('#recovery-status')?.textContent || ''
  }));
  assert.equal(after.state, null, 'lo stato rimosso è stato ricreato senza verifica');
  assert.ok(after.quarantine, 'la quarantena è stata eliminata senza stato persistito');
  assert.match(after.status, /non è (?:più )?presente|quarantena/i);
  assert.equal(await page.$('#recovery-accept'), null, 'l’accettazione resta offerta con stato mancante');
  assert.ok(await page.$('#recovery-apply'), 'il recupero non viene riproposto dopo lo stato mancante');
  const downloadPromise = page.waitForEvent('download');
  await page.click('#recovery-export');
  const download = await downloadPromise;
  assert.equal(readFileSync(await download.path(), 'utf8'), original, 'il raw non è più esportabile dopo il rifiuto');
  await openApp(page);
  await page.waitForSelector('#recovery-screen');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('gdl.recovery.v1')).items[0].raw), original);
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ recovery: accept rifiutato se lo stato persistito manca, raw ancora esportabile');
}

async function testMalformedRecovery(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await openApp(page);
  await onboard(page);
  await page.evaluate(() => {
    localStorage.setItem('gdl.state.v1', '{payload-non-json');
    localStorage.removeItem('gdl.recovery.v1');
  });
  await openApp(page);
  await page.waitForSelector('#recovery-screen');
  assert.match(await page.locator('#recovery-screen').innerText(), /JSON malformato|non è JSON valido/i);
  await page.click('#recovery-apply');
  await page.waitForTimeout(250);
  const after = await page.evaluate(() => ({
    raw: localStorage.getItem('gdl.state.v1'),
    quarantine: JSON.parse(localStorage.getItem('gdl.recovery.v1'))
  }));
  assert.equal(after.raw, '{payload-non-json', 'il raw malformato è stato sovrascritto');
  assert.equal(after.quarantine.items[0].raw, '{payload-non-json', 'la quarantena non conserva il raw malformato');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ recovery: JSON malformato esportabile e non distrutto');
}

async function testProductionDiagnostics(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await page.goto(`${base}?plain=${Date.now()}#/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  const surface = await page.evaluate(() => ({
    hasGdl: Boolean(window.__GDL__),
    hasStore: Boolean(window.__GDL__?.store),
    hasEventStore: Boolean(window.__GDL__?.eventStore),
    hasRepository: Boolean(window.__GDL__?.repository),
    hasData: Boolean(window.__GDL__?.data),
    hasRouter: Boolean(window.__GDL__?.router),
    frozen: Object.isFrozen(window.__GDL__),
    repositoryFrozen: Object.isFrozen(window.__GDL__?.repository),
    repositoryStateIsClone: Boolean(window.__GDL__?.repository?.state)
  }));
  assert.equal(surface.hasGdl, true, 'manca la diagnostica read-only');
  assert.equal(surface.hasStore, false, 'store è esposta in produzione');
  assert.equal(surface.hasEventStore, false, 'eventStore è esposta in produzione');
  assert.equal(surface.hasRepository, true, 'repository non è esposta');
  assert.equal(surface.hasData, false, 'data è esposta in produzione');
  assert.equal(surface.hasRouter, false, 'router è esposta in produzione');
  assert.equal(surface.frozen, true, 'la superficie diagnostica non è congelata');
  assert.equal(surface.repositoryFrozen, true, 'la diagnostica repository non è congelata');
  assert.equal(surface.repositoryStateIsClone, true, 'manca lo stato read-only della diagnostica');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('✓ diagnostica: store/eventStore non esposti in produzione');
}

const executablePath = findChromium();
if (!executablePath) {
  console.error('Chromium non trovato. Imposta CHROMIUM_PATH o installa Chromium/Chrome.');
  process.exit(1);
}

const server = await startServer();
const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
try {
  await testRoutes(browser);
  await testLessonSignThumbnails(browser);
  await testLessonLifecycle(browser);
  await testEditorialExplanations(browser);
  await testVerifiedCoverage(browser);
  await testDesktop(browser);
  await testQuiz(browser);
  await testReset(browser);
  await testExam(browser);
  await testScenarios(browser);
  await testCustomExam(browser);
  await testProgressInsights(browser);
  await testOffline(browser);
  await testPerformance(browser);
  console.log('\nE2E completato.');
} finally {
  await browser.close();
  if (server) server.kill();
}
