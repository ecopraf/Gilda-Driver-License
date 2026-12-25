# Gilda 2.9.0 — Audit indipendente post B1-02

**Esito:** **REJECT**
**Data:** 21 dicembre 2026
**Branch:** `feature/increment-a-2.9.0`
**HEAD:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`
**Oggetto:** Repository Contract Runtime B1-02

---

## 1. Stato iniziale

| Verifica | Esito |
|---|---|
| Branch | `feature/increment-a-2.9.0` |
| HEAD | `9a27246b2d5c57e045f9213bb4aee19c032060d4` |
| HEAD atteso | Corrisponde |
| Working tree | Modifiche B1-02 + documentazione preesistente |
| Codice applicativo B1-02 | Presente e non committato |
| Test dichiarati | 232 unit/static; 14 E2E; build 1171 file |

Il working tree iniziale conteneva:

- modifiche B1-02 a `assets/js/core/learning-service.js`, `assets/js/core/storage.js`, `assets/js/events/event-store.js`, `assets/js/storage/local-repository.js`, `assets/js/storage/repository-factory.js`, `packages/repository-contract/index.js`;
- nuova suite `tests/repository-semantics.test.js`;
- documentazione B1-01/B1-01a, audit post-Increment A, roadmap e report B1-02;
- modifiche documentali preesistenti agli ADR e ai documenti Autoscuole.

Nessuna modifica è stata apportata durante l'audit. È stato creato solo questo report.

---

## 2. Metodologia

L'audit è stato condotto senza assumere correttezza del report B1-02:

1. lettura diretta di specifica consolidata, decisioni Q-B1-01…Q-B1-10, piano, traceability, ADR e report B1-02;
2. lettura integrale di `storage.js`, `learning-service.js`, `event-store.js`, `local-repository.js`, factory, identity e package contract;
3. ricerca di tutti i chiamanti effettivi delle API;
4. test diagnostici non invasivi eseguiti con script inline, senza modificare file;
5. esecuzione di suite unit/static, E2E, build e controlli di isolamento;
6. classificazione dei finding con priorità P0–P3.

Non sono stati corretti difetti. Non sono stati modificati test esistenti, codice, manifest, service worker, versioni o configurazioni.

---

## 3. File analizzati

Codice:

- `assets/js/core/storage.js`
- `assets/js/core/learning-service.js`
- `assets/js/events/event-store.js`
- `assets/js/storage/local-repository.js`
- `assets/js/storage/repository-factory.js`
- `assets/js/storage/identity.js`
- `packages/repository-contract/index.js`
- `assets/js/store.js`
- `assets/js/views/settings-backup.js`

Test:

- `tests/repository-contract.test.js`
- `tests/repository-semantics.test.js`
- `tests/repository.test.js`
- `tests/storage.test.js`
- `tests/learning-service.test.js`
- `tests/events.test.js`
- `tests/backup-contract.test.js`
- `tests/quality.test.js`
- `tests/data.test.js`
- `tests/build-isolation.test.js`

Documentazione:

- `docs/GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md`
- `docs/GILDA_B1_01_TRACEABILITY_2.9.0.md`
- `docs/GILDA_B1_01_IMPLEMENTATION_PLAN_2.9.0.md`
- `docs/GILDA_B1_01A_DECISION_CLOSURE_2.9.0.md`
- `docs/GILDA_B1_02_IMPLEMENTATION_REPORT_2.9.0.md`
- `docs/GILDA_POST_INCREMENT_A_AUDIT_2.9.0.md`
- `docs/GILDA_INCREMENT_B_ROADMAP_2.9.0.md`
- ADR 0004 e relativa revisione.

---

## 4. API verificate

| API | Firma effettiva | Sync/Async | Conformità |
|---|---|---|---|
| `load` | `load(options?)` | Async | Parziale: non segnala storage corrotto |
| `state` | getter | Sync | Conforme |
| `update` | `update(mutator, options?)` | Sync | **Non conforme su ritorno invalido** |
| `replace` | `replace(next, options?)` | Sync | **Non conforme su input invalido** |
| `subscribe` | `subscribe(listener)` | Sync | Conforme; unsubscribe restituisce boolean |
| `saveEvent` | `saveEvent(event, options?)` | Async | Parziale: non atomico cross-tab; `options` ignorate |
| `saveAttempt`…`saveConfidence` | wrapper | Async | Parziale: non impongono il tipo evento |
| `listEvents` | `listEvents(options?)` | Async | **Non conforme: filtri/ordine/limite** |
| `countEvents` | `countEvents(options?)` | Async | **Non conforme: stessi filtri** |
| `exportEvents` | `exportEvents()` | Async | Legacy, non canonico; dichiarato |
| `importEvents` | `importEvents(archive)` | Async | **Non atomico su batch** |
| `deleteEvents` | `deleteEvents(ids)` | Async | Batch IDB atomico; `missing` IDB non popolato |
| `validateBackup` | `validateBackup(input)` | Async | Solo legacy; v2 rifiutato; dichiarato |
| `exportData` | `exportData(options?)` | Async | Legacy; v2 rifiutato; dichiarato |
| `exportText` | `exportText()` | Sync | **Ignora options; nessuna validazione `kind`** |
| `importData` | `importData(input)` | Async | **Falso successo su persistenza fallita** |
| `reset` | `reset(options?, extra?)` | Async | Scope corretti; **errori parziali non sempre in `lastError`** |
| `flush` | `flush()` | Async | **Falso successo dopo errore evento** |
| `lastError` | getter | Sync | Parziale: non copre tutti gli errori |
| `lastPersistedAt` | getter | Sync | Conforme sul percorso stato |

---

## 5. Risultati update/replace

### 5.1 Mutator valido

`update((draft) => { draft.profile.name = 'Gilda'; })` aggiorna lo stato, persiste e notifica. Conforme.

### 5.2 Mutator che genera eccezione

`update(() => { throw new Error('x'); })` lascia lo stato precedente invariato e non notifica. Conforme.

### 5.3 Mutator che restituisce un valore non valido — **P0**

Comportamento osservato:

```js
repository.update(() => null);      // stato riportato a defaultState()
repository.update(() => 'x');       // stato riportato a defaultState()
repository.replace({ not: 'valid' }); // stato riportato a defaultState()
```

Con `profile.name = 'Gilda'` e `lessons.L01` presenti, dopo `update(() => null)`:

- `profile.name` diventa `''`;
- `lessons` diventa `{}`;
- `lastError` resta `null`;
- non viene lanciato alcun errore;
- i subscriber vengono notificati con lo stato azzerato.

Causa:

- `store.update` assegna `normalizeState(result === undefined ? draft : result)`;
- `normalizeState(null)` restituisce `defaultState()`;
- `store.replace` fa lo stesso con input non valido;
- `LocalRepository` non distingue “mutator che non restituisce nulla” da “mutator che restituisce un valore non valido”.

Comportamento atteso:

- `undefined` continua a significare “usa il draft”;
- `null`, primitive, array o oggetto non valido devono produrre `VALIDATION_ERROR` o non modificare lo stato;
- nessuna notifica subscriber;
- `lastError` valorizzato.

Impatto: un chiamante futuro può cancellare tutti i progressi con una singola chiamata. Non è attualmente raggiunto dai chiamanti 2.8.2, ma è un rischio diretto del contratto pubblico.

Incrementi: B1-02/B1-03.

### 5.4 Normalizzazione fallita

`normalizeState` non lancia quasi mai: converte input non validi in `defaultState()`. Di conseguenza non esiste un percorso di “normalizzazione fallita” osservabile. Questo maschera errori di contratto e contribuisce al P0 5.3.

### 5.5 Persistenza

| Caso | Osservato |
|---|---|
| localStorage disponibile | stato aggiornato, `lastPersistedAt` avanza |
| localStorage non disponibile | stato aggiornato, `lastError` `STORAGE_UNAVAILABLE`, `lastPersistedAt` invariato |
| quota esaurita | come sopra |
| errore serializzazione | non testabile con stato normalizzato; nessun percorso esplicito |
| scritture consecutive | ultima vince, `lastPersistedAt` avanza |
| errore seguito da successo | `lastError` viene cancellato da un successivo update riuscito |
| falso salvataggio | **possibile via `importData`, vedi P0-02** |

`lastError` viene cancellato da `markStatePersisted()` anche se l'errore precedente proveniva da una scrittura evento, non dallo stato. Questo contribuisce al P0-03.

### 5.6 Subscriber

- Ordine: inserimento nella `Set`.
- Notifica: una per mutazione valida.
- Mutator che lancia: nessuna notifica.
- Mutator che restituisce `null`: **notifica con stato azzerato** (P0 5.3).
- Subscriber che lancia: eccezione catturata e loggata; gli altri subscriber proseguono.
- Unsubscribe: rimuove il listener; il valore di ritorno è boolean.

---

## 6. Risultati flush e concorrenza

### 6.1 Flush durante scrittura pendente

Con un `eventStore.append` ritardato, `flush()` attende la scrittura avviata prima della chiamata. Conforme.

### 6.2 Due update consecutivi

Sono sincroni e seriali per natura. Conforme.

### 6.3 Più scritture evento contemporanee

`enqueue` serializza le scritture nello stesso repository. Conforme per la singola istanza.

### 6.4 Fallimento prima scrittura, successo seconda

La catena non si blocca; la seconda scrittura prosegue. Conforme.

### 6.5 Fallimento seconda scrittura

`lastWriteError` viene valorizzato se il task lancia. `flush()` restituisce errore. Conforme per il caso che lancia.

### 6.6 **Falso successo dopo errore evento — P0**

Con `eventStore.append` che restituisce `{ ok:false }` (non lancia):

1. `saveEvent()` restituisce `{ok:false}` e valorizza `lastError`;
2. il task dell'enqueue **risolve**, quindi `completedWrites` aumenta e `lastWriteError` viene azzerato;
3. un successivo `update()` riuscito cancella `lastError` perché ha codice `STORAGE_UNAVAILABLE`;
4. `flush()` restituisce:

```js
{ ok: true, pending: 0, persisted: 1, error: undefined }
```

Nonostante l'evento non sia stato persistito. Questo è un falso successo di persistenza.

Anche senza il successivo `update()`, `flush()` restituisce `ok:false` ma `persisted:1`, conteggiando una scrittura fallita come persistita.

Impatto: un chiamante può considerare salvato un evento che non lo è; il report B1-02 dichiara il contrario.

Incrementi: B1-02/B1-03.

### 6.7 Reset eventi fallito e flush — P1

Con `eventStore.clear()` che restituisce `{ok:false}`:

- `reset({scope:'events',confirm:true})` restituisce `ok:false`, `eventsCleared:false`;
- `lastError` resta `null`;
- `flush()` restituisce `{ok:true, ...}`.

Il fallimento del reset non è osservabile tramite `lastError`/`flush`.

### 6.8 Scritture avviate dopo flush

`flush()` cattura la catena corrente e non attende le scritture avviate dopo la chiamata. Questo è coerente con la specifica “avviate prima della chiamata”.

### 6.9 Limiti di coordinamento

La serializzazione è solo per istanza repository. Non c'è coordinamento tra:

- due istanze nella stessa pagina;
- due tab;
- due dispositivi.

Questi limiti sono dichiarati e rinviati a B3/3.0. Non vanno considerati garanzia di atomicità globale.

---

## 7. Risultati LearningService

### 7.1 Validazione iniziale

`createLearningService` chiama `assertLearningRepository`. Un repository senza `update` viene rifiutato. Conforme.

### 7.2 API pubbliche legacy

Le API restituite sono invariate:

- `answerQuestion`
- `rateQuestion`
- `addSession`
- `answerScenario`
- `startLesson`
- `saveLessonScroll`
- `pauseLessonSession`
- `resumeLessonSession`
- `endLessonSession`
- `completeLesson`
- `reopenLesson`

I test esistenti su quiz, statistiche, scenari, esami e lezioni passano.

### 7.3 Errori eventi

`safeEventSave` logga `{ok:false}` e le eccezioni, ma:

- non propaga l'errore al chiamante;
- non valorizza uno stato UI;
- non impedisce che un evento fallito venga dimenticato.

Questo è compatibile con A.6.3 (“avviso non bloccante”), ma non c'è alcun avviso visibile: solo `console.warn`. Finding P2.

### 7.4 Dipendenza dal repository concreto

`LearningService` non importa `local-repository.js`, ma importa `assertLearningRepository` da `core/storage.js`. Non c'è dipendenza da Supabase/auth/workspace. La dipendenza dal modulo storage è accettabile temporaneamente, ma è un accoppiamento da rivalutare in B1-04.

---

## 8. Risultati reset

### 8.1 `reset('learning')`

Verificato:

- azzera lezioni, statistiche, sessioni, attività, streak e preferiti;
- preserva eventi;
- preserva profilo, impostazioni, flag;
- preserva `gdl.device.v1`;
- preserva `gdl-db`;
- `confirm:true` obbligatorio per scope esplicito.

Conforme.

### 8.2 `reset('events')`

Verificato:

- cancella il ledger;
- preserva stato, profilo, impostazioni, device;
- `stateReset:false`.

Conforme sul percorso normale.

### 8.3 `reset('all')`

Verificato:

- azzera stato, profilo, impostazioni, preferenze;
- cancella eventi;
- rimuove `gdl.device.v1`;
- preserva `gdl-db`.

Conforme sul percorso normale.

### 8.4 Errori e falsi successi

- `reset('events')` con `clear()` fallito: `ok:false`, ma `lastError` null e `flush()` true. **P1**.
- `reset('all')` con rimozione device fallita: `deviceRemoved:false`, ma `ok:true` e nessun errore. **P1**.
- `reset('all')` con persistenza stato fallita: `ok:false`; corretto.
- `reset('learning')` con persistenza fallita: `ok:false`; corretto.
- `reset()` legacy no-arg: azzera progressi + eventi, preserva profilo; compatibile con UI 2.8.2, ma non richiede `confirm` e può essere scambiato per reset completo. **P2** rischio di chiamante futuro.

### 8.5 UI reset

`assets/js/views/settings-backup.js`:

- chiama `resetProgress()` senza scope;
- mostra conferma;
- dopo il risultato controlla solo `result.eventsCleared === false`;
- **non controlla `result.ok`**.

Se la persistenza dello stato fallisce ma gli eventi vengono cancellati, la UI mostra “Progressi azzerati” e ricarica; al reload i progressi precedenti possono riapparire. Questo è un falso successo visibile all'utente. **P0/P1** (finding P0-04).

### 8.6 Comportamento dopo reload

Con storage disponibile, gli scope sono persistenti. Con storage non disponibile, lo stato in memoria viene modificato ma non è recuperabile dopo reload; `reset` restituisce `ok:false` per `learning`/`all`, ma la UI legacy non lo controlla.

---

## 9. Risultati Event Store

### 9.1 Append

- valida solo `id`;
- backend memoria: push e `ok:true`;
- backend IDB: `put` in transazione;
- IDB fallita: push in memoria e `ok:false` con `backend:'memory'`.

Il fallback in memoria dopo errore IDB lascia l'evento visibile a `all()`/`count()` nonostante `ok:false`. Finding P2.

### 9.2 List, count, filtri

`filterEvents` supporta solo `type`, `sessionId`, `limit`.

Non supporta:

- `since`;
- `until`;
- `after`;
- `order` (`desc` ignorato);
- default 500 e max 5000;
- semantica `limit` con ordine ascendente (taglia gli ultimi N, non i primi N).

Verifica diagnostica:

```text
all:       b, c, a
limit:1    a          // atteso b con ordine asc
order:desc b, c, a    // atteso a, c, b
since      b, c, a    // atteso c, a
after:b    b, c, a    // atteso c, a
```

Finding **P1** (A.4.3).

### 9.3 Export

`exportAll()` restituisce archivio legacy `app:'gilda-drive-license-events'`, non un archivio canonico `kind:'events'`. Dichiarato come limite B1-05; non presentarlo come canonico.

### 9.4 Import

`importEvents` valida `app` e id/tipo, ma:

- accoda un evento per volta;
- se un append fallisce a metà, gli eventi precedenti restano;
- non c'è journal, compensazione o rollback.

Verifica diagnostica con due eventi e fallimento sul secondo: il primo resta nel ledger, poi viene lanciato `STORAGE_UNAVAILABLE`. Questo viola “scrittura eventi atomica per batch” di A.4.3. Finding **P1**.

### 9.5 Delete

- IDB: transazione unica, atomica;
- memoria: loop;
- `missing` IDB non viene popolato (restituisce sempre `[]`).

Finding P2 sul campo `missing`.

### 9.6 Deduplica e concorrenza

`LocalRepository.saveEvent` usa `get` + `append`. La coda serializza le chiamate nella stessa istanza, ma:

- `eventStore.append` usa `put` e non impedisce overwrite;
- due tab/istanze possono superare il controllo `get` e sovrascriversi;
- il limite è dichiarato nel report B1-02.

Finding P2, da chiudere con transazione/unique constraint in B3/3.0.

### 9.7 Ordinamento

`sortEvents` ordina per `occurredAt` e poi `id`, ma solo in `all()`. `order` non viene applicato. `exportAll` usa l'ordine di `all()`.

---

## 10. Collocazione del contratto in storage.js

### Verifiche

- Dipendenze: `storage.js` importa `format.js` e `srs.js`; il blocco contratto non usa DOM, storage concreto o Supabase.
- Dipendenze circolari: nessuna rilevata. `learning-service.js` e `local-repository.js` importano `storage.js`; `packages/repository-contract` re-esporta `storage.js`.
- Responsabilità miste: `storage.js` contiene stato, store locale, backup legacy e contratto repository. È un accoppiamento di manutenibilità.
- Esportazioni duplicate: nessuna duplicazione di nomi; il package re-esporta selettivamente.
- Build Individual: il contratto è incluso in `dist/assets/js/core/storage.js`; nessun `packages/` nel bundle.
- Separazione futura: possibile estrarre il contratto in un modulo dedicato quando sarà aggiornato il service worker o il meccanismo di precache.

**Giudizio:** accettabile temporaneamente fino a B1-04, ma è un debito P2. Non è un problema di correttezza immediata.

---

## 11. Isolamento e build

| Verifica | Esito |
|---|---|
| Build | 1171 file, 24 MB |
| `packages/` in `dist` | Assente |
| `tests/`, `docs/`, `apps/` in `dist` | Assenti |
| Supabase / `@supabase` | Assente |
| `apps/autoscuole` / `assets/js/schools` | Assente |
| Contratto nel bundle | Presente in `assets/js/core/storage.js` |
| Manifest / service worker / versioni | Non modificati |
| PWA | E2E offline con 1165 risorse in cache |

Conforme.

---

## 12. Test eseguiti

| Suite | Risultato |
|---|---|
| `npm test` | **232/232 passati** |
| `npm run test:e2e` | **14/14 passati** |
| `npm run build` | **1171 file, 24 MB** |
| `git diff --check` | Pulito |
| Sintassi moduli modificati | OK |

I test esistenti non coprono i P0/P1 trovati:

- mutator che restituisce `null`/primitive;
- `replace` invalido;
- `importData` con persistenza fallita;
- `flush` dopo append evento fallito;
- `listEvents` con `since`/`until`/`after`/`order`/`limit`;
- `importEvents` parziale;
- `reset('events')` fallito e `lastError`;
- `reset('all')` con device removal fallita;
- `exportText` con `kind` non valido;
- `load` con storage corrotto.

Nessun test esistente è stato indebolito o rimosso.

---

## 13. Finding classificati

### P0

#### P0-01 — Update/replace con ritorno invalido azzerano lo stato

- **File/funzione:** `assets/js/storage/local-repository.js` `update`, `replace`; `assets/js/core/storage.js` `update`, `replace`, `normalizeState`.
- **Osservato:** `update(() => null)`, `update(() => 'x')`, `replace({not:'valid'})` producono `defaultState()`.
- **Atteso:** `VALIDATION_ERROR` o stato invariato; nessuna notifica; `lastError`.
- **Riproducibilità:** deterministica, script inline.
- **Impatto:** perdita totale di progressi da API pubblica.
- **Incrementi:** B1-02/B1-03.
- **Azione:** validare il ritorno del mutator e l'input di `replace` prima di normalizzare; non trattare `null`/primitive come stato vuoto.

#### P0-02 — `importData` restituisce `ok:true` con persistenza fallita

- **File/funzione:** `assets/js/storage/local-repository.js` `importData`; `assets/js/core/storage.js` `importText`.
- **Osservato:** con quota esaurita, `importData` restituisce `{ok:true,state}`; `store.lastPersistError` è valorizzato, `repository.lastError` è `null`; la UI mostra successo e ricarica.
- **Atteso:** `ok:false`, `STORAGE_UNAVAILABLE`, `lastError`, nessun reload di successo.
- **Riproducibilità:** deterministica con storage che fallisce su `setItem`.
- **Impatto:** falso successo e perdita dell'import dopo reload.
- **Incrementi:** B1-02/B1-06.
- **Azione:** dopo `store.importText`, controllare `store.lastPersistError`; restituire errore e non dichiarare completato l'import.

#### P0-03 — `flush` può dichiarare successo dopo un evento fallito

- **File/funzione:** `local-repository.js` `saveEvent`, `enqueue`, `markStatePersisted`, `flush`.
- **Osservato:** `append` restituisce `{ok:false}`; `saveEvent` restituisce errore ma il task risolve; `completedWrites` aumenta; un successivo `update` cancella `lastError`; `flush` restituisce `ok:true, persisted:1`.
- **Atteso:** `flush` `ok:false`, `persisted` senza scritture fallite, `lastError` stabile.
- **Riproducibilità:** deterministica con eventStore fake.
- **Impatto:** falsa conferma di persistenza di eventi didattici.
- **Incrementi:** B1-02/B1-03.
- **Azione:** distinguere successo/fallimento del task, non incrementare `completedWrites` su `{ok:false}`, non cancellare errori evento con update di stato.

#### P0-04 — La UI di reset ignora `result.ok`

- **File/funzione:** `assets/js/views/settings-backup.js` handler `#reset-progress`; `assets/js/store.js` `resetProgress`.
- **Osservato:** se `store.resetLearningData()` non persiste, `result.ok:false` ma `eventsCleared:true`; la UI mostra “Progressi azzerati” e ricarica.
- **Atteso:** mostrare errore e non confermare il reset.
- **Riproducibilità:** con storage che fallisce su scrittura.
- **Impatto:** falso successo visibile; i progressi possono riapparire dopo reload.
- **Incrementi:** B1-02/B1-07.
- **Azione:** controllare `result.ok` e `lastError`, non solo `eventsCleared`.

