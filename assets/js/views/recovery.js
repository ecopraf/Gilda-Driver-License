import { store } from '../store.js';
import { icon } from '../icons.js';
import { el, escapeHtml, toast, downloadFile, confirmDialog } from '../ui.js';

function rawPreview(raw) {
  return raw.length > 12000 ? `${raw.slice(0, 12000)}\n\n[…anteprima troncata: usa Esporta o Copia per il payload completo]` : raw;
}

function itemLabel(item, index) {
  return item?.detectedAt ? `Payload ${index + 1} · ${item.detectedAt}` : `Payload ${index + 1}`;
}

function statusText(result) {
  if (!result) return '';
  if (result.status === 'partial') return 'Recupero parziale applicato. La copia originale è ancora in quarantena: esportala e poi conferma la chiusura.';
  if (result.status === 'recovered') return 'Recupero completato e verificato.';
  if (result.status === 'applied_unclean') return 'I dati recuperati sono stati applicati, ma la quarantena non è stata rimossa. Esporta la copia e riprova.';
  if (result.status === 'unrecoverable') return 'Il payload non può essere convertito in uno stato valido. Puoi esportarlo o copiarlo per recuperarlo manualmente.';
  if (result.status === 'write_failed') return 'Il salvataggio del recupero non è riuscito. Il payload originale è rimasto in quarantena.';
  if (result.status === 'quarantine_write_failed') return 'Non è stato possibile conservare una copia della quarantena: nessuna scrittura distruttiva è stata eseguita.';
  if (result.status === 'state_missing') return 'Lo stato recuperato non è più presente: la quarantena è stata conservata. Esportala o applica di nuovo il recupero.';
  if (result.status === 'state_malformed' || result.status === 'state_invalid') return 'Lo stato persistito non è valido: la quarantena è stata conservata. Esportala o applica di nuovo il recupero.';
  if (result.status === 'state_mismatch' || result.status === 'post_accept_state_mismatch') return 'Lo stato persistito non corrisponde al recupero atteso: la quarantena è stata conservata.';
  if (result.status === 'quarantine_missing' || result.status === 'quarantine_corrupt' || result.status === 'quarantine_not_applied') return 'La quarantena non è più allineata alla recovery attiva. Il raw è stato conservato e le scritture restano bloccate.';
  if (result.status === 'cleanup_failed') return 'La chiusura della quarantena non è stata verificata. Il raw è stato ripristinato e le scritture restano bloccate.';
  return result.error || 'Recupero non completato.';
}

