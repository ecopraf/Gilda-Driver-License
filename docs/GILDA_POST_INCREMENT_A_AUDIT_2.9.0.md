# Gilda Driver License — Audit indipendente post-Increment A

**Commit auditato:** `9a27246` — `feat(2.9.0): implement Increment A architecture contracts`
**Branch:** `feature/increment-a-2.9.0`
**Base remota:** `origin/main` = `40b73e2` (2.8.2)
**Data dell'audit:** 21 dicembre 2026 (data del commit; audit eseguito in locale)
**Tipo di incarico:** audit, validazione e pianificazione. Nessuna implementazione di Increment B.

---

## 1. Esito esecutivo

**Verdetto complessivo: ACCEPT WITH CHANGES.**

L'Increment A è un buon lavoro di preparazione: ha reso espliciti quattro confini architetturali, ha aggiunto test e ha reso la build Individual più selettiva. Il report dichiara correttamente che i package **non sono ancora adottati dal runtime**.

Tuttavia, il commit **non è ancora una base sufficiente per l'adozione runtime** e non lo è nemmeno per considerare chiusi i contratti di backup e sincronizzazione. Le verifiche indipendenti hanno trovato:

- un contratto repository verificato solo per presenza di metodi, non per semantica;
- un envelope che non impedisce al chiamante di valorizzare `receivedAt` e che può perdere l'identità dell'evento durante la conversione inversa;
- un namespace che non codifica gli identificativi e che può produrre collisioni con separatori `.`;
- un parser backup che accetta backup di prodotto diverso, versioni future e `events` malformati senza un errore bloccante;
- un'importazione reale dei backup che **ignora gli eventi**, perché `LocalRepository.importData()` continua a usare `store.importText()`;
- una build che è corretta oggi, ma che includerebbe automaticamente una futura directory `assets/js/schools/` perché copia ricorsivamente `assets`;
- test verdi ma con copertura insufficiente proprio sui nuovi confini.

Nessun problema trovato giustifica un rollback: il commit non è in produzione e non modifica la 2.8.2. I problemi diventano bloccanti solo quando i package vengono adottati o quando nasce la shell Autoscuole.

### 1.1 Giudizi sintetici

| Area | Giudizio | Sintesi |
|---|---|---|
| Repository contract | **ACCEPT WITH CHANGES** | Forma corretta e compatibile con `LocalRepository`, ma solo strutturale; mancano semantica, errori, async e versionamento. |
| Event envelope | **ACCEPT WITH CHANGES** | Buona copertura dei campi e mapping legacy, ma non è ancora un envelope affidabile per sync multi-device. |
| Storage namespace | **ACCEPT WITH CHANGES** | Chiavi Individual corrette; namespace Autoscuole non abbastanza robusto per identificativi reali. |
| Backup v2 / restore | **ACCEPT WITH CHANGES** | Buona struttura, ma l'import reale perde gli eventi e il parser non distingue prodotto/versione futura. |
| Build isolation | **ACCEPT WITH CHANGES** | Build reale pulita e riproducibile; resta un buco sul percorso futuro `assets/js/schools/`. |
| Test e qualità | **ACCEPT WITH CHANGES** | 216/216 e 14/14 verdi; i nuovi package non sono coperti da E2E e mancano casi negativi importanti. |
| Separazione due prodotti | **ACCEPT WITH CHANGES** | Nessun accoppiamento Autoscuole nel runtime Individual; il monorepo è ancora adatto, ma i confini non sono ancora applicati dalla build. |

### 1.2 Cosa è stato verificato e cosa non è stato modificato

Sono stati eseguiti:

- ispezione del commit e dei file;
- `npm test`;
- `npm run test:e2e`;
- `npm run build`, con controllo degli artefatti reali e hash di riproducibilità;
- fixture isolate per backup, envelope, namespace e import;
- scansione del bundle per Supabase, auth, workspace e percorsi Autoscuole.

Non sono stati modificati codice applicativo, package runtime, test, manifest, service worker, versioni o configurazioni di produzione. Non sono stati eseguiti commit, push o deploy.

---

## 2. Fase zero — stato del repository

| Verifica | Esito |
|---|---|
| Branch corrente | `feature/increment-a-2.9.0` |
| HEAD | `9a27246b2d5c57e045f9213bb4aee19c032060d4` |
| Commit `9a27246` | Esiste; tipo `commit`; autore `openhands <openhands@all-hands.dev>`; data `Mon Dec 21 08:56:04 2026 +0000` |
| Working tree iniziale | Pulito |
| Commit successivi a `9a27246` | Nessuno |
| `origin/main` | `40b73e2`; **non contiene** `9a27246` |
| `main` locale | `07270ed`, avanti di 2 commit rispetto a `origin/main` |
| Relazione branch/remoto | Il branch è avanti di 3 commit rispetto a `origin/main`: i due documentali e `9a27246` |
| Pubblicazione | `9a27246` non è su `origin`; nessun push effettuato |
| Versione app | `2.8.2` |
| Service worker | `2.8.2-ebea8064f2`, invariato |
| Produzione | 2.8.2, invariata |

**Conclusione:** lo stato è coerente con il report. Il commit è locale e non integrato. Non è stato necessario cambiare branch, fare reset o recuperare lavoro.

---

## 3. Metodo e risultati delle verifiche

### 3.1 Test unitari e statici

Comando: `npm test`

Risultato osservato:

```text
tests 216
pass 216
fail 0
cancelled 0
skipped 0
todo 0
duration_ms ~903
```

I test non sono disabilitati né bypassati. `package.json` esegue `node --test tests/*.test.js`; non ci sono script che saltano test. Il test di build esegue davvero `tools/build_site.mjs` e legge `dist/`.

### 3.2 E2E

Comando: `npm run test:e2e`

Risultato osservato: **14 controlli superati**, inclusi routing, accessibilità chiaro/scuro, segnali, tempo lezione, quiz, reset, esame, scenari, esame personalizzato, progressi, PWA offline e performance.

Valori osservati in questa esecuzione:

- cache PWA: **1.165 risorse**;
- DCL: **131 ms**;
- richieste: **88**;
- peso: **6.123 KB**.