### P1

#### P1-01 — `listEvents`/`countEvents` non rispettano i filtri del contratto

- **File/funzione:** `event-store.js` `filterEvents`, `all`, `count`.
- **Osservato:** `since`, `until`, `after`, `order` ignorati; `limit` taglia gli ultimi N; default 500/max 5000 assenti.
- **Atteso:** A.4.3.
- **Impatto:** query errate per UI future/riepiloghi.
- **Incrementi:** B1-03/B1-04.
- **Azione:** implementare filtri e ordinamento, oppure rimuovere le opzioni dalla superficie finché non supportate.

#### P1-02 — `importEvents` non è atomico per batch

- **File/funzione:** `local-repository.js` `importEvents`.
- **Osservato:** loop di append; fallimento al secondo evento lascia il primo.
- **Atteso:** batch atomico o rifiuto esplicito con `UNSUPPORTED_VERSION`/`OPERATION_ABORTED` finché non c'è journal.
- **Impatto:** ledger parziale dopo errore.
- **Incrementi:** B1-03/B1-05/B1-06.
- **Azione:** usare `appendMany` transazionale con controllo duplicati, oppure non esporre import parziale.

#### P1-03 — Reset eventi fallito non aggiorna `lastError`/`flush`

- **File/funzione:** `local-repository.js` `reset` scope `events`, `clearEventStore`, `flush`.
- **Osservato:** `reset` `ok:false`, `lastError:null`, `flush` `ok:true`.
- **Atteso:** `lastError` `STORAGE_UNAVAILABLE`, `flush` `ok:false`.
- **Impatto:** errore di cancellazione non osservabile.
- **Incrementi:** B1-02/B1-03.
- **Azione:** registrare l'errore di `clearEventStore` in `lastError`.

