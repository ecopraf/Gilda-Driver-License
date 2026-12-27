# Gilda 2.9.0 — B1-01 Repository & Event Contract Specification

**Status:** specifica normativa consolidata B1-01a. Decisioni Q-B1-01…Q-B1-10 chiuse; implementazione ancora da fare.
**Base:** `9a27246` — Increment A.
**Ambito:** B1-01/B1-01a. I task B1-02/B1-03 e successivi devono implementare questa specifica.
**Data di chiusura:** 21 dicembre 2026.
**Principio:** lo stato didattico corrente resta la fonte di verità dei progressi; il ledger eventi è una storia verificabile e opzionale, non un obbligo di event sourcing.

---

## 1. Scopo, evidenze e linguaggio normativo

### 1.1 Scopo

Questa specifica definisce:

- il contratto semantico del repository didattico;
- il modello canonico degli eventi;
- il namespace di storage;
- il formato unico di backup e archivio eventi;
- il rapporto tra stato, statistiche e ledger;
- il confine tra Gilda Individual e Gilda Autoscuole;
- le decisioni architetturali e le questioni aperte.

È scritta per essere implementabile senza dover prendere nuove decisioni fondamentali durante B1-02/B1-03.

### 1.2 Evidenze dal codice

La specifica parte dal codice effettivo, non solo dai documenti:

- `assets/js/core/storage.js` — stato `gdl.state.v1`, normalizzazione, export/import v1, limite 250 sessioni.
- `assets/js/events/event-store.js` — IndexedDB `gdl-events`, store `events`, keyPath `id`, indici `occurredAt`, `type`, `sessionId`; fallback memoria.
- `assets/js/events/model.js` — eventi flat con `id`, `type`, `schemaVersion`, `occurredAt`, `appVersion`, `contentVersion`.
- `assets/js/core/learning-service.js` — aggiorna lo stato e poi salva l'evento in modo fire-and-forget.
- `assets/js/storage/local-repository.js` — adapter locale; `exportData`/`importData` delegano allo store v1.
- `assets/js/views/settings-backup.js` — UI di export/import; usa `repository.exportText()` e `repository.importData()`.
- `assets/js/views/exam-session.js` — sessione attiva e risultato dettagliato in `sessionStorage`.
- `packages/repository-contract/index.js`, `packages/learning-events/envelope.js`, `packages/storage-namespace/index.js`, `packages/progress-engine/backup.js` — contratti Increment A.

### 1.3 Linguaggio normativo

- **MUST / DEVE**: requisito obbligatorio.
- **MUST NOT / NON DEVE**: divieto.
- **SHOULD / DOVREBBE**: requisito forte, derogabile solo con motivazione documentata.
- **MAY / PUÒ**: opzionale.

### 1.4 Discrepanze note tra documentazione e codice

| Documento | Codice effettivo | Trattamento |
|---|---|---|
| ADR 0004 parla di `schemaVersion` nell'envelope | `eventVersion` nel package | La specifica usa `eventVersion` per il tipo evento e aggiunge `envelopeVersion` per l'involucro |
| ADR 0005 richiede un solo formato eventi | `eventStore.exportAll()` legacy + `createEventArchive()` canonico | La specifica impone un solo formato canonico; il legacy è solo input di compatibilità |
| ADR 0002 usa `workspaceId` | `identity.js` usa `tenantId` | La specifica usa `workspaceId`; `tenantId` è alias deprecato |
| Report Increment A dice “receivedAt server-only” | `toEventEnvelope(event, { receivedAt })` lo accetta | La specifica separa API client e API server |
| Report Increment A dice “eventi mantenuti” | `LocalRepository.importData()` usa `store.importText()` e ignora gli eventi | La specifica rende l'import eventi obbligatorio in B1-06 |

---

# SPECIFICA A — REPOSITORY CONTRACT

## A.1 Ruoli

| Ruolo | Responsabilità |
|---|---|
| `LearningService` | Applica le regole didattiche e chiama il repository. Non conosce storage, Supabase o UI. |
| `LearningRepository` | Persistenza dello stato e degli eventi; normalizzazione; backup; reset. |
| `LocalRepository` | Adapter Individual: `localStorage` + IndexedDB; nessuna rete. |
| `CloudRepository` (futuro) | Adapter Autoscuole: cache locale + outbox + Supabase; nessuna eccezione di contratto. |
| `FakeRepository` | Adapter in memoria per test; deve rispettare la stessa semantica. |

Il core **MUST NOT** importare `store.js`, `localStorage`, `indexedDB`, `window`, Supabase o moduli della shell.

## A.2 Oggetti del contratto

### `LearningState`

Stato normalizzato, compatibile con `gdl.state.v1` e `STATE_VERSION = 1`.

Campi obbligatori:

```text
version, createdAt, updatedAt, profile, settings, lessons,
questionStats, scenarioStats, topicStats, sessions, activity,
streak, favorites, flags, meta
```

Regole:

- `version` MUST essere `1` per questa specifica.
- `createdAt`/`updatedAt` MUST essere ISO 8601 UTC validi.
- `extensions` è opzionale e riservato a campi futuri preservati; non è usato dalla logica didattica.
- Il repository MUST normalizzare lo stato prima di restituirlo.
- Il chiamante MUST NOT mutare lo stato restituito; per modificarlo usa `update`.
- Campi sconosciuti nello stato: vedi §A.7.

### `LearningEvent`

Rappresentazione canonica: vedi Specifica B. Il repository accetta in input anche eventi legacy flat, ma restituisce eventi canonici.

### `SaveResult`

```ts
type SaveResult = {
  ok: boolean;                 // operazione accettata
  durable: boolean;            // persistita in modo durevole
  status: 'persisted' | 'memory' | 'duplicate' | 'queued';
  eventId: string;
  backend: 'indexeddb' | 'memory' | 'cloud';
  duplicate?: boolean;
  error?: RepositoryError;
}
```

- `ok: true, durable: false, status: 'memory'` significa “accettato ma non durevole”.
- `ok: false` significa “non accettato”; `error` è obbligatorio.
- `status: 'duplicate'` è un successo idempotente.

### `ImportResult`

```ts
type ImportResult = {
  ok: boolean;
  stateCommitted: boolean;
  eventsCommitted: boolean;
  importedEvents: number;
  duplicateEvents: number;
  warnings: string[];
  unknownKeys: string[];
  rollback?: {
    attempted: boolean;
    succeeded: boolean;
    error?: RepositoryError;
  };
  error?: RepositoryError;
}
```

