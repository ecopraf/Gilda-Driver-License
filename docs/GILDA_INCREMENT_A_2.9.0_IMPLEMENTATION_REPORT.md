# Gilda Increment A 2.9.0 — Implementation Report

**Repository:** `ecopraf/Gilda-Driver-License`  
**Branch:** `feature/increment-a-2.9.0`  
**Base commit:** `07270ed` — `docs: review 2.9.0 ADRs and validate P0 sequence`  
**Data:** 21 dicembre 2026  
**Stato:** **Increment A completato per contratto, specifica, test e isolamento build. Adozione runtime rinviata all’Increment B.**

> Questo report non dichiara implementati Supabase, autenticazione, workspace, membership, RLS, dashboard, classi, assegnazioni o sync cloud. Non è stato eseguito alcun deployment e non è stato effettuato push.

## 1. Stato iniziale del repository

- Branch iniziale: `main`.
- HEAD iniziale: `07270ed`.
- Commit locali non pushati: `562712a` (audit 2.9.0) e `07270ed` (ADR review).
- HEAD remoto: `40b73e2`.
- Working tree pulito.
- Produzione: **2.8.2**.
- Service worker: **`2.8.2-ebea8064f2`**.
- Baseline test: **196/196 unitari/statici**.
- Baseline E2E: **14/14 controlli**, 1.165 risorse, 140 ms DCL, 88 richieste, 6.123 KB.

## 2. Commit di partenza e branch

Creato il branch dedicato:

```text
feature/increment-a-2.9.0
```

Nessun commit è stato pushato. La produzione non è stata toccata.

## 3. File modificati e motivazione

### Nuovi package di fondazione

| File | Motivazione |
|---|---|
| `packages/repository-contract/index.js` | Contratto esplicito del repository didattico e guardrail. |
| `packages/learning-events/envelope.js` | Envelope eventi v2, mapping legacy, validazione, `receivedAt` server-only. |
| `packages/storage-namespace/index.js` | Namespace Individual/Autoscuole e test di isolamento. |
| `packages/progress-engine/backup.js` | Formato canonico backup v2, archivio eventi, parsing legacy/v2. |

### Build

| File | Motivazione |
|---|---|
| `tools/build/individual.mjs` | Superficie di inclusione esplicita, esclusioni e controlli di contaminazione. |
| `tools/build_site.mjs` | Usa la superficie esplicita; non copia più `docs/`, `tests/`, `tools/`, `package.json`, `vercel.json`, `.agent_tmp/`. |

### Test

| File | Copertura |
|---|---|
| `tests/repository-contract.test.js` | Conformità `LocalRepository`, fake repository, errori. |
| `tests/event-envelope.test.js` | Campi envelope, server-only `receivedAt`, reversibilità, validazione. |
| `tests/namespace.test.js` | Chiavi individuali 2.8.2, namespace scuole, isolamento. |
| `tests/backup-contract.test.js` | Backup v1/v2, eventi, campi sconosciuti, archivio eventi, compatibilità locale. |
| `tests/build-isolation.test.js` | Build reale, artefatti vietati, import Supabase/Autoscuole. |

### Documentazione

| File | Modifica |
|---|---|
| `docs/GILDA_2.9.0_CONTRACTS.md` | Specifica di contratto, envelope, namespace, backup e build. |
| `docs/GILDA_AUTOSCUOLE_BACKLOG_2.9.0.md` | Task E0 aggiornati e stato Increment A. |
| `docs/GILDA_AUTOSCUOLE_ARCHITECTURE_READINESS_2.9.0.md` | Addendum Increment A. |
| `docs/GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md` | Addendum stato Increment A. |
| `docs/architecture-2.8.0.md` | Distinzione contratto implicito 2.8.2 / package esplicito 2.9.0. |
| `docs/pwa-ios-verification.md` | Stato iOS riconciliato senza dichiarare superata la checklist non registrata. |
| `docs/quality-report.md` | 216 test, 1.165 risorse, 151 ms DCL. |
| `docs/adr/README.md` | Nota Increment A; ADR ancora `PROPOSED — REVIEWED`. |

## 4. Repository contract

Il contratto è in `packages/repository-contract/index.js`.