#### P1-04 — `reset('all')` ignora il fallimento di rimozione device

- **File/funzione:** `local-repository.js` `reset` scope `all`.
- **Osservato:** `deviceRemoved:false` ma `ok:true`, `lastError:null`.
- **Atteso:** `ok:false` o errore esplicito se la rimozione è richiesta e fallisce.
- **Impatto:** device ID residuo dopo reset completo.
- **Incrementi:** B1-02/B1-03.
- **Azione:** includere `deviceRemoved` nel calcolo di `ok`, distinguendo “chiave assente” da “rimozione fallita”.

#### P1-05 — `exportText` ignora le opzioni e non valida `kind`

- **File/funzione:** `local-repository.js` `exportText`.
- **Osservato:** `exportText({kind:'full'})` restituisce un backup progress.
- **Atteso:** `VALIDATION_ERROR` per `full`/`events`.
- **Impatto:** chiamante può credere di aver esportato un full.
- **Incrementi:** B1-02/B1-03.
- **Azione:** accettare `options`, rifiutare `full`/`events`, mantenere sync.

#### P1-06 — `load` non segnala storage corrotto

- **File/funzione:** `storage.js` `createStore` init; `local-repository.js` `load`.
- **Osservato:** JSON corrotto → `defaultState()`, `lastError:null`.
- **Atteso:** fallback + `lastError`/warning; T-RC-04.
- **Impatto:** perdita silenziosa dei progressi, nessuna diagnosi.
- **Incrementi:** B1-02/B1-03.
- **Azione:** conservare l'errore di parsing nello store e propagarlo a `load`/`lastError`.

