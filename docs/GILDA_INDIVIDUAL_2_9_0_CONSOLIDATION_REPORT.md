# Gilda Individual — Consolidamento 2.9.0 (report principale)

**Branch:** `recovery/2.9.0` · **HEAD:** `9251c13cfc3bc97d84b73493c2b475a2397d7301` · **PR #15:** Draft, non modificata
**Verdetto: `READY WITH DOCUMENTED LIMITATIONS`** (pronta per audit finale indipendente, non per la pubblicazione — vedi §16)

Nessun commit, push, merge, deploy, pubblicazione o cancellazione dati è stato eseguito. B1-03 non avviata.

> **Nota di stato (2026-12-25, aggiornata 2026-12-26).** Questo report fotografa il consolidamento al momento del suo task. Da allora:
> - la suite E2E è passata da **18 a 19 scenari** (aggiunto `importProgress`) e i test unitari da **322 a 347**;
> - `importEvents` è ora **atomico** (transazione unica con `add()`) e l'import dei progressi richiede **conferma esplicita**;
> - `confirmDialog` ha un contratto **testo-semplice** (nessun HTML interpretato);
> - `importData` restituisce anche `unknownKeys`; il contratto `ImportResult` è stato allineato in `GILDA_B1_01_…_SPEC_2.9.0.md`.
>
> Riferimenti aggiornati: `GILDA_FINAL_REMEDIATION_C1_C2_REPORT_2.9.0.md`, `GILDA_INDEPENDENT_C1_C2_VERIFICATION_AUDIT_2.9.0.md`, `GILDA_REMEDIATION_N01_N02_N03_N04_REPORT_2.9.0.md`. I conteggi citati nel testo valgono **come stato storico del task**, non come stato corrente.

---

## 1. Stato iniziale del repository

| Voce | Valore |
|---|---|
| Branch / HEAD | `recovery/2.9.0` / `9251c13` (tracking `origin/recovery/2.9.0`, stesso SHA) |
| Base confronto | `main` = `origin/main` = `40b73e2` (chiusura documentale 2.8.2) |
| Tag di release | nessuno nel repository locale |
| Working tree iniziale | `M tools/e2e.mjs`, `?? docs/GILDA_R2_PLAYWRIGHT_MEMORY_DIAGNOSIS_REPORT_2.9.0.md`, `?? docs/GILDA_E2E_COVERAGE_COMPLETION_REPORT_2.9.0.md`, `?? tests/e2e-harness.test.js` |
| Risorse | 16 GB RAM totali, 13.5 GB disponibili, cgroup `memory.max=max`, `oom_kill 0`, disco 25 GB |
| Processi | nessun browser, nessun harness, porta 4173 libera |

Il lavoro precedente (fix memoria R2, copertura E2E 18/18, guard statico) è stato **conservato e verificato**, non sovrascritto. La 2.8.2 resta recuperabile: `main`/`origin/main` sono intatti a `40b73e2` e il commit di release `e09574f` appartiene alla storia pubblicata; nessun reset/clean/checkout distruttivo è stato eseguito.

## 2. Decisione strategica Individual-only

Il consolidamento è stato condotto assumendo la decisione: **Gilda Individual è il prodotto**, Gilda Autoscuole è sospesa. Conseguenze applicate in questo task:

- nessuna funzionalità Autoscuole sviluppata; nessuna autenticazione, workspace, multi-tenant, ruolo, sync cloud o dashboard;
- nessuna dipendenza Supabase/Vercel introdotta;
- nessun ampliamento architetturale preventivo;
- le verifiche si sono concentrate su affidabilità, integrità dei dati, offline, backup/recovery dell'app personale.

Verifica di indipendenza eseguita sul sorgente e sul bundle (§10).

## 3. Elenco completo dei rilievi della review #15

Gruppo A (backup/import): D-06, R-08, R-16.
Gruppo B (recovery/integrità): R-01, R-02, R-03, D-07.
Gruppo C (repository/errori): R-04, R-05, R-06, R-07, R-09, R-10, R-11, R-12, R-14, R-15.
Gruppo D (ricostruzione/documentazione): D-01, D-02, D-03, D-04, D-05, D-08.

## 4. Esito di ciascun rilievo

Legenda: **CHIUSO-FIX** = difetto confermato e corretto in questo task (con test); **CHIUSO-EVIDENZA** = comportamento già conforme, verificato su codice e test esistenti; **LIMITE** = comportamento non conforme a un'aspettativa ideale, documentato come limite noto (nessuna correzione architetturale autonoma).