Il valore DCL varia tra esecuzioni (il report Increment A riporta 151 ms; la baseline 2.8.2 riporta 140 ms). Non è una regressione dimostrata: è variabilità dell'ambiente. I test E2E **non esercitano i nuovi package**, perché non sono ancora importati dal runtime.

### 3.3 Build e artefatti reali

Comando: `npm run build`

Risultato:

```text
Build statica: 1171 file, 24 MB in dist/
```

Controlli:

- `dist/` contiene solo `.nojekyll`, `THIRD_PARTY_NOTICES.md`, `assets`, `data`, `icons`, `index.html`, `licenses`, `manifest.json`, `service-worker.js`;
- assenti `apps`, `packages`, `docs`, `tests`, `tools`, `package.json`, `vercel.json`, `.agent_tmp`, `.vercelignore`;
- assente `dist/assets/js/schools`;
- nessuna occorrenza di `supabase`, `createClient`, `auth.` o `workspaceId` nei JS pubblicati;
- due build consecutive hanno prodotto lo stesso hash SHA-256 dell'albero: `c73813865071a7648e388e6bdf05f53e2a108554e70ebd0e54c83f54aad882b6`;
- la build è quindi **riproducibile** con gli stessi input.

### 3.4 Fixture isolate

Sono state eseguite fixture Node temporanee, senza scrivere nel repository. I risultati rilevanti sono riportati nelle sezioni seguenti.

---

## 4. Audit 1 — Repository contract

File: `packages/repository-contract/index.js`

### 4.1 Cosa c'è

- `LearningRepository`: `state`, `update`, `saveAttempt`, `saveSession`, `saveScenarioAttempt`, `saveLessonProgress`, `saveConfidence`.
- `LearningRepositoryContract`: aggiunge `load`, `replace`, `subscribe`, `listEvents`, `countEvents`, `exportData`, `exportText`, `importData`, `reset`.
- `assertLearningRepository()` e `assertRepositoryContract()` verificano presenza di `state` e dei metodi.
- `LocalRepository` implementa effettivamente tutti i metodi richiesti.
- Il contratto non importa Supabase, auth, workspace o moduli Autoscuole.

### 4.2 Punti di forza verificati

- La forma è compatibile con `assets/js/storage/local-repository.js`.
- Il test `tests/repository-contract.test.js:29-34` passa su `LocalRepository`.
- Il fake adapter del test dimostra che un repository minimo può soddisfare la parte usata da `LearningService`.
- Il package è fuori dalla build Individual, quindi non aumenta il bundle pubblico.

### 4.3 Problemi verificati

| ID | Gravità | Problema | Evidenza |
|---|---|---|---|
| A-01 | Alta | Il contratto **non è usato dal runtime**. `LearningService` controlla solo che `repository` esista e non importa né invoca il guardrail. | `assets/js/core/learning-service.js:18-25`; nessun riferimento a `packages/repository-contract` fuori dai test |
| A-02 | Media | Il contratto è **solo strutturale**: non specifica forma degli errori, valori di ritorno, atomicità, ordinamento, idempotenza o comportamento async di `update`/`replace`. | `packages/repository-contract/index.js:9-28`, `:84-95` |
| A-03 | Media | Non esiste un metodo generico per nuovi tipi evento (`sign_attempt`, snapshot esame) né un punto di estensione versionato. | `packages/repository-contract/index.js:33-53`; `assets/js/events/model.js:3-9` |
| A-04 | Media | `exportText` è sincrono; un adapter cloud con export asincrono non può rispettare il contratto senza eccezioni. | `packages/repository-contract/index.js:24-26`; `assets/js/storage/local-repository.js:49-51` |
| A-05 | Media | Il contratto non dichiara chi possiede lo stato, né come un adapter cloud gestisce hydration, cache e outbox. | `packages/repository-contract/index.js:9-17`; ADR 0004 |

### 4.4 Verifica di compatibilità con un futuro adapter cloud

Un adapter cloud **potrebbe** implementare la forma, ma sarebbe costretto a:

- mantenere uno `state` sincrono in memoria come cache;
- usare `update` e `replace` in modo sincrono, anche se la persistenza è remota;
- restituire `exportText` sincrono, anche se i dati sono su rete;
- inventare una semantica per gli errori di `save*`, che oggi non è specificata.

Quindi il contratto è **compatibile per forma**, ma **non è ancora un contratto di persistenza completo**. Va esteso prima di dichiarare `SchoolRepository` conforme.

### 4.5 Verdetto

**ACCEPT WITH CHANGES.**

Il package è utile e non introduce dipendenze vietate. Non è però corretto definirlo "contratto eseguibile" nel senso di comportamento: è un guardrail strutturale. Prima dell'adozione runtime servono almeno A-01, A-02 e una decisione su A-03/A-04.

---

## 5. Audit 2 — Event envelope

File: `packages/learning-events/envelope.js`

### 5.1 Copertura dei campi

L'envelope contiene tutti i campi elencati nel requisito:

`eventId`, `eventType`, `eventVersion`, `userId`, `workspaceId`, `deviceId`, `clientSeq`, `assignmentId`, `appVersion`, `contentVersion`, `occurredAt`, `receivedAt`, `payload`.

Il mapping legacy usa `id`/`type`/`schemaVersion` e conserva i campi sconosciuti nel payload. Il test di reversibilità su `question_attempt` passa.

### 5.2 Problemi verificati