**Ambito di applicazione (allineato all'implementazione 2.9.0).** `ImportResult` descrive un'importazione **canonica completa** (stato + ledger eventi in un'unica operazione). Quel percorso appartiene a B1-05 e **non è implementato**: oggi non esiste alcuna operazione che scriva stato ed eventi insieme, quindi `stateCommitted`, `eventsCommitted` e `rollback` non sono mai applicabili e non vengono restituiti. Non sono stati aggiunti come costanti per non suggerire un commit multi-dominio che non avviene.

Le due operazioni realmente disponibili restituiscono forme più ristrette e non ambigue:

```ts
// importData(backup): sostituisce SOLO lo stato (i progressi). Il ledger eventi non è toccato.
type ProgressImportResult = {
  ok: boolean;
  state: State;              // stato risultante (clone), anche in caso di errore
  warnings: string[];        // avvisi di normalizzazione/migrazione
  unknownKeys: string[];     // chiavi top-level non riconosciute segnalate dalla validazione del backup (anche in caso di rifiuto)
  error?: RepositoryError;   // presente solo se ok === false
}

// importEvents(archive): scrive SOLO eventi, in modo atomico. Lo stato non è toccato.
type EventsImportResult = {
  ok: true;                  // il fallimento è segnalato con un throw (ConflictError/ImportError), mai con ok:false
  importedEvents: number;
  duplicateEvents: number;
  warnings: string[];
}
```

- Per `importData`, `ok: true` implica che lo stato è stato **persistito** (scrittura verificata) prima del ritorno; in caso di errore lo stato precedente resta invariato e `state` lo riflette. La durabilità non è un campo separato perché la scrittura dello stato è sincrona su localStorage e il fallimento è già un errore.
- Per `importEvents`, `ok: true` implica che **tutti** gli eventi del batch sono stati scritti nella singola transazione del backend, oppure che erano già presenti identici (`duplicateEvents`). La durabilità del singolo evento resta descritta da `SaveResult.durable`; l'import non la ridichiara per non introdurre un secondo significato.
- `rollback` resta riservato all'import canonico completo: le due operazioni disponibili sono atomiche per costruzione (stato: unica scrittura; eventi: unica transazione), quindi non c'è nulla da compensare.

### `ResetResult`

```ts
type ResetResult = {
  ok: boolean;
  scope: 'learning' | 'events' | 'all';
  stateReset: boolean;
  eventsCleared: boolean;
  warnings: string[];
  error?: RepositoryError;
}
```

### `FlushResult`

```ts
type FlushResult = {
  ok: boolean;
  pending: number;
  persisted: number;
  error?: RepositoryError;
}
```

### `DeleteResult`

```ts
type DeleteResult = {
  ok: boolean;
  deleted: number;
  missing: string[];
  error?: RepositoryError;
}
```

### `BackupValidation`

```ts
type BackupValidation = {
  ok: boolean;
  product: 'individual' | 'autoscuole' | null;
  kind: 'progress' | 'events' | null;
  backupVersion: number | null;
  stateVersion: number | null;
  warnings: string[];
  unknownKeys: string[];
  error?: RepositoryError;
}
```

`BackupEnvelope` ed `EventArchive` sono definiti nella Specifica D.

## A.3 Metadati del repository

| Membro | Tipo | Obbligatorio | Semantica |
|---|---|---|---|
| `kind` | `'local' \| 'cloud' \| 'memory'` | Sì | Tecnologia dell'adapter |
| `contractVersion` | integer | Sì | Versione di questa specifica |
| `schemaVersion` | integer | Sì | Versione dello stato; 1 in B1 |
| `identity` | `RepositoryIdentity` | Sì | Prodotto e identità |
| `eventBackend` | `'indexeddb' \| 'memory' \| 'cloud'` | Sì | Backend eventi |
| `now` | `() => number` | No | Clock iniettabile per test |
| `lastError` | `RepositoryError \| null` | Sì (getter) | Ultimo errore recuperabile non lanciato |
| `lastPersistedAt` | ISO string \| null | Sì (getter) | Ultima persistenza confermata; non avanza se la scrittura fallisce |
| `state` | `LearningState` | Sì (getter) | Snapshot corrente, sola lettura |

### `RepositoryIdentity`

```ts
type RepositoryIdentity = {
  product: 'individual' | 'autoscuole';
  kind: 'individual' | 'school';
  userId: string | null;
  workspaceId: string | null;   // tenantId è alias deprecato
  deviceId: string | null;
}
```

Regole:

- Individual: `product='individual'`, `kind='individual'`, `userId=null`, `workspaceId=null`; `deviceId` MAY essere valorizzato per il ledger.
- Autoscuole: `product='autoscuole'`, `kind='school'`, `userId` e `workspaceId` MUST essere stringhe non vuote.
- `tenantId` è accettato solo come alias legacy e MUST essere convertito in `workspaceId`.

## A.4 Catalogo dei metodi

### A.4.1 Stato

#### `state` (getter)

- **Tipo:** `LearningState`.
- **Sincrono:** sì.
- **Semantica:** snapshot corrente normalizzato.
- **Errori:** nessuno; se lo storage è corrotto, il repository usa lo stato in memoria e valorizza `lastError`.
- **Consistenza:** il riferimento può cambiare dopo `update`/`replace`; il chiamante non deve mutarlo.
- **Retry:** non applicabile.

#### `load(options?): Promise<LearningState>`

- **Parametri:** `options: { strict?: boolean }`; default `strict:false`.
- **Restituisce:** stato normalizzato.
- **Semantica:** legge lo storage, normalizza, restituisce; non crea eventi.
- **Errori:** `IntegrityError` solo se non è possibile recuperare uno stato coerente e il chiamante ha richiesto strict mode; in default il repository restituisce lo stato di fallback e imposta `lastError`.
- **Async:** sì.
- **Consistenza:** lo stato restituito è una snapshot; non viene scritto.
- **Retry:** idempotente.

#### `update(mutator, options?): LearningState`

- **Parametri:** `mutator(draft: LearningState) => LearningState | void`; `options: { silent?: boolean; source?: string }`.
- **Restituisce:** nuovo stato normalizzato.
- **Semantica:** clona lo stato, applica il mutator, normalizza, persiste in modo best-effort, notifica se non `silent`.
- **Errori:** `ValidationError` se il mutator lancia o restituisce una struttura non valida; `StorageUnavailableError` non viene lanciato, ma registrato in `lastError`.
- **Async:** no.
- **Consistenza:** tre garanzie distinte:
  1. **Atomicità in memoria:** se il mutator o la normalizzazione falliscono, lo stato precedente resta invariato.
  2. **Persistenza:** `update` tenta `localStorage.setItem`; se fallisce, la mutazione resta in memoria ma `lastError` è valorizzato e `lastPersistedAt` non avanza.
  3. **Coerenza con IndexedDB:** `update` non scrive eventi e non è transazionale con il ledger; l'evento viene salvato separatamente da `LearningService`.
- **Indicazione di successo:** `update` non restituisce un booleano di persistenza. Il chiamante MUST controllare `lastError` prima di dichiarare “salvato”; la UI MUST mostrare un avviso se `lastError` è `STORAGE_UNAVAILABLE`.
- **Retry:** il chiamante può riprovare; il mutator deve essere deterministico e idempotente rispetto allo stato di partenza.

#### `replace(next, options?): LearningState`

- **Parametri:** `next: LearningState`; `options: { silent?: boolean; normalize?: boolean }`.
- **Restituisce:** stato normalizzato.
- **Semantica:** sostituisce integralmente lo stato; non fa merge.
- **Errori:** `ValidationError` per stato non valido; `StorageUnavailableError` in `lastError`.
- **Async:** no.
- **Consistenza:** atomica in memoria; persistenza best-effort; `lastError` valorizzato se la scrittura fallisce.
- **Retry:** idempotente.

#### `subscribe(listener): () => void`

- **Parametri:** `listener(state: LearningState) => void`.
- **Restituisce:** funzione di unsubscribe.
- **Semantica:** notifica dopo `update`/`replace`/reset; non chiama subito il listener.
- **Errori:** un listener che lancia non interrompe gli altri; l'errore viene loggato.
- **Async:** no.

#### `flush(): Promise<FlushResult>`

- **Semantica:** per LocalRepository è no-op; per CloudRepository invia l'outbox.
- **Restituisce:** `{ ok, pending, persisted, error? }`.
- **Errori:** `StorageUnavailableError`, `NetworkError` (sottoclasse di `StorageUnavailableError`), `ConflictError`.
- **Consistenza:** non garantisce che tutti gli eventi siano sincronizzati se la rete è assente.

### A.4.2 Progressi didattici

#### `saveAttempt(attempt, options?): Promise<SaveResult>`

- **Tipo evento:** `question_attempt`.
- **Parametri:** evento legacy o canonico; `options: { idempotencyKey?: string; clientSeq?: number }`.
- **Semantica:** normalizza, valida, accoda; non aggiorna lo stato.
- **Errori:** `ValidationError`, `ConflictError`, `StorageUnavailableError`.
- **Async:** sì.
- **Consistenza:** un evento per chiamata; la scrittura eventi è atomica nel backend.
- **Retry:** con lo stesso `eventId` restituisce `status:'duplicate'` se il payload è identico; `ConflictError` se è diverso.

#### `saveSession(session, options?): Promise<SaveResult>`

- **Tipo evento:** `learning_session`.
- Stesse garanzie di `saveAttempt`.

#### `saveScenarioAttempt(attempt, options?): Promise<SaveResult>`

- **Tipo evento:** `scenario_attempt`.
- Stesse garanzie.

#### `saveLessonProgress(event, options?): Promise<SaveResult>`

- **Tipo evento:** `lesson_progress`.
- Stesse garanzie.

#### `saveConfidence(event, options?): Promise<SaveResult>`

- **Tipo evento:** `confidence_rating`.
- Stesse garanzie.

#### `saveEvent(event, options?): Promise<SaveResult>`

- **Semantica:** metodo generico per tipi futuri (`sign_attempt`, snapshot esame).
- **Validazione:** `eventType` MUST essere una stringa `^[a-z][a-z0-9_]{1,63}$`; se il tipo non è noto, il repository lo conserva ma non lo proietta.
- **Errori:** come `saveAttempt`.

### A.4.3 Eventi

#### `listEvents(options?): Promise<LearningEvent[]>`

Opzioni:

```ts
type ListEventsOptions = {
  type?: string;
  sessionId?: string;
  since?: string;       // occurredAt >= since
  until?: string;       // occurredAt <= until
  after?: string;       // eventId cursore, esclusivo
  limit?: number;       // default 500, max 5000
  order?: 'asc' | 'desc'; // default asc
}
```

- **Restituisce:** eventi canonici.
- **Semantica:** filtro e ordinamento; `after` è un cursore opaco per il chiamante ma stabile (eventId).
- **Errori:** `ValidationError` per date/limit non validi.
- **Async:** sì.
- **Consistenza:** snapshot non transazionale; un evento può essere aggiunto durante la lettura.
- **Retry:** idempotente.

#### `countEvents(options?): Promise<number>`

- **Semantica:** conteggio con gli stessi filtri di `listEvents`.
- **Errori:** `ValidationError`.

#### `exportEvents(options?): Promise<EventArchive>`

- **Semantica:** produce un archivio canonico `kind:'events'` (Specifica D).
- **Errori:** `StorageUnavailableError`, `ValidationError`.
- **Async:** sì.

#### `importEvents(archive, options?): Promise<ImportResult>`

- **Semantica:** importa solo eventi, senza sostituire lo stato.
- **Errori:** `ImportError`, `UnsupportedVersionError`, `IntegrityError`, `ConflictError`.
- **Async:** sì.
- **Consistenza:** la scrittura eventi è atomica per batch; nessuna modifica allo stato.
- **Idempotenza (per `id`, non per contenuto):**
  - l'identità di un evento è il suo campo `id`; il confronto è l'uguaglianza JSON completa dell'evento;
  - stesso `id` con contenuto identico → contato in `duplicateEvents`, **non** riscritto;
  - stesso `id` con contenuto diverso → `ConflictError`, **nessuna sovrascrittura** e nessun evento del batch scritto;
  - `id` diversi con contenuto identico → vengono importati **entrambi**: non esiste deduplicazione per contenuto semantico (né hash, né normalizzazione);
  - la classificazione avviene prima della scrittura; il vincolo di chiave primaria del backend (`add()` in un'unica transazione) chiude la finestra di concorrenza tra schede.

#### `deleteEvents(eventIds, options?): Promise<DeleteResult>`

- **Semantica:** rimozione esplicita per compensazione/retention; non è un reset.
- **Errori:** `ValidationError`, `PermissionError`, `StorageUnavailableError`.
- **Async:** sì.
- **Consistenza:** batch atomico; restituisce `deleted`, `missing`.
- **Uso:** solo per rollback di import o retention; non usare per “nascondere” errori.

### A.4.4 Backup e restore

#### `exportData(options?): Promise<BackupEnvelope>`

Opzioni:

```ts
type ExportOptions = {
  kind?: 'progress' | 'full' | 'events'; // default progress
  meta?: Record<string, unknown>;
  checksum?: 'auto' | 'required' | 'none'; // default auto
}
```

- **Semantica:** crea un backup canonico v2 (Specifica D).
  - `progress`: solo stato, `events:[]`, `eventsIncluded:false`.
  - `full`: stato + eventi, `eventsIncluded:true`.
  - `events`: solo eventi, `state:null`, `eventsIncluded:true`.
- **Checksum:** `auto` include SHA-256 se Web Crypto è disponibile; `required` fallisce con `INTEGRITY_ERROR` se non è disponibile; `none` omette il checksum con warning.
- **Errori:** `StorageUnavailableError`, `ValidationError`, `INTEGRITY_ERROR`.
- **Async:** sì.
- **Consistenza:** snapshot di stato e, se richiesto, eventi; non blocca le scritture concorrenti.

#### `exportText(options?): string`

- **Semantica:** serializza un backup **solo progressi** (`kind:'progress'`), senza checksum.
- **Errori:** `ValidationError` se `kind` è `full` o `events`.
- **Async:** no.
- **Motivo:** mantenere compatibile la UI 2.8.2 che chiama `exportText()` in modo sincrono; per full/events usare `exportData()` asincrono.

#### `validateBackup(input, options?): Promise<BackupValidation>`

- **Semantica:** parse e validazione completa senza scritture.
- **Restituisce:** `{ ok, product, kind, backupVersion, stateVersion, warnings, unknownKeys, error? }`.
- **Errori:** non lancia per input invalido; restituisce `ok:false` e `error`.
- **Async:** sì (per checksum).

#### `importData(input, options?): Promise<ImportResult>`

- **Semantica:** importa `progress`, `full` o `events`; `progress` sostituisce lo stato senza eventi; `full` sostituisce lo stato e importa eventi; `events` importa solo eventi.
- **Opzioni:** `{ preserveUnknownStateFields?: boolean; strict?: boolean; recovery?: boolean; verifyIntegrity?: 'auto' | 'require' | 'ignore' }`.
- **Errori:** `ImportError`, `UnsupportedVersionError`, `IntegrityError`, `ConflictError`, `StorageUnavailableError`.
- **Async:** sì.
- **Consistenza:** vedi §A.6; non è atomico tra localStorage e IndexedDB, ma usa journal e compensazione.
- **`verifyIntegrity`:** default `auto`; se il checksum è presente verifica; se Web Crypto non è disponibile fallisce con `INTEGRITY_ERROR`; `ignore` è un override esplicito e produce warning.

### A.4.5 Reset

#### `reset(options): Promise<ResetResult>`

Opzioni:

```ts
type ResetOptions = {
  scope: 'learning' | 'events' | 'all';
  confirm: true; // obbligatorio per tutti gli scope distruttivi
}
```

Semantica:

| Dato | `learning` | `events` | `all` |
|---|---|---|---|
| `lessons`, `questionStats`, `scenarioStats`, `topicStats` | azzerati | invariati | azzerati |
| `sessions` (storico esami) | azzerato | invariato | azzerato |
| `activity`, `streak` | azzerati | invariati | azzerati |
| `favorites` | azzerati, come nel reset 2.8.2 | invariati | azzerati |
| `profile`, `settings`, `flags` | preservati | preservati | azzerati |
| `createdAt`, `meta` | preservati | preservati | azzerati |
| Event ledger | invariato | cancellato | cancellato |
| `gdl.device.v1` | preservato | preservato | rimosso; nuovo ID al prossimo evento |
| `gdl-db` (banca contenuti) | preservato | preservato | preservato |
| `sessionStorage` | svuotato dalla UI | svuotato dalla UI | svuotato dalla UI |

- **`learning`:** azzera solo il progresso didattico e lo storico esami; non cancella il ledger. Il ledger può quindi restare più ricco dello stato: è una divergenza nota e voluta.
- **`events`:** cancella solo il ledger; lo stato e lo storico esami restano.
- **`all`:** riporta lo stato a `defaultState()`, cancella il ledger e rimuove il device ID; non cancella la banca contenuti `gdl-db`.
- **Conferma:** `confirm:true` è obbligatorio per tutti e tre gli scope. La UI deve mostrare un dialogo esplicito con l'elenco dei dati che verranno eliminati.
- **Errori:** `ValidationError` se `confirm` non è `true`; `StorageUnavailableError`/`PermissionError`.
- **Async:** sì.
- **Consistenza:** stato ed eventi non sono atomici; il risultato dichiara `stateReset` e `eventsCleared` separatamente.
- **Retry:** idempotente; un secondo reset sullo stesso scope è no-op.

## A.5 Error model

### A.5.1 Classe base

```ts
class RepositoryError extends Error {
  code: string;
  recoverable: boolean;
  details?: Record<string, unknown>;
  cause?: unknown;
}
```

### A.5.2 Codici

| Codice | Recuperabile | Quando | Esempio |
|---|---|---|---|
| `VALIDATION_ERROR` | No | Input non valido | evento senza `eventId` |
| `NOT_FOUND` | No | Risorsa assente | evento da cancellare inesistente |
| `CONFLICT` | Sì | Stesso ID, payload diverso | retry con contenuto cambiato |
| `STORAGE_UNAVAILABLE` | Sì | Quota, IndexedDB bloccato, localStorage assente | Safari in modalità restrittiva |
| `UNSUPPORTED_VERSION` | No | Versione futura/sconosciuta | `backupVersion: 3` |
| `IMPORT_ERROR` | No | Backup malformato/non interpretabile | `events` non array |
| `INTEGRITY_ERROR` | No | Checksum/conteggi incoerenti | `eventCount` diverso da `events.length` |
| `PERMISSION_ERROR` | No | Identità/workspace non autorizzato | import scuola in Individual |
| `OPERATION_ABORTED` | Sì | Operazione interrotta | import annullato dall'utente |

Regole:

- Un errore recuperabile MUST essere restituito o registrato in `lastError`, non deve corrompere lo stato.
- Un errore non recuperabile MUST interrompere l'operazione e lasciare lo stato precedente invariato, quando tecnicamente possibile.
- I messaggi utente sono in italiano; i codici sono stabili e in inglese.

## A.6 Consistenza, atomicità e retry

### A.6.1 Matrice

| Operazione | Atomica? | Garanzia | Recupero |
|---|---|---|---|
| `update` | Solo in memoria | Mutazione applicata o nessuna modifica; persistenza best-effort | `lastError`; retry del chiamante; nessuna falsa conferma |
| `replace` | Solo in memoria | Sostituzione completa o nessuna modifica; persistenza best-effort | `lastError`; ripristino da backup |
| `saveEvent` | Sì, per evento | Una transazione IDB per evento | Retry con stesso `eventId` |
| `saveEvent` batch | Sì, per batch | Transazione IDB unica | Retry batch; dedupe |
| `reset` | No tra stato/eventi | Risultato separato | Ripetere scope fallito |
| `importData` | No tra localStorage/IndexedDB | Validazione completa; journal; eventi poi stato; compensazione | Journal di recovery; rollback eventi nuovi; recovery backup |
| `exportData` | Snapshot | Lettura non bloccante | Ripetere |
| `validateBackup` | Sì | Nessuna scrittura | Ripetere |

### A.6.2 Regola fondamentale

`LocalStorage` e `IndexedDB` **non condividono una transazione**. Il contratto non deve fingere il contrario. Per l'import:

1. validare tutto in memoria;
2. scrivere un **journal di import** in IndexedDB con stato precedente, ID eventi nuovi, hash del backup e fase `prepared`;
3. scrivere gli eventi nella stessa transazione del journal (fase `events_written`);
4. scrivere lo stato in localStorage (fase `state_written`);
5. marcare il journal `completed` e rimuoverlo;
6. se lo stato fallisce, cancellare gli eventi nuovi e il journal; se anche la compensazione fallisce, restituire `INTEGRITY_ERROR` con `rollback.attempted=true, succeeded=false`.

Il journal è obbligatorio per tutti gli import. Per `kind:'progress'` non ci sono eventi da cancellare, ma il journal conserva lo stato precedente e consente il recupero se la scrittura dello stato fallisce.

### Recupero all'avvio

- `prepared`: nessun evento scritto; eliminare il journal.
- `events_written`: stato non scritto; cancellare gli eventi nuovi e il journal, poi mantenere lo stato precedente.
- `state_written`: stato nuovo scritto; completare il journal e rimuoverlo.
- `completed`: rimuovere il journal.
- Journal illeggibile: non applicare nulla; restituire `INTEGRITY_ERROR` e richiedere un backup di recovery.

### A.6.3 Ordine stato/evento

`LearningService` aggiorna prima lo stato e poi salva l'evento. Se il salvataggio evento fallisce:

- lo stato resta valido;
- l'evento manca;
- il risultato `SaveResult` è `ok:false` o `durable:false`;
- il chiamante SHOULD mostrare un avviso non bloccante;
- non si deve annullare lo stato didattico.

## A.7 Compatibilità e dati sconosciuti

- `gdl.state.v1` MUST restare la chiave Individual.
- `STATE_VERSION` MUST restare `1` in B1.
- Un backup v1 MUST essere importabile.
- Un backup v2 MUST essere importabile da B1-06; la 2.8.2 può importarne lo stato e ignorare gli eventi.
- Campi sconosciuti nel **payload evento**: preservati.
- Campi sconosciuti nel **top-level del backup**: segnalati in `unknownKeys`, non applicati, preservati in `backup.raw`.
- Campi sconosciuti nello **stato**: rifiuto di default con `UNSUPPORTED_VERSION` o `IMPORT_ERROR`; con `preserveUnknownStateFields:true` vengono spostati in `state.extensions` e segnalati con warning. `normalizeState()` non deve mai eliminarli in silenzio.
- Campi sconosciuti nell'**envelope**: rifiuto con `UNSUPPORTED_VERSION`; non sono payload.
- `state.extensions` è riservato a dati futuri; la logica 2.8.2 non lo interpreta e può conservarlo senza usarlo. Non è obbligatorio in `defaultState()`.

## A.8 Esempi

### A.8.1 Update

```js
const state = repository.update((draft) => {
  draft.settings.dailyGoal = 20;
}, { silent: false });
// state.settings.dailyGoal === 20
// state.version === 1
```

### A.8.2 Salvataggio evento

```js
const result = await repository.saveAttempt(attempt);
// { ok: true, durable: true, status: 'persisted', eventId: 'attempt_...', backend: 'indexeddb' }
```

### A.8.3 Duplicato

```js
const first = await repository.saveAttempt(attempt);
const second = await repository.saveAttempt(attempt);
// second.status === 'duplicate'
// second.duplicate === true
```

### A.8.4 Storage non disponibile

```js
const result = await repository.saveAttempt(attempt);
// { ok: true, durable: false, status: 'memory', backend: 'memory',
//   error: { code: 'STORAGE_UNAVAILABLE', recoverable: true } }
```

---

# SPECIFICA B — EVENT ENVELOPE

## B.1 Campi canonici

| Campo | Tipo | Obbligatorio | Origine | Mutabile | Regola |
|---|---|---|---|---|---|
| `envelopeVersion` | integer | Sì | client | No | Versione dell'involucro; 2 in B1 |
| `eventId` | string | Sì | client | No | ID univoco; immutabile |
| `eventType` | string | Sì | client | No | Tipo evento; enum o tipo custom valido |
| `eventVersion` | integer | Sì | client | No | Versione dello schema del tipo; 1 in B1 |
| `userId` | string\|null | Condizionale | auth/server | No | Obbligatorio per scuola; null per Individual |
| `workspaceId` | string\|null | Condizionale | auth/server | No | Obbligatorio per scuola; null per Individual |
| `deviceId` | string\|null | Opzionale Individual / obbligatorio scuola sync | client | No | Identità installazione opaca; non personale |
| `clientSeq` | integer\|null | Opzionale Individual / obbligatorio scuola sync | client | No | Sequenza per dispositivo; non timestamp |
| `assignmentId` | string\|null | No | server/client | No | Solo scuola |
| `appVersion` | string | Sì | build | No | Versione app |
| `contentVersion` | string | Sì | config | No | Versione contenuti |
| `occurredAt` | ISO string | Sì | client | No | Momento locale dell'evento |
| `receivedAt` | ISO string\|null | Sì (null client) | server | No | Receipt server; server-only |
| `payload` | object | Sì | client | No | Dati specifici; chiavi riservate vietate |

`envelopeVersion` è un'aggiunta rispetto alla lista dell'audit: serve a distinguere la struttura dell'involucro da `eventVersion`, che riguarda il tipo evento.

## B.2 Identità dell'evento

### B.2.1 Generazione

- `eventId` MUST essere generato dal client prima della scrittura.
- Formato raccomandato: `<prefix>_<uuid>` dove `prefix` è `attempt`, `session`, `scenario-attempt`, `lesson-event`, `confidence`, `sign-attempt`.
- Il vecchio formato `prefix_<timestamp>_<random>` è accettato in lettura per compatibilità.
- `eventId` MUST essere immutabile.
- Il server MUST NOT rigenerare `eventId`; può rifiutare un ID malformato.

### B.2.2 Unicità

- Individual: unicità per `eventId` nello storage Individual.
- Autoscuole: unicità per `(workspaceId, eventId)`; `userId` è un attributo, non parte della chiave di idempotenza.
- Il server MUST usare un vincolo unico su `(workspace_id, event_id)`.
- Un evento duplicato con lo stesso payload è idempotente; con payload diverso è `CONFLICT`.

### B.2.3 Campi riservati

I seguenti nomi sono riservati nell'oggetto `payload`:

```text
envelopeVersion, eventId, eventType, eventVersion,
userId, workspaceId, deviceId, clientSeq, assignmentId,
appVersion, contentVersion, occurredAt, receivedAt, payload,
id, type, schemaVersion
```

Regole:

- `payload` MUST NOT contenerli.
- In conversione legacy, i campi riservati vengono rimossi dal payload.
- In conversione inversa, `id`, `type`, `schemaVersion` MUST essere scritti **dopo** lo spread del payload, così il payload non può sovrascriverli.

## B.3 Timestamp

### `occurredAt`

- ISO 8601 UTC, con millisecondi e `Z`.
- Generato dal client al momento dell'evento.
- Se assente alla creazione, il modello può usare `Date.now()`; se presente ma invalido, MUST lanciare `VALIDATION_ERROR` (non correggere silenziosamente).
- Per eventi legacy `learning_session`, se manca `occurredAt`, usare `finishedAt`, poi `startedAt`.
- Un evento offline conserva `occurredAt`; `receivedAt` resta `null` fino alla sync.

### `receivedAt`

- ISO 8601 UTC o `null`.
- Il client MUST sempre inviare `null`.
- Il server MUST impostarlo una sola volta al primo receipt.
- Un retry dello stesso `eventId` MUST restituire il `receivedAt` originale, non sovrascriverlo.
- Un client MUST NOT poter impostare `receivedAt` tramite `toEventEnvelope`.
- La funzione server `stampServerReceipt(envelope, receivedAt)` è separata e non deve essere importata dal bundle Individual.

### Timestamp invalidi o incoerenti

| Caso | Comportamento |
|---|---|
| `occurredAt` mancante in un evento nuovo | Il modello usa `now()`; warning di sviluppo |
| `occurredAt` invalido | `VALIDATION_ERROR`; non correggere |
| `occurredAt` nel futuro oltre 5 minuti | Accettato con warning; il server può correggere o rifiutare |
| `receivedAt` valorizzato dal client | Rifiutato/ignorato; `VALIDATION_ERROR` in strict mode |
| `receivedAt` precedente a `occurredAt` | Accettato con warning; possibile clock skew |

## B.4 Sequenza e ordinamento

### `clientSeq`

- Intero `>= 1` o `null`.
- Monotono per `(deviceId)` all'interno di un prodotto/identità.
- Può avere lacune; non può essere riutilizzato.
- Dopo un reset locale, il client MUST generare un nuovo `deviceId` (oppure un `deviceEpoch` equivalente) e ripartire da 1.
- Non è un timestamp e non è un ordine globale.
- Per Autoscuole è obbligatorio quando `deviceId` è presente; per Individual è opzionale.
- In Individual `deviceId` è un identificativo opaco generato localmente in `gdl.device.v1`; non deriva da hardware, account, email o impronta. Se lo storage non è disponibile, `deviceId` e `clientSeq` possono essere `null`.

### Ordinamento

| Contesto | Ordine |
|---|---|
| Locale/UI | `occurredAt ASC`, poi `eventId ASC` |
| Server/sync | `receivedAt ASC`, poi `eventId ASC` |
| Diagnostica per dispositivo | `clientSeq ASC` |
| Out-of-order | Accettato; la proiezione non deve assumere ordine globale |

`clientSeq` serve a rilevare buchi e duplicati per dispositivo, non a ordinare globalmente.

## B.5 Idempotenza

### Chiave

- Individual: `eventId`.
- Autoscuole: `(workspaceId, eventId)`.

### Comportamento

| Caso | Risultato |
|---|---|
| Stesso `eventId`, stesso payload | `status:'duplicate'`, `duplicate:true`; nessuna nuova scrittura |
| Stesso `eventId`, payload diverso | `CONFLICT`; il primo evento resta invariato |
| Retry dopo errore di rete | Il server deve restituire l'esito originale o `duplicate` |
| Due dispositivi con stesso `eventId` | Collisione impossibile con UUID; se accade, `CONFLICT` |

### Implementazione futura Supabase

```sql
create table learning_events (
  workspace_id uuid not null,
  event_id text not null,
  user_id uuid not null,
  device_id text,
  client_seq bigint,
  event_type text not null,
  event_version integer not null,
  envelope_version integer not null,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  payload jsonb not null,
  primary key (workspace_id, event_id)
);
```

Il vincolo è descrittivo, non una migrazione B1.

## B.6 Versionamento

| Versione | Campo | Significato |
|---|---|---|
| Envelope | `envelopeVersion` | Struttura dell'involucro; 2 in B1 |
| Tipo evento | `eventVersion` | Schema del payload; 1 in B1 |
| Applicazione | `appVersion` | Build che ha creato l'evento |
| Contenuti | `contentVersion` | Versione dati didattici |

Regole:

- `envelopeVersion > 2`: `UNSUPPORTED_VERSION`; non interpretare.
- `eventVersion > 1`: conservare l'evento, non proiettarlo, warning; non scartarlo.
- `eventVersion < 1` o non intero: `VALIDATION_ERROR`.
- `eventType` sconosciuto: conservare nell'archivio, non proiettare, warning.
- Nessuna informazione sconosciuta deve essere eliminata senza warning.

## B.7 Esempio canonico

```json
{
  "envelopeVersion": 2,
  "eventId": "attempt_7f3c2a1e-9b2d-4c3a-8f1e-2d4b6c8a0e11",
  "eventType": "question_attempt",
  "eventVersion": 1,
  "userId": null,
  "workspaceId": null,
  "deviceId": "dev_01",
  "clientSeq": 42,
  "assignmentId": null,
  "appVersion": "2.8.2",
  "contentVersion": "2026-12-20",
  "occurredAt": "2026-12-21T09:00:00.000Z",
  "receivedAt": null,
  "payload": {
    "questionId": "Q0001",
    "topicId": "precedenza",
    "sessionId": "quiz_01",
    "mode": "quiz",
    "answerGiven": true,
    "answerCorrect": true,
    "responseMs": 1200,
    "confidence": null
  }
}
```

---

# SPECIFICA C — STORAGE NAMESPACE

## C.1 Modello

Il namespace distingue:

- **prodotto** (`individual` / `autoscuole`);
- **workspace** (solo scuola);
- **utente** (solo scuola);
- **dispositivo** (attributo eventi, non partizione dello stato);
- **tipo di dato** (stato, eventi, banca).

### C.1.1 Codifica

```text
encodeSegment(value):
  1. String(value).normalize('NFC').trim()
  2. reject empty, control chars, length > 128
  3. encodeURIComponent
  4. replace '.' with '%2E'
```

`decodeSegment` fa l'inverso. Questo impedisce collisioni con il separatore `.`.

Esempi:

| Input | Encoded |
|---|---|
| `w1` | `w1` |
| `a.b` | `a%2Eb` |
| `a b` | `a%20b` |
| `a/b` | `a%2Fb` |
| `città` | `citt%C3%A0` |

## C.2 Chiavi

### Individual

| Dato | Chiave | Note |
|---|---|---|
| Stato | `gdl.state.v1` | Legacy invariato |
| Event DB | `gdl-events` | Legacy invariato |
| Event store | `events` | keyPath `id` per compatibilità |
| Import journal | `import_journal` | Stesso DB `gdl-events`, DB version 2 |
| Banca | `gdl-db` | Legacy invariato |
| Device | `gdl.device.v1` | Opzionale |

### Autoscuole

| Dato | Chiave | Note |
|---|---|---|
| Prefisso | `gdl.schools.v1` | Nuovo |
| Stato | `gdl.schools.v1.<workspace>.<user>.state` | Per utente |
| Event DB | `gdl-schools-events-v1-<workspace>` | Fisico per workspace |
| Event store | `events` | keyPath `eventId` |
| Import journal | `import_journal` | Stesso DB eventi del workspace, DB version 2 |
| Banca | `gdl-schools-db-v1-<workspace>` | Contenuti, non personali |
| Device | `gdl.schools.v1.<workspace>.<user>.device` | Opzionale |
| Meta | `gdl.schools.v1.<workspace>.<user>.meta` | Opzionale |

`<workspace>` e `<user>` sono `encodeSegment(...)`.

## C.3 Isolamento

### C.3.1 Database fisico condiviso

Due utenti dello stesso workspace:

- condividono `gdl-schools-events-v1-<workspace>` e `gdl-schools-db-v1-<workspace>`;
- hanno `stateKey` diversi;
- hanno record eventi con `workspaceId` e `userId` obbligatori;
- non devono poter leggere record di altri utenti senza autorizzazione.

### C.3.2 Funzioni

| Funzione | Garanzia |
|---|---|
| `assertProductIsolation(a,b)` | Prodotti diversi e chiavi di stato/DB diverse |
| `assertWorkspaceIsolation(a,b)` | Workspace diversi ⇒ event DB e bank DB diversi |
| `assertUserIsolation(a,b)` | Stesso workspace, utenti diversi ⇒ `stateKey` diversa; event DB può essere uguale |

`assertNamespaceIsolation` generica non deve essere usata per due utenti dello stesso workspace: la vecchia semantica “tutte le chiavi diverse” è errata per questo caso.

## C.4 Migrazione legacy

- Individual: `gdl.state.v1`, `gdl-events`, `gdl-db` restano; `gdl-events` passa da DB version 1 a 2 per aggiungere `import_journal`, senza cambiare keyPath o dati esistenti.
- School: nessun dato legacy; il DB eventi nasce già con `events` e `import_journal`.
- La migrazione del DB eventi MUST essere additiva e non cancellare eventi.
- Una futura migrazione Individual a chiavi canonical deve essere opt-in, con backup e test; non è B1.
- La migrazione MUST NOT cancellare i dati finché il nuovo percorso non è verificato.

## C.5 Test obbligatori

- due ID con `.` producono chiavi diverse;
- due utenti stesso workspace hanno `stateKey` diverse ma stesso `eventsDb`;
- due workspace hanno `eventsDb` diversi;
- Individual e school non condividono `stateKey`, `eventsDb` o `bankDb`;
- encode/decode roundtrip per UUID, email, spazi, Unicode, slash.

---

# SPECIFICA D — BACKUP E RESTORE

## D.1 Formato canonico unico

Un solo formato per backup progressi e archivio eventi, differenziato da `kind`.

```json
{
  "backupFormat": "gilda-drive-license-backup",
  "backupVersion": 2,
  "kind": "progress",
  "product": "individual",
  "stateVersion": 1,
  "eventEnvelopeVersion": null,
  "eventSchemaVersion": null,
  "appVersion": "2.8.2",
  "contentVersion": "2026-12-20",
  "exportedAt": "2026-12-21T09:00:00.000Z",
  "eventsIncluded": false,
  "eventCount": 0,
  "state": {},
  "events": [],
  "meta": {},
  "integrity": {
    "algorithm": "sha256",
    "scope": "state+events",
    "value": "..."
  }
}
```

### Campi

| Campo | Tipo | Obbligatorio | Regola |
|---|---|---|---|
| `backupFormat` | string | Sì | `gilda-drive-license-backup` |
| `backupVersion` | integer | Sì | 2 corrente; 1 legacy |
| `kind` | `progress`\|`full`\|`events` | Sì | Tipo di contenuto |
| `product` | `individual`\|`autoscuole` | Sì (v2) | Deve corrispondere all'identità |
| `stateVersion` | integer\|null | Sì | 1 per progress; null per events |
| `eventEnvelopeVersion` | integer\|null | Sì | 2; null se nessun evento |
| `eventSchemaVersion` | integer\|null | Sì | Massimo `eventVersion` incluso |
| `appVersion` | string | Sì | Build export |
| `contentVersion` | string | Sì | Contenuti |
| `exportedAt` | ISO string | Sì | Timestamp export |
| `eventsIncluded` | boolean | Sì | Coerente con `events` |
| `eventCount` | integer | Sì | Deve uguagliare `events.length` |
| `state` | object\|null | Condizionale | Obbligatorio per `progress`/`full`; null per `events` |
| `events` | array | Sì | Envelope canonici; vuoto per `progress`; obbligatorio per `full`/`events` |
| `meta` | object | Sì | Metadati non personali |
| `integrity` | object\|null | No | Se presente, verificato |
| `version` | integer | No | Alias legacy di `stateVersion`; accettato in import |

`kind` è univoco:

| `kind` | `state` | `events` | `eventsIncluded` | Uso |
|---|---|---|---|---|
| `progress` | oggetto | `[]` | `false` | Backup predefinito, piccolo |
| `full` | oggetto | envelope | `true` | Backup completo in un solo file |
| `events` | `null` | envelope | `true` | Archivio eventi/diagnostica |

`kind:'full'` non dipende da due file: è il backup completo canonico. `kind:'events'` è un archivio separato, non un backup completo. `eventStore.exportAll()` non deve più produrre un formato diverso: deve delegare a questo formato o essere rimosso dal percorso pubblico.

### D.1.1 Checksum

Il checksum è **opzionale ma raccomandato** per i backup v2. È obbligatorio solo quando il chiamante usa `checksum:'required'`.

- `integrity.algorithm`: `sha256`.
- `integrity.scope`: `state+events` (per `progress` il campo `events` è vuoto; per `events` `state` è null).
- `integrity.value`: SHA-256 esadecimale minuscolo, 64 caratteri.
- Canonicalizzazione: JSON UTF-8 con chiavi oggetto ordinate ricorsivamente; array nell'ordine originale.
- Se presente: verifica prima di qualunque scrittura.
- Se assente: warning per `kind:'full'`; nessun warning per legacy v1.
- Se non valido: `INTEGRITY_ERROR`, nessuna scrittura.
- Se l'algoritmo è sconosciuto: `UNSUPPORTED_VERSION`, nessuna scrittura.
- Se Web Crypto non è disponibile: export senza checksum + warning; import con checksum presente e `verifyIntegrity:'auto'` fallisce con `INTEGRITY_ERROR`; `ignore` è un override esplicito con warning.

### D.1.2 Asincronia

- `exportData`, `validateBackup`, `importData` sono asincroni perché possono calcolare/verificare SHA-256.
- `exportText` resta sincrono e produce solo `kind:'progress'` senza checksum.
- `update` e `replace` restano sincroni.
- Il package può esporre `createBackup` sincrono senza checksum e `createBackupAsync` con checksum; il repository usa la variante asincrona.
- Nessuna API esistente viene resa asincrona senza necessità: `exportText` resta sincrono per compatibilità 2.8.2.

## D.2 Validazione

Controlli obbligatori:

1. JSON valido e oggetto.
2. `backupFormat` riconosciuto.
3. `backupVersion` 1 o 2; >2 `UNSUPPORTED_VERSION`.
4. `kind` valido.
5. `product` valido e coerente con l'identità dell'import.
6. `stateVersion` 1 per `progress`/`full`; null per `events`.
7. `eventEnvelopeVersion` 2 per `full`/`events`; null per `progress`.
8. `state` oggetto per `progress`/`full`; `null` per `events`.
9. `events` array; `eventCount` uguale alla lunghezza.
10. `eventsIncluded` coerente con `kind`.
11. Ogni evento è un envelope valido o un legacy convertibile.
12. `payload` oggetto; chiavi riservate assenti.
13. `occurredAt` valido; `receivedAt` null o ISO valido.
14. `integrity` verificato se presente; se assente in `full`, warning.
15. Dimensioni entro i limiti: default 25 MB, 50.000 eventi.

Un backup Autoscuole **MUST** essere rifiutato dall'import Individual con `PERMISSION_ERROR`.
Un prodotto sconosciuto **MUST** essere rifiutato con `UNSUPPORTED_VERSION` o `IMPORT_ERROR`.

## D.3 Versioni

| Versione | Comportamento |
|---|---|
| `backupVersion: 1` | Legacy; `kind` assunto `progress`; product assunto Individual; eventi assenti |
| `backupVersion: 2` | Supportata; formato corrente; `kind` `progress`/`full`/`events` |
| `backupVersion: 3+` | `UNSUPPORTED_VERSION`; nessuna scrittura |
| `backupVersion` mancante | Legacy v1 se `app` legacy e `state` presente; altrimenti `IMPORT_ERROR` |
| `backupVersion` malformata | `IMPORT_ERROR` |
| `stateVersion: 1` | Supportata per `progress`/`full`; null per `events` |
| `stateVersion: 2+` | `UNSUPPORTED_VERSION`; nessuna normalizzazione distruttiva |
| `eventEnvelopeVersion: 2` | Supportata per `full`/`events`; null per `progress` |
| `eventEnvelopeVersion: 3+` | `UNSUPPORTED_VERSION` |
| `eventVersion: 1` | Supportata |
| `eventVersion: 2+` | Evento conservato, non proiettato, warning |
| `eventType` sconosciuto | Conservato, non proiettato, warning |

Non accettare automaticamente versioni future. Non degradare silenziosamente un backup con dati non interpretabili.

## D.4 Campi sconosciuti

| Posizione | Strategia |
|---|---|
| Top-level backup | Warning + `unknownKeys`; preservare in `backup.raw`; non applicare |
| `meta` | Preservare; nessun warning se oggetto |
| `state` | Rifiuto di default; con `preserveUnknownStateFields:true`, warning e conservazione in `state.extensions` |
| `payload` evento | Preservare |
| Envelope top-level | Rifiuto con `UNSUPPORTED_VERSION` |
| Evento con `eventVersion` futura | Preservare raw, non proiettare, warning |
| Evento con `eventType` sconosciuto | Preservare raw, non proiettare, warning |

## D.5 Importazione atomica

### Algoritmo

1. **Limite dimensioni**: rifiuta file troppo grandi.
2. **Parse**: JSON valido.
3. **Validazione strutturale**: prodotto, versione, tipo (`progress`/`full`/`events`), campi.
4. **Preparazione stato**: normalizza in memoria; non scrivere; rileva campi sconosciuti prima di `normalizeState`.
5. **Preparazione eventi**: converti in envelope; deduplica per `eventId`; conflitti => errore.
6. **Integrità**: verifica checksum se presente; verifica `eventCount`; verifica `eventsIncluded`.
7. **Snapshot**: leggi stato corrente e ID eventi esistenti; crea un backup di recovery in memoria.
8. **Journal**: scrivi in IndexedDB `import_journal` con fase `prepared`, stato precedente, ID eventi nuovi e digest del backup.
9. **Scrittura eventi**: `appendMany` nella stessa transazione del journal; fase `events_written`; se fallisce, nessuno stato scritto.
10. **Scrittura stato**: `replace` in localStorage; fase `state_written`.
11. **Completamento**: marca il journal `completed` e rimuovilo.
12. **Compensazione**: se lo stato fallisce, cancella gli eventi nuovi e il journal; se anche questo fallisce, restituisci `INTEGRITY_ERROR` con `rollback.attempted=true, succeeded=false`.
13. **Recovery all'avvio**: applica la macchina a stati del journal descritta in §A.6.2.
14. **Report**: `ImportResult` con conteggi, warning, unknown keys, rollback, `journalId`.

### Perché eventi prima dello stato

Se lo stato viene scritto per primo e gli eventi falliscono, l'utente vede progressi nuovi ma perde la storia. Scrivendo prima gli eventi:

- se gli eventi falliscono, lo stato resta vecchio;
- se lo stato fallisce, gli eventi nuovi possono essere rimossi;
- in caso di compensazione fallita, il report è esplicito.

### Non fare

- Non cancellare lo stato esistente prima della validazione.
- Non importare eventi in un workspace diverso.
- Non fare replay degli eventi per ricostruire lo stato in B1.
- Non ignorare `eventCount`, `eventsIncluded` o checksum.
- Non dichiarare `ok:true` se il journal è in stato `events_written` o `state_written` e non è stato completato.

## D.6 Compatibilità legacy

### Backup v1

Formato effettivo ricostruito da `assets/js/core/storage.js:320-329`:

```json
{
  "app": "gilda-drive-license",
  "version": 1,
  "exportedAt": "2026-12-20T10:00:00.000Z",
  "state": {}
}
```

- `product` assente => Individual.
- `kind` assente => progress.
- `events` assenti => [].
- `stateVersion` = `version` (1).
- Import: solo stato; eventi non presenti.
- La 2.8.2 può importare un v2: legge `state`, ignora gli eventi. Questo è un limite documentato, non un errore.

### Archivio eventi legacy

Formato effettivo da `assets/js/events/event-store.js:136-143`:

```json
{
  "app": "gilda-drive-license-events",
  "version": 1,
  "exportedAt": "2026-12-20T10:00:00.000Z",
  "events": []
}
```

- Convertire gli eventi flat in envelope.
- `kind` diventa `events`.
- Non è un backup progressi.

### Casi non ricostruibili

- Non esistono fixture storiche di backup precedenti alla 2.8.2 nel repository.
- Non esiste un formato legacy con eventi dentro il backup progressi.
- Non inventare formati: se un file non corrisponde ai due formati sopra, rifiutarlo.

## D.7 Esempio import

```js
const result = await repository.importData(json, { recovery: true });
// {
//   ok: true,
//   stateCommitted: true,
//   eventsCommitted: true,
//   importedEvents: 120,
//   duplicateEvents: 2,
//   warnings: [],
//   unknownKeys: [],
//   rollback: { attempted: false, succeeded: true }
// }
```

---

# SPECIFICA E — RAPPORTO TRA STATO ED EVENT LEDGER

## E.1 Decisione

**Lo stato corrente è la fonte canonica dei progressi.** Il ledger eventi è una storia verificabile, usata per audit, backup opzionale e futura dashboard; non è la fonte primaria della UI in B1.

Non si adotta event sourcing completo.

## E.2 Risposte esplicite

1. **Fonte canonica:** stato corrente (`LearningState`). Il ledger non ricostruisce automaticamente lo stato in B1.
2. **Ledger necessario per ricostruire lo stato:** no, non integralmente. Alcuni dati esistono solo nello stato.
3. **Dati solo nello stato:** profilo, impostazioni, preferiti, flag, `createdAt`, `meta`, scroll/activeMs delle lezioni, flag `flagged`, contatori SRS/confidence aggregati, riepilogo sessioni.
4. **Dati solo negli eventi:** identità dell'evento, tipo/versione, device/workspace/utente, `occurredAt`/`receivedAt`, storia dettagliata di tentativi e valutazioni, eventi di lezione started/reopened/completed, eventuali `sign_attempt` futuri.
5. **Stato e ledger incoerenti:** lo stato vince per la UI; il ledger resta invariato; il report segnala la differenza. Non si cancella né si ricostruisce automaticamente.
6. **Backup obbligatorio:** `state` per `kind:'progress'` e `kind:'full'`; `events` per `kind:'full'` e `kind:'events'`. Per `kind:'events'`, `state:null`.
7. **Dati rigenerabili:** metriche UI derivate dallo stato; non gli eventi storici. Le statistiche possono essere ricalcolate dallo stato, ma non è necessario in B1.
8. **`sessionStorage`:** sessione attiva e snapshot dettagliato sono effimeri; il riepilogo completato è in `state.sessions` e nel backup. Il dettaglio delle risposte non è nel backup Individual in B1; è una cache della schermata esito e viene invalidato all'import. La ricostruzione futura dal ledger è possibile ma non garantita in B1.
9. **Evitare statistiche duplicate:** l'import sostituisce lo stato, non fa merge; gli eventi vengono deduplicati per `eventId`; non si fa replay in B1. Se in futuro si farà replay, deve essere idempotente e usare gli stessi ID.
10. **Garanzie prima della sync multi-device:** `eventId` stabile, `envelopeVersion`, `eventVersion`, `deviceId`, `clientSeq`, `receivedAt` server, idempotenza server, outbox/ack, policy di conflitto, RLS/membership, test cross-device. Non sono B1.

## E.3 Import e stato

- Import `progress`: sostituisce lo stato; non importa eventi.
- Import `full`: sostituisce lo stato e importa gli eventi.
- Import `events`: non modifica lo stato; aggiunge eventi.
- Import con stato mancante in `progress`: `IMPORT_ERROR`; non ricostruire.
- Import con eventi mancanti: consentito; backup state-only.
- Import con eventi duplicati: dedupe; `duplicateEvents` nel report.
- Import con eventi in conflitto: `CONFLICT`; nessuna scrittura.

---

# SPECIFICA F — CONFINE INDIVIDUAL / AUTOSCUOLE

## F.1 Core condiviso

Appartiene al core:

- contratto repository;
- envelope eventi;
- formato backup;
- namespace (funzioni pure);
- regole didattiche pure (`assets/js/core/` senza DOM/storage).

Il core **MUST NOT** conoscere:

- Supabase;
- auth;
- workspace attivo;
- UI;
- `localStorage`/`indexedDB`;
- `store.js`;
- service worker.

## F.2 Individual

Appartiene a Individual:

- `LocalRepository`;
- `gdl.state.v1`, `gdl-events`, `gdl-db`;
- identità `individual`;
- PWA, manifest, service worker Individual;
- nessun login, nessun workspace, nessun backend.

Campi:

| Campo | Individual |
|---|---|
| `product` | `individual` |
| `userId` | `null` |
| `workspaceId` | `null` |
| `deviceId` | opzionale, opaco, generato localmente; `null` se non disponibile |
| `clientSeq` | opzionale; presente solo se `deviceId` è presente |
| `assignmentId` | `null` |
| `receivedAt` | `null` |

## F.3 Autoscuole

Appartiene a Autoscuole:

- shell separata;
- `CloudRepository`;
- auth;
- workspace/membership/ruoli;
- RLS;
- manifest/service worker separati;
- deploy Vercel.

Campi:

| Campo | Autoscuole |
|---|---|
| `product` | `autoscuole` |
| `userId` | obbligatorio |
| `workspaceId` | obbligatorio |
| `deviceId` | obbligatorio per sync |
| `clientSeq` | obbligatorio per sync |
| `assignmentId` | opzionale |
| `receivedAt` | server |

## F.4 Regola di non contaminazione

- Individual MUST funzionare senza login, workspace o rete.
- Autoscuole MUST NOT essere necessario per il funzionamento Individual.
- Un backup Individual MUST NOT essere importato in Autoscuole senza una conversione esplicita e auditata.
- Un backup Autoscuole MUST NOT essere importato in Individual.
- I service worker MUST essere separati.

---

# 10. DECISIONI ARCHITETTURALI

## D-B1-01 — Stato canonico, ledger ausiliario

- **Decisione:** lo stato è la fonte dei progressi; il ledger è storia opzionale.
- **Alternative:** event sourcing completo; stato + ledger obbligatorio.
- **Motivazione:** semplicità, compatibilità 2.8.2, nessuna necessità di replay in B1.
- **Vantaggi:** basso rischio, UI invariata, backup piccolo.
- **Svantaggi:** la dashboard storica non è ricostruibile senza eventi; il ledger può divergere.
- **Individual:** nessun impatto.
- **Autoscuole:** il ledger sarà necessario per la dashboard; la sync lo costruirà.
- **Compatibilità:** alta.
- **Rischio:** medio; mitigato da backup eventi opzionale e report di incoerenza.
- **Chiuso in B1-01a:** riepilogo esame persistente in `state.sessions`; dettaglio risposte in `sessionStorage` come cache, non nel backup B1.

## D-B1-02 — Mutazioni stato sincrone, persistenza best-effort

- **Decisione:** `update`/`replace` sincroni; persistenza best-effort; `lastError` esposto.
- **Alternative:** rendere tutto async; transazioni con adapter.
- **Motivazione:** non riscrivere `LearningService` e la UI; compatibilità 2.8.2.
- **Vantaggi:** adozione incrementale.
- **Svantaggi:** un errore di quota non annulla la mutazione in memoria.
- **Individual:** comportamento attuale preservato.
- **Autoscuole:** il CloudRepository aggiorna cache e outbox.
- **Compatibilità:** alta.
- **Rischio:** medio; mitigato da `flush` e warning.

## D-B1-03 — Error model stabile

- **Decisione:** errori con `code`, `recoverable`, `details`, `cause`.
- **Alternative:** stringhe libere; eccezioni native.
- **Motivazione:** distinguere recuperabile/non recuperabile.
- **Vantaggi:** test e UX coerenti.
- **Svantaggi:** più codice.
- **Individual:** messaggi invariati, semantica più chiara.
- **Autoscuole:** errori RLS/rete mappabili.
- **Compatibilità:** alta.
- **Rischio:** basso.

## D-B1-04 — Envelope con `envelopeVersion`

- **Decisione:** aggiungere `envelopeVersion` separato da `eventVersion`.
- **Alternative:** usare solo `eventVersion`; usare `schemaVersion`.
- **Motivazione:** distinguere struttura e tipo evento; evitare ambiguità ADR 0004.
- **Vantaggi:** evoluzione sicura.
- **Svantaggi:** un campo in più.
- **Individual:** eventi legacy convertiti.
- **Autoscuole:** sync versionata.
- **Compatibilità:** media; legacy accettato.
- **Rischio:** medio; test di migrazione.

## D-B1-05 — `receivedAt` server-only

- **Decisione:** `toEventEnvelope` non accetta `receivedAt`; funzione server separata.
- **Alternative:** contesto client/server unico.
- **Motivazione:** impedire manipolazione.
- **Vantaggi:** integrità.
- **Svantaggi:** due funzioni.
- **Individual:** `receivedAt:null`.
- **Autoscuole:** server stamp.
- **Compatibilità:** alta.
- **Rischio:** basso.

## D-B1-06 — Idempotenza per `eventId`

- **Decisione:** chiave Individual `eventId`; scuola `(workspaceId,eventId)`.
- **Alternative:** hash payload; timestamp.
- **Motivazione:** stabile, semplice, compatibile PostgreSQL.
- **Vantaggi:** retry sicuro.
- **Svantaggi:** conflitto richiede payload hash.
- **Individual:** event store deve usare `add`/check.
- **Autoscuole:** unique constraint.
- **Compatibilità:** alta.
- **Rischio:** medio.

## D-B1-07 — Namespace con segmenti codificati

- **Decisione:** `encodeSegment` e chiavi strutturate; DB fisico condiviso per workspace.
- **Alternative:** concatenazione con `.` non codificata; base64.
- **Motivazione:** no collisioni.
- **Vantaggi:** leggibile e sicuro.
- **Svantaggi:** chiavi più lunghe.
- **Individual:** chiavi legacy invariate.
- **Autoscuole:** chiavi nuove.
- **Compatibilità:** alta.
- **Rischio:** basso.

## D-B1-08 — Formato backup unico

- **Decisione:** un formato `kind:'progress'|'full'|'events'`; legacy solo input; `full` è il backup completo in un file.
- **Alternative:** due formati; backup separato obbligatorio.
- **Motivazione:** ADR 0005; evitare divergenze.
- **Vantaggi:** un parser, un test.
- **Svantaggi:** file eventi più grande.
- **Individual:** backup v1 resta importabile.
- **Autoscuole:** export scuola separato.
- **Compatibilità:** alta.
- **Rischio:** medio.

## D-B1-09 — Import con compensazione

- **Decisione:** journal IndexedDB; eventi prima, stato dopo; rollback eventi nuovi se lo stato fallisce; recovery all’avvio.
- **Alternative:** stato prima; transazione finta.
- **Motivazione:** non perdere la storia; non fingere atomicità.
- **Vantaggi:** recupero esplicito.
- **Svantaggi:** compensazione può fallire.
- **Individual:** rischio data loss ridotto.
- **Autoscuole:** stesso algoritmo.
- **Compatibilità:** alta.
- **Rischio:** alto; test obbligatori.

## D-B1-10 — Nessun cambio a `gdl.state.v1`

- **Decisione:** stato v1 invariato; solo campi opzionali futuri.
- **Alternative:** migrazione subito.
- **Motivazione:** non rompere 2.8.2.
- **Vantaggi:** rollback semplice.
- **Svantaggi:** debito tecnico.
- **Individual:** nessun impatto.
- **Autoscuole:** stato nuovo per scuola.
- **Compatibilità:** alta.
- **Rischio:** basso.

## D-B1-11 — `tenantId` deprecato

- **Decisione:** `workspaceId` canonico; `tenantId` alias.
- **Alternative:** mantenere entrambi.
- **Motivazione:** ADR 0002.
- **Vantaggi:** coerenza.
- **Svantaggi:** migrazione naming.
- **Individual:** null.
- **Autoscuole:** obbligatorio.
- **Compatibilità:** media.
- **Rischio:** basso.

## D-B1-12 — Core senza prodotto

- **Decisione:** core puro, adapter di prodotto.
- **Alternative:** `isSchoolMode` nel core.
- **Motivazione:** separazione architetturale.
- **Vantaggi:** test e deploy indipendenti.
- **Svantaggi:** più adapter.
- **Individual:** nessun impatto.
- **Autoscuole:** cloud adapter.
- **Compatibilità:** alta.
- **Rischio:** basso.

---

# 11. Decisioni chiuse in B1-01a

Tutte le decisioni seguenti sono chiuse per B1-02/B1-03. Le uniche parti rinviate sono indicate esplicitamente come B3 o 3.0.

## Q-B1-01 — Dettagli delle sessioni d'esame

**Decisione:** il riepilogo completato è persistente; il dettaglio è una cache effimera.

| Dato | Dove vive | Backup Individual |
|---|---|---|
| Sessione in corso | `sessionStorage gdl.exam.active` | No |
| Navigazione/ripresa | `sessionStorage` (`index`, `answers`, `questionIds`, timer) | No |
| Riepilogo completato | `state.sessions` (`id`, tipo, data, totali, errori, tempo, esito, argomenti) | Sì |
| Risposte date e errori dettagliati | `sessionStorage gdl.exam.result.<id>` | No in B1 |
| Statistiche/tempi aggregati | `state.questionStats`, `state.activity`, `state.sessions` | Sì |
| Dati temporanei di ripresa | `sessionStorage` | No |

Regole:

- La sessione attiva è effimera; non deve essere trasferita né importata.
- Il riepilogo completato è la fonte persistente e deve essere nel backup.
- Il dettaglio delle risposte resta una cache della schermata esito; se il browser viene chiuso, il riepilogo resta e il dettaglio può essere ricostruito dal ledger in futuro, ma non è garantito in B1.
- Non si aggiunge un nuovo store o campo di stato in B1.
- All'import, il dettaglio precedente viene invalidato (Q-B1-09).

**Alternative scartate:** salvare il dettaglio completo nello stato (aumenta il backup e mescola storico e progresso); salvare solo il dettaglio in `sessionStorage` senza riepilogo persistente (perdita inaccettabile del risultato).

**Implementazione:** B1-06/B1-07 per l'invalidazione; nessun cambio di schema in B1-02/B1-03.

## Q-B1-02 — Backup degli eventi

**Decisione:** il backup predefinito è **solo progressi**. Il backup completo è una scelta esplicita e usa un unico file `kind:'full'`.

| Modalità | `kind` | Contenuto | Default UI |
|---|---|---|---|
| Solo progressi | `progress` | stato, `events:[]` | **Sì** |
| Completo | `full` | stato + eventi | Scelta esplicita |
| Archivio eventi | `events` | solo eventi, `state:null` | Diagnostica/avanzata |
| Legacy v1 | `progress` | solo stato | Import compatibile |

Regole:

- Nessun backup completo dipende da due file: `kind:'full'` è un file unico.
- L'archivio eventi separato è per diagnostica o trasferimento del ledger, non è il backup completo.
- Il default protegge spazio, tempo e compatibilità 2.8.2.
- Un backup `full` senza eventi è invalido; un backup `progress` con eventi è invalido.
- La UI deve spiegare la differenza e mostrare la dimensione stimata.

**Alternative scartate:** default full (troppo pesante); due file obbligatori (rischio di perdere uno dei due); solo eventi (non ripristina i progressi).

**Implementazione:** B1-05/B1-06/B1-07.

## Q-B1-03 — Checksum

**Decisione:** SHA-256 **opzionale ma raccomandato**; obbligatorio solo su richiesta esplicita (`checksum:'required'`).

Comportamento:

| Caso | Comportamento |
|---|---|
| Assente in v2 | Warning; import consentito; per `kind:'full'` warning più visibile |
| Assente in legacy v1 | Nessun warning; compatibilità |
| Valido | Import consentito |
| Non valido | `INTEGRITY_ERROR`; nessuna scrittura |
| Algoritmo sconosciuto | `UNSUPPORTED_VERSION`; nessuna scrittura |
| Web Crypto non disponibile in export | Export senza checksum + warning |
| Web Crypto non disponibile in import con checksum | `INTEGRITY_ERROR` di default; override esplicito `verifyIntegrity:'ignore'` con warning |

**Motivazione:** compatibilità legacy, costo contenuto, API asincrona, browser diversi. Non si blocca un backup legittimo solo perché il browser non espone Web Crypto, ma non si accetta silenziosamente un checksum non verificabile.

**Implementazione:** B1-05 (parser/checksum), B1-06 (import), B1-07 (UI).

## Q-B1-04 — Versionamento envelope/eventi e ADR 0004

**Decisione:**

| Versione | Campo | Responsabilità | Cambia quando |
|---|---|---|---|
| Envelope | `envelopeVersion` | Struttura dell'involucro | Cambiano campi obbligatori/struttura |
| Tipo evento | `eventVersion` | Schema del payload per tipo | Cambia il payload di quel tipo |
| Applicazione | `appVersion` | Build | Ogni release |
| Contenuti | `contentVersion` | Dati didattici | Ogni aggiornamento contenuti |

Regole:

- `envelopeVersion` corrente: 2.
- `eventVersion` corrente: 1.
- `schemaVersion` resta solo alias legacy di `eventVersion` negli eventi flat; non è un campo canonico dell'envelope.
- `envelopeVersion` futura: rifiuto.
- `eventVersion` futura: conservazione, non proiezione, warning.
- ADR 0004 va aggiornato nella formulazione, ma resta **PROPOSED — REVIEWED**; la modifica non è un'approvazione.

**Implementazione:** B1-04; aggiornamento ADR documentale in B1-01a.

## Q-B1-05 — Device ID in Individual

**Decisione:** `deviceId` è **opzionale** in Individual.

Regole:

- È un ID opaco casuale, salvato in `gdl.device.v1`; non deriva da hardware, account, email o fingerprint.
- Se disponibile, `clientSeq` è monotono per dispositivo; se non disponibile, entrambi possono essere `null`.
- Reinstallazione o cancellazione dati produce un nuovo ID; gli eventi vecchi mantengono il vecchio ID.
- Browser diversi hanno ID diversi; nessun tentativo di correlazione.
- Dispositivi condivisi: l'ID identifica l'installazione, non la persona.
- Per la futura sync Individual è richiesto; per Autoscuole è obbligatorio.
- Nessun account, login, tracking o identificazione personale.

**Implementazione:** B1-04/B1-08; la sync è 3.0.

## Q-B1-06 — Semantica del reset

**Decisione:** tre scope espliciti, tutti con conferma.

| Dato | `learning` | `events` | `all` |
|---|---|---|---|
| Progresso didattico | azzerato | invariato | azzerato |
| Storico esami in `state.sessions` | azzerato | invariato | azzerato |
| Event ledger | invariato | cancellato | cancellato |
| Profilo/impostazioni/flags | preservati | preservati | azzerati |
| Preferiti | azzerati | invariati | azzerati |
| `createdAt`/`meta` | preservati | preservati | azzerati |
| `gdl.device.v1` | preservato | preservato | rimosso |
| `gdl-db` (contenuti) | preservato | preservato | preservato |
| `sessionStorage` | svuotato dalla UI | svuotato dalla UI | svuotato dalla UI |

- `confirm:true` obbligatorio per tutti e tre.
- `learning` non cancella il ledger: la divergenza stato/ledger è nota e voluta.
- `all` non cancella la banca contenuti `gdl-db`.
- La UI deve elencare i dati eliminati prima della conferma.

**Implementazione:** B1-02 (contratto), B1-03 (test), B1-07 (UI).

## Q-B1-07 — Backup amministrativo Autoscuole

**Decisione:** principio architetturale, nessuna implementazione B1.

- L'export amministrativo è separato dal backup Individual.
- È consentito solo a owner/admin autorizzati, per il proprio workspace.
- È auditato: chi, quando, scope, filtro, esito.
- Non include dati di altri workspace, token, segreti o credenziali.
- I dati degli allievi sono minimizzati e soggetti a retention/privacy.
- Il backup Individual resta personale; un allievo non vede dati di altri.
- Formato e autorizzazioni dettagliate, RLS, API, Edge Function e migrazioni sono **B3**.
- Un export amministrativo non è importabile come backup Individual.

**Implementazione:** solo documentazione in B1-01a; B3 per schema/API/RLS.

## Q-B1-08 — Namespace Autoscuole

**Decisione:** confermato il modello di Specifica C.

- DB eventi fisico per workspace: `gdl-schools-events-v1-<workspace>`.
- Stato didattico per utente: `gdl.schools.v1.<workspace>.<user>.state`.
- Banca contenuti per workspace: `gdl-schools-db-v1-<workspace>`.
- Più utenti nello stesso workspace condividono il DB fisico, ma hanno `stateKey` e record con `userId` distinti.
- `workspaceId`, `userId`, `deviceId` sono codificati/validati; `deviceId` è attributo eventi, non partizione dello stato.
- `assertProductIsolation`, `assertWorkspaceIsolation`, `assertUserIsolation` sostituiscono la funzione ambigua.
- Individual resta completamente separato: `gdl.state.v1`, `gdl-events`, `gdl-db`.
- IndexedDB locale non è un confine di sicurezza tra utenti sullo stesso browser; il logout della shell scuola deve pulire cache/outbox e il server applica RLS in B3.

**Implementazione:** B1-08 per le funzioni pure; B3 per RLS/cloud.

## Q-B1-09 — Import e sessionStorage

**Decisione:** l'import invalida i dati effimeri della sessione.

Regole:

- Se esiste `gdl.exam.active`, la UI avvisa che l'import la annullerà; senza conferma, l'import non parte.
- Dopo la conferma, la UI rimuove `gdl.exam.active`, `gdl.retry.ids`, `gdl.retry.scenarios` e tutte le chiavi `gdl.exam.result.*` **prima** della scrittura.
- Se l'import fallisce, la sessione attiva è già stata abbandonata per scelta esplicita; lo stato precedente resta invariato.
- I riepiloghi importati vivono solo in `state.sessions`; nessuna sessione precedente viene associata ai nuovi progressi.
- Il repository non conosce `sessionStorage`; l'invalidazione è responsabilità della shell/UI (B1-07).
- Se l'import è `kind:'events'` e non cambia lo stato, la UI può conservare la sessione attiva? **No:** per semplicità e coerenza, la invalida comunque.

**Implementazione:** B1-07.

## Q-B1-10 — Checksum asincrono e Web Crypto

**Decisione:** asincronia confinata a backup/import/eventi; stato sincrono.

| Operazione | Sync/Async | Motivo |
|---|---|---|
| `state` getter | Sync | rendering |
| `update` | Sync | compatibilità `LearningService`/UI |
| `replace` | Sync | hydration/import |
| `subscribe` | Sync | UI |
| `load` | Async | storage |
| `save*` | Async | IndexedDB/cloud |
| `listEvents`/`countEvents` | Async | IndexedDB/cloud |
| `exportText` | Sync | compatibilità 2.8.2, solo progress |
| `exportData` | Async | eventi + checksum |
| `validateBackup` | Async | checksum |
| `importData` | Async | journal/eventi/stato |
| `flush` | Async | outbox |
| `reset` | Async | stato + eventi |

Regole:

- `update`/`replace` non vengono convertiti in async.
- `exportText` resta sync e non include checksum.
- Il checksum usa `crypto.subtle.digest('SHA-256', ...)`.
- Se Web Crypto non è disponibile, export senza checksum + warning; import con checksum fallisce chiuso di default.
- Nessuna API esistente viene cambiata senza necessità; le nuove API sono additive.

**Implementazione:** B1-05/B1-06.

---

# 12. Criteri di qualità e accettazione della specifica

La specifica è accettata se:

- ogni metodo del repository ha parametri, ritorno, errori, async, consistenza e retry;
- ogni campo dell'envelope ha tipo, obbligatorietà, origine, mutabilità e regole;
- il namespace è collision-free e distingue prodotto/workspace/utente;
- il backup ha un solo formato canonico e regole esplicite per v1/v2/futuro;
- l'import ha un algoritmo con compensazione;
- il rapporto stato/ledger risponde alle 10 domande;
- il confine Individual/Autoscuole è esplicito;
- le decisioni indicano alternative, impatto e rischio;
- i problemi dell'audit sono tracciati nella matrice;
- B1-02/B1-03 possono iniziare senza nuove decisioni fondamentali.

---

# Appendice A — Riferimenti

- [`GILDA_POST_INCREMENT_A_AUDIT_2.9.0.md`](GILDA_POST_INCREMENT_A_AUDIT_2.9.0.md)
- [`GILDA_INCREMENT_B_ROADMAP_2.9.0.md`](GILDA_INCREMENT_B_ROADMAP_2.9.0.md)
- [`GILDA_2.9.0_CONTRACTS.md`](GILDA_2.9.0_CONTRACTS.md)
- [`GILDA_B1_01_TRACEABILITY_2.9.0.md`](GILDA_B1_01_TRACEABILITY_2.9.0.md)
- [`GILDA_B1_01_IMPLEMENTATION_PLAN_2.9.0.md`](GILDA_B1_01_IMPLEMENTATION_PLAN_2.9.0.md)
- [`GILDA_B1_01A_DECISION_CLOSURE_2.9.0.md`](GILDA_B1_01A_DECISION_CLOSURE_2.9.0.md)