- `REPOSITORY_CONTRACT_VERSION = 1`.
- `assertLearningRepository()` valida i metodi richiesti da `LearningService`.
- `assertRepositoryContract()` valida l’adapter completo.
- `describeRepositoryContract()` espone la forma versionata.
- `LocalRepository` è conforme alla suite.
- Un fake repository minimo è conforme al contratto `LearningService`.
- Un adapter futuro `SchoolRepository` dovrà passare la stessa suite.

**Scelta deliberata:** il package non è ancora importato dalla shell Individual. L’import runtime richiederebbe una rigenerazione del service worker e un cambio versione, vietati in Increment A. La compatibilità è quindi provata dai test, non dall’uso runtime.

## 5. Event envelope

Il package `packages/learning-events/envelope.js` definisce:

```text
eventId, eventType, eventVersion,
userId, workspaceId, deviceId, clientSeq, assignmentId,
appVersion, contentVersion,
occurredAt, receivedAt, payload
```

- `eventId` è l’idempotency key.
- Gli eventi 2.8.2 (`id`, `type`, `schemaVersion`, campi flat) sono convertibili senza perdita.
- `receivedAt` è accettato solo dal contesto server; un valore client viene ignorato.
- `occurredAt` usa `occurredAt`, `finishedAt` o `startedAt` come fallback.
- `fromEventEnvelope()` ricostruisce l’evento legacy per l’event store attuale.
- `clientSeq` è locale al dispositivo, non un ordine globale.

## 6. Storage namespace

`packages/storage-namespace/index.js` mantiene invariato il namespace Individual:

| Risorsa | Chiave |
|---|---|
| Stato | `gdl.state.v1` |
| Eventi | `gdl-events` |
| Banca | `gdl-db` |

Il namespace Autoscuole futuro è separato:

| Risorsa | Chiave |
|---|---|
| Stato | `gdl.schools.<workspaceId>.<userId>.state.v1` |
| Eventi | `gdl-schools-events-<workspaceId>` |
| Banca | `gdl-schools-db-<workspaceId>` |

Non è stata eseguita alcuna migrazione distruttiva. L’event store continua a usare `gdl-events`.

## 7. Backup e restore

`packages/progress-engine/backup.js` definisce il formato canonico:

- `backupFormat = gilda-drive-license-backup`
- `backupVersion = 2`
- `kind = progress | events`
- `version` resta la versione dello stato legacy.
- `stateVersion` e `eventSchemaVersion` sono espliciti.
- Gli eventi sono opzionali e, se inclusi, sono envelope canonici.
- `parseBackup()` accetta backup legacy 2.8.2 e canonico v2.
- `parseEventArchive()` gestisce l’archivio eventi separato.
- I campi di primo livello sconosciuti sono restituiti in `unknownKeys` e `warnings`.
- `eventStore.exportAll()` resta un adapter legacy; il formato canonico è `createEventArchive()`.

**Limite noto:** l’interfaccia di backup 2.8.2 continua a usare il formato legacy. Il formato v2 è pronto e testato, ma non è ancora collegato alla UI.

## 8. Contract test

Aggiunti 20 test:

- conformità completa `LocalRepository`;
- fake repository minimo;
- errori per metodi mancanti;
- envelope e reversibilità;
- `receivedAt` server-only;
- namespace e isolamento;
- backup legacy/canonico;
- eventi nel backup;
- campi sconosciuti;
- archivio eventi;
- compatibilità con il repository locale;
- build isolation.

Risultato: **216/216 test superati**.

## 9. Build isolation

La build Individual ora usa una lista di inclusione esplicita:

```text
.nojekyll
THIRD_PARTY_NOTICES.md
assets
data
icons
index.html
licenses
manifest.json
service-worker.js
```

Sono esclusi `apps/`, `packages/`, `docs/`, `tests/`, `tools/`, `vercel.json`, `package.json`, `node_modules/`, `.agent_tmp/`.

La build reale produce **1.171 file, 24 MB** e non contiene artefatti Autoscuole o documentazione. Il test verifica anche che `assets/js` e `packages` non importino Supabase o moduli Autoscuole.

## 10. Test eseguiti e risultati