| ID | Gravità | Problema | Evidenza |
|---|---|---|---|
| A-06 | Alta | `receivedAt` è "server-only" solo per convenzione. La funzione accetta `context.receivedAt` da qualsiasi chiamante; il test stesso lo valorizza. Non esiste una funzione separata per il server. | `packages/learning-events/envelope.js:47-83`; `tests/event-envelope.test.js:45-52` |
| A-07 | Alta | `fromEventEnvelope()` fa lo spread del payload **dopo** `id`, `type` e `schemaVersion`: un payload con `id` può sovrascrivere l'identità dell'evento. | `packages/learning-events/envelope.js:86-97`; fixture: `payload.id = 'OVERRIDDEN'` → `legacy.id === 'OVERRIDDEN'` |
| A-08 | Media | L'envelope non ha un campo proprio di versione dell'involucro. `EVENT_ENVELOPE_SCHEMA_VERSION = 2` è una costante non persistita; non si può distinguere un envelope v1 da un v2 leggendo il dato. | `packages/learning-events/envelope.js:2`, `:61-83` |
| A-09 | Media | `EVENT_SCHEMA_VERSION` è duplicato rispetto a `assets/js/core/app-meta.js`; una modifica futura può far divergere package e runtime. | `packages/learning-events/envelope.js:1`; `assets/js/core/app-meta.js` |
| A-10 | Media | `clientSeq` è solo un intero opzionale: non c'è generazione monotona, non c'è obbligo di `deviceId`, non c'è ordinamento per dispositivo. | `packages/learning-events/envelope.js:72-76`; `assets/js/events/model.js:18-20` |
| A-11 | Media | Non c'è idempotenza/duplicate detection: `eventStore` usa `put` su `id` e sovrascrive silenziosamente; `append` in memoria può duplicare. | `assets/js/events/event-store.js:51-60`, `:63-75`, `:109-111` |
| A-12 | Media | Il fallback in memoria non è durevole e `LearningService` ignora l'esito con `safeEventSave`. Un evento può essere perso senza errore visibile all'utente. | `assets/js/core/learning-service.js:12-16`; `assets/js/events/event-store.js:63-75` |
| A-13 | Media | Non c'è gestione esplicita di eventi fuori ordine o duplicati; l'ordinamento locale usa `occurredAt` e `id`, non `clientSeq`. | `assets/js/events/event-store.js:27-29` |
| A-14 | Media | Il payload può contenere chiavi riservate (`eventId`, `eventType`, `eventVersion`, `payload`) senza validazione. | `packages/learning-events/envelope.js:100-126` |
| A-15 | Bassa | Se un evento ha sia `payload` sia campi flat, `payloadFrom()` usa solo `payload` e perde i campi flat. | `packages/learning-events/envelope.js:33-40` |

### 5.3 Verifica offline e multi-device

| Scenario | Stato attuale | Conseguenza |
|---|---|---|
| Più dispositivi per utente | `deviceId` è un campo opzionale, non validato né generato | Non è possibile attribuire o ordinare in modo affidabile gli eventi per dispositivo |
| Più utenti per workspace | `userId`/`workspaceId` sono opzionali e il client li può proporre | Il server dovrà imporre identità e membership; l'envelope da solo non lo fa |
| Eventi offline | L'evento viene creato con `occurredAt` locale | Va conservato in outbox; oggi non esiste outbox |
| Sync successiva | Nessun `receivedAt` server, nessun ack | Il server dovrà aggiungere `receivedAt` e deduplicare |
| Eventi duplicati | `eventId` è casuale, ma `put` sovrascrive | Retry dello stesso evento può essere assorbito, ma non c'è un esito esplicito |
| Eventi fuori ordine | Ordinamento solo locale per `occurredAt` | Clock skew non gestito; `clientSeq` non aiuta |
| Versioni future | `eventVersion` è un intero, ma non c'è upcast | Un evento v2 può essere letto come v1 senza migrazione |

### 5.4 Verdetto

**ACCEPT WITH CHANGES.**

Il modello è una buona base per il backup locale e per la futura sync, ma **non è ancora un envelope di sincronizzazione**. A-06 e A-07 vanno corretti prima di importare envelope da un client o di usare la conversione inversa. A-08/A-10/A-11/A-12 sono requisiti della fase sync (3.0), non dell'Increment B1, ma vanno messi nel backlog.

---

## 6. Audit 3 — Storage namespace

File: `packages/storage-namespace/index.js`

### 6.1 Cosa è corretto

- `INDIVIDUAL_NAMESPACE` coincide con le chiavi reali 2.8.2: `gdl.state.v1`, `gdl-events`, `gdl-db`.
- Il namespace Autoscuole usa un prefisso distinto: `gdl.schools`.
- Le chiavi di stato, event DB e bank DB sono separate tra Individual e scuola.
- `createStorageNamespace()` richiede `workspaceId` e `userId` per Autoscuole.

### 6.2 Problemi verificati

| ID | Gravità | Problema | Evidenza |
|---|---|---|---|
| A-16 | Alta | Gli identificativi non vengono codificati. Con separatore `.` due coppie diverse producono la stessa `stateKey`: `workspaceId='a.b', userId='c'` e `workspaceId='a', userId='b.c'` → entrambe `gdl.schools.a.b.c.state.v1`. | `packages/storage-namespace/index.js:18-46`; fixture eseguita |
| A-17 | Media | `assertNamespaceIsolation()` confronta tutte e tre le chiavi. Due utenti dello **stesso workspace** condividono `eventsDb` e `bankDb` per progetto, ma la funzione lancia "eventsDb condiviso tra prodotti diversi". La semantica è ambigua e inadatta a verificare l'isolamento utente. | `packages/storage-namespace/index.js:49-54`; fixture: due utenti stesso workspace → throw |
| A-18 | Media | Non esiste un namespace per dispositivo. Il requisito multi-device è coperto solo dall'envelope, non dallo storage. | `packages/storage-namespace/index.js:25-47` |
| A-19 | Media | Non c'è una funzione di migrazione o di validazione delle chiavi legacy; il package descrive ma non applica la migrazione. | `packages/storage-namespace/index.js` (solo creazione) |
| A-20 | Bassa | `INDIVIDUAL_NAMESPACE` duplica valori hardcoded in `assets/js/core/storage.js`, `assets/js/events/event-store.js`, `assets/js/db.js` e `assets/js/views/settings-app.js`; il package non è la fonte unica. | `assets/js/core/storage.js:6`; `assets/js/events/event-store.js:1`; `assets/js/db.js:1`; `assets/js/views/settings-app.js:36` |
| A-21 | Bassa | `identity.js` usa `tenantId`, mentre namespace e ADR usano `workspaceId`; la terminologia non è allineata. | `assets/js/storage/identity.js:6-14`; `packages/storage-namespace/index.js:27` |

### 6.3 Verifica con storage legacy

