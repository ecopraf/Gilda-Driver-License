# Gilda Individual 2.9.0 — Remediation N-01 / N-02 / N-03 / N-04

**Data:** 2026-12-26 · **Branch:** `recovery/2.9.0` · **HEAD:** `9251c13` (invariato) · **PR #15:** Draft / OPEN (invariata)
**Fonte:** `docs/GILDA_INDEPENDENT_C1_C2_VERIFICATION_AUDIT_2.9.0.md`

**Esito: N-01, N-02, N-03, N-04 risolti. Un vincolo del mandato non è rispettabile (§10, N-05).**

---

## 1. Stato Git iniziale e finale

**Iniziale**

```
branch: recovery/2.9.0 · HEAD: 9251c13
 M assets/js/core/storage.js, assets/js/events/event-store.js,
   assets/js/storage/local-repository.js, assets/js/views/recovery.js,
   assets/js/views/settings-backup.js, tools/e2e.mjs
?? 11 file (7 report/audit, 1 report remediation, 3 test)
diff --stat: 6 file, +292/−67
```

**Finale**

```
branch: recovery/2.9.0 · HEAD: 9251c13        (nessun commit, push, merge, rebase, deploy)
diff --stat: 8 file, +361/−73
 M assets/js/ui.js                                          (N-01)
 M assets/js/storage/local-repository.js                    (N-02)
 M docs/GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md (N-02, N-04)
 M tools/e2e.mjs                                            (N-01 test d'integrazione)
?? tests/remediation-n01-n04.test.js                        (N-01, N-02, N-04)
?? docs/… (report aggiornati: KNOWN_LIMITATIONS, CONSOLIDATION, RELEASE_CHECKLIST, E2E coverage)
git diff --check → clean
```

Nessuna modifica a `app-meta.js`, `package.json`, `data/config/app.json`, `manifest.json`, `service-worker.js`: la versione resta `2.8.2` in tutti i punti. Tutte le modifiche preesistenti sono state conservate.

## 2. File modificati e motivazione

| File | Modifica | Perché |
|---|---|---|
| `assets/js/ui.js` | `confirmDialog`: corpo costruito come nodo DOM con `textContent`, titolo escapato, contratto documentato | N-01: la vulnerabilità era nel contratto comune, non nel call site |
| `assets/js/storage/local-repository.js` | `importData` restituisce `unknownKeys` in tutte le varianti (successo, backup rifiutato, storage non disponibile, recovery attiva) | N-02: campo applicabile e informativo; nessun campo di commit fittizio |
| `docs/GILDA_B1_01_…_SPEC_2.9.0.md` | `ImportResult` con ambito esplicito + `ProgressImportResult`/`EventsImportResult`; semantica di idempotenza in `importEvents` | N-02 (contratto) e N-04 (documentazione) |
| `docs/GILDA_INDIVIDUAL_KNOWN_LIMITATIONS.md` | L-04 corretto (4 punti di versione), nuovo L-07 (idempotenza) | N-03, N-04 |
| `docs/GILDA_INDIVIDUAL_2_9_0_CONSOLIDATION_REPORT.md` | nota di stato in testa, conteggi marcati come storici, rettifica del conteggio dei rilievi | N-03 |
| `docs/GILDA_INDIVIDUAL_2_9_0_RELEASE_CHECKLIST.md` | A1 (4 punti), A5 (336), A6 (19) | N-03 |
| `docs/GILDA_E2E_COVERAGE_COMPLETION_REPORT_2.9.0.md` | nota di stato: 18 → 19 scenari | N-03 |
| `tools/e2e.mjs` | `importProgress` esteso con il caso di iniezione (DOM reale) | N-01: test d'integrazione Chromium sul percorso reale |
| `tests/remediation-n01-n04.test.js` | nuovo, 11 test | N-01, N-02, N-04 |

## 3. N-01 — HTML injection: analisi e correzione

### Analisi

1. **Chiamanti di `confirmDialog`**: 6 — `settings-bank.js:131`, `settings-backup.js:46`, `settings-backup.js:69`, `custom-exam.js:152`, `recovery.js:136`, `exam-runner.js:166`.
2. **Natura del contenuto**: tutti passano **testo semplice**. Nessuno usa HTML intenzionale. Un solo valore dinamico non costante: `file.name` (`settings-backup.js:48`) e un numero (`unanswered`, `exam-runner.js:168-170`).
3. **Valori dinamici interpolati nell'HTML**: `message` (non escapato, `ui.js:136`), `title` (non escapato, `ui.js:60`), `confirmLabel`/`cancelLabel` (già escapati, `ui.js:137`).
4. **Escaping esistente**: `escapeHtml` in `core/format.js:37`, riesportato da `ui.js:5`, già usato per toast, etichette dei pulsanti, nomi dei segnali, nome profilo. Idoneo al contesto HTML (sostituisce `& < > " '`).
5. **Altri punti analoghi nei dialog**: verificati `openModal` e i suoi 6 chiamanti. `settings-bank.js:122` esegue `escapeHtml(file.name)`; `signs.js:203/209/210` e `chrome.js:212` escapano; `field()` (`signs.js:8-12`) espara i valori. **`confirmDialog` era l'unico contratto non sicuro.**