| ID | Esito | Evidenza |
|---|---|---|
| D-06 autenticità fixture 2.7.1 | CHIUSO-EVIDENZA | le fixture storiche sono costruite dai test a partire dallo schema reale (`tests/recovery.test.js`, `tests/storage.test.js`); non esiste una fixture 2.7.1 "opaca" non tracciabile. La compatibilità è definita dal contratto di `parseBackup`/`validateState`, coperto da test |
| R-08 compatibilità backup storici | CHIUSO-EVIDENZA | `parseBackup` accetta legacy + canonico e segnala campi sconosciuti (test `parseBackup accetta legacy, canonico e segnala campi sconosciuti`, `parseBackup rifiuta archivi eventi e app diverse`) |
| **R-16 `importData` vs `validateBackup`** | **CHIUSO-FIX** | **difetto reale**: `importData` calcolava `validateBackup` ma ignorava `ok === false`, delegando tutto a `store.importText`. Corretto: rifiuto esplicito con `validation.error` prima di qualunque scrittura. Test: `R-16: importData rifiuta un backup non valido senza toccare lo stato` (v2, `exportedAt` invalido, app estranea; stato invariato byte per byte) |
| R-01 raw originale recuperabile | CHIUSO-EVIDENZA | suite B1-02f: `quarantine: il raw di una quarantena corrotta resta esportabile`, `entry raw valida resta esportabile`, più E2E `testRecovery`/`testRecoveryAcceptMissingState` che verificano l'export byte-equal |
| R-02 chiave dello store | CHIUSO-EVIDENZA | l'accettazione opera su `target.key` e verifica `storedTarget` per `key`+`raw`; test `accept: quarantena modificata non viene rimossa`, `removeKey: le chiavi di stato e quarantena sono bloccate durante recovery` |
| R-03 sovrascrittura di progressi più recenti / multi-tab | LIMITE | protezioni presenti: `rawIsInvalid`, confronto `sameRecoveredState`, verifica read-back, gate `assertRecoveryClear` su tutte le scritture. **Assente** una coordinazione cross-tab (nessun `storage` listener né `BroadcastChannel`): due tab possono scrivere in sequenza con last-write-wins. Vedi `GILDA_INDIVIDUAL_KNOWN_LIMITATIONS.md` L-01 |
| **D-07 conferma su azione irreversibile** | **CHIUSO-FIX** | **difetto reale**: "Accetta recupero parziale" chiudeva la quarantena senza conferma, mentre reset/import la richiedono. Aggiunto `confirmDialog` (danger) con interruzione su annullamento; rimossi i `console.log` diagnostici. E2E: percorso annulla verificato (quarantena e stato invariati, schermata ancora aperta) + percorso conferma |
| R-04 contratto di `update()` | CHIUSO-EVIDENZA | `tests/repository-semantics.test.js` + `tests/repository-contract.test.js` coprono normalizzazione e risultato |
| R-05 costo copie profonde | CHIUSO-EVIDENZA | `cloneState` su confini pubblici; nessuna copia nel percorso caldo di salvataggio eventi. Costo accettato e documentato nel contratto |
| **R-06 profondità ricorsiva** | **CHIUSO-FIX** | **difetto reale**: `validateExtensionValue` era ricorsiva senza limite → possibile `RangeError` (stack) su payload profondi, con import senza feedback utente. Aggiunto limite di annidamento (64) con errore `annidamento eccessivo`. Test: 5000 livelli → 1 errore, 1 ms; contratto normale invariato |
| R-07 quarantena vuota | CHIUSO-EVIDENZA | `test: quarantine: chiave assente non attiva recovery; chiave presente vuota o corrotta sì` |
| R-09 `lastPersistedAt` | CHIUSO-EVIDENZA | `storage.js:946-959` salva e ripristina il valore precedente in caso di errore di scrittura |
| R-10 classificazione errori storage | CHIUSO-EVIDENZA | mappatura esplicita verso `REPOSITORY_ERROR_CODES` in `importData`/`saveEvent`; test di semantica repository |
| **R-11 `durable: true` su backend in memoria** | **CHIUSO-FIX** | **difetto reale**: nel ramo "evento duplicato" `durable` era hardcoded `true` anche con backend `memory`, contraddicendo `eventResult`. Corretto in `eventStore.backend !== 'memory'`. Test: `R-11: un evento duplicato su backend in memoria non è durable` |
| R-12 contatori/errori di `flush()` | CHIUSO-EVIDENZA | `flush` riporta esito per singola scrittura e lo stato è ripristinato in caso di errore (`storage.js:946-959`); coperto da `tests/storage.test.js` |
| R-14 / D-05 `DEVICE_KEY` / `gdl.device.v1` | CHIUSO-EVIDENZA | la chiave **esiste ed è usata** (`local-repository.js:16`, rimossa solo da reset-all a `:664`); la documentazione la descrive coerentemente (B1-01, B1-01a). Non è un riferimento phantom |
| R-15 uniformità risultati `importEvents` | CHIUSO-EVIDENZA | `{ ok, importedEvents, duplicateEvents, warnings }` è il contratto dichiarato e testato; uniformato solo laddove il significato coincide, senza alterare la semantica pubblica |
| D-01 provenienza lavoro ricostruito | CHIUSO-EVIDENZA | HEAD `9251c13` dichiara esplicitamente il ripristino post-perdita sandbox; i report 2.9.0 tracciano le attività B1-01…B1-02f |
| D-02 differenze vs 2.8.2 | CHIUSO-EVIDENZA | `git diff main...HEAD` documentato nei report B1; la 2.8.2 resta su `main` |
| D-03 accuratezza report/conteggi | CHIUSO-EVIDENZA | i conteggi dei report precedenti (14 E2E/196 test) erano superati, al momento del task, da 18 E2E/322 test; nella baseline corrente verificata il 2026-12-26 sono 19 E2E (19 definiti, 19 eseguiti, 19 superati) e 347 unitari (vedi nota di stato); allineati in questo report e in `KNOWN_LIMITATIONS` |
| D-04 commit vs test dichiarati | CHIUSO-EVIDENZA | i test dichiarati esistono ed eseguono (322/322 al momento del task; 347/347 nella baseline corrente verificata il 2026-12-26) |
| D-08 boot recovery + servizi PWA | CHIUSO-EVIDENZA | E2E `testProductionDiagnostics` verifica che in produzione `store`/`eventStore` non siano esposti; `testRecovery`/`testOffline` verificano il boot di recovery con service worker bloccato e l'avvio offline |

