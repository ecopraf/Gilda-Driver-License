import { data, searchLessons } from '../data.js';
import { store } from '../store.js';
import { icon } from '../icons.js';
import { el, ring, progressBar, escapeHtml, emptyState, debounce } from '../ui.js';
import { lessonsDone, completion } from '../core/stats.js';
import { pct } from '../core/format.js';

function statusOf(lesson) {
  const entry = store.state.lessons[lesson.id];
  if (!entry) return { id: 'new', label: 'Da iniziare', cls: '' };
  if (entry.status === 'done') return { id: 'done', label: 'Completata', cls: 'badge--success' };
  return { id: 'started', label: 'In corso', cls: 'badge--warn' };
}

function lessonCard(lesson) {
  const status = statusOf(lesson);
  const entry = store.state.lessons[lesson.id];
  const favorite = store.state.favorites.lessons.includes(lesson.id);
  const scroll = entry?.scroll ? Math.round(entry.scroll * 100) : 0;
  return `
    <a class="lesson-card ${status.id === 'done' ? 'is-done' : ''}" href="#/lezione/${lesson.id}">
      <div class="lesson-card__top">
        <span class="lesson-card__num">${String(lesson.order).padStart(2, '0')}</span>
        <span class="badge ${status.cls}">${status.id === 'done' ? icon('check', 12) : ''} ${status.label}</span>
      </div>
      <h3>${escapeHtml(lesson.title)}</h3>
      <div class="lesson-card__sub">${escapeHtml(lesson.subtitle)}</div>
      <div class="lesson-card__foot">
        <span>${icon('clock', 13)} ${lesson.minutes} min · ${lesson.level === 1 ? 'Base' : lesson.level === 2 ? 'Intermedia' : 'Avanzata'}</span>
        ${favorite ? `<span title="Nei preferiti">${icon('bookmark', 14)}</span>` : ''}
      </div>
      ${status.id === 'started' ? `${progressBar(scroll / 100, { size: 'sm', label: 'Avanzamento del modulo' })}<span class="tiny muted">Riprendi dal ${scroll}%</span>` : ''}
    </a>`;
}

export async function render() {
  let query = '';
  let filter = 'tutti';

  const node = el(`
    <div class="stack stack--lg">
      <section class="card" style="display:grid;grid-template-columns:minmax(0,1.5fr) auto;gap:20px;align-items:center">
        <div>
          <span class="eyebrow">${icon('book', 14)} Impara</span>
          <h1 style="margin:6px 0 8px">Il corso completo, spiegato semplice.</h1>
          <p class="lead" style="margin-bottom:14px">${data.lessons.length} moduli per capire davvero il Codice della Strada: regole, esempi, errori tipici e trucchi per ricordare. Ogni modulo termina con una verifica.</p>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <span class="badge">${icon('book-open', 12)} ${data.lessons.length} moduli</span>
            <span class="badge">${icon('target', 12)} mini quiz inclusi</span>
            <span class="badge">${icon('clock', 12)} circa ${Math.round(data.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0) / 60)} ore di studio</span>
          </div>
        </div>
        <div style="justify-self:center">
          ${ring({ value: completion(store.state, data.lessons), size: 118, stroke: 10, label: `${lessonsDone(store.state, data.lessons)}/${data.lessons.length}`, sub: 'moduli', light: true })}
        </div>
      </section>

      <div class="row row--wrap" style="gap:10px">
        <div class="search" style="flex:1;min-width:220px">
          ${icon('search', 18)}
          <input type="search" id="lesson-search" placeholder="Cerca una lezione: precedenza, sorpasso, alcol…" aria-label="Cerca una lezione">
        </div>
        <div class="row row--wrap" id="lesson-filters" style="gap:6px">
          <button class="chip is-active" data-filter="tutti">Tutti</button>
          <button class="chip" data-filter="nuovi">Da iniziare</button>
          <button class="chip" data-filter="corso">In corso</button>
          <button class="chip" data-filter="fatti">Completati</button>
          <button class="chip" data-filter="preferiti">Preferiti</button>
        </div>
      </div>

      <div id="lesson-list" class="stack stack--lg"></div>
    </div>`);

  const list = node.querySelector('#lesson-list');
  const search = node.querySelector('#lesson-search');

  function draw() {
    let lessons = searchLessons(query);
    lessons = lessons.filter((lesson) => {
      const status = statusOf(lesson).id;
      if (filter === 'nuovi') return status === 'new';
      if (filter === 'corso') return status === 'started';
      if (filter === 'fatti') return status === 'done';
      if (filter === 'preferiti') return store.state.favorites.lessons.includes(lesson.id);
      return true;
    });

    if (!lessons.length) {
      list.innerHTML = emptyState({
        iconName: 'search',
        title: 'Nessuna lezione trovata',
        text: 'Prova con un’altra parola chiave oppure rimuovi i filtri.',
        action: '<button class="btn btn--ghost btn--sm" data-reset>Togli i filtri</button>'
      });
      return;
    }

    const byPart = data.parts
      .map((part) => ({ part, lessons: lessons.filter((lesson) => lesson.part === part.id) }))
      .filter((group) => group.lessons.length);

    list.innerHTML = byPart.map(({ part, lessons: group }) => `
      <section>
        <div class="part-head">
          <span class="num">${part.id}</span>
          <h2>${escapeHtml(part.title)}</h2>
          <span class="badge">${group.length} moduli</span>
        </div>
        <div class="grid grid--3">
          ${group.map(lessonCard).join('')}
        </div>
      </section>`).join('');
  }

  search.addEventListener('input', debounce(() => {
    query = search.value;
    draw();
  }, 120));

  node.querySelector('#lesson-filters').addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    filter = button.dataset.filter;
    node.querySelectorAll('[data-filter]').forEach((chip) => chip.classList.toggle('is-active', chip === button));
    draw();
  });

  list.addEventListener('click', (event) => {
    if (event.target.closest('[data-reset]')) {
      query = '';
      search.value = '';
      filter = 'tutti';
      node.querySelectorAll('[data-filter]').forEach((chip) => chip.classList.toggle('is-active', chip.dataset.filter === 'tutti'));
      draw();
    }
  });

  draw();

  return {
    node,
    title: 'Impara',
    subtitle: `Corso completo · ${lessonsDone(store.state, data.lessons)}/${data.lessons.length} moduli · ${pct(completion(store.state, data.lessons))}`,
    cleanup: null
  };
}
