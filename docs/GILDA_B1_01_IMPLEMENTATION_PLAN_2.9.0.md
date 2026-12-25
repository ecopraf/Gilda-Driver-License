# Gilda 2.9.0 — B1-01 Implementation Plan

**Status:** piano consolidato B1-01a. Decisioni Q-B1-01…Q-B1-10 chiuse; nessuna modifica di codice in B1-01a.
**Specifica:** [`GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md`](GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md)
**Traceability:** [`GILDA_B1_01_TRACEABILITY_2.9.0.md`](GILDA_B1_01_TRACEABILITY_2.9.0.md)
**Roadmap:** [`GILDA_INCREMENT_B_ROADMAP_2.9.0.md`](GILDA_INCREMENT_B_ROADMAP_2.9.0.md)

---

## 1. Principi

- B1-01 non modifica codice, package, test, manifest, service worker, versioni o configurazioni.
- B1-02 e B1-03 sono i primi task eseguibili dopo questa specifica.
- B1-04/B1-05 (envelope e backup) sono dipendenze obbligatorie di B1-06/B1-07; non vanno anticipati dentro B1-02/B1-03.
- La shell Individual 2.8.2 resta invariata finché B1-12/B1-13 non chiudono la release.
- Ogni modifica deve avere un rollback e un test di regressione.
- B1-01a non introduce nuovi task applicativi: aggiorna solo specifica, matrice, piano e ADR.

### 1.1 Impatti della chiusura B1-01a

| Decisione | Impatto B1-02 | Impatto B1-03+ |
|---|---|---|
| Q-B1-01 | Nessuno schema nuovo | B1-07 invalida `sessionStorage`; dettaglio non nel backup |
| Q-B1-02 | Nessun cambio runtime | B1-05/B1-07 introducono `kind:'full'`; default `progress` |
| Q-B1-03 | Nessun cambio runtime | B1-05 checksum opzionale/async |
| Q-B1-04 | Nessun cambio runtime | B1-04 `envelopeVersion` + `eventVersion`; ADR 0004 resta PROPOSED |
| Q-B1-05 | `deviceId` opzionale | B1-04 non richiede device per Individual |
| Q-B1-06 | `reset` con tre scope e conferma | B1-03 test T-RC-09; B1-07 UI |
| Q-B1-07 | Nessun codice | B3 |
| Q-B1-08 | Nessun cambio | B1-08 funzioni pure; B3 RLS |
| Q-B1-09 | Nessun codice | B1-07 invalidazione |
| Q-B1-10 | `update`/`replace` restano sync | B1-05/B1-06 async backup/import |

---

## 2. B1-02 — Repository Contract Runtime

### 2.1 Obiettivo

Rendere il contratto una parte effettiva del runtime, senza cambiare la semantica didattica né le chiavi di storage.

### 2.2 File da modificare

| File | Modifica | Rischio |
|---|---|---|
| `packages/repository-contract/index.js` | Aggiungere `RepositoryError`, codici, `contractVersion`, metadati, elenco metodi esteso (`saveEvent`, `flush`, `exportEvents`, `importEvents`, `deleteEvents`, `validateBackup`), guardrail semantici di base | Medio |
| `assets/js/core/learning-service.js` | Importare e usare `assertLearningRepository`/`assertRepositoryContract`; nessun cambio di algoritmo didattico | Medio |
| `assets/js/storage/local-repository.js` | Aggiungere metadati `contractVersion`, `identity`, `lastError`, `lastPersistedAt`, `flush`, `saveEvent`; mantenere i metodi esistenti | Medio |
| `assets/js/storage/repository-factory.js` | Validare l'adapter creato con il contratto; errore chiaro per adapter incompleto | Basso |
| `assets/js/core/app-meta.js` | Nessuna modifica in B1-02; `REPOSITORY_SCHEMA_VERSION` resta 1 | Nessuno |

### 2.3 Cosa non fare in B1-02

- Non cambiare `gdl.state.v1`.
- Non cambiare il formato degli eventi salvati.
- Non cambiare il service worker.
- Non cambiare la versione.
- Non implementare envelope/backup (B1-04/B1-05).
- Non cambiare il comportamento di `LearningService` se non per il guardrail.

### 2.4 Nuovi test

| File | Test |
|---|---|
| `tests/repository-contract.test.js` (modifica) | T-RC-01, T-RC-02: conformità `LocalRepository` e fake; metadati; metodi mancanti |
| `tests/repository-semantics.test.js` (nuovo) | T-RC-03, T-RC-04, T-RC-05, T-RC-06, T-RC-07, T-RC-08, T-RC-09 (reset con conferma e tre scope) |
| `tests/learning-service-contract.test.js` (nuovo) | Il servizio rifiuta un repository incompleto; il fake conforme funziona; nessun import di `store.js`/Supabase |
| `tests/fixtures/repository-fixtures.js` (nuovo) | Stato minimo, eventi legacy, fake adapter, storage che fallisce |