- `gdl.state.v1` è invariato.
- `gdl-events` è invariato.
- `gdl-db` è invariato.
- Non è stata eseguita alcuna migrazione reale, come richiesto.
- La compatibilità è dichiarata, ma non c'è un test che legga dati legacy reali e li riscriva nel namespace nuovo. I test usano solo stringhe attese.

### 6.4 Verdetto

**ACCEPT WITH CHANGES.**

Per l'Individual il namespace è corretto e non va cambiato. Per Autoscuole **non è ancora sufficiente**: A-16 è un rischio di collisione/cross-tenant e va corretto prima di salvare qualunque dato scuola. A-17 va ridenominata o riscritta con due funzioni distinte: isolamento prodotto e isolamento utente/workspace.

---

## 7. Audit 4 — Backup v2 e restore

File: `packages/progress-engine/backup.js`

### 7.1 Cosa è corretto

- Esiste un formato canonico con `backupFormat`, `backupVersion`, `kind`, `product`, `stateVersion`, `eventSchemaVersion`, `eventsIncluded`, `eventCount`, `state`, `events`, `meta`.
- Il parser accetta sia un backup legacy sia un backup canonico.
- Gli eventi sono opzionali (`includeEvents`).
- Gli eventi vengono convertiti in envelope e riconvertiti in forma legacy.
- Gli archivi eventi sono separati dai backup progressi.
- Il test di compatibilità con il repository locale 2.8.2 passa.

### 7.2 Problemi verificati

| ID | Gravità | Problema | Evidenza |
|---|---|---|---|
| A-22 | Alta | `parseBackup()` **non controlla `product`**. Un backup con `product: 'autoscuole'` viene accettato come backup Individual. | `packages/progress-engine/backup.js:135-174`; fixture: `product mismatch accepted: true autoscuole` |
| A-23 | Alta | L'importazione reale **perde gli eventi**. `LocalRepository.importData()` converte in testo e chiama `store.importText()`, che legge solo `state` e ignora `events`. | `assets/js/storage/local-repository.js:53-55`; `assets/js/core/storage.js:331-353`; fixture: dopo import v2, `eventStore.count() === 0` |
| A-24 | Alta | `createBackup()` non restituisce i warning di `normalizeEvents()`: gli eventi invalidi vengono eliminati silenziosamente dal backup. | `packages/progress-engine/backup.js:73-103`, `:46-70`; `createEventArchive()` invece li espone |
| A-25 | Media | `parseBackup()` accetta qualunque `backupVersion` intera, anche `999`, senza rifiutare o migrare. | `packages/progress-engine/backup.js:170`; fixture: `future backupVersion accepted: true 999` |
| A-26 | Media | `events` non-array viene trattato come array vuoto, senza warning. | `packages/progress-engine/backup.js:46-49`; fixture: `malformed events accepted: true warnings=[]` |
| A-27 | Media | I campi sconosciuti dello **stato** non vengono segnalati dal parser; l'import reale li elimina con `normalizeState()`. Il parser segnala solo i campi sconosciuti di primo livello. | `packages/progress-engine/backup.js:157-160`; `assets/js/core/storage.js:120-259`; fixture: `futureStateField` assente dopo `normalizeState()` |
| A-28 | Media | Non c'è checksum o verifica di integrità; il formato non può distinguere un backup completo da uno troncato. | `packages/progress-engine/backup.js:73-133`; ADR 0005 richiede checksum |
| A-29 | Media | `createBackup()` restituisce `state` per riferimento, non una copia; un chiamante può mutare il backup dopo la creazione. | `packages/progress-engine/backup.js:99` |
| A-30 | Media | `parseBackup()` non valida `stateVersion` né la compatibilità dello stato; un futuro stato v2 può essere importato e normalizzato come v1. | `packages/progress-engine/backup.js:152-170`; `assets/js/core/storage.js:331-353` |
| A-31 | Bassa | `createEventArchive()` include `warnings` fuori da `KNOWN_TOP_LEVEL`; il campo non è previsto dal formato canonico dichiarato. | `packages/progress-engine/backup.js:12-29`, `:131` |
| A-32 | Bassa | Un `events` presente ma non array non produce un warning, e un backup con `kind` sconosciuto ma `state` valido viene accettato. | `packages/progress-engine/backup.js:145-170` |
| A-49 | Alta | `eventStore.exportAll()` produce un formato legacy (`app`, `version`, `exportedAt`, `events`), mentre `createEventArchive()` produce il formato canonico v2. ADR 0005 richiede un solo formato canonico. | `assets/js/events/event-store.js:136-143`; `packages/progress-engine/backup.js:105-133` |

### 7.3 Verifica con fixture legacy

Fixture eseguita:

- stato legacy minimo con `profile`, `settings`, `lessons`, `questionStats`, `sessions`, `activity`;
- evento `question_attempt` creato dal modello 2.8.2;
- backup v2 con eventi;
- import tramite `LocalRepository.importData()`.

Risultato:

```text
LocalRepository v2 import ok: true
events in IDB after import: 0
state name: Gilda
```

**Conclusione:** lo stato viene importato, gli eventi no. La frase del report "gli eventi vengono mantenuti durante export/import" è vera solo a livello di package, **non nel percorso reale della UI**. Il report dichiara che il package non è adottato, quindi la 2.8.2 non è rotta; ma il formato v2 non è ancora pronto per essere esposto.

### 7.4 Distinzione Individual / Autoscuole

Il campo `product` esiste, ma:

- `parseBackup()` non lo valida;
- `parseEventArchive()` non lo valida;
- `LocalRepository.importData()` non lo vede;
- `store.importText()` non lo vede.

Quindi **un backup Individual non è oggi distinguibile in modo affidabile da un backup Autoscuole** nel percorso di import. Questo è un requisito esplicito dell'audit e va corretto prima di B3.

### 7.5 `sessionStorage` e risultato d'esame

Il risultato dettagliato dell'esame e la sessione attiva sono in `sessionStorage`:

- `assets/js/views/exam-session.js:3-18` — sessione attiva;
- `assets/js/views/exam-session.js:47-61` — snapshot risultato;
- `assets/js/views/settings-backup.js:63-64` — reset delle chiavi.

