import { store, repository, resetProgress } from '../store.js';
import { icon } from '../icons.js';
import { el, toast, confirmDialog, downloadFile } from '../ui.js';
import { dayKey, formatDateTime } from '../core/date.js';

export function backupSection() {
  const state = store.state;
  const node = el(`
    <div class="card">
      <div class="card__head">
        <div><div class="card__title">Backup dei progressi</div><div class="card__sub">Esporta, importa o riparti da zero</div></div>
        ${icon('download', 20)}
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn btn--primary" type="button" id="export-progress">${icon('download', 16)} Esporta progressi</button>
        <button class="btn btn--ghost" type="button" id="import-progress-btn">${icon('upload', 16)} Importa progressi</button>
        <button class="btn btn--danger" type="button" id="reset-progress">${icon('trash', 16)} Azzera i progressi</button>
        <input type="file" id="import-progress" accept="application/json,.json" hidden>
      </div>
      <p class="tiny muted" style="margin-top:10px">Il file contiene lezioni, risposte, statistiche e preferiti. Non contiene domande né dati personali oltre al nome che hai scelto.</p>
      <div class="divider"></div>
      <div class="row" style="gap:10px;flex-wrap:wrap">
        <span class="badge">${store.available ? 'Salvataggio locale attivo' : 'Salvataggio locale non disponibile'}</span>
        <span class="badge">Ultimo salvataggio: ${formatDateTime(state.updatedAt)}</span>
      </div>
    </div>`);

  node.querySelector('#export-progress').addEventListener('click', () => {
    downloadFile(`gilda-drive-license-progressi-${dayKey()}.json`, repository.exportText());
    toast('Backup esportato. Conservalo in un posto sicuro.', { type: 'success' });
  });

  const importInput = node.querySelector('#import-progress');
  node.querySelector('#import-progress-btn').addEventListener('click', () => importInput.click());
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    const result = await repository.importData(await file.text());
    if (!result.ok) {
      toast(result.error, { type: 'danger', duration: 5000 });
      return;
    }
    toast('Progressi importati. Ricarico l’app…', { type: 'success' });
    setTimeout(() => window.location.reload(), 800);
  });

  node.querySelector('#reset-progress').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Azzerare i progressi didattici?',
      message: 'Verranno eliminati lezioni completate, risposte, statistiche, preferiti e storico esami. Profilo e impostazioni restano invariati. L’operazione non si può annullare. Se vuoi, esporta prima un backup.',
      confirmLabel: 'Azzera i progressi',
      cancelLabel: 'Annulla',
      danger: true
    });
    if (!ok) return;
    let result;
    try {
      result = await resetProgress();
    } catch (error) {
      toast(`Impossibile azzerare i progressi: ${error?.message || 'errore sconosciuto'}.`, { type: 'danger', duration: 6000 });
      return;
    }
    sessionStorage.removeItem('gdl.exam.active');
    sessionStorage.removeItem('gdl.retry.ids');
    if (result?.eventsCleared === false) {
      console.warn('Progressi azzerati, ma l’archivio eventi non è stato cancellato.', result.eventError);
      toast('Progressi azzerati, ma non è stato possibile cancellare l’archivio eventi. Riprova o svuota i dati del sito.', { type: 'danger', duration: 7000 });
      setTimeout(() => window.location.reload(), 2500);
    } else {
      toast('Progressi azzerati. Si riparte da zero.', { type: 'warn' });
      setTimeout(() => window.location.reload(), 700);
    }
  });

  return node;
}