| Verifica | Prima | Dopo |
|---|---|---|
| Unit/statici | 196/196 | **216/216** |
| E2E | 14/14 | **14/14** |
| Precache | 1.165 | **1.165** |
| DCL E2E | 140 ms | **151 ms** |
| Build Individual | non isolata | **1.171 file, 24 MB, isolata** |
| Versione app | 2.8.2 | **2.8.2 invariata** |
| Service worker | `2.8.2-ebea8064f2` | **invariato** |

E2E: route, responsive, accessibilità, segnali, tempo lezione, spiegazioni, quiz, reset, esame, scenari, esame personalizzato, progressi, PWA offline e performance: tutti verdi.

## 11. Compatibilità con Gilda Individual 2.8.2

- `gdl.state.v1` non è stata modificata.
- I backup 2.7.1/2.8.2 restano importabili.
- Gli eventi esistenti non sono cancellati.
- Nessuna modifica a UI, routing, quiz, esame, lezioni, statistiche, SRS o lifecycle tracking.
- Nessun account o servizio cloud richiesto.
- Service worker e versione invariati.
- Produzione ancora 2.8.2.
- PWA/offline E2E invariata.

## 12. Decisioni architetturali ancora aperte

- Gli ADR restano `PROPOSED — REVIEWED`, non `ACCEPTED`.
- Adozione runtime del repository contract: Increment B, con rigenerazione SW e bump versione controllato.
- Sostituzione di `eventStore.exportAll()` con l’archivio canonico: da decidere.
- Backup v2 in UI: da collegare.
- Migrazione namespace Autoscuole: 3.0.
- `sign_attempt` per il quiz visivo: aperto.
- Snapshot del risultato d’esame: aperto.
- Supabase EU/DPA, dominio, redirect, sessione: gate Increment B.
- Event ledger canonico e outbox: 3.0.

## 13. Task completati

- E0-01 — con limite documentato (7 test lifecycle PASSED; checklist completa non registrata).
- E0-02 — quality report aggiornato.
- E0-03 — wording contratto corretto.
- E0-04 — repository contract.
- E0-05 — contract test.
- E0-06 — specifica envelope/namespace.
- E0-07 — test isolamento Supabase.
- E0-09 — test build isolation.
- Documentazione Increment A.

## 14. Task non completati

- E0-08 — copy “spiegazioni sintetiche”, P2, fuori Increment A.
- E1–E8 — non avviati.
- Adozione runtime dei package.
- Backup v2 nella UI.
- Migrazione dello storage Autoscuole.
- Sostituzione runtime di `eventStore.exportAll()`.
- Qualsiasi implementazione Supabase/auth/workspace/RLS/sync.

## 15. Rischi residui

1. **Package non runtime:** la shell Individual non usa ancora il contratto; una divergenza futura è possibile finché non viene importato.
2. **Service worker:** l’adozione runtime dei package richiederà rigenerazione SW e nuova versione; non è stata fatta per rispettare il vincolo.
3. **Event store globale:** `gdl-events` resta condiviso; il namespace è una specifica, non una migrazione.
4. **Backup UI legacy:** l’utente continua a esportare il formato 2.8.2; gli eventi non sono ancora esportabili dalla UI.
5. **Campi sconosciuti dello stato:** il parser li segnala a livello di backup, ma `normalizeState()` continua a normalizzare lo stato noto e a non conservare campi sconosciuti.
6. **Nessuna sync:** outbox, idempotenza server e conflitti restano 3.0.
7. **ADR non approvati:** le decisioni D1–D12 e le domande Q1–Q12 restano aperte.

## 16. Proposta per Increment B

Dopo approvazione ADR e chiusura gate G0.1, G0.5, G0.6, G0.7, G0.8, G0.9:

1. Adottare il repository contract nella shell Individual con una release controllata e rigenerazione SW.
2. Collegare backup v2 alla UI, mantenendo l’import legacy.
3. Creare la shell Autoscuole separata e la build Vercel.
4. Configurare Supabase staging EU e auth.
5. Implementare owner crea scuola, membership teacher e RLS base.
6. Test negativo cross-workspace.
7. Nessuna dashboard, assegnazione o sync nella 2.9.0.

**Increment B resta bloccato finché i gate non sono chiusi.**