**Sintesi (stato al momento del task):** 4 difetti reali corretti (R-16, R-11, R-06, D-07), 2 pulizie di qualità (messaggio corrotto, guardie duplicate, log diagnostici), 1 limite documentato (R-03 multi-tab).

**Conteggio dei rilievi — rettifica successiva all'audit indipendente.** La formula «17 rilievi chiusi» non distingueva gli esiti. Il conteggio corretto, per singolo rilievo, è: **12 CLOSED-FIX** (D-01…D-04, D-06, D-08, R-01, R-02, R-06, R-07, R-09, R-10, R-11, R-16 nella classificazione dell'audit), **5 CLOSED-DESIGN** (D-05/R-14, R-04, R-05, R-12, R-15), **1 OPEN-DEFECT parziale** (D-07, chiuso solo sull'accettazione recovery e non sull'import progressi — risolto poi in C1), **1 INSUFFICIENT-EVIDENCE** (R-13, non censito in questo report: definizione non tracciata nel repository, verificato poi su tre condizioni), **1 ACCEPTED LIMITATION** (R-03 multi-tab). Vedi `GILDA_INDIVIDUAL_2_9_0_INDEPENDENT_FINAL_AUDIT.md` §5.

## 5. Modifiche effettuate

| File | Modifica |
|---|---|
| `assets/js/storage/local-repository.js` | R-16: `importData` rifiuta quando `validateBackup` non è `ok` prima di scrivere; R-11: `durable` del ramo duplicato calcolato dal backend; rimozione di 3 chiamate `assertRecoveryClear` duplicate; correzione del messaggio corrotto `dellâ€™archivio` → `dell’archivio` |
| `assets/js/core/storage.js` | R-06: limite di annidamento 64 in `validateExtensionValue` (errore di validazione invece di stack overflow) |
| `assets/js/views/recovery.js` | D-07: conferma esplicita e distruttiva prima di accettare il recupero; rimossi 2 `console.log` diagnostici |
| `tools/e2e.mjs` | gestione della conferma nei due scenari recovery; nuovo percorso "annulla" verificato in `testRecoveryAcceptMissingState` |
| `tests/individual-stability.test.js` | **nuovo**: 6 test di regressione (R-16, R-11, R-06 ×2, mojibake, D-07) |

Nessun'altra area è stata toccata: `assets/js/core/*` (tranne storage.js), banca dati, `data/**`, manifest, service worker, `packages/**`, `index.html`.

