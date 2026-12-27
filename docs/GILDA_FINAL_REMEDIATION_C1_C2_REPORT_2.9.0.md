# Gilda Individual 2.9.0 — Final Remediation C1 / C2

**Data:** 2026-12-25 · **Branch:** `recovery/2.9.0` · **HEAD:** `9251c13` (invariato) · **PR #15:** Draft / OPEN (invariata)
**Riferimento:** `docs/GILDA_INDIVIDUAL_2_9_0_INDEPENDENT_FINAL_AUDIT.md` (blocchi C1 = A-02, C2 = A-01)

**Verdetto: `PASS — C1 AND C2 VERIFIED`**

---

## 1. Stato iniziale del repository

| Voce | Valore |
|---|---|
| Branch | `recovery/2.9.0` |
| HEAD | `9251c13cfc3bc97d84b73493c2b475a2397d7301` (invariato a fine task) |
| PR #15 | `draft=true`, `state=OPEN` (mai toccata) |
| Modificati (pre-task) | `assets/js/core/storage.js`, `assets/js/storage/local-repository.js`, `assets/js/views/recovery.js`, `tools/e2e.mjs` |
| Non tracciati (pre-task) | 7 file: 5 documenti (consolidamento, limitazioni, checklist, R2, E2E) + `tests/e2e-harness.test.js`, `tests/individual-stability.test.js` |
| Suite pre-task | 322 test unitari, 18 scenari E2E |

Nessuna modifica locale è stata scartata o sovrascritta: i 4 file già modificati sono stati **estesi** (non ripristinati), i 7 non tracciati sono rimasti intatti. Nessun commit, push, merge, rebase, deploy, bump o modifica a manifest/`app-meta.js`/`package.json`/`data/config/app.json`.

## 2. File modificati

| File | Intervento | Ambito |
|---|---|---|
| `assets/js/views/settings-backup.js` | +20/−2 — conferma prima dell'import dei progressi, reset dell'input, messaggi d'errore leggibili | **C1** |
| `assets/js/events/event-store.js` | +38/−8 — `appendMany` atomico (transazione unica, `add()`, nessun fallback in memoria) | **C2** |
| `assets/js/storage/local-repository.js` | +55/−19 — `importEvents`: classificazione completa prima della scrittura + scrittura unica | **C2** |
| `tools/e2e.mjs` | +222/−40 — nuovo scenario `importProgress` (+ scenario già presente di copertura E2E) | **C1** (test) |
| `tests/remediation-c1-c2.test.js` | nuovo, 14 test | C1 + C2 |
| `docs/GILDA_FINAL_REMEDIATION_C1_C2_REPORT_2.9.0.md` | nuovo, questo report | — |

## 3. Correzione C1 — conferma esplicita prima dell'import dei progressi

Flusso ricostruito (`#import-progress` → `change`):

| Passo | Stato |
|---|---|
| 1. Selezione file | `#import-progress-btn` → `input.click()`; input svuotato dopo la lettura (`importInput.value = ''`) così lo stesso file è riutilizzabile |
| 2. Lettura | `await file.text()` |
| 3. **Validazione** | `await repository.validateBackup(text)` — invariata, eseguita **prima** della conferma |
| 4. Rifiuto | se `validation.ok !== true` → toast `danger`, **return**, nessuna conferma, nessuna scrittura |
| 5. **Conferma** | `confirmDialog({ title: 'Sostituire i progressi attuali?', message: …, confirmLabel: 'Importa e sostituisci', cancelLabel: 'Annulla', danger: true })` |
| 6. Annullamento | `if (!confirmed) return;` — nessuna scrittura, nessun toast di successo |
| 7. Import | `await repository.importData(text)` (validazione ripetuta internamente dal repository) |
| 8. Esito | successo **solo** se `result.ok`; in caso contrario toast `danger` con `error.message` |
| 9. UI | toast di successo/avvisi + ricarica dell'app dopo la persistenza |

