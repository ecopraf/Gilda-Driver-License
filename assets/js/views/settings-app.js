import { data } from '../data.js';
import { icon } from '../icons.js';
import { el, escapeHtml, toast } from '../ui.js';

export function appSection() {
  const node = el(`
    <div class="card">
      <div class="card__head">
        <div><div class="card__title">App e modalità offline</div><div class="card__sub">Installabile su iPhone, iPad e computer</div></div>
        ${icon('download', 20)}
      </div>
      <div class="stack--sm" style="display:grid;gap:10px">
        <div class="row row--between"><span class="small">Versione app</span><span class="version-chip" title="Versione dell’app in esecuzione">v${escapeHtml(data.config?.version || '—')}</span></div>
        <div class="row row--between"><span class="small">Stato connessione</span><span class="badge ${navigator.onLine ? 'badge--success' : 'badge--warn'}" id="net-status">${navigator.onLine ? 'Online' : 'Offline'}</span></div>
        <div class="row row--between"><span class="small">Service worker</span><span class="badge">${'serviceWorker' in navigator && navigator.serviceWorker.controller ? 'Attivo' : 'In attesa'}</span></div>
        <div class="row row--between"><span class="small">Installazione</span><span class="badge">${window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone ? 'Installata' : 'Non installata'}</span></div>
        <div class="row row--between"><span class="small">Spazio usato dai progressi</span><span class="badge" id="storage-size">—</span></div>
      </div>
      <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
        <button class="btn btn--primary" type="button" data-install>${icon('download', 16)} Installa l’app</button>
        <button class="btn btn--ghost btn--sm" type="button" id="refresh-app">${icon('refresh', 15)} Aggiorna</button>
      </div>
      <p class="tiny muted" style="margin-top:10px">Dopo il primo caricamento completo, lezioni, segnali e banca dati restano disponibili offline. Su iPhone usa Safari → Condividi → Aggiungi alla schermata Home.</p>
    </div>`);

  node.querySelector('#refresh-app').addEventListener('click', async () => {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.update()));
    }
    toast('Controllo aggiornamenti completato. Ricarico…', { type: 'success' });
    setTimeout(() => window.location.reload(), 800);
  });

  try {
    const bytes = new Blob([localStorage.getItem('gdl.state.v1') || '']).size;
    node.querySelector('#storage-size').textContent = `${(bytes / 1024).toFixed(1)} KB`;
  } catch {
    node.querySelector('#storage-size').textContent = 'n/d';
  }
  return node;
}

export function infoSection() {
  const config = data.config;
  return el(`
    <div class="card">
      <div class="card__head">
        <div><div class="card__title">Informazioni e fonti</div><div class="card__sub">Versione in esecuzione ${escapeHtml(config?.version || '1.0.0')}</div></div>
        ${icon('info', 20)}
      </div>
      <p class="small muted">Contenuti didattici aggiornati al <strong>${escapeHtml(config?.contentUpdated || '—')}</strong>. Listato ufficiale A/B: <strong>${escapeHtml(data.officialMeta?.sourceVersion || '—')}</strong>, aggiornato al <strong>${escapeHtml(data.officialMeta?.updatedAt || '—')}</strong>. Riferimenti: Codice della Strada e Regolamento di esecuzione, Ministero delle Infrastrutture e dei Trasporti, Portale dell’Automobilista.</p>
      <div class="stack--sm" style="display:grid;gap:6px;margin-top:10px">
        <a class="link-arrow small" href="https://www.portaleautomobilista.it/" target="_blank" rel="noopener">Portale dell’Automobilista ${icon('arrow-right', 13)}</a>
        <a class="link-arrow small" href="https://www.normattiva.it/" target="_blank" rel="noopener">Normattiva · Codice della Strada ${icon('arrow-right', 13)}</a>
        <a class="link-arrow small" href="https://www.mit.gov.it/" target="_blank" rel="noopener">Ministero delle Infrastrutture e dei Trasporti ${icon('arrow-right', 13)}</a>
        <a class="link-arrow small" href="#/crediti">Crediti immagini e licenze ${icon('arrow-right', 13)}</a>
      </div>
      <div class="divider"></div>
      <div class="notice">${icon('alert', 16)}<span>Questa app è uno strumento di studio indipendente, non un prodotto ufficiale. Include il listato ministeriale A/B aggiornato al 30/10/2026, ma non sostituisce il manuale di scuola guida. In caso di dubbi normativi, prevale la fonte ufficiale.</span></div>
      <p class="tiny muted" style="margin-top:10px">Le immagini dei segnali provengono dal listato ministeriale, dalla raccolta QuizPatenteB (MIT) e da Wikimedia Commons; dove un’immagine non è disponibile, l’app usa uno schema originale. Le figure dei quesiti sono incluse nella banca dati e dichiarate di pubblico dominio dal committente (8 dicembre 2026). I progressi sono salvati solo nel browser: cancellando i dati del sito si perdono, salvo backup esportato.</p>
    </div>`);
}