#### P1-07 — I wrapper `save*` non impongono il tipo evento

- **File/funzione:** `local-repository.js` `saveAttempt`…`saveConfidence`.
- **Osservato:** `saveAttempt` accetta `type:'learning_session'`.
- **Atteso:** A.4.2 (tipo specifico).
- **Impatto:** eventi classificati male.
- **Incrementi:** B1-03/B1-04.
- **Azione:** validare il tipo o documentare che i wrapper sono alias generici in B1-02.

### P2

- **P2-01** `eventStore.append` IDB fallita lascia l'evento in memoria e restituisce `ok:false`: evento visibile ma non durevole.
- **P2-02** `eventStore.clear` svuota la memoria prima della transazione IDB; se IDB fallisce, memoria e IDB divergono.
- **P2-03** `deleteMany` IDB non popola `missing`.
- **P2-04** `saveEvent` `options` (`idempotencyKey`, `clientSeq`) ignorate.
- **P2-05** `LearningService` logga gli errori evento solo in console, senza avviso UI.
- **P2-06** `importData` legacy accetta un v2 e ne ignora gli eventi; B1-06 dovrà rifiutarlo esplicitamente.
- **P2-07** `validateBackup` accetta `state` di qualsiasi forma; B1-05 dovrà validare.
- **P2-08** `normalizeState` elimina campi sconosciuti; B1-05 `extensions` non ancora implementato.
- **P2-09** contratto in `storage.js`: responsabilità miste e debito di separazione.
- **P2-10** package contract re-esporta da `assets`; non è autonomo fuori dalla build.