export function renderRecoveryView() {
  const recovery = store.recovery;
  const view = document.getElementById('view');
  if (!view) return;
  if (!recovery) {
    view.replaceChildren(el('<div class="card"><h1>Recupero non necessario</h1><a class="btn btn--primary" href="#/">Torna all’app</a></div>'));
    return;
  }

  const items = recovery.items?.length ? recovery.items : (recovery.current ? [recovery.current] : []);
  const raw = recovery.raw || '';
  const quarantineRaw = recovery.quarantineRaw || '';
  const errors = Array.isArray(recovery.errors) ? recovery.errors : [];
  const warnings = Array.isArray(recovery.warnings) ? recovery.warnings : [];
  const node = el(`
    <div class="stack" id="recovery-screen">
      <div class="card" style="border-color:var(--warning-border,#f59e0b)">
        <div class="card__head">
          <div>
            <h1 class="card__title">${icon('shield', 22)} Recupero dei dati locali</h1>
            <div class="card__sub">I tuoi dati originali sono stati conservati. Nessuna scrittura distruttiva è stata eseguita.</div>
          </div>
          <span class="badge">${escapeHtml(recovery.appVersion || 'Gilda')}</span>
        </div>
        <p class="muted">Gilda ha trovato dati locali non validi o non riconosciuti. Prima di continuare, puoi esportare o copiare il payload originale. Il recupero automatico è disponibile solo se il payload è leggibile; un recupero parziale non elimina la copia originale.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn btn--primary" type="button" id="recovery-export">${icon('download', 16)} Esporta payload originale</button>
          <button class="btn btn--ghost" type="button" id="recovery-copy">${icon('copy', 16)} Copia payload</button>
          ${recovery.quarantineCorrupt && quarantineRaw ? `<button class="btn btn--ghost" type="button" id="recovery-quarantine-export">${icon('download', 16)} Esporta quarantena grezza</button>` : ''}
          ${recovery.canApply ? `<button class="btn btn--soft" type="button" id="recovery-apply">${icon('refresh', 16)} Tenta recupero</button>` : ''}
          ${recovery.canAccept ? `<button class="btn btn--danger" type="button" id="recovery-accept">${icon('check', 16)} Accetta recupero parziale</button>` : ''}
        </div>
        <div id="recovery-status" class="callout callout--key" role="status" aria-live="polite" style="margin-top:14px">
          <div class="callout__head">${icon('info', 16)} Stato</div>
          <p>${escapeHtml(recovery.quarantineCorrupt ? (recovery.corruptionReason || 'La quarantena locale non è leggibile.') : recovery.quarantinePersisted ? 'Payload originale conservato in quarantena persistente.' : 'Il payload originale non è ancora stato copiato in una quarantena persistente. Le scritture sono bloccate.')}</p>
        </div>
        ${errors.length ? `<div class="divider"></div><div class="tiny muted"><strong>Problemi rilevati</strong><ul>${errors.slice(0, 12).map((error) => `<li>${escapeHtml(error)}</li>`).join('')}</ul></div>` : ''}
        ${warnings.length ? `<div class="tiny muted" style="margin-top:8px"><strong>Avvisi</strong><ul>${warnings.slice(0, 12).map((warning) => `<li>${escapeHtml(warning)}</li>`).join('')}</ul></div>` : ''}
      </div>
      ${items.map((item, index) => `
        <div class="card" data-recovery-item="${index}">
          <div class="card__head">
            <div><div class="card__title">${escapeHtml(itemLabel(item, index))}</div><div class="card__sub">${item.malformed ? 'JSON malformato' : 'Stato non valido'} · ${item.status === 'applied_partial' ? 'recupero parziale applicato' : 'in attesa'}${index === 0 ? ' · entry attiva per il recupero' : ' · esportabile, non applicata finché la prima entry resta irrisolta'}</div></div>
            <div class="row" style="gap:6px">
              <button class="btn btn--sm btn--ghost" type="button" data-export-index="${index}">${icon('download', 14)} Esporta</button>
              <button class="btn btn--sm btn--ghost" type="button" data-copy-index="${index}">${icon('copy', 14)} Copia</button>
            </div>
          </div>
          <pre class="small" style="overflow:auto;max-height:280px;white-space:pre-wrap;word-break:break-word;background:var(--surface-2);padding:12px;border-radius:10px">${escapeHtml(rawPreview(item.raw || ''))}</pre>
        </div>`).join('')}
      ${!items.length && raw ? `<div class="card"><div class="card__title">Payload corrente</div><pre class="small" style="overflow:auto;max-height:280px;white-space:pre-wrap;word-break:break-word;background:var(--surface-2);padding:12px;border-radius:10px">${escapeHtml(rawPreview(raw))}</pre></div>` : ''}
      <p class="tiny muted">Per sicurezza, finché la quarantena non è risolta, l’app non aggiorna automaticamente i progressi e non sovrascrive il dato originale.</p>
    </div>
  `);
  view.replaceChildren(node);
  document.title = 'Recupero dati · Gilda Drive License';

  const setStatus = (text, type = 'info') => {
    const status = node.querySelector('#recovery-status');
    if (status) {
      status.className = `callout ${type === 'danger' ? 'callout--error' : type === 'warn' ? 'callout--example' : 'callout--key'}`;
      status.querySelector('p').textContent = text;
    }
  };

  const exportRaw = (payload) => {
    downloadFile(`gilda-recovery-raw-${new Date().toISOString().slice(0, 10)}.txt`, payload, 'text/plain');
    setStatus('Payload originale esportato. Conservalo prima di procedere con il recupero.');
  };

  const copyRaw = async (payload) => {
    try {
      await navigator.clipboard.writeText(payload);
      toast('Payload originale copiato.', { type: 'success' });
      setStatus('Payload originale copiato negli appunti.');
    } catch {
      setStatus('Copia non disponibile: usa Esporta payload originale.', 'warn');
    }
  };

  node.querySelector('#recovery-export')?.addEventListener('click', () => exportRaw(raw));
  node.querySelector('#recovery-copy')?.addEventListener('click', () => copyRaw(raw));
  node.querySelector('#recovery-quarantine-export')?.addEventListener('click', () => exportRaw(quarantineRaw));
  node.querySelectorAll('[data-export-index]').forEach((button) => {
    button.addEventListener('click', () => exportRaw(items[Number(button.dataset.exportIndex)]?.raw || ''));
  });
  node.querySelectorAll('[data-copy-index]').forEach((button) => {
    button.addEventListener('click', () => copyRaw(items[Number(button.dataset.copyIndex)]?.raw || ''));
  });

  node.querySelector('#recovery-apply')?.addEventListener('click', () => {
    const result = store.recover();
    setStatus(statusText(result), result.ok ? 'info' : 'danger');
    if (result.ok && result.status === 'recovered') {
      toast('Recupero completato. Ricarico l’app…', { type: 'success' });
      setTimeout(() => window.location.reload(), 700);
      return;
    }
    if (result.ok && result.status === 'partial') {
      toast('Recupero parziale: la copia originale resta disponibile.', { type: 'warn', duration: 6000 });
      renderRecoveryView();
      return;
    }
    if (result.applied) renderRecoveryView();
  });

  node.querySelector('#recovery-accept')?.addEventListener('click', async () => {
    const confirmed = await confirmDialog({
      title: 'Accettare il recupero parziale?',
      message: 'La quarantena viene chiusa e il payload originale eliminato da questo dispositivo. Se vuoi conservarlo, esportalo prima: l’operazione non si può annullare.',
      confirmLabel: 'Accetta recupero',
      cancelLabel: 'Annulla',
      danger: true
    });
    if (!confirmed) return;
    const result = store.acceptRecovery();
    if (result.ok) {
      toast('Quarantena chiusa. Ricarico l’app…', { type: 'success' });
      setTimeout(() => window.location.reload(), 700);
    } else {
      const message = statusText(result);
      renderRecoveryView();
      const status = document.querySelector('#recovery-status p');
      if (status) status.textContent = message;
    }
  });
}