Il testo della conferma dichiara esattamente cosa viene sostituito (lezioni, risposte, statistiche, preferiti, storico esami), cosa resta invariato (profilo, impostazioni), l'irreversibilità e il consiglio di esportare prima.

Nessuna conferma aggiunta a operazioni non distruttive (export, ispezione). Nessuna seconda conferma: il flusso equivalente di reset e accettazione recovery resta com'era.

**Miglioramento in ambito (A-03):** i messaggi d'errore usano `error?.message` invece di `String(error)`, quindi non appare più il prefisso `RepositoryError:`.

## 4. Test C1

**Caso 1 — Annullamento (E2E reale, scenario `importProgress`)**
Backup valido → dialog aperto → `[data-cancel]` → progressi invariati (`profile.name` = `Prima`), nessun toast di successo, dialogo chiuso. PASS.

**Caso 2 — Conferma (E2E reale)**
Backup valido → `[data-ok]` → ricarica → stato persistito: `profile.name` = `Importato`, `lessons` = 0 (stato precedente effettivamente sostituito). PASS.

**Caso 3 — Backup non valido (E2E reale + unit)**
File `{"app":"altra-app"}` → **nessun dialog**, toast `danger` presente, `profile.name` invariato. PASS.
Unit: `C1: un backup non valido viene rifiutato prima della conferma` (guardia prima di `confirmDialog`, `return` presente).

**Caso 4 — Errore di persistenza (unit, percorso reale `importData` → `importText` → `persist`)**
Storage con `setItem` che lancia `quota superata`: `importData` → `ok:false`, `code=STORAGE_UNAVAILABLE`, **nessuno stato persistito**, progressi esistenti byte-identici, `store.state` invariato. Nessun falso successo. PASS.

**Strutturale (unit):** ordine `validateBackup` → `confirmDialog` → `importData`, presenza di `if (!confirmed) return;`, `danger: true`, testo che dichiara la sostituzione.

## 5. Analisi tecnica del backend eventi