### 2.5 Ordine

1. Aggiungere errori e metadati al package contratto.
2. Aggiornare `LocalRepository` ai metadati e a `saveEvent`/`flush`.
3. Applicare il guardrail in `LearningService` e `repository-factory`.
4. Aggiungere fixture e test.
5. Eseguire `npm test`; correggere solo regressioni del contratto.

### 2.6 Criteri di accettazione

- `LocalRepository` e fake passano la stessa suite di contratto.
- Un repository incompleto fallisce subito con errore chiaro.
- `LearningService` non importa storage/Supabase.
- `update`/`replace` restano sincroni; `lastPersistedAt` non avanza su errore.
- `reset` richiede conferma e distingue i tre scope.
- I test esistenti 216/216 restano verdi.
- Nessuna modifica a `gdl.state.v1`, eventi, manifest, service worker o versione.
- `npm run build` resta invariata (1.171 file attesi).

### 2.7 Rollback

- Revert del commit B1-02.
- Il package non è runtime per la 2.8.2, quindi il rollback non richiede migrazioni.
- Se il guardrail rompe un fake, ripristinare il vecchio controllo e mantenere il package come documentazione.

---

## 3. B1-03 — Contract Behavioral Test Suite

### 3.1 Obiettivo

Dimostrare che il contratto non è solo un elenco di metodi, ma una semantica verificata su `LocalRepository`, fake adapter e adapter che fallisce.

### 3.2 File da modificare

| File | Modifica | Rischio |
|---|---|---|
| `tests/repository-contract.test.js` | Aggiungere casi di conformità semantica e metadati | Basso |
| `tests/repository-semantics.test.js` | Completare T-RC-03…T-RC-09 | Basso |
| `tests/learning-service-contract.test.js` | Aggiungere fake con errori/ritardi | Basso |
| `tests/fixtures/repository-fixtures.js` | Fixture condivise, nessun mock di `localStorage` reale | Basso |

### 3.3 Test obbligatori

- T-RC-01: conformità completa.
- T-RC-02: metodi mancanti.
- T-RC-03: `update` atomico e mutator che lancia.
- T-RC-04: `load` con storage corrotto.
- T-RC-05: duplicato identico.
- T-RC-06: conflitto payload diverso.
- T-RC-07: storage non disponibile.
- T-RC-08: filtri/cursore/ordinamento eventi.
- T-RC-09: reset `learning`/`events`/`all`, conferma obbligatoria, confini dei dati.

### 3.4 Ordine

1. Creare fixture comuni.
2. Scrivere test di conformità.
3. Scrivere test negativi/errori.
4. Scrivere test di retry/idempotenza.
5. Eseguire `npm test` e `npm run test:e2e`.

### 3.5 Criteri di accettazione

- Tutti i test del contratto passano su `LocalRepository` e fake.
- I test negativi falliscono con il codice di errore atteso, non con un errore generico.
- Nessun test è skippato o disabilitato.
- La suite totale resta verde (216 + nuovi test).
- Nessuna modifica runtime oltre B1-02.

### 3.6 Rollback

- Revert del commit B1-03; i test non sono runtime.
- Se un test rivela un difetto di B1-02, correggere B1-02 in un commit separato e mantenere il test.

---

## 4. Dipendenze successive (B1-04…B1-07)

Queste non sono parte di B1-02/B1-03, ma sono necessarie prima di B1-06/B1-07.

### B1-04 — Event Envelope

File:

- `packages/learning-events/envelope.js`
- `assets/js/events/model.js`
- `tests/event-envelope.test.js`
- `tests/fixtures/event-fixtures.js`

Modifiche:

- `envelopeVersion` separato da `eventVersion`.
- `receivedAt` client/server split.
- payload riservato.
- mapping legacy senza override.
- `eventVersion` futura preservata.
- `clientSeq`/`deviceId` validation; `deviceId` opzionale in Individual.

Test: T-EV-01…T-EV-10.

Rollback: package non runtime; revert.

### B1-05 — Backup Format & Parser

File:

- `packages/progress-engine/backup.js`
- `tests/backup-contract.test.js`
- `tests/fixtures/backup-fixtures.js`

Modifiche:

- formato canonico unico `progress`/`full`/`events`;
- product/version/state guards;
- unknown fields e `state.extensions`;
- eventCount/checksum SHA-256 opzionale;
- legacy v1 e archivio eventi;
- `createBackup` sync senza checksum e `createBackupAsync` con checksum.

Test: T-BK-01…T-BK-07.

Rollback: package non runtime; mantenere UI v1.

### B1-06 — LocalRepository Import/Export

File:

- `assets/js/storage/local-repository.js`
- `assets/js/core/storage.js`
- `assets/js/events/event-store.js`
- `tests/backup-import.test.js`

