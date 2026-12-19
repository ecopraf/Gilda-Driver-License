import { bankInfo, refreshImported } from '../data.js';
import { setImportedBank, clearImportedBank } from '../db.js';
import { validateBank } from '../core/import.js';
import { icon } from '../icons.js';
import { el, escapeHtml, toast, confirmDialog, openModal, downloadFile } from '../ui.js';
import { formatDate, formatDateTime } from '../core/date.js';

const TEMPLATE = {
  source: 'official',
  sourceVersion: 'inserire-versione-listato',
  updatedAt: 'AAAA-MM-GG',
  questions: [
    {
      id: 'ESEMPIO-001', topic: 'precedenza', difficulty: 'easy',
      question: 'Negli incroci non regolati si deve dare la precedenza ai veicoli provenienti da destra.',
      answer: true,
      explanation: 'La regola generale impone di dare la precedenza a chi proviene da destra, salvo diversa segnalazione.',
      whyWrong: 'Se la risposta fosse FALSO, si negherebbe la regola generale della precedenza a destra.',
      source: 'official', sourceVersion: 'inserire-versione-listato'
    },
    {
      id: 'ESEMPIO-002', topic: 'velocita', difficulty: 'medium',
      question: 'In autostrada il limite massimo ordinario per un’auto è di 150 km/h.',
      answer: false,
      explanation: 'Il limite ordinario in autostrada è 130 km/h; scende a 110 km/h in caso di pioggia.',
      whyWrong: '150 km/h non è un limite previsto per le autovetture in autostrada.',
      source: 'official', sourceVersion: 'inserire-versione-listato'
    }
  ]
};