Il backup v2 **non include** questi dati. Lo `state.sessions` contiene il riepilogo della sessione, ma non le risposte dettagliate. Se l'utente chiude il browser, il dettaglio dell'esame può andare perso. Questo è un limite di prodotto da decidere (Q9), non un errore dell'Increment A.

### 7.6 Verdetto

**ACCEPT WITH CHANGES.**

Il formato è una buona base, ma **non è sicuro da attivare nella UI** finché A-22, A-23, A-24 e A-25 non sono risolti. A-23 è il problema più grave: un backup v2 sembra completo ma perde la storia degli eventi.

---

## 8. Audit 5 — Build isolation

File: `tools/build/individual.mjs`, `tools/build_site.mjs`, `package.json`, `manifest.json`, `service-worker.js`, `vercel.json`.

### 8.1 Verifiche eseguite

- build reale due volte;
- hash dell'albero;
- elenco top-level di `dist/`;
- scansione di `dist/assets/js` per Supabase/auth/workspace;
- controllo di `dist/assets/js/schools`;
- lettura di `package.json`, manifest, service worker, workflow GitHub Pages, `vercel.json`.

### 8.2 Risultati

| Verifica | Esito |
|---|---|
| Build Individual | 1.171 file, 24 MB |
| `dist/` senza `docs`, `tests`, `tools`, `apps`, `packages`, `package.json`, `vercel.json` | **PASS** |
| Nessun `assets/js/schools` in `dist` | **PASS** (la directory non esiste ancora) |
| Nessun `supabase`/`createClient`/`auth.` nei JS pubblicati | **PASS** |
| Build riproducibile | **PASS** (hash identico) |
| Workflow Pages usa `npm run build` e pubblica `dist` | **PASS** |
| Manifest e service worker Individual invariati | **PASS** |

### 8.3 Problemi verificati

| ID | Gravità | Problema | Evidenza |
|---|---|---|---|
| A-33 | Alta (per B2) | `INDIVIDUAL_BUILD_INCLUDE` include `assets` e `copyEntry()` copia ricorsivamente tutto. Una futura shell in `assets/js/schools/` — il percorso indicato dall'ADR 0001 — finirebbe automaticamente nella build Individual. | `tools/build/individual.mjs:8-18`; `tools/build_site.mjs:8-23`; ADR 0001, opzione B |
| A-34 | Media | `INDIVIDUAL_BUILD_EXCLUDE` non è usata dal build script. È una lista documentale, non un filtro applicato. | `tools/build/individual.mjs:20-38`; `tools/build_site.mjs:19-23` |
| A-35 | Media | Il test di isolamento controlla solo le entry top-level di `dist/`, non i percorsi annidati come `assets/js/schools` o `assets/css/schools`. | `tests/build-isolation.test.js:35-45` |
| A-36 | Media | La scansione sorgenti copre `assets/js` e `packages`, ma non `index.html`, CSS, `data/config`, manifest o service worker. | `tests/build-isolation.test.js:47-57` |
| A-37 | Media | `INDIVIDUAL_REQUIRED_OUTPUT` non include `THIRD_PARTY_NOTICES.md` e `licenses`, anche se sono necessari per la pagina crediti/licenze. | `tools/build/individual.mjs:40-45`; `index.html`/credits |
| A-38 | Media | `npm run build` non rigenera il service worker. L'adozione runtime di nuovi moduli richiede un passaggio manuale a `tools/build_sw.py`, altrimenti il precache resta incompleto. | `package.json:10`; `service-worker.js:2-4`; `tests/quality.test.js:45-56` |
| A-39 | Alta (per B2/B3) | `vercel.json` non definisce `buildCommand`/`outputDirectory` né un percorso scuola. Se Vercel viene collegato alla root, non è garantito che pubblichi `dist` o la sola shell scuole. | `vercel.json:1-25`; ADR 0007 |
| A-40 | Bassa | `copyEntry()` non crea la directory padre per un file incluso in una posizione annidata; oggi funziona perché i file inclusi sono in root o dentro directory già create. | `tools/build_site.mjs:8-15` |

### 8.4 Verdetto

**ACCEPT WITH CHANGES.**

La build Individual è corretta **oggi** e riproducibile. Non è però ancora una barriera architetturale sufficiente per B2: A-33 è il buco principale. Prima di aggiungere la shell Autoscuole, la build deve escludere esplicitamente `assets/js/schools`, `assets/css/schools` o qualunque percorso scelto per la scuola, e il test deve verificarlo sull'output reale.

---

## 9. Audit 6 — Test e qualità

### 9.1 Cosa è stato verificato

- `npm test`: 216/216, 0 falliti, 0 saltati, 0 TODO.
- `npm run test:e2e`: 14/14.
- Test di build: esegue davvero la build e legge `dist/`.
- Test backup: usano stato sintetico e un evento reale del modello 2.8.2.
- Test repository: usano `LocalRepository` reale e un fake.
- Test namespace: usano chiavi Individual e scuola.

### 9.2 Gap di copertura

| ID | Gravità | Gap | Impatto |
|---|---|---|---|
| A-41 | Alta | Nessun test verifica che `LearningService` chiami il contratto o che un adapter che restituisce errori/ritardi sia gestito. | A-01/A-02 possono restare invisibili in runtime |
| A-42 | Alta | Nessun test verifica l'import reale di un backup v2 con eventi attraverso `LocalRepository`/`store`. | A-23 non è coperto |
| A-43 | Alta | Nessun test verifica `product` mismatch, `backupVersion` futura, `events` malformati o `stateVersion` futura. | A-22/A-25/A-26/A-30 non sono coperti |
| A-44 | Media | Nessun test verifica che il payload non possa sovrascrivere `id`/`type` o che `receivedAt` non sia impostabile dal client. | A-06/A-07 non sono coperti |
| A-45 | Media | Nessun test verifica collisioni di namespace con `.` o con identificativi reali (UUID, email, spazi). | A-16 non è coperto |
| A-46 | Media | Il test di build non cerca `assets/js/schools` annidato e non verifica i file legali. | A-33/A-35/A-37 non sono coperti |
| A-47 | Media | I nuovi package non sono esercitati da E2E, perché non sono runtime. | La suite E2E è una regressione 2.8.2, non una validazione dei contratti |
| A-48 | Bassa | Il test "receivedAt server-only" in realtà dimostra che il contesto può valorizzarlo; il nome è più forte del comportamento verificato. | Rischio di falsa sicurezza |