| Aspetto | Risultato dell'analisi |
|---|---|
| Backend | `indexeddb` se `indexedDB.open` è disponibile, altrimenti `memory` (fallback reale, usato anche dai test Node) |
| Struttura | DB `gdl-events`, store `events`, `keyPath: 'id'`, indici `occurredAt`, `type`, `sessionId` |
| Transazioni | IndexedDB: transazioni ACID per store; `readwrite` serializzate dal browser |
| Inserimento multiplo | `appendMany` esisteva ma era **inutilizzato**, usava `put()` (sovrascrive) e su errore **ricadeva in memoria** (`memory.push(...valid)`) → un batch fallito restava visibile tramite `all()`/`count()` |
| Gestione conflitti | a livello applicativo (`sameEvent` + `get` preventivo); nessuna garanzia del backend con `put` |
| Errore intermedio | con `put` nessun abort per chiave duplicata; su errore generico il batch poteva restare parziale in memoria |
| Concorrenza intra-scheda | `enqueue` serializza le operazioni del repository |
| Multi-tab | IndexedDB condiviso per origine; localStorage non condiviso tra profili diversi ma sì tra schede dello stesso profilo |
| `importEvents` (prima) | `append` **per singolo evento** dentro il ciclo → scritture parziali garantite in caso di conflitto a metà batch (difetto A-01 confermato dall'audit) |

## 6. Strategia adottata per C2 e motivazione

Scelta l'**opzione 1** del mandato (transazione atomica del backend), con classificazione completa preventiva:

1. **Classificazione esaustiva prima di scrivere** (`importEvents`): validazione di ogni evento, rilevamento duplicati identici, conflitti su id già presenti e id ripetuti nel batch con contenuto diverso. Nessuna scrittura avviene in questa fase.
2. **Scrittura unica** (`eventStore.appendMany`):
   - `memory`: un solo `push(...valid)` sincrono — atomico (nessun `await` intermedio).
   - `indexeddb`: **una sola transazione `readwrite`** con `add()` per evento. `add()` fallisce se la chiave esiste → la transazione viene annullata → **nessun evento del batch resta scritto**.
3. **Nessun fallback in memoria** in caso di errore: il vecchio `memory.push(...valid)` è stato rimosso dal percorso batch, altrimenti un import fallito sarebbe rimasto visibile (falso successo mascherato).
4. **Mappatura dell'esito**: abort per chiave duplicata → `CONFLICT`; altri errori → `IMPORT_ERROR` con `details.wrote = 0`. Nessun risultato `ok` senza transazione completata.

**Perché non solo pre-verifica:** tra `get` preventivo e scrittura un'altra scheda può inserire lo stesso id. Con `add()` la finestra si chiude a livello di backend: la transazione aborta e nulla viene scritto (verificato sperimentalmente, §9 caso 4). Il contratto B1-01 ("scrittura eventi atomica per batch") è ora rispettato dal codice, senza modificare il contratto.

## 7. Prove di atomicità

Probe read-only su **IndexedDB reale** in Chromium (`.agent_tmp/audit/idb-atomicity.mjs`, server statico + moduli reali importati nella pagina; nessun dato reale, store svuotato all'avvio):

| # | Scenario | Esito |
|---|---|---|
| 1 | batch valido di 3 eventi | `ok:true`, `imported:3`, `backend:indexeddb`, `count:3` |
| 2 | `appendMany([nuovo, esistente, nuovo])` | `ok:false`, `conflict:true`, errore `Key already exists in the object store.`, `count 3 → 3`, **nessuno dei due nuovi scritto** |
| 3 | `importEvents([nuovo, conflitto, nuovo])` | `CONFLICT`, `count 3 → 3`, nessuno dei nuovi scritto |
| 4 | due schede (stesso profilo → stesso IndexedDB) importano lo stesso batch insieme | scheda A `imported:3`, scheda B `CONFLICT`; DB: **6 eventi, 6 id unici**, batch scritto esattamente una volta |

## 8. Test dei conflitti a inizio, metà e fine batch

Tutti su event store reale (backend memoria) in `tests/remediation-c1-c2.test.js`:

| Caso | Asserzione | Esito |
|---|---|---|
| 1 — batch valido | `importedEvents=3`, `count=3`, ordine e payload `[1,2,3]` preservati | PASS |
| 2 — conflitto primo evento | `CONFLICT`, `count` invariato, evento originale intatto, secondo evento assente | PASS |
| 3 — conflitto a metà batch | `CONFLICT`, `count` invariato, **entrambi** gli altri eventi del batch assenti | PASS |
| 4 — conflitto ultimo evento | `CONFLICT`, `count` invariato, i due eventi precedenti **non** scritti | PASS |
| 6 — duplicati identici | `importedEvents=1`, `duplicateEvents=1`, `count=2`; re-import: `imported=0`, `duplicates=2` | PASS |
| 6b — stesso id, contenuto diverso nel batch | `CONFLICT`, `count=0` | PASS |

## 9. Test di errore e concorrenza

| Caso | Metodo | Esito |
|---|---|---|
| 5 — errore di persistenza | `appendMany` del backend restituisce `ok:false` (`QuotaExceededError`) | `IMPORT_ERROR`, messaggio propagato, **0 eventi scritti** |
| 5b — conflitto rilevato dal backend in scrittura | `appendMany` → `conflict:true` (`ConstraintError`) | `CONFLICT`, `count=0` |
| 7 — concorrenza intra-scheda | 3 `importEvents` simultanei dello stesso batch via `Promise.all` | `imported=3` complessivi, `duplicates=6`, `count=3` (nessuna duplicazione, nessuna perdita) |
| 7b — concorrenza multi-tab (reale) | due schede, stesso IndexedDB, stesso batch | 6 eventi unici, batch scritto una volta, secondo import `CONFLICT` |
| Backend memoria | `appendMany` su store memoria | `ok:true`, `backend:'memory'` → `durable` resta `false` nel contratto (nessuna durabilità dichiarata) |
| Backend non disponibile in scrittura | IndexedDB che fallisce all'apertura/transazione | `appendMany` → `ok:false`, `count:0`, **nessun evento nel livello memoria** |

## 10. Esito R-13

**Definizione originaria (fornita dal committente, assente nei documenti del repo):** residui della ricostruzione — (a) chiamate `assertRecoveryClear` duplicate, (b) stringhe italiane con mojibake, (c) `console.log` diagnostici nel codice di recovery.

| Punto | Verifica | Stato attuale |
|---|---|---|
| a) `assertRecoveryClear` duplicate | 5 occorrenze, una per operazione (`saveEvent` 258, `importEvents` 328, `deleteEvents` 376, `clearEventStore` 579, `reset` 619); script sulle coppie consecutive: **nessuna** | corretto; il diff mostra la rimozione delle 3 chiamate doppie |
| b) mojibake | `grep -rnP "â€™|â€œ|Ã¨|dellâ"` su `assets/js`: nessuna occorrenza | corretto |
| c) `console.log` diagnostici | nessun `console.*` in `views/recovery.js`; nessun `console.log` in `local-repository.js` e `core/storage.js` | corretto |