## 6. Test aggiunti

`tests/individual-stability.test.js` (6 test): rifiuto di backup v2/`exportedAt` invalido/app estranea con stato invariato; `durable` false su backend memoria (primo salvataggio e duplicato); annidamento patologico → errore; contratto normale invariato; assenza di testo corrotto nei moduli applicativi; presenza di `confirmDialog` + `if (!confirmed) return;` nell'accettazione.

## 7. Test eseguiti

| Sequenza | Comando | Esito |
|---|---|---|
| 1. Controlli statici | `node --check` su harness e viste modificate | PASS |
| 2. Unitari completi | `npm test` (32 file) | **322 PASS / 0 FAIL** (stato al momento del task; **347 PASS / 0 FAIL** nella baseline corrente verificata il 2026-12-26) |
| 3. Repository e storage | inclusi in `npm test` (repository-semantics, repository-contract, storage, namespace) | PASS |
| 4. Backup e recovery | inclusi (backup-contract, recovery, recovery-transaction) + 4 E2E recovery | PASS |
| 5. Reset | inclusi (repository-semantics reset scopes) + E2E `testReset` | PASS |
| 6. Import/export | inclusi (import, backup-contract) + E2E export recovery | PASS |
| 7. PWA e offline | E2E `testOffline`, `testProductionDiagnostics` | PASS |
| 8. E2E completi | aggregato `node tools/e2e.mjs` | **18/18 PASS** (§8) — stato al momento del task; oggi 19/19 |
| 9. Build Individual | `node tools/build_site.mjs` | PASS (1172 file, 24 MB) |
| 10. Bundle prodotto | ispezione `dist/` | PASS (§10) |

Nessun test è stato saltato, disabilitato o rimosso. Nessun test dichiarato PASS senza esecuzione.

## 8. Copertura E2E

Aggregato singolo, un browser, sequenziale, heap cap 1024 MB, circuit breaker +5 GB:

```
E2E TOTAL expected=18 executed=18 passed=18 failed=0
```

Sono inclusi R1–R4 (`recovery`, `recoveryAcceptMissingState`, `malformedRecovery`, `productionDiagnostics`). Lo scenario con stato mancante ora verifica anche il percorso di **annullamento** della conferma. Gruppo recovery dedicato: 4/4 PASS, cgroup 1440 MB, nodo 149 MB.

## 9. Risultati unitari

**322 test, 322 PASS, 0 FAIL** (1.3 s) al momento del task; **347 PASS / 0 FAIL** nella baseline corrente verificata il 2026-12-26. Baseline dichiarata: 196 nella 2.8.2, 316 prima di questo task, 322 dopo (+6). Lo scostamento rispetto a 196 è cumulato del lavoro B1-01…B1-02f e della copertura E2E/harness.

## 10. Build e bundle

- `node tools/build_site.mjs` → `Build statica: 1172 file, 24 MB in dist/`.
- `package.json` **dependencies: nessuna**; devDependencies solo `axe-core`, `playwright-core` (test).
- `grep -ri "supabase|vercel|firebase|auth0"` su `assets/js`, `packages/*.js`, `dist/` → **nessun risultato**: la build Individual non contiene runtime cloud.
- Le correzioni sono nel bundle prodotto (`annidamento eccessivo` in `dist/.../core/storage.js`, `Accetta recupero` in `dist/.../views/recovery.js`).
- Il service worker viene rigenerato in build con `VERSION = "<packageVersion>-<fingerprint>"` (`tools/build_site.mjs:63`).

## 11. Verifica offline/PWA

Coperto: installazione/avvio offline tramite scenari E2E (`testOffline`), boot con service worker bloccato in recovery, cache versioning rigenerato a ogni build, `skipWaiting`/`clients.claim`/pulizia delle cache `gdl-*` precedenti presenti nel service worker.