### Correzione (contratto, non call site)

```js
// ui.js:119-151
const body = document.createElement('p');
body.className = 'muted';
body.style.margin = '0';
body.textContent = String(message ?? '');
const modal = openModal({ title: escapeHtml(String(title ?? '')), body, footer: …, onClose: … });
```

- **Testo semplice per default**: `message` non attraversa più il parser HTML; nessun escaping necessario perché non c'è interpretazione.
- **`title` escapato** prima di entrare nel percorso HTML di `openModal`.
- **HTML intenzionale** resta possibile solo passando da `openModal` (contratto esplicito), che non è toccato.
- Nessuna modifica ai 6 chiamanti: non serve, il contratto ora è sicuro per costruzione.

### Test N-01

| Requisito | Test | Esito |
|---|---|---|
| Il payload non crea elementi HTML | E2E `importProgress`: `document.querySelectorAll('.modal__body img').length === 0` e `elements <= 1` | PASS |
| `onerror` non viene eseguito | E2E: `window.__pwned === 0` dopo l'apertura del dialog con il payload | PASS |
| `window.__pwned` non impostato | stesso controllo, inizializzato a `0` prima del pick | PASS |
| Nome file mostrato come testo | E2E: `textContent` contiene letteralmente `x<img src=x onerror="window.__pwned=1">.json` | PASS |
| Dialog esistenti funzionanti | E2E `reset`, `recovery`, `recoveryAcceptMissingState` verdi; unit: scansione dei 6 chiamanti (nessun HTML) | PASS |
| HTML intenzionale preservato | `openModal` invariato; i suoi chiamanti non modificati e coperti dagli E2E esistenti | PASS |
| Contratto strutturale | unit: nessun `body:` template, nessun `${message}`, `textContent` usato, titolo escapato | PASS |

**Controllo negativo**: l'audit aveva misurato `{"pwned":1}` con il codice precedente sullo stesso payload; oggi lo stesso percorso restituisce `pwned: 0`. Le asserzioni E2E fallirebbero sul codice vecchio (l'`<img>` sarebbe creato: `imgs = 1`).

## 4. N-02 — Contratto del risultato di importazione

### Analisi

| Aspetto | Risultato |
|---|---|
| Contratto documentato | `ImportResult` con `ok, stateCommitted, eventsCommitted, importedEvents, duplicateEvents, warnings, unknownKeys, rollback?` (spec §`ImportResult`) |
| Risultati reali | `importData` → `{ok, state, warnings, error?}`; `importEvents` → `{ok, importedEvents, duplicateEvents, warnings}` |
| Consumatori | `settings-backup.js` usa `ok`, `error`, `warnings`; nessun consumatore usa `stateCommitted`, `eventsCommitted`, `unknownKeys`, `rollback` |
| Distinzione dei concetti | operazione completata (`ok`), stato persistito (scrittura sincrona verificata), eventi persistiti (transazione unica), chiavi sconosciute (informazione di validazione), rollback (compensazione multi-dominio) |
| Errori/abort/conflitto | `importData`: `ok:false` + `error`, stato precedente intatto. `importEvents`: `throw` (`CONFLICT`/`IMPORT_ERROR`), nessun risultato parziale |
| Import parziale | impossibile per costruzione: stato = scrittura unica; eventi = transazione unica |

### Decisione (mista, motivata campo per campo)

