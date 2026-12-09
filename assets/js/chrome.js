import { data, bankInfo } from './data.js';
import { store, updateSettings, updateProfile, setFlag } from './store.js';
import { icon } from './icons.js';
import { toast, openModal, escapeHtml } from './ui.js';
import { lessonsDone, dailyProgress } from './core/stats.js';
import { dueCount } from './core/srs.js';

const NAV_ITEMS = [
  { href: '#/', label: 'Dashboard', icon: 'home', match: ['/', 'dashboard'] },
  { href: '#/impara', label: 'Impara', icon: 'book', match: ['impara', 'lezione'] },
  { href: '#/ripassa', label: 'Ripassa', icon: 'signs', match: ['ripassa'] },
  { href: '#/scenari', label: 'Scenari', icon: 'road', match: ['scenari'] },
  { href: '#/allenati', label: 'Allenati', icon: 'target', match: ['allenati', 'quiz'] },
  { href: '#/esame', label: 'Esame', icon: 'award', match: ['esame'] },
  { href: '#/progressi', label: 'I miei progressi', icon: 'chart', match: ['progressi'] },
  { href: '#/impostazioni', label: 'Impostazioni', icon: 'settings', match: ['impostazioni'] }
];

const TABS = [
  { href: '#/', label: 'Home', icon: 'home', match: ['/'] },
  { href: '#/impara', label: 'Impara', icon: 'book', match: ['impara', 'lezione'] },
  { href: '#/ripassa', label: 'Segnali', icon: 'signs', match: ['ripassa'] },
  { href: '#/scenari', label: 'Scenari', icon: 'road', match: ['scenari'] },
  { href: '#/allenati', label: 'Quiz', icon: 'target', match: ['allenati', 'quiz'] },
  { href: '#/esame', label: 'Esame', icon: 'award', match: ['esame'] }
];

let currentPath = '/';
let page = { title: '', subtitle: '' };
let installPrompt = null;

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function applyTheme() {
  const pref = store.state.settings.theme;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const dark = pref === 'dark' || (pref === 'auto' && prefersDark);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#0b0d14' : '#4f46e5');
}

function displayName() {
  return store.state.profile.name?.trim() || 'Gilda';
}

function isActive(item) {
  const segment = currentPath.replace(/^\//, '').split('/')[0] || '/';
  return item.match.some((value) => value === segment || (value === '/' && segment === '/'));
}

function navBadge(item) {
  if (item.href === '#/impara') {
    return `<span class="nav__badge">${lessonsDone(store.state, data.lessons)}/${data.lessons.length}</span>`;
  }
  if (item.href === '#/allenati') {
    const due = dueCount(store.state);
    if (due) return `<span class="nav__badge" title="Domande da ripassare oggi">${due}</span>`;
    const mistakes = Object.values(store.state.questionStats).filter((stat) => stat.lastCorrect === false).length;
    if (mistakes) return `<span class="nav__badge" title="Errori da rivedere">${mistakes}</span>`;
  }
  return '';
}

function renderSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  const links = NAV_ITEMS.map((item) => `
    <a class="nav__link ${isActive(item) ? 'is-active' : ''}" href="${item.href}" ${isActive(item) ? 'aria-current="page"' : ''}>
      ${icon(item.icon, 19)}<span>${item.label}</span>${navBadge(item)}
    </a>`).join('');
  const daily = dailyProgress(store.state, store.state.settings.dailyGoal);
  sidebar.innerHTML = `
    <a class="brand" href="#/">
      <img class="brand__mark" src="./icons/icon.svg" alt="" width="42" height="42">
      <span class="brand__name">Gilda Drive<span class="brand__tag">Patente B · teoria</span></span>
      <span class="sr-only">, home</span>
    </a>
    <nav class="nav" aria-label="Sezioni dell’app">
      <div class="nav__label">Studio</div>
      ${links}
    </nav>
    <div class="sidebar__footer">
      <div class="streak-card">
        <div class="streak-card__flame">${icon('flame', 19)}</div>
        <div>
          <b>${store.state.streak.current} ${Number(store.state.streak.current) === 1 ? 'giorno' : 'giorni'} di fila</b>
          <span>${daily.done}/${daily.goal} domande oggi · record ${store.state.streak.best}</span>
        </div>
      </div>
      <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <button class="btn btn--ghost btn--sm" data-theme-toggle type="button">${icon('sun', 15)} Tema</button>
        <a class="btn btn--ghost btn--sm" href="#/impostazioni">${icon('settings', 15)} Impostazioni</a>
        <span class="version-chip" title="Versione dell’app in esecuzione">v${escapeHtml(data.config?.version || '—')}</span>
      </div>
    </div>`;
}