### P3

- **P3-01** `APP_ID`/`EVENTS_APP_ID` duplicati come costanti in `local-repository.js`.
- **P3-02** `flush().pending` è sempre `0`; il valore prima dell'attesa non viene riportato.
- **P3-03** `reset()` no-arg legacy non richiede `confirm`; documentare il rischio di chiamante futuro.
- **P3-04** `REPOSITORY_ERROR_CODES` include `NOT_FOUND` non usato in B1-02.

---

## 14. Confronto con A-01…A-49

| Finding | Stato audit |
|---|---|
| A-01, A-02, A-05, A-41 | Parzialmente indirizzati; P0-01/P1-06 mostrano che il contratto non è ancora pienamente comportamentale |
| A-03 | Parziale: `saveEvent` generico, envelope B1-04 |
| A-04 | Parziale: `exportData` async, `exportText` sync ma opzioni ignorate (P1-05) |
| A-06…A-15, A-44, A-48 | B1-04, non implementati |
| A-16…A-21, A-45 | B1-08/B3 |
| A-22…A-32, A-42, A-43, A-49 | B1-05/B1-06; `importEvents` parziale (P1-02) |
| A-33…A-40, A-46 | B2, invariati |
| A-47 | E2E verdi; package non coperto |

Nessun finding A viene dichiarato chiuso dall'audit.

