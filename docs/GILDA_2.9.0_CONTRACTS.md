# Gilda 2.9.0 — Contratti di fondazione

**Stato:** Increment A implementato come contratto eseguibile e testato; adozione runtime rimandata all’Increment B per non modificare Gilda Individual 2.8.2, il service worker o la versione.
**Data:** 21 dicembre 2026
**Riferimenti:** [readiness](GILDA_AUTOSCUOLE_ARCHITECTURE_READINESS_2.9.0.md) · [backlog](GILDA_AUTOSCUOLE_BACKLOG_2.9.0.md) · [ADR review](GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md)

## 1. Repository contract

**Package:** `packages/repository-contract/index.js`
**Versione contratto:** `1`

Il contratto separa il motore didattico dagli adapter di persistenza.

### Metodi richiesti da `LearningService`

- `state` — snapshot sincrono per il rendering.
- `update(mutator, options?)` — aggiornamento dello stato.
- `saveAttempt(attempt)` — accoda un `QuestionAttempt`.
- `saveSession(session)` — accoda una `LearningSession`.
- `saveScenarioAttempt(attempt)` — accoda uno `ScenarioAttempt`.
- `saveLessonProgress(event)` — accoda un evento di lezione.
- `saveConfidence(event)` — accoda una valutazione di sicurezza.

### Metodi richiesti dall’adapter completo

- `load()` — legge lo snapshot.
- `replace(state, options?)` — sostituisce lo stato.
- `subscribe(listener)` — notifica i cambiamenti.
- `listEvents(options?)` / `countEvents(options?)` — legge/conta gli eventi.
- `exportData(options?)` / `exportText(options?)` — esporta.
- `importData(backup)` — importa.
- `reset()` — azzera i dati didattici e gli eventi.

### Errori e versionamento

- Un metodo mancante produce `TypeError` con il nome del metodo.
- `schemaVersion` e `contractVersion` sono membri opzionali, non sostituiscono il contratto.
- Il contratto è versionato separatamente dallo stato (`STATE_VERSION = 1`) e dagli eventi (`EVENT_SCHEMA_VERSION = 1`).
- `LocalRepository` è conforme; un futuro `SchoolRepository` deve passare la stessa suite.

## 2. Event envelope

**Package:** `packages/learning-events/envelope.js`
**Envelope schema:** `2`
**Event schema corrente:** `1`

Campi canonici:

```text
eventId, eventType, eventVersion,
userId, workspaceId, deviceId, clientSeq, assignmentId,
appVersion, contentVersion,
occurredAt, receivedAt, payload
```

Regole:

- `eventId` è l’idempotency key; per gli eventi legacy è `id`.
- `eventType` è il tipo legacy `type`.
- `eventVersion` deriva da `schemaVersion`; gli eventi 2.8.2 restano validi.
- `occurredAt` è generato dal client.
- `receivedAt` è **solo server**; un valore presente sull’evento client viene ignorato.
- `payload` contiene i campi didattici specifici, senza duplicare l’envelope.
- `fromEventEnvelope()` permette di ricostruire un evento legacy per l’event store attuale.
- `clientSeq` è locale al dispositivo, non un ordine globale.

## 3. Storage namespace

**Package:** `packages/storage-namespace/index.js`

Namespace individuale corrente, invariato:

| Risorsa | Chiave |
|---|---|
| Stato | `gdl.state.v1` |
| Eventi | `gdl-events` |
| Banca importata | `gdl-db` |

Namespace Autoscuole futuro:

| Risorsa | Chiave |
|---|---|
| Stato | `gdl.schools.<workspaceId>.<userId>.state.v1` |
| Eventi | `gdl-schools-events-<workspaceId>` |
| Banca | `gdl-schools-db-<workspaceId>` |

Regole:

- Nessuna migrazione distruttiva in Increment A.
- Individuale e Autoscuole non possono condividere `stateKey`, `eventsDb` o `bankDb`.
- Il namespace Autoscuole richiede `workspaceId` e `userId`.
- La separazione runtime e la migrazione saranno implementate nell’Increment B/3.0.

## 4. Backup e archivio eventi

**Package:** `packages/progress-engine/backup.js`
**Formato:** `gilda-drive-license-backup`
**Versione:** `2`

### Backup progressi

```json
{
  "app": "gilda-drive-license",
  "backupFormat": "gilda-drive-license-backup",
  "backupVersion": 2,
  "kind": "progress",
  "product": "individual",
  "version": 1,
  "stateVersion": 1,
  "eventSchemaVersion": 1,
  "eventsIncluded": false,
  "eventCount": 0,
  "state": {},
  "events": [],
  "meta": {}
}
```

- `version` resta la versione dello stato legacy.
- `backupVersion` è la versione dell’involucro.
- Gli eventi sono opzionali e, quando inclusi, sono envelope canonici.
- Il backup v1/2.8.2 resta importabile: `app` e `state` sono invariati.
- L’importatore 2.8.2 accetta `state` e ignora `events`: è un limite del runtime attuale, non del formato. Il file resta intatto e l’Increment B collegherà l’import eventi.
- I campi di primo livello non riconosciuti sono restituiti in `unknownKeys` e in `warnings`; non vengono eliminati dal file originale.
- `parseBackup()` valida app, stato e eventi; `parseEventArchive()` gestisce solo l’archivio eventi.
- L’archivio eventi usa lo stesso `backupFormat`/`backupVersion`, con `kind: "events"` e `state: null`.
- `eventStore.exportAll()` resta un adapter legacy; il formato canonico è `createEventArchive()`.

## 5. Build isolation

**Config:** `tools/build/individual.mjs`
**Build:** `tools/build_site.mjs`

La build Individual usa una lista di inclusione esplicita:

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

Sono esclusi `apps/`, `packages/`, `docs/`, `tests/`, `tools/`, `vercel.json`, `package.json`, `node_modules/`, `.agent_tmp/` e ogni artefatto Autoscuole.

Test automatici:

- `tests/build-isolation.test.js` esegue la build reale e controlla l’output.
- `tests/repository-contract.test.js` verifica il contratto completo su `LocalRepository`.
- `tests/event-envelope.test.js` verifica envelope, `receivedAt` server-only e reversibilità.
- `tests/namespace.test.js` verifica l’isolamento delle chiavi.
- `tests/backup-contract.test.js` verifica v1/v2, eventi e campi sconosciuti.

## 6. Limiti e rinvii

- I package non sono ancora importati dalla shell Individual: farlo richiederebbe di rigenerare il service worker e cambiare la versione, vietato in Increment A.
- L’export/import UI continua a usare il formato 2.8.2; il formato v2 è pronto per l’Increment B.
- La migrazione dello storage Autoscuole non è implementata.
- L’event store continua a usare `gdl-events`; il namespace è una specifica, non una migrazione.
- Le decisioni ADR restano `PROPOSED — REVIEWED`, non `ACCEPTED`.