### 9.3 Duplicazioni e test disabilitati

Non risultano test disabilitati o bypassati. Esistono due test che leggono il service worker (`tests/data.test.js` e `tests/quality.test.js`) con scopi diversi: il primo verifica esistenza delle risorse, il secondo copertura e manifest. Non sono una duplicazione dannosa, ma andrebbero consolidati in una fixture unica se crescono.

### 9.4 Verdetto

**ACCEPT WITH CHANGES.**

La suite è verde e il test di build è reale. La copertura dei nuovi confini è però **strutturale**, non comportamentale. Prima di B1 servono test negativi su backup, envelope e import; prima di B2 serve un test che vieti i percorsi scuola annidati.

---

## 10. Audit 7 — Separazione dei due prodotti

### 10.1 Accoppiamenti verificati

| Verifica | Esito | Evidenza |
|---|---|---|
| Core importa Supabase? | **No** | scansione `assets/js/core` |
| Core importa `store.js` o view? | **No** | `assets/js/core/learning-service.js:1-10` |
| Runtime Individual contiene `isSchoolMode`? | **No** | scansione `assets/js` |
| Runtime Individual contiene auth/workspace? | **No** | scansione `assets/js`; solo `identity.js` con `tenantId` |
| Store globale condiviso? | **Sì, ma solo shell Individual** | `assets/js/store.js:10-16` |
| Service worker condiviso? | **Sì, ma solo Individual** | `service-worker.js` |
| Build tra i due prodotti? | **Non esiste ancora una build scuole** | `package.json`, `tools/build_site.mjs` |

### 10.2 Valutazione del monorepo

Il monorepo è ancora la scelta corretta per questa fase:

- un solo sviluppatore;
- core e contenuti condivisi;
- due shell con origini e pipeline separate;
- nessuna necessità di pubblicare pacchetti npm.

Non c'è una motivazione tecnica concreta per separare in due repository adesso. La separazione va fatta **dentro** il repository, con:

- due entry point;
- due build;
- due manifest;
- due service worker;
- due store/bootstrap;
- una lista esplicita di ciò che è condiviso.

### 10.3 Rischi di accoppiamento futuro

- `assets/js/store.js` è un singleton di shell: non deve essere importato dal core.
- `assets/js/data.js` è un singleton di caricamento: la shell scuole dovrà avere il proprio caricamento o un'istanza separata.
- `assets/js/core/storage.js` hardcoda `gdl.state.v1`: la shell scuole non può riusarlo senza parametrizzazione.
- `assets/js/events/event-store.js` hardcoda `gdl-events`: la shell scuole ha bisogno di un namespace separato.
- `assets/js/db.js` hardcoda `gdl-db`: stesso problema.
- `assets/js/storage/identity.js` usa `tenantId`; namespace e ADR usano `workspaceId`: allineare prima di B3.

### 10.4 Verdetto

**ACCEPT WITH CHANGES.**

La separazione è concettualmente corretta e il runtime Individual non è contaminato. I confini non sono ancora **applicati** dalla build e dallo storage; A-33 e A-16 sono i due punti da chiudere prima di B2/B3.

---

## 11. Audit 8 — ADR e decisioni aperte

Gli ADR restano **PROPOSED — REVIEWED**. Nessuno è stato marcato ACCEPTED.

### 11.1 Tabella ADR

| ADR | Giudizio | Modifiche necessarie | Bloccante per B? |
|---|---|---|---|
| 0001 — Shell separate | ACCEPT WITH CHANGES | Definire il percorso reale della shell scuola; escluderlo dalla build Individual; aggiornare il conteggio test (fatto nei documenti correnti); chiarire che `packages/` è condiviso e `assets/js/schools` è shell | **Sì per B2** |
| 0002 — Workspace/tenant | ACCEPT WITH CHANGES | Status workspace/membership, owner cardinality, cancellazione, classi, slug; nessuna implementazione in A | **Sì per B3** |
| 0003 — Supabase Auth | ACCEPT WITH CHANGES | Inviti, TTL, revoca, sessione, cancellazione, ruoli, CSP; legal/DPA | **Sì per B3** |
| 0004 — Local-first/sync | ACCEPT WITH CHANGES | Envelope versionato, `receivedAt` server-only reale, outbox, `clientSeq`, retry, conflitti, retention | **Sì per B3/sync**; non per B1 |
| 0005 — Event ledger/backup | ACCEPT WITH CHANGES | Un solo formato canonico, import eventi reale, checksum, product guard, v1/v2, 2.8.2 compat | **Sì per B1 backup v2** e B3 |
| 0006 — Onboarding allievi | ACCEPT WITH CHANGES / OPEN | Email-first 2.9, codice 3.0, minori, cancellazione, consenso | **Sì per B3** |
| 0007 — Deployment | ACCEPT WITH CHANGES | Root/build/output Vercel, dominio, redirect, CSP/HSTS, SW separato | **Sì per B2/B3** |

### 11.2 Decisioni D1–D12

| ID | Decisione | Stato audit | Evidenza / nota |
|---|---|---|---|
| D1 | Due shell, core condiviso | **Confermata, ma non applicata** | Runtime Individual pulito; build non esclude `assets/js/schools` |
| D2 | Workspace come tenant, `workspace_id` non nullable | **Solo specifica** | Nessuno schema; `identity.js` usa `tenantId` |
| D3 | Più owner, almeno uno, trasferimento esplicito | **Solo specifica** | Nessuna implementazione |
| D4 | Status membership | **Solo specifica** | Nessuna implementazione |
| D5 | Ruoli e inviti | **Solo specifica** | Nessuna implementazione |
| D6 | Sessione auth | **Solo specifica** | Nessuna implementazione |
| D7 | Event envelope + `receivedAt` server-only | **Parziale** | Envelope presente; `receivedAt` non è realmente server-only (A-06) |
| D8 | Un solo formato canonico eventi | **Non soddisfatta** | `eventStore.exportAll()` legacy vs `createEventArchive()` canonico (A-49) |
| D9 | Onboarding email-first | **Solo specifica** | Nessuna implementazione |
| D10 | Vercel separato; Pages esclude scuole | **Parziale** | Build Pages pulita oggi; nessuna build Vercel scuola |
| D11 | Dominio/redirect | **Aperta** | Nessuna configurazione |
| D12 | `is_minor` | **Aperta** | Nessuna decisione legale |