---

## 15. Gap residui

1. Correggere i quattro P0 prima di qualsiasi altro incremento.
2. Aggiungere test per mutator/`replace` invalidi, import persist failure, flush failure, reset event failure, filtri eventi, exportText options, load corrotto.
3. Non implementare B1-04/B1-05 in questa fase; i gap legacy sono dichiarati.
4. Decidere se `importEvents` debba essere rimosso/limitato finché non esiste un batch atomico.
5. Separare in futuro il contratto da `storage.js` quando il service worker potrà essere aggiornato.
6. Documentare il rischio di `reset()` no-arg legacy.

---

## 16. Raccomandazione per B1-03

**B1-03 non può iniziare come suite di consolidamento finché i P0 non sono corretti.**

Sequenza raccomandata:

1. correggere P0-01 (validazione mutator/replace);
2. correggere P0-02 (importData persist failure);
3. correggere P0-03 (flush e conteggio scritture);
4. correggere P0-04 (UI reset `ok`);
5. aggiungere test di regressione B1-03 per ciascun P0;
6. affrontare P1-01…P1-07 come parte di B1-03/B1-04, senza anticipare B1-05.

B1-03 può iniziare **solo dopo** i P0. I P1 possono essere pianificati in B1-03, ma non devono essere nascosti da test verdi.

---

## 17. Giudizio finale

**REJECT.**

L'implementazione B1-02 è sostanzialmente presente e la suite dichiarata passa, ma l'audit indipendente ha trovato:

- due percorsi di perdita dati/falso successo nell'import e nel reset;
- un falso successo di `flush` su eventi falliti;
- un percorso che azzera lo stato con mutator/`replace` invalidi;
- filtri eventi non conformi;
- import eventi parziale;
- errori di reset non registrati.

Questi problemi non sono coperti dai 232 test verdi e sono incompatibili con i criteri P0 dell'audit. Non sono state apportate correzioni.

**B1-03: BLOCKED fino alla correzione dei P0.**