Modifiche:

- `exportData` v2 `progress`/`full`/`events`;
- `importData` eventi + stato;
- journal IndexedDB `import_journal` (DB eventi version 2) con fasi e recovery all’avvio;
- compensazione e `deleteEvents`/`appendMany` atomici;
- `eventStore.exportAll` allineato o rimosso dal percorso pubblico.

Test: T-BK-08…T-BK-10.

Rollback: nascondere l'opzione eventi; mantenere import v1.

### B1-07 — Backup UI

File:

- `assets/js/views/settings-backup.js`
- `tests/e2e.mjs` (solo se necessario)
- `docs/quality-report.md`

Modifiche:

- default “solo progressi”; scelta esplicita “backup completo” (`full`);
- archivio eventi separato come diagnostica;
- warning checksum/unknown;
- recovery backup;
- invalidazione `gdl.exam.active`, `retry` e `gdl.exam.result.*` prima dell’import;
- reload dopo import.

Test: T-UI-01, T-UI-02, T-UI-03.

Rollback: ripristinare il pulsante v1; nessuna migrazione.

---

## 5. Ordine complessivo

```text
B1-01 (questa specifica)
  ├── B1-02 (runtime contract)
  │     └── B1-03 (behavioral tests)
  │           ├── B1-04 (envelope)
  │           │     └── B1-05 (backup parser)
  │           │           └── B1-06 (import/export)
  │           │                 └── B1-07 (UI)
  │           └── B1-08 (namespace constants)
  └── B2-01/B2-02 (build boundary, in parallelo)
```

B1-04/B1-05 non devono essere mescolati con B1-02/B1-03 in un unico commit: il rollback deve restare atomico.

---

## 6. File che NON devono cambiare in B1-02/B1-03

- `manifest.json`
- `service-worker.js`
- `package.json` versione
- `assets/js/core/app-meta.js` (versione)
- `data/config/app.json` (versione)
- `index.html`
- `assets/css/*`
- `tools/build_site.mjs`
- `tools/build_sw.py`
- `vercel.json`

Se una modifica a questi file sembra necessaria, fermarsi e aprire un task separato.

---

## 7. Strategia di test e regressione

### B1-02

```bash
npm test
npm run build
```

Atteso:

- 216/216 + nuovi test contratto;
- build 1.171 file;
- nessuna modifica a `dist` oltre ai file già previsti (nessun nuovo file runtime).

### B1-03

```bash
npm test
npm run test:e2e
npm run build
```

Atteso:

- suite completa verde;
- E2E 14/14;
- build riproducibile;
- nessun errore JavaScript.

### B1-04/B1-05

```bash
npm test
npm run build
```

Atteso:

- test envelope/backup verdi;
- package esclusi da `dist`;
- nessun cambio SW/versione.

### B1-06/B1-07

```bash
npm test
npm run test:e2e
npm run build
```

Atteso:

- import v2 con eventi;
- export v1/v2;
- PWA/offline;
- nessuna perdita di stato.

---

## 8. Criteri di accettazione B1-02/B1-03

- [ ] Il contratto è importato e applicato da `LearningService`.
- [ ] `LocalRepository` e fake adapter passano la stessa suite.
- [ ] Gli errori hanno codice stabile e `recoverable`.
- [ ] `update`/`replace` hanno semantica atomica in memoria documentata.
- [ ] `saveEvent` gestisce duplicate/conflict.
- [ ] `listEvents` filtra e ordina.
- [ ] `reset` distingue gli scope e richiede conferma.
- [ ] `update`/`replace` sono sync; `lastPersistedAt` è corretto.
- [ ] Nessun test skippato.
- [ ] 216+ test verdi.
- [ ] Nessuna modifica a SW/versione/manifest.
- [ ] Rollback documentato.

---

## 9. Rollback complessivo

| Task | Rollback | Dati utente |
|---|---|---|
| B1-02 | Revert commit; il contratto torna descrittivo | Nessun impatto |
| B1-03 | Revert test | Nessun impatto |
| B1-04 | Revert package envelope | Nessun impatto |
| B1-05 | Revert package backup; UI resta v1 | Nessun impatto |
| B1-06 | Disattivare import eventi; mantenere v1 | Nessuna migrazione |
| B1-07 | Ripristinare pulsante v1 | Nessuna migrazione |
| B1-12 | Ripristinare artefatto/SW 2.8.2 | Cache precedente |

---

## 10. Definition of Done B1-01

B1-01 è chiuso quando:

- la specifica A–F è approvata;
- la matrice A-01…A-49 è completa;
- il piano B1-02/B1-03 è approvato;
- nessun codice/test/config è stato modificato;
- i documenti sono referenziati da roadmap e audit;
- il prossimo task è B1-02, senza decisioni architetturali aperte.