### 11.3 Questioni Q1–Q12

| ID | Questione | Stato | Blocca |
|---|---|---|---|
| Q1 | Codice di attivazione senza email | Aperta | E4-04, non B1/B2 |
| Q2 | `is_minor`/consenso genitore | Aperta, legale | B3 |
| Q3 | Dominio scuole | Aperta, product | B2/B3 |
| Q4 | Regione Supabase/DPA EU | Aperta, legale | B3 |
| Q5 | Sessione localStorage o cookie | Aperta, security | B3 |
| Q6 | Più owner per scuola | Aperta, product | B3 |
| Q7 | Teacher vede solo classi o tutti gli allievi | Aperta, product | B3 |
| Q8 | Quiz visivo nella dashboard | Aperta, product | 3.0 |
| Q9 | Risultato esame ricostruito o snapshot | Aperta, product | 3.0 / backup |
| Q10 | Backup eventi default on/off | Aperta, product | B1 backup |
| Q11 | Cancellazione account minore | Aperta, legale | B3 |
| Q12 | Branding scuola 2.9 | Aperta, product | B2 |

### 11.4 Contraddizioni documentali corrette in questo audit

Sono state corrette, solo nei documenti, le seguenti incongruenze:

- conteggio test corrente 196 → 216 (con nota 196 baseline + 20 Increment A);
- percorso del contratto `assets/js/core/repository-contract.js` → `packages/repository-contract/index.js`;
- accettazione Increment A 196 → 216.

Restano **non** corrette, perché sono decisioni o rischi, non refusi:

- ADR 0001 indica `assets/js/schools/` come shell scuola, mentre la build non lo esclude;
- ADR 0005 richiede un solo formato canonico, ma `eventStore.exportAll()` e `createEventArchive()` divergono;
- ADR 0004 parla di `schemaVersion`, l'envelope usa `eventVersion`;
- ADR 0002 usa `workspaceId`, `identity.js` usa `tenantId`.

---

## 12. Registro dei rischi

| ID | Gravità | Tipo | Rischio | Mitigazione | Fase |
|---|---|---|---|---|---|
| A-01 | Alta | Verificato | Contratto non applicato al runtime | Guardrail in `LearningService` + test | B1 |
| A-02 | Media | Verificato | Contratto senza semantica/errori/async | Estendere specifica e test | B1 |
| A-03 | Media | Verificato | Nuovi eventi non rappresentabili | Metodo generico o contract v2 | B1/B3 |
| A-04 | Media | Verificato | `exportText` sincrono limita adapter cloud | Separare export sync/async o cache | B3 |
| A-05 | Media | Verificato | Contratto non dichiara proprietà dello stato/hydration | Specifica esplicita per adapter cloud | B1/B3 |
| A-06 | Alta | Verificato | `receivedAt` client-settable | API client/server separata | B3/sync |
| A-07 | Alta | Verificato | Payload può sovrascrivere `id` | Whitelist/chiavi riservate | B1 |
| A-08 | Media | Verificato | Envelope senza versione involucro | Campo `envelopeVersion` | B1/B3 |
| A-09 | Media | Verificato | `EVENT_SCHEMA_VERSION` duplicato | Fonte unica runtime | B1 |
| A-10 | Media | Verificato | `clientSeq` non monotono/device | Generatore per device + test | B3 |
| A-11 | Media | Verificato | Duplicati/out-of-order non gestiti | Outbox/idempotenza server | B3 |
| A-12 | Media | Verificato | Fallback eventi non durevole | Warning UI/outbox | B1/B3 |
| A-13 | Media | Verificato | Ordinamento solo `occurredAt` | `clientSeq` + server ordering | B3 |
| A-14 | Media | Verificato | Payload con chiavi riservate | Validazione payload | B1 |
| A-15 | Bassa | Verificato | Evento misto payload/flat perde campi | Normalizzazione esplicita | B1 |
| A-16 | Alta | Verificato | Namespace collision con `.` | Encoding/ID validation | B3 |
| A-17 | Media | Verificato | `assertNamespaceIsolation` ambigua | Separare product/user isolation | B3 |
| A-18 | Media | Verificato | Namespace senza device | Definire storage device o escluderlo | B3 |
| A-19 | Media | Verificato | Nessuna migrazione namespace | Funzione di migrazione testata | B3 |
| A-20 | Bassa | Verificato | Namespace duplicato nel runtime | Usare costanti package | B1 |
| A-21 | Bassa | Verificato | `tenantId`/`workspaceId` disallineati | Unificare naming | B3 |
| A-22 | Alta | Verificato | Backup Autoscuole importabile in Individual | `product` guard | B1/B3 |
| A-23 | Alta | Verificato | Import v2 perde eventi | Import eventi reale + test | B1 |
| A-24 | Alta | Verificato | `createBackup` perde warning eventi invalidi | Restituire warning/conteggi | B1 |
| A-25 | Media | Verificato | Backup futuro accettato | Rifiuto/migrazione versione | B1 |
| A-26 | Media | Verificato | `events` malformati silenziosi | Errore/warning esplicito | B1 |
| A-27 | Media | Verificato | Campi stato sconosciuti persi | Warning + policy | B1 |
| A-28 | Media | Verificato | Nessun checksum | Aggiungere integrità | B1/B3 |
| A-29 | Media | Verificato | Backup condivide lo stato per riferimento | Clone in export | B1 |
| A-30 | Media | Verificato | `stateVersion` futuro accettato | Guardia versione | B1 |
| A-31 | Bassa | Verificato | `warnings` fuori formato canonico | Campo versionato o rimosso | B1 |
| A-32 | Bassa | Verificato | `kind` sconosciuto accettato | Validazione kind | B1 |
| A-33 | Alta | Verificato | `assets/js/schools` incluso in build | Denylist + test output | B2 |
| A-34 | Media | Verificato | `INDIVIDUAL_BUILD_EXCLUDE` non applicata | Usarla o rimuoverla | B2 |
| A-35 | Media | Verificato | Test build solo top-level | Walk output completo | B2 |
| A-36 | Media | Verificato | Scansione sorgenti parziale | Scansione artefatti testuali | B2 |
| A-37 | Media | Verificato | File legali non required | Aggiungere required output | B2 |
| A-38 | Media | Verificato | SW non rigenerato dalla build | Step build/check | B1 |
| A-39 | Alta | Verificato | Vercel senza output/build | Configurazione esplicita | B2/B3 |
| A-40 | Bassa | Verificato | `copyEntry` non crea parent per file annidati | `mkdirSync(dirname)` | B2 |
| A-41 | Alta | Verificato | Test contratto solo strutturale | Test comportamentali | B1 |
| A-42 | Alta | Verificato | Nessun test import v2 reale | Fixture roundtrip | B1 |
| A-43 | Alta | Verificato | Nessun test product/version/malformed | Test negativi | B1 |
| A-44 | Media | Verificato | Nessun test reserved payload/receivedAt | Test negativi envelope | B1 |
| A-45 | Media | Verificato | Nessun test collisioni namespace | Fixture ID reali | B3 |
| A-46 | Media | Verificato | Test build non cerca percorsi annidati/legali | Walk output | B2 |
| A-47 | Media | Verificato | Package non coperti da E2E | E2E mirato quando runtime | B1 |
| A-48 | Bassa | Verificato | Test `receivedAt` dal nome fuorviante | Rinominare/riscrivere | B1 |
| A-49 | Alta | Verificato | Due formati eventi (`exportAll` vs archivio) | Un solo formato canonico | B1/B3 |