**Limiti noti confermati (non dichiarati risolti):**
- **L-03**: se il sistema/browser termina senza eventi lifecycle, l'ultimo intervallo di studio può non essere conteggiato (nessun heartbeat; `visibilitychange` gestito solo nella vista lezione).
- **L-02**: il backup JSON "progressi" contiene lo stato, non il ledger eventi (il testo nell'interfaccia lo dichiara); il backup canonico completo è previsto per B1-05 e oggi `validateBackup` rifiuta esplicitamente `backupVersion`.

## 12. Verifica backup e recovery

Verificati end-to-end: creazione/esportazione (download reale, contenuto byte-equal al raw in quarantena), importazione con rifiuto di v2 / `exportedAt` invalido / app estranea e **stato invariato** (R-16), validazione di `state` con errori bloccanti, ripristino dopo dati corrotti (recovery screen + quarantena), recupero del payload originale (export sempre disponibile, anche con quarantena corrotta), reset learning/events/all con scope separati (test dedicati + E2E `testReset`), conferme su azioni distruttive (reset già presenti, ora anche accettazione recovery), comportamento in errore che conserva la quarantena (12 test B1-02f).

## 13. Compatibilità dalla 2.8.2

- Lo stato 2.8.2 è accettato dal contratto corrente (`validateState` con versione corrente; i backup legacy sono riconosciuti da `validateBackup` e `parseBackup`).
- Le chiavi di storage non sono cambiate; `gdl.recovery.v1` e `gdl.device.v1` restano compatibili.
- Aggiornamento PWA: cache `gdl-<versione>-<fingerprint>` → la nuova build invalida le cache precedenti in `activate`.
- **Non ancora eseguito**: bump di versione (L-04) e collaudo reale di aggiornamento 2.8.2 → 2.9.0 su dispositivo (§15).

## 14. Gap residui

| ID | Gap | Gravità | Stato |
|---|---|---|---|
| L-01 | Nessuna coordinazione multi-tab (last-write-wins tra tab) | P2 | Documentato |
| L-02 | Backup legacy senza ledger eventi (canonico v2 in B1-05) | P2 | Documentato, coerente con l'interfaccia |
| L-03 | Ultimo intervallo perso su terminazione senza lifecycle | P2 | Documentato |
| L-04 | Versione applicativa ancora 2.8.2 (app-meta, package.json, SW) | Release blocker *di processo* | Da eseguire al momento del rilascio |
| L-05 | Collaudo manuale iOS/iPadOS e desktop non eseguito | Release blocker *di collaudo* | Checklist pronta (§15) |
| L-06 | 68 processi chromium `defunct` nel sandbox | Ambientale | Non riguarda il prodotto |

Nessun rilievo P0/P1 resta aperto.

## 15. Checklist manuale iOS/iPadOS

Vedi `docs/GILDA_INDIVIDUAL_2_9_0_RELEASE_CHECKLIST.md` (sezione "Collaudo manuale"). **Non è stata eseguita**: nessun dispositivo disponibile in questo ambiente. Non viene dichiarata eseguita.

## 16. Valutazione di release readiness

**`READY WITH DOCUMENTED LIMITATIONS`** — pronta per l'audit finale indipendente.

Motivazione: i difetti di integrità confermati (R-16, R-11, R-06, D-07) sono corretti e coperti da regressioni; la suite è verde (322 unitari, 18/18 E2E al momento del task; 347 unitari e 19/19 E2E nella baseline corrente verificata il 2026-12-26); la build è indipendente da infrastrutture cloud. Restano tre limiti P2 documentati (multi-tab, ledger nel backup legacy, ultimo intervallo su kill) e due passi di rilascio non eseguibili qui (bump versione, collaudo su dispositivo). Non viene perciò dichiarata "release pronta".

## 17. Stato della PR #15

Aperta, **Draft**, invariata: nessun commit locale aggiunto alla branch, nessun push, nessun cambio di stato o descrizione. HEAD locale = HEAD remoto = `9251c13`.

## 18. Stato finale del working tree

```
 M assets/js/core/storage.js
 M assets/js/storage/local-repository.js
 M assets/js/views/recovery.js
 M tools/e2e.mjs
?? docs/GILDA_E2E_COVERAGE_COMPLETION_REPORT_2.9.0.md
?? docs/GILDA_INDIVIDUAL_2_9_0_CONSOLIDATION_REPORT.md
?? docs/GILDA_INDIVIDUAL_2_9_0_RELEASE_CHECKLIST.md
?? docs/GILDA_INDIVIDUAL_KNOWN_LIMITATIONS.md
?? docs/GILDA_R2_PLAYWRIGHT_MEMORY_DIAGNOSIS_REPORT_2.9.0.md
?? tests/e2e-harness.test.js
?? tests/individual-stability.test.js
```

`git diff --check`: nessun errore di whitespace. HEAD invariato `9251c13`. `dist/` è gitignored e non compare nello stato.

---

**Prossimo passo atteso:** valutazione indipendente. Nessuna ulteriore modifica verrà effettuata senza nuova autorizzazione.
