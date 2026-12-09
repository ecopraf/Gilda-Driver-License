import { data, searchSigns, signCategoryLabel } from '../data.js';
import { store, toggleFavorite, isFavorite } from '../store.js';
import { icon } from '../icons.js';
import { el, escapeHtml, emptyState, debounce, openModal } from '../ui.js';
import { signVisual } from '../sign-visual.js';

function field(value) {
  if (value == null || value === '') return '<p class="muted small" style="margin:0">—</p>';
  if (Array.isArray(value)) return `<ul style="margin:0;padding-left:1.1em">${value.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
  return `<p style="margin:0">${escapeHtml(value)}</p>`;
}

export function openSign(id) {
  const sign = data.signById.get(id);
  if (!sign) return;
  const modal = openModal({
    title: escapeHtml(sign.name),
    wide: true,
    body: `
      <div class="sign-detail">
        <div class="sign-detail__art">${signVisual(sign, { size: 150 })}</div>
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
        ${sign.lesson ? `<a class="btn btn--soft btn--sm" href="#/lezione/${sign.lesson}">${icon('book', 15)} Vai alla lezione collegata</a>` : ''}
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
}

let drawGrid = () => {};

export async function render({ query = {} } = {}) {
  let searchText = '';
  const requested = query.category || query.categoria;
  let category = data.signCategories.some((item) => item.id === requested) ? requested : null;
  let onlyFavorites = false;

  const categories = [{ id: null, label: 'Tutti' }, ...data.signCategories];
  const favoritesCount = store.state.favorites.signs.length;

  const node = el(`
    <div class="stack stack--lg">
      <section class="card" style="display:grid;grid-template-columns:minmax(0,1.5fr) auto;gap:18px;align-items:center">
        <div>
          <span class="eyebrow">${icon('signs', 14)} Ripassa</span>
          <h1 style="margin:6px 0 8px">L’enciclopedia dei segnali e delle spie.</h1>
          <p class="lead" style="margin:0">${data.signs.length} segnali e spie spiegati con significato, comportamento, distanze, esempi e errori tipici. Cerca per nome o per situazione.</p>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:flex-end">
          <span class="badge badge--primary">${data.signCategories.length} categorie</span>
          <span class="badge">${icon('bookmark', 12)} ${favoritesCount} preferiti</span>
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
    </div>`);

  const grid = node.querySelector('#sign-grid');
  const count = node.querySelector('#sign-count');
  const search = node.querySelector('#sign-search');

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
    grid.innerHTML = signs.map((sign) => `
      <button class="sign-card" type="button" data-sign="${sign.id}" aria-label="${escapeHtml(sign.name)}: apri la scheda">
        <div class="sign-card__art">${signVisual(sign, { size: 74 })}</div>
        <div class="sign-card__name">${escapeHtml(sign.name)}</div>
        <div class="sign-card__cat">${escapeHtml(signCategoryLabel(sign.category))}</div>
      </button>`).join('');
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
    if (card) openSign(card.dataset.sign);
  });

  drawGrid();

  return {
    node,
    title: 'Ripassa i segnali',
    subtitle: `Enciclopedia · ${data.signs.length} voci`,
    cleanup: null
  };
}