function renderTabbar() {
  const tabbar = document.getElementById('tabbar');
  if (!tabbar) return;
  tabbar.innerHTML = TABS.map((item) => `
    <a class="tabbar__link ${isActive(item) ? 'is-active' : ''}" href="${item.href}" ${isActive(item) ? 'aria-current="page"' : ''}>
      ${icon(item.icon, 21)}<span>${item.label}</span>
    </a>`).join('');
}

function renderTopbar() {
  const topbar = document.getElementById('topbar');
  if (!topbar) return;
  const daily = dailyProgress(store.state, store.state.settings.dailyGoal);
  const offline = navigator.onLine === false;
  topbar.innerHTML = `
    <div>
      <div class="topbar__crumb">${escapeHtml(page.subtitle || 'Gilda Drive License')}</div>
      <div class="topbar__title">${escapeHtml(page.title || '')}</div>
    </div>
    <div class="topbar__spacer"></div>
    <span class="version-chip" title="Versione dell’app in esecuzione">v${escapeHtml(data.config?.version || '—')}</span>
    ${offline ? `<span class="pill" title="Stai usando l’app senza connessione">${icon('wifi-off', 14)} Offline</span>` : ''}
    <div class="topbar__goal" title="Obiettivo giornaliero">
      ${icon('flame', 15)} <b>${daily.done}/${daily.goal}</b> oggi
    </div>
    <button class="icon-btn" type="button" data-install hidden aria-label="Installa l’app">${icon('download', 18)}</button>
    <button class="icon-btn" type="button" data-theme-toggle aria-label="Cambia tema">${icon('moon', 18)}</button>
    <a class="icon-btn" href="#/progressi" aria-label="I miei progressi">${icon('chart', 18)}</a>
    <a class="icon-btn" href="#/impostazioni" aria-label="Impostazioni e profilo">${icon('user', 18)}</a>`;
  updateInstallButtons();
}

export function setPath(path) {
  currentPath = path;
}

export function setPage(next) {
  page = { title: next.title || '', subtitle: next.subtitle || 'Gilda Drive License' };
}

export function refreshChrome() {
  renderSidebar();
  renderTabbar();
  renderTopbar();
  applyTheme();
}

function toggleTheme() {
  const current = store.state.settings.theme;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = current === 'dark' || (current === 'auto' && prefersDark);
  updateSettings({ theme: isDark ? 'light' : 'dark' });
  applyTheme();
  refreshChrome();
}

function showInstallHelp() {
  openModal({
    title: 'Installa Gilda Drive License',
    body: `
      <p class="muted small">Installa l’app sulla schermata Home: si aprirà a tutto schermo e funzionerà anche senza connessione.</p>
      ${isIOS()
        ? `<ol class="small" style="padding-left:1.2em">
            <li>Apri questa pagina con <strong>Safari</strong>.</li>
            <li>Tocca <strong>Condividi</strong> (il quadrato con la freccia).</li>
            <li>Scegli <strong>Aggiungi alla schermata Home</strong>.</li>
            <li>Conferma con <strong>Aggiungi</strong>.</li>
          </ol>`
        : `<ol class="small" style="padding-left:1.2em">
            <li>Apri il menu del browser (⋮ o ⋯).</li>
            <li>Scegli <strong>Installa app</strong> o <strong>Aggiungi a schermata Home</strong>.</li>
            <li>Conferma l’installazione.</li>
          </ol>`}
      <div class="notice">${icon('info', 16)}<span>Su iPhone i progressi restano salvati in Safari. Se cancelli i dati del sito, verranno rimossi: esporta un backup dalle impostazioni.</span></div>`,
    footer: '<button class="btn btn--primary" data-close>Ho capito</button>'
  });
}

