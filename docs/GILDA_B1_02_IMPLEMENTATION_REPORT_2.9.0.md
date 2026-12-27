# Gilda 2.9.0 — B1-02 Implementation Report

**Status:** B1-02 COMPLETE WITH LIMITATIONS
**Date:** 21 dicembre 2026
**Branch:** `feature/increment-a-2.9.0`
**HEAD iniziale:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`
**Specifica:** [`GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md`](GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md)
**Decision closure:** [`GILDA_B1_01A_DECISION_CLOSURE_2.9.0.md`](GILDA_B1_01A_DECISION_CLOSURE_2.9.0.md)

---

## 1. Stato iniziale

| Verifica | Esito |
|---|---|
| Branch | `feature/increment-a-2.9.0` |
| HEAD | `9a27246b2d5c57e045f9213bb4aee19c032060d4` |
| HEAD atteso | Corrisponde |
| Working tree | Modifiche documentali preesistenti, non sovrascritte |
| Codice B1-02 | Assente all’inizio |
| Test iniziali | 216 unit/static; 14 E2E |

Il working tree conteneva già modifiche e documenti non tracciati dell’audit post-Increment A, della roadmap Increment B e di B1-01/B1-01a. Sono stati preservati. B1-02 ha modificato solo codice, test e questo report.

---

## 2. Perimetro realizzato

B1-02 rende effettivo il contratto repository nel runtime Individual, senza:

- cambiare la semantica didattica;
- cambiare `gdl.state.v1` o la banca contenuti;
- implementare l’envelope canonico B1-04;
- implementare il backup canonico v2, il journal o il recovery B1-05/B1-06;
- attivare import v2;
- modificare UI di backup, manifest, service worker, versione o deploy.

### 2.1 Collocazione del contratto runtime

Il contratto è implementato in `assets/js/core/storage.js` ed è ri-esportato da `packages/repository-contract/index.js`.

Motivo: la build Individual include `assets/` ma esclude `packages/`. Un nuovo modulo `assets/js/core/repository-contract.js` avrebbe richiesto una modifica al service worker per il precache, vietata in B1-02. La collocazione in un modulo già precachato evita:

- modifiche al service worker;
- modifiche alla build;
- introduzione di `packages/` nel bundle pubblico.

Il package resta il percorso stabile per test e consumer.

---

## 3. File modificati

| File | Modifica |
|---|---|
| `assets/js/core/storage.js` | Contratto runtime, error model, `lastPersistedAt`, `removeKey`; persistenza con errore esplicito |
| `assets/js/storage/local-repository.js` | Implementazione completa del contratto, metadati, eventi, reset, flush, import/export legacy |
| `assets/js/storage/repository-factory.js` | Validazione del repository creato con `assertRepositoryContract` |
| `assets/js/core/learning-service.js` | Guardrail `assertLearningRepository`; gestione risultato eventi falliti |
| `assets/js/events/event-store.js` | `get(id)` e `deleteMany(ids)` per idempotenza e cancellazione eventi |
| `packages/repository-contract/index.js` | Facade verso il contratto runtime |
| `tests/repository-semantics.test.js` | Nuova suite comportamentale B1-02 |
| `docs/GILDA_B1_02_IMPLEMENTATION_REPORT_2.9.0.md` | Questo report |

Non modificati: banca domande, contenuti, formule statistiche, algoritmo di apprendimento, logica quiz/scenari/esami, manifest, service worker, versioni, configurazioni, dipendenze, workflow, deploy.

---

## 4. API implementate

### 4.1 Implementazione effettiva

| API | Tipo | Comportamento |
|---|---|---|
| `state` | getter sync | Snapshot corrente |
| `load()` | async | Restituisce lo stato; `strict` segnala persistenza fallita |
| `update()` | sync | Mutazione atomica in memoria; persistenza best-effort |
| `replace()` | sync | Sostituzione atomica in memoria; persistenza best-effort |
| `subscribe()` | sync | Registra listener; nessuna notifica su mutazione fallita |
| `saveEvent()` | async | Valida, deduplica per `id`, rileva conflitto, accoda in modo seriale |
| `saveAttempt()` | async | Wrapper di `saveEvent` |
| `saveSession()` | async | Wrapper di `saveEvent` |
| `saveScenarioAttempt()` | async | Wrapper di `saveEvent` |
| `saveLessonProgress()` | async | Wrapper di `saveEvent` |
| `saveConfidence()` | async | Wrapper di `saveEvent` |
| `listEvents()` | async | Elenco eventi legacy |
| `countEvents()` | async | Conteggio eventi |
| `exportEvents()` | async | Archivio eventi legacy |
| `importEvents()` | async | Import eventi legacy, solo eventi, con deduplica/conflitto |
| `deleteEvents()` | async | Cancellazione eventi per id |
| `validateBackup()` | async | Validazione legacy v1; rifiuto esplicito v2 |
| `exportData()` | async | Backup legacy v1; rifiuto esplicito `kind:'full'/'events'` |
| `exportText()` | sync | Backup legacy testuale |
| `importData()` | async | Import legacy v1 invariato |
| `reset()` | async | Scope `learning`, `events`, `all`; percorso legacy no-arg |
| `flush()` | async | Attende le scritture avviate prima della chiamata |
| `lastError` | getter | Ultimo errore normalizzato |
| `lastPersistedAt` | getter | Ultima persistenza confermata |
| `contractVersion` | metadato | `1` |
| `schemaVersion` | metadato | `REPOSITORY_SCHEMA_VERSION` |
| `identity`, `kind`, `eventBackend`, `now` | metadati | Compatibilità con il runtime esistente |

### 4.2 API rinviate

| API / funzionalità | Rinvio | Comportamento B1-02 |
|---|---|---|
| Envelope canonico, `envelopeVersion`, `eventVersion` | B1-04 | Eventi legacy invariati |
| `receivedAt` server-side, payload riservato | B1-04 | Non implementati |
| Canonical `listEvents`/`exportEvents` | B1-04/B1-05 | Legacy flat |
| Backup canonico `progress`/`full`/`events` | B1-05 | `exportData` v1; richieste v2 rifiutate |
| Checksum SHA-256 | B1-05 | Non implementato |
| Journal `import_journal` e recovery | B1-05/B1-06 | Non implementati |
| Import v2 con eventi + stato | B1-05/B1-06 | Non attivato |
| UI di scelta backup completo | B1-07 | Invariata |
| Namespace Autoscuole, auth, RLS, sync | B1-08/B3/3.0 | Non implementati |

Nessuna API rinviata restituisce un falso successo. `exportData({kind:'full'})` e `validateBackup()` su v2 falliscono con `UNSUPPORTED_VERSION`.

---

## 5. LearningService

`LearningService` ora:

- valida il repository con `assertLearningRepository`;
- fallisce subito se il repository non è conforme;
- continua a usare solo le API didattiche esistenti;
- non importa storage locale, Supabase, auth o workspace;
- registra gli eventi con `safeEventSave`, che segnala anche risultati `{ok:false}`;
- non cambia quiz, statistiche, scenari o esami.

Il fake minimo dei test esistenti continua a funzionare perché il contratto LearningService richiede solo `state`, `update` e i cinque metodi di salvataggio.

---

## 6. Sincrono, asincrono e persistenza

### Sincrono

- `state`
- `update`
- `replace`
- `subscribe`
- `exportText`

### Asincrono

- `load`
- `saveEvent` e wrapper
- `listEvents`, `countEvents`
- `exportEvents`, `importEvents`, `deleteEvents`
- `exportData`, `validateBackup`, `importData`
- `flush`, `reset`

### Persistenza best-effort

`update`/`replace` applicano la mutazione in memoria e poi tentano la persistenza.

Se la persistenza fallisce:

- lo stato in memoria resta aggiornato;
- `lastError` diventa un `RepositoryError` con `STORAGE_UNAVAILABLE`;
- `stateChanged:true` e `persisted:false`;
- `lastPersistedAt` non avanza;
- `flush()` restituisce `ok:false` con l’errore.

`flush()` serializza e attende le scritture avviate prima della chiamata. Le scritture eventi sono accodate in modo deterministico; non viene promessa atomicità cross-store.

---

## 7. Error model

Codici implementati:

- `VALIDATION_ERROR`
- `CONFLICT`
- `STORAGE_UNAVAILABLE`
- `UNSUPPORTED_VERSION`
- `IMPORT_ERROR`
- `INTEGRITY_ERROR`
- `PERMISSION_ERROR`
- `OPERATION_ABORTED`

`RepositoryError` espone:

- `code`
- `message`
- `details`
- `cause`
- `recoverable`
- `stateChanged`
- `persisted`

Non espone stack trace nella UI. `INTEGRITY_ERROR` e `PERMISSION_ERROR` sono definiti per gli incrementi successivi; in B1-02 non vengono simulati come successi.

---

## 8. Reset

### `reset('learning')` / `{scope:'learning',confirm:true}`

- azzera lezioni, statistiche, sessioni, attività, streak e preferiti;
- preserva eventi, profilo, impostazioni, flag e device;
- preserva la banca contenuti.

### `reset('events')` / `{scope:'events',confirm:true}`

- cancella il ledger eventi;
- preserva progressi, sessioni, profilo, impostazioni, flag e device;
- preserva la banca contenuti.

### `reset('all')` / `{scope:'all',confirm:true}`

- azzera progressi, sessioni, profilo, impostazioni e flag;
- cancella eventi;
- rimuove `gdl.device.v1` se presente;
- preserva la banca contenuti (`gdl-db`).

### Compatibilità legacy

`reset()` senza argomenti mantiene il comportamento 2.8.2: azzera progressi e cancella eventi, preservando profilo, impostazioni e flag. È il percorso usato dalla UI attuale. Gli scope espliciti richiedono `confirm:true`; scope sconosciuti e conferme mancanti producono `VALIDATION_ERROR`.

---

## 9. Import, backup e recovery

B1-02 **non** implementa il nuovo formato canonico e **non** attiva l’import v2.

- `exportData()` continua a produrre il backup legacy v1.
- `exportText()` resta sincrono.
- `importData()` continua a importare il legacy.
- `exportEvents()` esporta l’archivio eventi legacy.
- `importEvents()` importa solo eventi legacy, con deduplica e conflitto.
- `deleteEvents()` cancella eventi per id.
- `validateBackup()` riconosce il legacy v1 e rifiuta esplicitamente `backupVersion` v2.

Il journal IndexedDB, la compensazione e il recovery idempotente restano B1-05/B1-06. B1-02 non dichiara atomico alcun import eventi + stato.

---

## 10. Test aggiunti

Nuovo file: `tests/repository-semantics.test.js`.

Copertura:

- contratto completo e metadati;
- repository incompleto e LearningService non conforme;
- error model;
- update valido, mutator che lancia, subscriber non notificati;
- replace;
- `lastPersistedAt` su successo e persistenza fallita;
- `lastError` su storage non disponibile;
- `saveEvent` idempotente e conflitto;
- `flush` con scrittura pendente;
- `flush` dopo errore e successiva ripresa;
- `exportEvents`, `importEvents`, `deleteEvents`;
- `validateBackup` legacy e rifiuto v2;
- reset `learning`, `events`, `all`;
- scope sconosciuto e conferma mancante.

Test eseguiti:

| Suite | Risultato |
|---|---|
| Unit/static | **232/232 passati** |
| E2E | **14/14 passati** |
| Build | **1171 file, 24 MB in `dist/`** |
| `git diff --check` | Pulito |

Nessun test è stato disabilitato o reso meno rigoroso.

---

## 11. Build e isolamento Individual

- Build statica: 1171 file, 24 MB.
- Nessun `packages/`, `tests/`, `docs/`, `apps/` in `dist/`.
- Nessun riferimento a Supabase, `apps/autoscuole` o `assets/js/schools` nel bundle.
- Il contratto è incluso in `dist/assets/js/core/storage.js`.
- Manifest, service worker, versione e configurazioni non modificati.

---

## 12. Gap e rischi residui

| Gap | Impatto | Rinvio |
|---|---|---|
| Eventi ancora legacy flat | Nessun envelope canonico; `receivedAt` assente | B1-04 |
| `exportEvents`/`importEvents` legacy | Non sono il formato canonico | B1-05 |
| `validateBackup` solo legacy | v2 rifiutato, non validato | B1-05 |
| Nessun journal/recovery | Import eventi+stato non atomico e non attivato | B1-05/B1-06 |
| `reset()` no-arg legacy | Non richiede `confirm` esplicito, per compatibilità UI 2.8.2 | B1-07 o follow-up |
| Deduplica eventi `get` + `append` | Non atomica tra tab/dispositivi | B3/3.0 |
| Contratto in `storage.js` | Accoppiamento con il modulo storage per evitare nuovo SW | Architettura da rivalutare in B1-04 |
| Nessun device ID creato | `reset('all')` rimuove la chiave solo se esiste | B1-04 |

Rischi principali:

- un adapter cloud futuro dovrà implementare la stessa semantica senza dipendere da `localStorage`;
- la deduplica eventi dovrà diventare atomica lato server/IndexedDB;
- il contratto in `storage.js` è una scelta di compatibilità build, non un modello definitivo per Autoscuole.

---

## 13. Confronto con A-01…A-49

| Finding | Stato B1-02 |
|---|---|
| A-01, A-02, A-05, A-41 | Indirizzati: contratto runtime, guardrail, error model, test comportamentali |
| A-03 | Parziale: `saveEvent` generico; eventi canonici B1-04 |
| A-04 | Parziale: `exportData` async; `exportText` resta sync; adapter cloud B3 |
| A-06…A-15, A-44, A-48 | Non in B1-02; B1-04 |
| A-16…A-21, A-45 | Non in B1-02; B1-08/B3 |
| A-22…A-32, A-42, A-43, A-49 | Non in B1-02; B1-05/B1-06 |
| A-33…A-40, A-46 | Non in B1-02; B2 |
| A-47 | E2E esistenti verdi; package non ancora coperto da E2E |

Nessun finding viene dichiarato chiuso senza implementazione o test.

---

## 14. Giudizio finale

**B1-02 COMPLETE WITH LIMITATIONS.**

Il contratto repository è ora effettivo nel runtime Individual, con error model, persistenza osservabile, reset per scope, eventi idempotenti, flush e test comportamentali. Le limitazioni sono quelle previste dal piano: envelope B1-04, backup canonico/checksum/journal B1-05/B1-06 e adapter cloud B3. Non sono state introdotte API che simulano il successo di funzionalità non ancora implementate.

Nessun commit, push, PR, merge, rebase o deploy è stato eseguito. Tutte le modifiche restano locali e non committate.