export function bankSection() {
  const info = bankInfo();
  const imported = info.imported;
  const node = el(`
    <div class="card">
      <div class="card__head">
        <div><div class="card__title">Banca dati delle domande</div><div class="card__sub">Provenienza sempre visibile nelle domande</div></div>
        ${icon('layers', 20)}
      </div>
      <div class="provenance">
        <div class="provenance__row">
          <div class="stat__icon">${icon('book-open', 18)}</div>
          <div style="flex:1"><b>Domande didattiche originali · ${info.counts.original}</b><span>Scritte per questa app, non ufficiali. Servono a capire le regole e sono sempre etichettate “Didattica originale”.</span></div>
        </div>
        <div class="provenance__row">
          <div class="stat__icon stat__icon--accent">${icon('shield', 18)}</div>
          <div style="flex:1"><b>Listato ufficiale A/B · ${info.counts.official} attive</b><span>${info.official ? `Versione ${escapeHtml(info.official.sourceVersion)} · aggiornato al ${formatDate(info.official.updatedAt)} · ${info.official.count} domande, ${info.official.activeCount} attive. Figure dichiarate di pubblico dominio dal committente (8 dicembre 2026).` : 'Listato ufficiale non disponibile.'}${imported ? ` In più, listato importato il ${formatDateTime(imported.importedAt)} (${imported.count} domande).` : ''}</span></div>
        </div>
        <div class="provenance__row">
          <div class="stat__icon">${icon('book-open', 18)}</div>
          <div style="flex:1"><b>Spiegazioni didattiche · ${info.explanations?.count || 0} (${Math.round((info.explanations?.coverage || 0) * 100)}%)</b><span>${info.explanations?.verified || 0} verificate manualmente, ${info.explanations?.synthetic || 0} sintetiche (${info.explanations?.retrieval || 0} con confronto nel listato, ${info.explanations?.moduleLink || 0} con ripasso guidato). Sono editoriali, non ministeriali, con riferimenti al Codice della Strada.</span></div>
        </div>
        <div class="provenance__row">
          <div class="stat__icon stat__icon--warn">${icon('upload', 18)}</div>
          <div style="flex:1"><b>Altre domande importate · ${info.counts.imported}</b><span>Domande provenienti da fonti esterne, etichettate come “Importate”.</span></div>
        </div>
      </div>
      <div class="divider"></div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn btn--primary" type="button" id="import-bank-btn">${icon('upload', 16)} Importa listato JSON</button>
        <button class="btn btn--ghost" type="button" id="template-bank">${icon('download', 16)} Scarica modello</button>
        ${imported ? `<button class="btn btn--danger" type="button" id="clear-bank">${icon('trash', 16)} Rimuovi banca importata</button>` : ''}
        <input type="file" id="import-bank" accept="application/json,.json" hidden>
      </div>
      <details style="margin-top:14px">
        <summary class="small" style="cursor:pointer;font-weight:700">Formato accettato e note legali</summary>
        <div class="small muted" style="margin-top:8px">
          <p>Il file deve essere un oggetto con <code>questions</code> (array) oppure un array diretto. Ogni domanda richiede almeno:</p>
          <pre class="tiny" style="overflow:auto;background:var(--surface-2);padding:12px;border-radius:10px">{
  "id": "Q0001",
  "topic": "precedenza",
  "question": "Testo della domanda",
  "answer": true,
  "explanation": "Spiegazione verificabile",
  "difficulty": "easy",
  "source": "official",
  "sourceVersion": "2026.3"
}</pre>
          <p>Sono accettati anche i campi italiani <code>domanda</code>, <code>risposta</code>, <code>spiegazione</code>, <code>argomento</code>, <code>fonte</code>. Le domande senza testo o senza risposta Vero/Falso vengono scartate.</p>
          <p><strong>Nota importante:</strong> il listato ufficiale A/B aggiornato al 30/10/2026 è incluso nell’app. Le domande ufficiali non hanno una spiegazione ministeriale. Tutte le ${info.explanations?.count || 0} domande ufficiali hanno ora uno strato editoriale: ${info.explanations?.verified || 0} spiegazioni verificate manualmente, ${info.explanations?.synthetic || 0} spiegazioni sintetiche e ${info.explanations?.moduleLink || 0} ripassi guidati. Le spiegazioni sintetiche confrontano la frase con affermazioni corrette dello stesso listato; i ripassi guidati rimandano al modulo quando non c’è ancora una spiegazione specifica. Nessuna spiegazione è ministeriale. Le ${info.counts.original} domande originali hanno spiegazioni complete. Verifica sempre fonti e diritti d’uso prima di una pubblicazione commerciale.</p>
        </div>
      </details>
    </div>`);

  const bankInput = node.querySelector('#import-bank');
  node.querySelector('#import-bank-btn').addEventListener('click', () => bankInput.click());
  node.querySelector('#template-bank').addEventListener('click', () => {
    downloadFile('modello-domande-gilda-drive-license.json', JSON.stringify(TEMPLATE, null, 2));
    toast('Modello scaricato: compila i campi e importalo.', { type: 'success' });
  });

  bankInput.addEventListener('change', async () => {
    const file = bankInput.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      toast('Il file supera gli 8 MB. Dividilo in più file.', { type: 'danger' });
      return;
    }
    let payload;
    try {
      payload = JSON.parse(await file.text());
    } catch {
      toast('Il file non contiene un JSON valido.', { type: 'danger' });
      return;
    }
    const validation = validateBank(payload);
    if (!validation.ok) {
      toast(validation.error, { type: 'danger', duration: 5000 });
      return;
    }
    await setImportedBank({
      questions: validation.questions,
      meta: validation.meta,
      importedAt: new Date().toISOString(),
      filename: file.name
    });
    await refreshImported();
    openModal({
      title: 'Listato importato',
      body: `
        <p class="small">Ho importato <strong>${validation.questions.length} domande</strong> da <code>${escapeHtml(file.name)}</code>.</p>
        ${validation.errors.length ? `<div class="notice">${icon('alert', 16)}<span>${validation.errors.length} righe sono state scartate perché mancava il testo o la risposta Vero/Falso.</span></div>` : ''}
        <p class="small muted">Le domande sono ora etichettate in base al campo <code>source</code>: “Ministeriale” se <code>official</code>, “Importata” negli altri casi. Controlla sempre la provenienza prima di fidarti di un listato esterno.</p>`,
      footer: '<button class="btn btn--primary" data-close>Ricarica l’app</button>',
      onClose: () => window.location.reload()
    });
  });

  node.querySelector('#clear-bank')?.addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Rimuovere la banca importata?',
      message: 'Le domande importate verranno rimosse. I progressi sulle domande originali restano. I risultati storici restano visibili ma non saranno più rigiocabili se le domande spariscono.',
      confirmLabel: 'Rimuovi',
      danger: true
    });
    if (!ok) return;
    await clearImportedBank();
    await refreshImported();
    toast('Banca importata rimossa.', { type: 'warn' });
    setTimeout(() => window.location.reload(), 700);
  });

  return node;
}