1. **`stateCommitted` / `eventsCommitted`**: **non implementati** — non applicabili. Nessuna operazione scrive stato ed eventi insieme (l'import canonico completo è B1-05, non implementato). Aggiungerli come costanti (`true`/`false` fisso) avrebbe suggerito un commit multi-dominio che non esiste, esattamente ciò che il mandato vieta. **Contratto corretto**: `ImportResult` è dichiarato come forma dell'import canonico completo, con nota esplicita che oggi non è prodotto.
2. **`unknownKeys`**: **implementato** su `importData`, dove è applicabile e informativo (chiavi top-level non riconosciute segnalate dalla validazione, anche quando il backup viene rifiutato). Nessuna ambiguità di durabilità.
3. **`rollback`**: **non implementato** — non applicabile: le due operazioni sono atomiche per costruzione, non c'è nulla da compensare. Documentato.
4. **Forme reali documentate**: `ProgressImportResult` (importData) e `EventsImportResult` (importEvents) con i campi effettivi e la semantica di `ok`.

### Test N-02

| Test | Esito |
|---|---|
| `importData` valido → `unknownKeys: []` | PASS |
| `importData` con chiave extra → `ok:false` e `unknownKeys: ['futureField']`, **nessuna scrittura** | PASS |
| `importData` su archivio non valido → chiavi esatte `error, ok, state, unknownKeys, warnings` | PASS |
| `importEvents` → chiavi esatte `duplicateEvents, importedEvents, ok, warnings` | PASS |
| Nessun campo `stateCommitted`/`eventsCommitted`/`rollback` nei risultati | PASS |

Nessuna modifica alla scrittura: l'atomicità di C2 è intatta (verificata in §7).

## 5. N-03 — Documenti aggiornati

| Documento | Intervento |
|---|---|
| `GILDA_INDIVIDUAL_2_9_0_CONSOLIDATION_REPORT.md` | **nota di stato** in testa (E2E 18→19, unit 322→336, import atomico, conferma C1, contratto `confirmDialog` testo-semplice, `unknownKeys`); conteggi inline marcati "stato al momento del task"; **rettifica del conteggio dei rilievi** con esiti distinti (12 CLOSED-FIX, 5 CLOSED-DESIGN, 1 OPEN-DEFECT parziale D-07, 1 INSUFFICIENT-EVIDENCE R-13, 1 ACCEPTED LIMITATION R-03) |
| `GILDA_INDIVIDUAL_2_9_0_RELEASE_CHECKLIST.md` | A1 → **4 punti** di versione (con nota che `manifest.json` non ha `version`); A5 → **336**; A6 → **19/19** |
| `GILDA_INDIVIDUAL_KNOWN_LIMITATIONS.md` | L-04 riscritto: **quattro** punti (`app-meta.js`, `package.json`, `data/config/app.json`, `service-worker.js`) e passo di rilascio coerente |
| `GILDA_E2E_COVERAGE_COMPLETION_REPORT_2.9.0.md` | nota di stato: 18 scenari al momento del task, 19 oggi (`importProgress`) |

I report storici delle attività precedenti (`B1_02D`, `B1_02E`, `POST_B1_02D_INDEPENDENT_AUDIT`) **non** sono stati riscritti: erano corretti al loro tempo. Nessun valore di versione modificato.

## 6. N-04 — Idempotenza documentata

In `docs/GILDA_B1_01_…_SPEC_2.9.0.md` (sezione `importEvents`) e in `KNOWN_LIMITATIONS` **L-07**:

- identità dell'evento = campo `id`; confronto = uguaglianza JSON completa;
- stesso `id` + contenuto identico → `duplicateEvents`, nessuna riscrittura;
- stesso `id` + contenuto diverso → `CONFLICT`, nessuna sovrascrittura, nessun evento del batch scritto;
- `id` diversi + contenuto identico → **entrambi importati**: nessuna deduplicazione per contenuto semantico;
- dichiarato come **scelta/limite del contratto attuale**, non come garanzia di deduplica;
- nessun hash, normalizzazione o deduplica introdotti (comportamento invariato).

Test che fissano il comportamento: 3 test dedicati (duplicato, conflitto, id diversi/contenuto identico).

## 7. Test eseguiti e risultati

Preflight (prima di ogni suite): RAM 13865 MB disponibili su 15990 (riserva ≥4,8 GB rispettata), swap 0, `memory.max=max`, `oom_kill 0`, porta 4173 libera, nessun processo Node/Chromium.

| Run | Comando | Esito | Peak cgroup | Node VmRSS | OOM | Residui |
|---|---|---|---|---|---|---|
| Unit completi | `npm test` | **347 PASS / 0 FAIL** (336 + 11 nuovi) | — | — | — | — |
| C1/C2 + N (regressioni) | `node --test tests/remediation-c1-c2.test.js tests/remediation-n01-n04.test.js` | **25 PASS / 0 FAIL** | — | — | — | — |
| E2E mirato import (con iniezione) | scenario `importProgress` | **1/1 PASS** | 1794 MB | 131 MB | 0 | 0/0 |
| E2E aggregato | `node tools/e2e.mjs` (heap cap 1024) | **19/19** (`expected=19 executed=19 passed=19 failed=0`) | 2354 MB | 324 MB | 0 | 0/0 |
| C2 su IndexedDB reale | probe `idb-atomicity` | 4/4 riprodotte | 1809 MB | 122 MB | 0 | 0/0 |
| `git diff --check` | — | clean | — | — | — | — |

Due test del nuovo file sono falliti alla prima esecuzione per **difetti del test** (ritaglio della funzione troppo corto; la scansione contava la definizione di `confirmDialog` come chiamante). Diagnosticati e corretti; nessun difetto applicativo.

## 8. Regressioni C1 / C2

| Requisito | Evidenza | Esito |
|---|---|---|
| Conferma C1 dopo validazione e prima della scrittura | `settings-backup.js:41` validazione, `:46` conferma, `:54` import (invariati) | PASS |
| Annullamento senza modifiche | E2E: nome e lezioni invariati dopo cancel (anche dopo il payload N-01) | PASS |
| Import invalido senza scrittura | E2E: nessun dialog, toast `danger`, dati invariati | PASS |
| Nessun falso successo | unit C1 caso 4 + `importData` `ok:false` su storage che lancia | PASS |
| `appendMany` con `add()` in una sola transazione | `event-store.js:122/125`; probe reale caso 1 | PASS |
| Rollback completo su conflitto | probe reale caso 2: `count 3→3`, nessuno dei nuovi scritto | PASS |
| Nessun fallback in memoria nel batch | `event-store.js` ramo errore senza `memory.push` | PASS |
| Concorrenza fra due schede | probe reale caso 4: batch scritto una volta, 6 eventi/6 id | PASS |

Nessun test preesistente è stato indebolito o rimosso: 336 → 347 test, 19 → 19 scenari E2E (uno esteso).

## 9. Limitazioni residue

1. **Test unitari del rendering senza DOM**: in Node non c'è DOM e non è stato aggiunto `jsdom` (avrebbe modificato `package.json`). I test unitari N-01 sono **strutturali** (contratto del codice e dei chiamanti); la verifica funzionale del DOM e dell'assenza di esecuzione è in Chromium (E2E `importProgress`).
2. **`append` singolo** conserva `put()` e il fallback in memoria: fuori ambito, invariato.
3. **Idempotenza per `id`** (L-07): nessuna deduplica per contenuto, per scelta.
4. **Collaudo su dispositivo** (L-05) ancora non eseguito.
5. `unknownKeys` è informativo e non blocca né altera l'import: un backup con chiavi sconosciute resta **rifiutato** dalla validazione dello stato (comportamento preesistente, non modificato).

## 10. Problemi non risolti

### N-05 — `dist` viene rigenerato dalla suite unitaria (conflitto di vincoli)

Il mandato vieta di rigenerare `dist`, ma la suite unitaria **obbligatoria** lo rigenera per progetto:

```
tests/build-isolation.test.js:36  execFileSync(process.execPath, ['tools/build_site.mjs'], …)
tests/build-isolation.test.js:48  execFileSync(process.execPath, ['tools/build_site.mjs'], …)
```

Conseguenze misurate: `dist/` ha mtime `2026-12-26 20:53` (durante `npm test`), nuova directory `dist/assets-v/c021bf6f4c9d/`, `dist/service-worker.js` → `const VERSION = "2.8.2-c021bf6f4c9d"`.

Cosa **non** è cambiato: `dist/` è in `.gitignore:8`, quindi **nessun file versionato** è stato toccato (`git status` non mostra `dist`); la versione resta `2.8.2`; nessun deploy. Cosa **non** è stato rispettato: la lettera del vincolo "non rigenerare `dist`", che è incompatibile con l'esecuzione di `npm test` in questo repository.

Correzione proposta (non applicata, richiede decisione dell'owner): rendere il build disattivabile nei test (variabile d'ambiente, es. `BUILD_OUT_DIR` verso una directory temporanea), così la suite non tocca `dist`.

Nota di trasparenza: anche l'audit indipendente aveva eseguito `npm test` e quindi rigenerato `dist`, pur dichiarando "dist non rigenerato"; la frase era imprecisa per lo stesso motivo, non per una scelta diversa.

---

## Riepilogo

| Rilievo | Stato | Evidenza principale |
|---|---|---|
| **N-01** HTML injection | **RISOLTO** | contratto testo-semplice in `confirmDialog`; E2E Chromium con payload reale: `pwned 0`, `img 0`, nome mostrato come testo; dialog esistenti verdi |
| **N-02** `ImportResult` | **RISOLTO** | `unknownKeys` implementato su `importData`; `stateCommitted`/`eventsCommitted`/`rollback` documentati come non applicabili; forme reali documentate e testate |
| **N-03** documenti | **RISOLTO** | 4 documenti aggiornati con note di stato e conteggi corretti; storia preservata |
| **N-04** idempotenza | **RISOLTO** | spec + L-07; 3 test che fissano il comportamento |
| N-05 `dist` nei test | **SEGNALATO** | conflitto fra vincolo e suite; nessun file versionato toccato |

Nessun commit, push, merge, rebase, deploy, version bump o modifica a manifest/versioni. Suite verde: **347 unitari, 19/19 E2E**. Mi fermo in attesa della valutazione dell'owner.