**Verdetto R-13: `CLOSED — FIX VERIFIED`.** Limite della verifica: la definizione originale non è tracciata in alcun documento del repository (il testo è quello fornito dal committente); la verifica è quindi sullo stato del codice rispetto a quella descrizione, non sulla provenienza del rilievo. Nessun codice modificato per R-13.

## 11. Test unitari ed E2E

| Suite | Prima | Dopo | Esito |
|---|---|---|---|
| Test unitari/statici (`npm test`) | 322 | **336** (+14) | **336 PASS / 0 FAIL** |
| Scenari E2E | 18 | **19** (`importProgress`) | **19 definiti / 19 eseguiti / 19 PASS / 0 FAIL** |
| Harness guard (`tests/e2e-harness.test.js`) | 5 | 5 | PASS (registry coerente con le funzioni) |
| E2E mirato C1 | — | 1 scenario, 4 casi | PASS in isolamento (5,8 s) e nell'aggregato |

Copertura **aumentata**, mai ridotta. Nessun test disabilitato, nessun retry dopo anomalia. Distinzione degli esiti: nessun fallimento applicativo, di test o infrastrutturale da segnalare.

**Validità delle regressioni:** il probe dell'audit, rieseguito dopo le correzioni, mostra il cambiamento di comportamento — prima `count before: 1 after: 2` con evento nuovo scritto, dopo `count before: 1 after: 1` con evento nuovo **non** scritto. I nuovi test fallirebbero con il codice precedente.

## 12. Risultato build

```
Build statica: 1172 file, 24 MB in dist/
```

- 1172 file confermati (`find dist -type f | wc -l`).
- Verifica di allineamento: `dist/assets-v/*/js/views/settings-backup.js` e `.../events/event-store.js` hanno **sha256 identico** ai sorgenti; il testo della conferma è presente nel bundle.
- Versioni e manifest **non** modificati (`app-meta.js`, `package.json`, `data/config/app.json`, `manifest.json`, `service-worker.js` intatti); il fingerprint del SW in `dist/` è rigenerato dal build, come previsto.

## 13. Misure resource-safe

Preflight prima di ogni run: memoria disponibile, `memory.events`, processi Node/Chromium, disco, porta 4173. Regole rispettate: un solo browser, esecuzione sequenziale, heap cap, watchdog, circuit breaker, log in `.agent_tmp/`, nessun retry automatico.

| Run | Scenario | MemAvail | Peak cgroup | Node VmRSS | Chromium | Breaker | `oom_kill` | Residui |
|---|---|---|---|---|---|---|---|---|
| Import mirato | 1/1 PASS | 13.6 GB | 1588 MB | 132 MB | 0 MB | no | 0 | 0/0 |
| IDB probe (reale) | 4 prove | 13.6 GB | 1597–1605 MB | 122–123 MB | 0 MB | no | 0 | 0/0 |
| Aggregato intermedio | 19/19 PASS | 13.6 GB | 2223 MB | 325 MB | 4 MB | no | 0 | 0/0 |
| **Aggregato finale** | **19/19 PASS** | **13.6 GB** | **2198 MB** | **329 MB** | **4 MB** | **no** | **0** | **0/0** |

