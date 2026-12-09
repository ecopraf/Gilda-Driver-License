import { data, searchSigns, signCategoryLabel } from '../data.js';
import { store, toggleFavorite, isFavorite, addSession } from '../store.js';
import { icon } from '../icons.js';
import { el, escapeHtml, emptyState, debounce, openModal, toast, progressBar } from '../ui.js';
import { signVisual } from '../sign-visual.js';
import { buildVisualQuiz, similarSigns } from '../core/sign-study.js';

function field(value) {
  if (value == null || value === '') return '<p class="muted small" style="margin:0">—</p>';
  if (Array.isArray(value)) return `<ul style="margin:0;padding-left:1.1em">${value.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
  return `<p style="margin:0">${escapeHtml(value)}</p>`;
}

function signCard(sign, { selected = false, compareMode = false } = {}) {
  const action = compareMode ? 'seleziona per il confronto' : 'apri la scheda';
  return `<button class="sign-card ${compareMode ? 'sign-card--selectable' : ''} ${selected ? 'is-selected' : ''}" type="button" data-sign="${sign.id}" aria-pressed="${selected}">
    ${compareMode ? `<span class="sign-card__check">${selected ? icon('check', 13) : icon('plus', 13)}</span>` : ''}
    <div class="sign-card__art" aria-hidden="true">${signVisual(sign, { size: 96 })}</div>
    <div class="sign-card__name">${escapeHtml(sign.name)}</div>
    <div class="sign-card__cat">${escapeHtml(signCategoryLabel(sign.category))}</div>
    <span class="sr-only">${action}</span>
  </button>`;
}

function compareHTML(signs) {
  return `<div class="compare-intro">
      <span class="eyebrow">${icon('layers', 14)} Confronto visivo</span>
      <p class="small muted">Guarda forma, colore e simbolo: sono gli indizi che cambiano il significato. Qui sotto trovi le differenze che contano.</p>
    </div>
    <div class="compare-grid">
      ${signs.map((sign) => `
        <article class="compare-card">
          <div class="compare-card__art">${signVisual(sign, { size: 190 })}</div>
          <h3>${escapeHtml(sign.name)}</h3>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            <span class="badge badge--primary">${escapeHtml(signCategoryLabel(sign.category))}</span>
            ${sign.code ? `<span class="badge">${escapeHtml(sign.code)}</span>` : ''}
          </div>
          <dl>
            <div><dt>Significato</dt><dd>${field(sign.meaning)}</dd></div>
            <div><dt>Comportamento</dt><dd>${field(sign.behavior)}</dd></div>
            <div><dt>Limiti e distanze</dt><dd>${field(sign.limits)}</dd></div>
          </dl>
          <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:auto">
            <button class="btn btn--soft btn--sm" type="button" data-open-sign="${sign.id}">${icon('eye', 14)} Apri scheda</button>
            ${sign.lesson ? `<a class="btn btn--ghost btn--sm" href="#/lezione/${sign.lesson}">${icon('book', 14)} Lezione</a>` : ''}
          </div>
        </article>`).join('')}
    </div>`;
}

function openCompare(ids) {
  const unique = [...new Set(ids)].map((id) => data.signById.get(id)).filter(Boolean).slice(0, 3);
  if (unique.length < 2) {
    toast('Scegli almeno due segnali da confrontare.', { type: 'warn' });
    return;
  }
  const modal = openModal({
    title: `Confronta ${unique.length} segnali`,
    wide: true,
    body: compareHTML(unique),
    footer: '<button class="btn btn--ghost" data-close>Chiudi</button>'
  });
  modal.root.querySelectorAll('[data-open-sign]').forEach((button) => {
    button.addEventListener('click', () => openSign(button.dataset.openSign));
  });
}
function openVisualQuiz() {
  const questions = buildVisualQuiz(data.signs, { count: 10 });
  if (!questions.length) {
    toast('Servono almeno quattro segnali per avviare il quiz visivo.', { type: 'warn' });
    return;
  }

  let index = 0;
  let score = 0;
  let answered = false;
  let chosen = null;
  let finished = false;
  let recorded = false;
  const startedAt = Date.now();
  const modal = openModal({
    title: 'Quiz visivo',
    wide: true,
    body: '',
    footer: '<button class="btn btn--ghost" data-close>Chiudi</button>'
  });
  const body = modal.root.querySelector('.modal__body');

  function record() {
    if (recorded) return;
    recorded = true;
    addSession({
      type: 'quiz',
      mode: 'segnali',
      total: questions.length,
      correct: score,
      wrong: questions.length - score,
      passed: null,
      durationMs: Date.now() - startedAt,
      topics: {}
    });
  }

  function draw() {
    if (finished) {
      record();
      const ratio = score / questions.length;
      body.innerHTML = `<div class="visual-result">
        <div class="visual-result__score">${score}<span>/${questions.length}</span></div>
        <h3>${ratio >= 0.8 ? 'Occhio allenato.' : ratio >= 0.6 ? 'Buona base.' : 'Da ripassare.'}</h3>
        <p class="muted">${ratio >= 0.8
          ? 'Riconosci i segnali con sicurezza. Prova il confronto tra quelli che ti sembrano simili.'
          : ratio >= 0.6
            ? 'Qualche segnale va fissato meglio. Apri le schede sbagliate e guarda forma e simbolo.'
            : 'Meglio fermarsi e ripassare l’enciclopedia: il quiz visivo serve a riconoscere, non a indovinare.'}</p>
        <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:center">
          <button class="btn btn--primary" type="button" data-restart>${icon('refresh', 15)} Ripeti</button>
          <button class="btn btn--ghost" type="button" data-close>Chiudi</button>
        </div>
      </div>`;
      return;
    }

    const question = questions[index];
    const isCorrect = answered && question.options[chosen]?.id === question.sign.id;
    body.innerHTML = `<div class="visual-quiz">
      <div class="row row--between" style="flex-wrap:wrap;gap:8px;align-items:center">
        <span class="eyebrow">${icon('eye', 14)} Segnale ${index + 1} di ${questions.length}</span>
        <span class="badge">${answered ? (isCorrect ? 'Corretto' : 'Da rivedere') : 'Scegli la risposta'}</span>
      </div>
      ${progressBar((index + (answered ? 1 : 0)) / questions.length, { size: 'sm', label: 'Avanzamento del quiz visivo' })}
      <div class="visual-quiz__art">${signVisual(question.sign, { size: 200, className: 'visual-quiz__img' })}</div>
      <h3>Quale segnale è questo?</h3>
      <div class="visual-quiz__options">
        ${question.options.map((option, optionIndex) => {
          const isRight = answered && option.id === question.sign.id;
          const isWrong = answered && optionIndex === chosen && option.id !== question.sign.id;
          return `<button class="visual-answer ${isRight ? 'is-correct' : ''} ${isWrong ? 'is-wrong' : ''}" type="button" data-answer="${optionIndex}" ${answered ? 'disabled' : ''}>${escapeHtml(option.name)}</button>`;
        }).join('')}
      </div>
      ${answered ? `<div class="feedback ${isCorrect ? 'feedback--ok' : 'feedback--ko'}">
        <div class="feedback__head">${icon(isCorrect ? 'check' : 'x', 18)} ${isCorrect ? 'Risposta corretta' : 'Risposta sbagliata'}</div>
        <div class="feedback__answer">Il segnale è <strong>${escapeHtml(question.sign.name)}</strong>.</div>
        <p>${escapeHtml(question.sign.meaning || '')}</p>
        ${question.sign.behavior ? `<div class="feedback__why"><strong>Comportamento:</strong> ${escapeHtml(question.sign.behavior)}</div>` : ''}
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
          <button class="btn btn--ghost btn--sm" type="button" data-open-sign-detail="${question.sign.id}">${icon('book', 14)} Apri scheda</button>
          <button class="btn btn--primary btn--sm" type="button" data-next>${index + 1 === questions.length ? 'Vedi il risultato' : 'Segnale successivo'} ${icon('arrow-right', 14)}</button>
        </div>
      </div>` : ''}
    </div>`;
  }

  body.addEventListener('click', (event) => {
    const answer = event.target.closest('[data-answer]');
    if (answer && !answered) {
      chosen = Number(answer.dataset.answer);
      answered = true;
      if (questions[index].options[chosen]?.id === questions[index].sign.id) score += 1;
      draw();
      return;
    }
    if (event.target.closest('[data-next]') && answered) {
      if (index + 1 >= questions.length) finished = true;
      else {
        index += 1;
        answered = false;
        chosen = null;
      }
      draw();
      return;
    }
    if (event.target.closest('[data-restart]')) {
      index = 0;
      score = 0;
      answered = false;
      chosen = null;
      finished = false;
      recorded = false;
      draw();
      return;
    }
    if (event.target.closest('[data-close]')) {
      modal.close();
      return;
    }
    const detail = event.target.closest('[data-open-sign-detail]');
    if (detail) openSign(detail.dataset.openSignDetail);
  });

  draw();
}



export function openSign(id) {
  const sign = data.signById.get(id);
  if (!sign) return;
  const lesson = sign.lesson ? data.lessonById.get(sign.lesson) : null;
  const similar = similarSigns(data.signs, sign, 3);
  const modal = openModal({
    title: escapeHtml(sign.name),
    wide: true,
    body: `
      <div class="sign-detail">
        <div class="sign-detail__art">${signVisual(sign, { size: 210 })}</div>
        <div class="row" style="gap:6px;flex-wrap:wrap">
          <span class="badge badge--primary">${escapeHtml(signCategoryLabel(sign.category))}</span>
          ${sign.code ? `<span class="badge">${escapeHtml(sign.code)}</span>` : ''}
        </div>
        <dl>
          <div><dt>Significato</dt><dd>${field(sign.meaning)}</dd></div>
          <div><dt>Comportamento richiesto</dt><dd>${field(sign.behavior)}</dd></div>
          <div><dt>Distanze e limitazioni</dt><dd>${field(sign.limits)}</dd></div>
          <div><dt>Esempio pratico</dt><dd>${field(sign.example)}</dd></div>
          <div><dt>Errori tipici nei quiz</dt><dd>${field(sign.mistakes)}</dd></div>
        </dl>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          ${lesson ? `<a class="btn btn--soft btn--sm" href="#/lezione/${lesson.id}">${icon('book', 15)} Vai alla lezione</a>` : ''}
          ${lesson ? `<a class="btn btn--ghost btn--sm" href="#/quiz/avvia/argomento?topic=${encodeURIComponent(lesson.topic)}">${icon('target', 15)} Quiz sull’argomento</a>` : ''}
          <button class="btn btn--ghost btn--sm" type="button" data-compare-similar ${similar.length ? '' : 'disabled'}>${icon('layers', 15)} Confronta con un simile</button>
        </div>
        ${similar.length ? `<section class="sign-similar">
          <div class="eyebrow">${icon('layers', 14)} Segnali simili</div>
          <div class="sign-similar__grid">
            ${similar.map((item) => `<button class="sign-similar__item" type="button" data-similar-sign="${item.id}">
              <span class="sign-similar__art">${signVisual(item, { size: 74 })}</span>
              <span>${escapeHtml(item.name)}</span>
            </button>`).join('')}
          </div>
        </section>` : ''}
      </div>`,
    footer: `
      <button class="btn btn--ghost" data-fav>${icon('bookmark', 15)} <span>${isFavorite('signs', sign.id) ? 'Nei preferiti' : 'Salva nei preferiti'}</span></button>
      <button class="btn btn--primary" data-close>Chiudi</button>`
  });
  const favButton = modal.root.querySelector('[data-fav]');
  favButton.addEventListener('click', () => {
    const on = toggleFavorite('signs', sign.id);
    favButton.innerHTML = `${icon('bookmark', 15)} <span>${on ? 'Nei preferiti' : 'Salva nei preferiti'}</span>`;
    drawGrid();
  });
  modal.root.querySelectorAll('[data-similar-sign]').forEach((button) => {
    button.addEventListener('click', () => openSign(button.dataset.similarSign));
  });
  modal.root.querySelector('[data-compare-similar]')?.addEventListener('click', () => {
    if (similar.length) openCompare([sign.id, similar[0].id]);
  });
}

let drawGrid = () => {};

export async function render({ query = {} } = {}) {
  let searchText = '';
  const requested = query.category || query.categoria;
  let category = data.signCategories.some((item) => item.id === requested) ? requested : null;
  let onlyFavorites = false;
  let compareMode = false;
  const selected = new Set();

  const categories = [{ id: null, label: 'Tutti' }, ...data.signCategories];
  const favoritesCount = store.state.favorites.signs.length;

  const node = el(`
    <div class="stack stack--lg">
      <section class="card" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px;align-items:center">
        <div>
          <span class="eyebrow">${icon('signs', 14)} Ripassa</span>
          <h1 style="margin:6px 0 8px">L’enciclopedia dei segnali e delle spie.</h1>
          <p class="lead" style="margin:0">${data.signs.length} segnali e spie spiegati con significato, comportamento, distanze, esempi e errori tipici. Cerca per nome o per situazione.</p>
        </div>
        <div class="stack--sm" style="display:grid;gap:10px;justify-items:end">
          <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:flex-end">
            <span class="badge badge--primary">${data.signCategories.length} categorie</span>
            <span class="badge">${icon('bookmark', 12)} ${favoritesCount} preferiti</span>
          </div>
          <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:flex-end">
            <button class="btn btn--soft btn--sm" id="visual-quiz" type="button">${icon('eye', 15)} Quiz visivo</button>
            <button class="btn btn--ghost btn--sm" id="compare-toggle" type="button">${icon('layers', 15)} Confronta</button>
          </div>
        </div>
      </section>

      <div class="stack--sm" style="display:grid;gap:10px">
        <div class="row row--wrap" style="gap:10px">
          <div class="search" style="flex:1;min-width:220px">
            ${icon('search', 18)}
            <input type="search" id="sign-search" placeholder="Cerca un segnale: stop, precedenza, divieto di sosta…" aria-label="Cerca un segnale">
          </div>
          <button class="chip ${onlyFavorites ? 'is-active' : ''}" id="fav-filter" type="button">${icon('bookmark', 14)} Preferiti</button>
        </div>
        <div class="row row--wrap" id="sign-categories" style="gap:6px">
          ${categories.map((item) => `<button class="chip ${item.id === category ? 'is-active' : ''}" data-cat="${item.id ?? ''}" type="button">${escapeHtml(item.label)}</button>`).join('')}
        </div>
      </div>

      <div class="row row--between">
        <p class="small muted" id="sign-count" style="margin:0"></p>
        <span class="tiny muted">Immagini ufficiali della segnaletica, con schemi originali dove non disponibili</span>
      </div>

      <div class="sign-grid" id="sign-grid"></div>
      <div class="compare-bar" id="compare-bar" hidden>
        <div class="compare-bar__info">
          <strong id="compare-count">0</strong> segnali scelti
          <span class="tiny muted">Scegli 2 o 3 segnali</span>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn btn--ghost btn--sm" id="compare-clear" type="button">Annulla</button>
          <button class="btn btn--primary btn--sm" id="compare-open" type="button" disabled>${icon('layers', 14)} Confronta</button>
        </div>
      </div>
    </div>`);

  const grid = node.querySelector('#sign-grid');
  const count = node.querySelector('#sign-count');
  const search = node.querySelector('#sign-search');
  const compareBar = node.querySelector('#compare-bar');
  const compareCount = node.querySelector('#compare-count');
  const compareOpen = node.querySelector('#compare-open');
  const compareToggle = node.querySelector('#compare-toggle');

  function updateCompareBar() {
    compareBar.hidden = !compareMode;
    compareCount.textContent = String(selected.size);
    compareOpen.disabled = selected.size < 2;
  }

  drawGrid = () => {
    let signs = searchSigns(searchText, category);
    if (onlyFavorites) signs = signs.filter((sign) => store.state.favorites.signs.includes(sign.id));
    count.textContent = `${signs.length} ${signs.length === 1 ? 'segnale' : 'segnali'}`;
    if (!signs.length) {
      grid.innerHTML = `<div style="grid-column:1/-1">${emptyState({
        iconName: 'search',
        title: 'Nessun segnale trovato',
        text: onlyFavorites ? 'Non hai ancora salvato segnali nei preferiti.' : 'Prova con un altro termine o scegli un’altra categoria.',
        action: '<button class="btn btn--ghost btn--sm" data-reset>Mostra tutti</button>'
      })}</div>`;
      return;
    }
    grid.innerHTML = signs.map((sign) => signCard(sign, { selected: selected.has(sign.id), compareMode })).join('');
  };

  search.addEventListener('input', debounce(() => {
    searchText = search.value;
    drawGrid();
  }, 120));

  node.querySelector('#sign-categories').addEventListener('click', (event) => {
    const button = event.target.closest('[data-cat]');
    if (!button) return;
    category = button.dataset.cat || null;
    node.querySelectorAll('[data-cat]').forEach((chip) => chip.classList.toggle('is-active', chip === button));
    drawGrid();
  });

  node.querySelector('#fav-filter').addEventListener('click', (event) => {
    onlyFavorites = !onlyFavorites;
    event.currentTarget.classList.toggle('is-active', onlyFavorites);
    drawGrid();
  });

  compareToggle.addEventListener('click', () => {
    compareMode = !compareMode;
    selected.clear();
    compareToggle.className = `btn btn--sm ${compareMode ? 'btn--soft' : 'btn--ghost'}`;
    compareToggle.innerHTML = `${icon('layers', 15)} ${compareMode ? 'Confronto attivo' : 'Confronta'}`;
    drawGrid();
    updateCompareBar();
    if (compareMode) toast('Scegli due o tre segnali da confrontare.', { duration: 2600 });
  });

  node.querySelector('#compare-clear').addEventListener('click', () => {
    selected.clear();
    drawGrid();
    updateCompareBar();
  });

  compareOpen.addEventListener('click', () => {
    if (selected.size >= 2) openCompare([...selected]);
  });

  node.querySelector('#visual-quiz').addEventListener('click', openVisualQuiz);

  grid.addEventListener('click', (event) => {
    if (event.target.closest('[data-reset]')) {
      searchText = '';
      search.value = '';
      category = null;
      onlyFavorites = false;
      node.querySelector('#fav-filter').classList.remove('is-active');
      node.querySelectorAll('[data-cat]').forEach((chip) => chip.classList.toggle('is-active', chip.dataset.cat === ''));
      drawGrid();
      return;
    }
    const card = event.target.closest('[data-sign]');
    if (!card) return;
    if (compareMode) {
      const id = card.dataset.sign;
      if (selected.has(id)) selected.delete(id);
      else if (selected.size >= 3) {
        toast('Puoi confrontare al massimo tre segnali.', { type: 'warn' });
        return;
      } else selected.add(id);
      drawGrid();
      updateCompareBar();
      return;
    }
    openSign(card.dataset.sign);
  });

  drawGrid();
  updateCompareBar();

  return {
    node,
    title: 'Ripassa i segnali',
    subtitle: `Enciclopedia · ${data.signs.length} voci`,
    cleanup: null
  };
}
