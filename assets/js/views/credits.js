import { data } from '../data.js';
import { icon } from '../icons.js';
import { el, escapeHtml } from '../ui.js';

function sourceLabel(source = '') {
  if (source.includes('Wikimedia')) return 'Wikimedia Commons';
  if (source.includes('QuizPatenteB')) return 'Listato / QuizPatenteB';
  if (source.includes('originale')) return 'Originale';
  return source || '—';
}

function licenseBadge(license = '') {
  if (license.includes('Public domain') || license.includes('CC0')) return 'badge--success';
  return '';
}

export async function render() {
  const catalog = data.assetCatalog;
  const summary = catalog?.summary || {};
  const signs = catalog?.signs || [];
  const byLicense = Object.entries(summary.byLicense || {}).sort((a, b) => b[1] - a[1]);
  const categories = new Map((data.signCategories || []).map((category) => [category.id, category.label]));

  const node = el(`
    <div class="stack stack--lg">
      <section class="card">
        <span class="eyebrow">${icon('signs', 14)} Crediti immagini</span>
        <h1 style="margin:6px 0 8px">Da dove arrivano le figure.</h1>
        <p class="lead" style="margin:0">Ogni immagine ha una fonte e una licenza. Le figure dei quesiti sono incluse nella banca dati: il committente le ha dichiarate di pubblico dominio l’8 dicembre 2026.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:14px">
          <a class="btn btn--ghost btn--sm" href="./data/assets/credits.json" download>${icon('download', 15)} Scarica credits.json</a>
          <a class="btn btn--ghost btn--sm" href="/THIRD_PARTY_NOTICES.md" target="_blank" rel="noopener">${icon('book-open', 15)} Note legali</a>
        </div>
      </section>

      <div class="grid grid--4">
        <div class="stat"><span class="stat__label">Segnali catalogati</span><span class="stat__value">${summary.signs || 0}</span><span class="stat__hint">Con immagine o schema</span></div>
        <div class="stat"><span class="stat__label">Schemi originali</span><span class="stat__value">${summary.diagrams || 0}</span><span class="stat__hint">SVG CC0</span></div>
        <div class="stat"><span class="stat__label">Figure dei quiz</span><span class="stat__value">${summary.questionFigures || 0}</span><span class="stat__hint">${summary.questionAssociations || 0} associazioni</span></div>
        <div class="stat"><span class="stat__label">Asset catalogati</span><span class="stat__value">${summary.assets || 0}</span><span class="stat__hint">credits.json</span></div>
      </div>

      <section class="card">
        <div class="card__head"><div><div class="card__title">Licenze presenti</div><div class="card__sub">Riepilogo dell'archivio locale</div></div>${icon('shield', 20)}</div>
        <div class="table-wrap" tabindex="0" role="region" aria-label="Riepilogo delle licenze">
          <table class="table">
            <thead><tr><th>Licenza</th><th>Asset</th></tr></thead>
            <tbody>${byLicense.map(([license, count]) => `<tr><td><span class="badge ${licenseBadge(license)}">${escapeHtml(license)}</span></td><td class="num">${count}</td></tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="notice" style="margin-top:14px">${icon('alert', 16)}<span><strong>Figure dei quesiti:</strong> ${summary.questionFigures || 0} immagini uniche per ${summary.questionAssociations || 0} domande. Sono in <code>assets/images/official/</code> e incluse nel deploy. Licenza: <strong>Public domain</strong>, su dichiarazione del committente (8 dicembre 2026).</span></div>
      </section>

      <section class="card">
        <div class="card__head"><div><div class="card__title">Segnali stradali</div><div class="card__sub">Fonte e licenza di ogni scheda</div></div>${icon('signs', 20)}</div>
        <div class="table-wrap" tabindex="0" role="region" aria-label="Crediti dei segnali stradali">
          <table class="table">
            <thead><tr><th>Segnale</th><th>Categoria</th><th>Fonte</th><th>Licenza</th></tr></thead>
            <tbody>${signs.map((sign) => `
              <tr>
                <td><strong>${escapeHtml(sign.name)}</strong></td>
                <td>${escapeHtml(categories.get(sign.category) || sign.category)}</td>
                <td>${sign.sourceUrl ? `<a href="${escapeHtml(sign.sourceUrl)}" target="_blank" rel="noopener">${escapeHtml(sourceLabel(sign.source))}</a>` : escapeHtml(sourceLabel(sign.source))}</td>
                <td><span class="badge ${licenseBadge(sign.license)}">${escapeHtml(sign.license || '—')}</span></td>
              </tr>`).join('')}</tbody>
          </table>
        </div>
      </section>
    </div>`);

  return {
    node,
    title: 'Crediti immagini',
    subtitle: 'Fonti, licenze e archivio',
    cleanup: null
  };
}