## 13. Criteri di accettazione dell'audit

| # | Criterio | Esito |
|---|---|---|
| 1 | Ogni package Increment A esaminato | **Sì**: 4 package letti integralmente |
| 2 | Contratti verificati rispetto agli adapter attuali | **Sì**: `LocalRepository` e `LearningService` ispezionati; gap A-01/A-02 |
| 3 | Envelope analizzato per offline/multi-device | **Sì**: tabella §5.3 |
| 4 | Backup/restore verificati con fixture legacy | **Sì**: fixture v2 → import reale; eventi persi (A-23) |
| 5 | Build isolation verificata su artefatti reali | **Sì**: 1.171 file, hash, scansione |
| 6 | Suite test eseguita | **Sì**: 216/216 + 14/14 E2E |
| 7 | Rischi classificati | **Sì**: §12 |
| 8 | ADR rivisti | **Sì**: §11; restano PROPOSED |
| 9 | Increment B suddiviso in task eseguibili | **Sì**: documento roadmap separato |
| 10 | Chiaro cosa si può sviluppare senza rischiare Individual | **Sì**: §14 |

---

## 14. Cosa si può fare senza rischiare Gilda Individual

### Sicuro, senza toccare la shell Individual

- correggere la semantica del contratto e i parser in `packages/` con test isolati;
- aggiungere test negativi su backup/envelope/namespace;
- decidere e documentare il percorso della shell Autoscuole;
- aggiungere alla build una denylist esplicita per i percorsi scuola e un test sull'output;
- preparare la configurazione Vercel della sola shell scuola;
- preparare specifiche Supabase, RLS, auth, privacy e fixture, senza toccare la produzione.

### Da fare con cautela, su branch e con regressione completa

- importare il contratto in `LearningService`;
- adottare il backup v2 nella UI Individual;
- usare il namespace nel runtime Individual;
- rigenerare il service worker e cambiare versione;
- pubblicare una nuova release Individual.

### Da non fare ancora

- attivare sync cloud nell'Individual;
- usare Supabase nel bundle Individual;
- condividere service worker o cache tra i due prodotti;
- importare un backup scuola in Individual senza guardia di prodotto;
- considerare `receivedAt` sicuro perché il test lo chiama "server-only".

---

## 15. Conclusione

L'Increment A è **accettabile come fondazione locale**, non come base runtime già pronta. Il report è sostanzialmente onesto sul limite di adozione, ma alcune dichiarazioni sono più forti del codice:

- "contratti eseguibili" → sono guardrail strutturali;
- "backup v2" → il formato c'è, l'import reale perde gli eventi;
- "receivedAt server-only" → è una convenzione, non un vincolo;
- "namespace isolation" → non gestisce collisioni con separatori;
- "build isolation" → è corretta oggi, ma non impedisce una futura shell in `assets/js/schools`.

**Raccomandazione:** non fare rollback e non cambiare la 2.8.2. Trattare `9a27246` come base di lavoro locale. Prima di B1 chiudere i P0 della roadmap; prima di B2 chiudere A-33/A-39; prima di B3 chiudere i rischi di namespace, prodotto e sync.

---

## Appendice A — Evidenze comandi

```text
$ git branch --show-current
feature/increment-a-2.9.0
$ git rev-parse HEAD
9a27246b2d5c57e045f9213bb4aee19c032060d4
$ git status --porcelain=v1
(nessun output)
$ git branch -r --contains 9a27246
(nessun output)
$ npm test
tests 216 / pass 216 / fail 0 / skipped 0
$ npm run test:e2e
14 controlli superati; PWA 1.165 risorse; 131 ms DCL; 88 richieste; 6.123 KB
$ npm run build
Build statica: 1171 file, 24 MB in dist/
```

## Appendice B — Fixture edge case

```text
product mismatch accepted: true autoscuole
future backupVersion accepted: true 999
malformed events accepted: true warnings= []
payload id overrides eventId: OVERRIDDEN
same workspace users isolation: THROWS eventsDb condiviso tra prodotti diversi.
separator state keys: gdl.schools.a.b.c.state.v1 | gdl.schools.a.b.c.state.v1 equal= true
LocalRepository v2 import ok: true; events in IDB after import: 0
```