async function triggerInstall() {
  if (installPrompt) {
    installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') toast('Installazione avviata. Trovi l’app nella schermata Home.', { type: 'success' });
    installPrompt = null;
    updateInstallButtons();
    return;
  }
  showInstallHelp();
}

function updateInstallButtons() {
  document.querySelectorAll('[data-install]').forEach((button) => {
    button.hidden = isStandalone();
  });
}

export function onboarding() {
  if (store.state.profile.onboarded) return;
  const info = bankInfo();
  const modal = openModal({
    title: 'Benvenuta in Gilda Drive License',
    dismissible: false,
    body: `
      <p class="muted small">Un percorso unico per prepararti all’esame di teoria della patente B: manuale, segnali, quiz e simulazioni. I progressi restano sul tuo dispositivo.</p>
      <div style="display:grid;gap:12px;margin-top:14px">
        <div class="field">
          <label for="onb-name">Come ti chiami?</label>
          <input class="input" id="onb-name" maxlength="40" placeholder="Il tuo nome" value="${escapeHtml(store.state.profile.name || 'Gilda')}" autocomplete="given-name">
        </div>
        <div class="field">
          <label for="onb-goal">Quante domande al giorno vuoi fare?</label>
          <select class="select" id="onb-goal">
            <option value="5">5 · impegno leggero</option>
            <option value="10" selected>10 · buon ritmo</option>
            <option value="20">20 · preparazione intensa</option>
            <option value="30">30 · verso l’esame</option>
          </select>
        </div>
        <div class="notice">${icon('shield', 16)}<span>La banca dati include <strong>${info.counts.official} domande del listato ufficiale A/B</strong> (${escapeHtml(info.official?.sourceVersion || 'versione aggiornata')}) e <strong>${info.counts.original} domande didattiche originali</strong>. Ogni domanda mostra sempre la sua provenienza.</span></div>
      </div>`,
    footer: `<button class="btn btn--primary" data-start>Inizia a studiare ${icon('arrow-right', 16)}</button>`
  });
  const start = () => {
    const name = modal.root.querySelector('#onb-name').value.trim().slice(0, 40);
    const goal = Number(modal.root.querySelector('#onb-goal').value) || 10;
    updateProfile({ name: name || 'Gilda', onboarded: true });
    updateSettings({ dailyGoal: goal });
    modal.close();
    refreshChrome();
    toast(`Ciao ${name || 'Gilda'}! Iniziamo dalle basi.`, { type: 'success' });
  };
  modal.root.querySelector('[data-start]').addEventListener('click', start);
  modal.root.querySelector('#onb-name').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') start();
  });
}

export function initChrome() {
  document.addEventListener('click', (event) => {
    const themeButton = event.target.closest('[data-theme-toggle]');
    if (themeButton) {
      event.preventDefault();
      toggleTheme();
    }
    const installButton = event.target.closest('[data-install]');
    if (installButton) {
      event.preventDefault();
      triggerInstall();
    }
  });

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    updateInstallButtons();
  });
  window.addEventListener('appinstalled', () => {
    toast('Gilda Drive License è installata. Buono studio!', { type: 'success' });
    setFlag('installHintDismissed', true);
    updateInstallButtons();
  });
  window.addEventListener('online', refreshChrome);
  window.addEventListener('offline', refreshChrome);
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (store.state.settings.theme === 'auto') applyTheme();
  });

  applyTheme();
  refreshChrome();
}