Picco massimo sotto la soglia di sicurezza; nessun processo Node, Chromium o server HTTP residuo a fine run.

## 14. Limitazioni

1. **`append` singolo invariato**: `saveEvent` mantiene il vecchio comportamento (su errore IndexedDB ricade in memoria). Non riguarda l'import (che usa solo `appendMany`) e non produce falsi successi, perché il risultato continua a dichiarare `durable:false`. Fuori ambito C1/C2: segnalato, non modificato.
2. **Coordinamento multi-tab dello stato** (L-01) resta assente: gli eventi sono ora transazionalmente sicuri, lo **stato** continua a essere last-write-wins.
3. **Atomicità verificata su Chromium desktop headless** con IndexedDB reale; il comportamento di IndexedDB su Safari/iOS non è stato esercitato (confluisce in L-05, collaudo su dispositivo).
4. **Conferma C1 verificata su Chromium headless**: interazione touch reale, `confirmDialog` su iOS e comportamento con file picker nativo restano da collaudare su dispositivo.
5. Il conteggio E2E passa da 18 a 19 per la nuova copertura: non è una riduzione, ma va allineato nei documenti che citano "18/18".

## 15. `git diff --check`

```
$ git diff --check
(nessun output)   → clean
```

## 16. Stato finale del working tree

```
 M assets/js/core/storage.js
 M assets/js/events/event-store.js
 M assets/js/storage/local-repository.js
 M assets/js/views/recovery.js
 M assets/js/views/settings-backup.js
 M tools/e2e.mjs
?? docs/GILDA_E2E_COVERAGE_COMPLETION_REPORT_2.9.0.md
?? docs/GILDA_FINAL_REMEDIATION_C1_C2_REPORT_2.9.0.md
?? docs/GILDA_INDIVIDUAL_2_9_0_CONSOLIDATION_REPORT.md
?? docs/GILDA_INDIVIDUAL_2_9_0_INDEPENDENT_FINAL_AUDIT.md
?? docs/GILDA_INDIVIDUAL_2_9_0_RELEASE_CHECKLIST.md
?? docs/GILDA_INDIVIDUAL_KNOWN_LIMITATIONS.md
?? docs/GILDA_R2_PLAYWRIGHT_MEMORY_DIAGNOSIS_REPORT_2.9.0.md
?? tests/e2e-harness.test.js
?? tests/individual-stability.test.js
?? tests/remediation-c1-c2.test.js
```

`git diff --stat`: 6 file, +292/−67. HEAD `9251c13`, branch `recovery/2.9.0`, PR #15 `draft=true` — nessun commit, push, merge, deploy, bump.

---

# Verdetto

**`PASS — C1 AND C2 VERIFIED`**

- **C1**: l'import dei progressi richiede conferma esplicita; annullare non scrive nulla e non mostra successo; il backup non valido viene rifiutato prima della conferma; l'errore di persistenza non produce falsi successi e lascia i dati precedenti intatti. Verificato su UI reale (E2E) e a livello unitario.
- **C2**: `importEvents` non lascia batch parziali; l'atomicità è garantita dalla transazione del backend reale (`add()` in un'unica transazione IndexedDB), non solo da una pre-verifica; conflitti a inizio/metà/fine batch, errore di scrittura, duplicati e concorrenza multi-tab sono coperti e verificati sul backend IndexedDB reale.
- **R-13**: `CLOSED — FIX VERIFIED` sui tre punti, con nota sulla provenienza della definizione.

Restano per il task successivo: bump 2.9.0 (4 punti), rigenerazione SW, collaudo iOS/iPadOS, e l'allineamento dei documenti che citano 18/18 E2E e 17 rilievi chiusi. Nessun intervento su versioni, manifest o service worker in questo task.
