import { loadData, data, bankInfo } from './data.js';
import { store, repository, eventStore, markOpen } from './store.js';
import { createRouter } from './router.js';
import { initChrome, setPath, setPage, refreshChrome, onboarding } from './chrome.js';
import { el, escapeHtml, setDocumentTitle, toast } from './ui.js';
import { icon } from './icons.js';
import { render as dashboardView } from './views/dashboard.js';
import { render as learnView } from './views/learn.js';
import { render as lessonView } from './views/lesson.js';
import { render as signsView } from './views/signs.js';
import { render as scenariosView } from './views/scenarios.js';
import { render as practiceView } from './views/practice.js';
import { render as quizView } from './views/quiz.js';
import { render as examView } from './views/exam.js';
import { render as customExamView } from './views/custom-exam.js';
import { render as progressView } from './views/progress.js';
import { render as settingsView } from './views/settings.js';
import { render as creditsView } from './views/credits.js';
import { renderRecoveryView } from './views/recovery.js';

function fallbackView({ path }) {
  return {
    node: el(`
      <div class="stack">
        <div class="card center" style="padding:40px 20px">
          <div style="display:grid;place-items:center;gap:10px">
            ${icon('alert', 36)}
            <h1>Pagina non trovata</h1>
            <p class="muted">Il collegamento <code>${escapeHtml(path)}</code> non esiste in questa versione.</p>
            <a class="btn btn--primary" href="#/">Torna alla dashboard</a>
          </div>
        </div>
      </div>`),
    title: 'Pagina non trovata',
    subtitle: 'Gilda Drive License'
  };
}

function errorView(error) {
  return {
    node: el(`
      <div class="stack">
        <div class="card center" style="padding:36px 20px">
          ${icon('alert', 36)}
          <h1>Qualcosa non ha funzionato</h1>
          <p class="muted">Ricarica la pagina. Se il problema continua, controlla la connessione o svuota la cache del sito.</p>
          <pre class="small" style="text-align:left;overflow:auto;max-width:100%;background:var(--surface-2);padding:12px;border-radius:10px">${escapeHtml(error?.message || error)}</pre>
          <button class="btn btn--primary" onclick="location.reload()">Ricarica</button>
        </div>
      </div>`),
    title: 'Errore',
    subtitle: 'Gilda Drive License'
  };
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    const busy = Boolean(sessionStorage.getItem('gdl.exam.active')) || /^#\/(quiz\/avvia|esame\/run|scenari\/avvia)/.test(location.hash);
    if (busy) {
      toast('Nuova versione pronta: ricarica quando hai finito questa attività.', { type: 'warn', duration: 8000 });
      return;
    }
    window.location.reload();
  });
  const register = async () => {
    try {
      const registration = await navigator.serviceWorker.register('./service-worker.js');
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller && !refreshing) {
            toast('Aggiornamento in corso…', { type: 'warn', duration: 3000 });
          }
        });
      });
    } catch (error) {
      console.warn('Service worker non registrato', error);
    }
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

function productionDiagnostics() {
  const repositoryView = Object.freeze({
    get state() { return repository.state; },
    load: (...args) => repository.load(...args),
    exportData: (...args) => repository.exportData(...args),
    exportText: (...args) => repository.exportText(...args),
    validateBackup: (...args) => repository.validateBackup(...args)
  });
  return Object.freeze({ repository: repositoryView });
}

async function boot() {
  if (store.recovery?.active) {
    renderRecoveryView();
    return;
  }
  try {
    await loadData();
  } catch (error) {
    console.error(error);
    document.getElementById('view').replaceChildren(errorView(error).node);
    return;
  }

  markOpen();
  initChrome();

  let firstRender = true;
  const router = createRouter({
    routes: [
      { path: '/', render: dashboardView },
      { path: '/dashboard', render: dashboardView },
      { path: '/impara', render: learnView },
      { path: '/lezione/:id', render: lessonView },
      { path: '/ripassa', render: signsView },
      { path: '/scenari', render: scenariosView },
      { path: '/scenari/avvia', render: scenariosView },
      { path: '/allenati', render: practiceView },
      { path: '/quiz/avvia/:mode', render: quizView },
      { path: '/quiz', render: practiceView },
      { path: '/esame', render: examView },
      { path: '/esame/personalizzato', render: customExamView },
      { path: '/esame/run', render: examView },
      { path: '/esame/esito/:id', render: examView },
      { path: '/progressi', render: progressView },
      { path: '/impostazioni', render: settingsView },
      { path: '/crediti', render: creditsView }
    ],
    fallback: fallbackView,
    onError: errorView,
    onRender(result, { path }) {
      setPath(path);
      setPage({ title: result.title, subtitle: result.subtitle });
      setDocumentTitle(result.title);
      refreshChrome();
      if (result.focus !== false) {
        document.getElementById('view').focus({ preventScroll: true });
      }
      if (firstRender) {
        firstRender = false;
        onboarding();
      }
    }
  });

  registerServiceWorker();
  store.subscribe(() => refreshChrome());

  const isLocalHost = ['127.0.0.1', 'localhost', '::1'].includes(window.location.hostname);
  const isE2E = isLocalHost && new URLSearchParams(window.location.search).has('e2e');
  window.__GDL__ = Object.freeze(isE2E
    ? { data, router, bankInfo, repository, store, eventStore }
    : productionDiagnostics());
}

boot();
