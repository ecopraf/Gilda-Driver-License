# Gilda 2.9.0 — Second Independent Audit post B1-02a

**Esito:** **REJECT**
**Data:** 21 dicembre 2026
**Branch:** `feature/increment-a-2.9.0`
**HEAD:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`
**Oggetto:** verifica indipendente delle correzioni P0 B1-02a

---

## 1. Stato iniziale

| Verifica | Esito |
|---|---|
| Branch | `feature/increment-a-2.9.0` |
| HEAD | `9a27246b2d5c57e045f9213bb4aee19c032060d4` |
| HEAD atteso | Corrisponde |
| Working tree | B1-02 + B1-02a + documentazione non committata |
| Modifiche preesistenti | Preservate |
| Test dichiarati B1-02a | 240 unit/static; 16 E2E; build 1171 file |
| Correzioni applicate dall'audit | Nessuna |
| File creati dall'audit | Solo questo report |

Il working tree conteneva:

- modifiche B1-02 a storage, repository, factory, LearningService, event store e package contract;
- modifiche B1-02a a `assets/js/core/storage.js`, `assets/js/storage/local-repository.js`, `assets/js/views/settings-backup.js`;
- test B1-02/B1-02a in `tests/repository-semantics.test.js` e `tools/e2e.mjs`;
- documentazione B1-01/B1-01a, audit precedente, report B1-02/B1-02a, roadmap e audit post-Increment A.

Nessuna modifica è stata apportata durante l'audit. Non sono stati eseguiti commit, push, pull, merge, rebase, cherry-pick o deploy.

---

## 2. Metodologia

L'audit è stato condotto senza assumere corretti i report B1-02/B1-02a:

1. lettura integrale della specifica B1-01, decisioni B1-01a, report B1-02 e report B1-02a;
2. lettura diretta di `storage.js`, `local-repository.js`, `settings-backup.js`, `event-store.js`, factory, LearningService e test;
3. riproduzione dei quattro difetti originali con script diagnostici inline;
4. test di casi limite non coperti dalla suite: validazione profonda dello stato, import strutturalmente malformato, reset all con device removal fallita, errori multipli e flush consecutivi;
5. verifica browser reale del rollback `importData` con `localStorage` e reload;
6. esecuzione di unit/static, E2E, build, `git diff --check` e isolamento bundle.

Nessun test esistente è stato indebolito, rimosso o disabilitato. Nessun file applicativo è stato modificato.

---

## 3. File analizzati

Codice:

- `assets/js/core/storage.js`
- `assets/js/storage/local-repository.js`
- `assets/js/views/settings-backup.js`
- `assets/js/events/event-store.js`
- `assets/js/core/learning-service.js`
- `assets/js/storage/repository-factory.js`
- `assets/js/storage/identity.js`
- `assets/js/store.js`
- `packages/repository-contract/index.js`

Test:

- `tests/repository-semantics.test.js`
- `tests/repository-contract.test.js`
- `tests/repository.test.js`
- `tests/storage.test.js`
- `tests/learning-service.test.js`
- `tests/events.test.js`
- `tests/backup-contract.test.js`
- `tests/quality.test.js`
- `tests/data.test.js`
- `tests/build-isolation.test.js`
- `tools/e2e.mjs`

Documentazione:

- `docs/GILDA_POST_B1_02_INDEPENDENT_AUDIT_2.9.0.md`
- `docs/GILDA_B1_02_IMPLEMENTATION_REPORT_2.9.0.md`
- `docs/GILDA_B1_02A_P0_REMEDIATION_REPORT_2.9.0.md`
- `docs/GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md`
- `docs/GILDA_B1_01_TRACEABILITY_2.9.0.md`
- `docs/GILDA_B1_01_IMPLEMENTATION_PLAN_2.9.0.md`
- `docs/GILDA_B1_01A_DECISION_CLOSURE_2.9.0.md`
- ADR 0004 e revisione.

---

## 4. P0-01 — Validazione update/replace

### 4.1 Comportamento verificato

I casi originari sono corretti:

| Caso | Esito |
|---|---|
| `update(() => null)` | `VALIDATION_ERROR`, stato invariato |
| `update(() => 'x')` | `VALIDATION_ERROR`, stato invariato |
| `update(() => 42)` | `VALIDATION_ERROR`, stato invariato |
| `update(() => [])` | `VALIDATION_ERROR`, stato invariato |
| `update(() => ({not:'valid'}))` | `VALIDATION_ERROR`, stato invariato |
| `replace({not:'valid'})` | `VALIDATION_ERROR`, stato invariato |
| Callback che lancia | eccezione, stato invariato, nessuna notifica |
| `update(() => undefined)` | progressi invariati; aggiornamento temporale normale |
| Update valido successivo | funziona |

Le notifiche subscriber non vengono emesse per gli input rifiutati. `lastError` viene valorizzato con `VALIDATION_ERROR`.

### 4.2 Problema residuo: validazione solo superficiale — P0

La validazione `isStateShape` controlla solo la presenza e il tipo delle sezioni top-level. Non valida i tipi interni.

Riproduzione:

```js
repository.update((state) => {
  state.profile.name = 123;
  state.lessons.L01 = { status: 'boh' };
});
```

Con stato precedente:

```text
profile.name = 'Gilda'
lessons.L01.status = 'done'
```

il risultato osservato è:

```text
profile.name = ''
lessons.L01.status = 'started'
lastError = null
```

Il mutator non lancia, restituisce `undefined`, e la normalizzazione distrugge silenziosamente il profilo e lo stato della lezione. Lo stesso accade con:

```js
repository.replace({
  ...repository.state,
  profile: { ...repository.state.profile, name: 123 },
  lessons: { L01: { status: 'boh' } }
});
```

L'operazione viene accettata e i dati vengono normalizzati/azzerati.

### 4.3 Problema residuo: `replace` rifiuta stati legacy non normalizzati — P1

Un oggetto legacy 2.0.2 con `profile`, `questionStats` e `sessions`, ma senza le sezioni aggiunte successivamente, viene rifiutato da `replace` con `VALIDATION_ERROR`.

`importText` continua invece a normalizzarlo correttamente. Non c'è un chiamante 2.8.2 di `replace` con dati legacy, ma la compatibilità futura va documentata o gestita con `normalizeState` prima della validazione.

### 4.4 Stato P0-01

**PARTIALLY FIXED**

- Rifiuto degli input top-level invalidi: FIXED.
- Nessun fallback a `defaultState()` per `null`/primitive/array: FIXED.
- Validazione dei tipi interni: **NOT FIXED**.
- Perdita silenziosa di campi con tipi errati: **P0 residuo**.
- `replace` con stato legacy grezzo: P1.

---

## 5. P0-02 — Import e persistenza

### 5.1 Percorso di persistenza

Il percorso `importData` → `importText` → `persist` è stato verificato.

Con storage reale del browser e `Storage.prototype.setItem` che lancia su `gdl.state.v1`:

```text
prima: profile.name = 'Prima'
importData: ok=false, code=STORAGE_UNAVAILABLE
stato in memoria: profile.name = 'Prima'
lastError: STORAGE_UNAVAILABLE
dopo reload: profile.name = 'Prima'
```

Il rollback in memoria e la conservazione dello stato persistente sono corretti. Non c'è notifica di successo né reload.

### 5.2 Import malformato strutturalmente — P0

`store.importText` accetta qualsiasi oggetto con una chiave nota dello stato. Non valida la completezza dello schema.

Riproduzione:

```js
const result = await repository.importData({
  app: 'gilda-drive-license',
  state: { lessons: {} }
});
```

Con progressi precedenti:

```text
prima: profile.name = 'Prima', lessons = ['L01']
result.ok = true
dopo: profile.name = '', lessons = []
```

L'import dichiara successo e cancella i progressi precedenti. Anche `validateBackup` restituisce `ok:true` per lo stesso input, perché controlla solo `app` e la presenza di `state` come oggetto.

Questo è un percorso di perdita dati non coperto dai test B1-02a: il test “backup malformato” copre JSON non valido e app diversa, non uno stato strutturalmente incompleto.

### 5.3 Stato P0-02

**PARTIALLY FIXED**

- Falso successo su persistenza fallita: FIXED.
- Ripristino dello stato precedente: FIXED.
- Nessuna notifica di successo sul fallimento: FIXED.
- Validazione di un backup strutturalmente incompleto: **NOT FIXED**.
- Perdita di progressi con import malformato: **P0 residuo**.

---

## 6. P0-03 — Coda eventi, error ledger e flush

### 6.1 Verifiche effettuate

Sono stati verificati:

1. evento persistito correttamente;
2. evento fallito con `{ok:false}`;
3. evento fallito seguito da update di stato riuscito;
4. due eventi riusciti e uno fallito in mezzo;
5. più eventi tutti riusciti;
6. flush con scritture pendenti;
7. flush seguito da nuova scrittura;
8. due flush consecutivi;
9. errore seguito da scrittura successiva;
10. più errori in sequenza;
11. append che genera eccezione.

### 6.2 Risultati

- `saveEvent` riuscito → `flush` `ok:true`, `persisted` corretto.
- `append` `{ok:false}` → `flush` `ok:false`, `persisted:0`, errore `STORAGE_UNAVAILABLE`.
- Append fallito + update riuscito → `lastError` resta evento; `flush` `ok:false`, `persisted:0`.
- Fallimento intermedio + successo successivo → `flush` `ok:false`, `persisted:1`, un errore.
- Più errori → primo flush `ok:false`, secondo flush `ok:true` dopo l’acknowledgement; nessun errore storico permanente.
- Append che lancia → errore registrato, `flush` `ok:false`.
- Flush con scritture pendenti → attende; `persisted` corretto.
- Flush con nuova scrittura avviata dopo la chiamata → il nuovo evento non altera il risultato del primo flush.

La distinzione tra `lastError` e ledger è coerente per gli eventi. Un update di stato riuscito non cancella un errore evento.

### 6.3 Stato P0-03

**FIXED**

Residui P1 già noti, non introdotti da B1-02a:

- `reset('events')` fallito non valorizza `lastError`;
- il ledger eventi non viene azzerato da un reset eventi riuscito;
- `flush` non considera errori di import o di reset non-event.

---

## 7. P0-04 — UI reset

### 7.1 Comportamento verificato

La UI ora controlla `result.ok`:

- reset riuscito → messaggio positivo e reload;
- `ok:false` → messaggio di errore, nessun reload;
- `stateReset:true` + `eventsCleared:false` → messaggio parziale, nessun reload;
- `stateReset:false` + `eventsCleared:false` → messaggio di errore eventi, nessun reload;
- import `ok:false` → messaggio di errore, nessun reload.

I test E2E dedicati passano.

### 7.2 Problema residuo: `reset('all')` con device removal fallita — P1/P0-04

Il repository restituisce ancora `ok:true` se la rimozione di `gdl.device.v1` fallisce.

Riproduzione:

```text
reset({scope:'all', confirm:true})
→ ok: true
→ deviceRemoved: false
→ lastError: null
→ gdl.device.v1: 'dev-1'
```

La UI, se un domani esporrà lo scope `all`, mostrerebbe successo e ricaricherebbe perché `ok:true`. La protezione `result.ok` è corretta, ma il risultato del repository non lo è. Questo è il finding P1-04 già noto, non corretto da B1-02a.

### 7.3 Stato P0-04

**PARTIALLY FIXED**

- UI che ignora `result.ok`: FIXED.
- Messaggi di errore/parziali: FIXED.
- Nessun reload su fallimento: FIXED.
- `reset('all')` con device removal fallita: **NOT FIXED**; il repository continua a dichiarare successo.

---

## 8. Regressioni e compatibilità

### 8.1 Funzionalità didattiche

Le correzioni non hanno modificato:

- algoritmo didattico;
- banca domande;
- quiz;
- scenari;
- esami;
- formule statistiche;
- contenuti.

La suite esistente su questi ambiti passa.

### 8.2 Dati 2.8.2

`normalizeState` e `importText` continuano a migrare lo stato 2.0.2 senza `scenarioStats`.

Tuttavia:

- `replace` con stato legacy grezzo viene rifiutato (P1);
- l’import di uno stato strutturalmente incompleto viene accettato e può cancellare i progressi (P0).

### 8.3 Bundle

Verificato: nessun `packages/`, `tests/`, `docs/`, `apps/`, Supabase, auth, workspace o Autoscuole in `dist/`. Manifest, service worker e versioni non modificati.

---

## 9. Test eseguiti

| Verifica | Risultato |
|---|---|
| `npm test` | **240/240 passati** |
| `npm run test:e2e` | **16/16 passati** |
| `npm run build` | **1171 file, 24 MB** |
| `git diff --check` | Pulito |
| Isolamento Individual | Conforme |
| Browser reale `importData` + reload | Stato precedente preservato |
| Test diagnostici inline P0-01/P0-02/P0-04 | Hanno riprodotto i residui P0/P1 |

I test verdi non coprono:

- validazione dei tipi interni dello stato;
- import di uno stato strutturalmente incompleto;
- `reset('all')` con device removal fallita;
- compatibilità di `replace` con stato legacy grezzo.

---

## 10. Finding classificati

### P0 — residui / nuovi critici

| ID | Severità | File/funzione | Comportamento | Impatto |
|---|---|---|---|---|
| P0-01R | P0 | `storage.js` `isStateShape`, `normalizeState`; `local-repository.js` `update`/`replace` | Tipi interni errati vengono normalizzati silenziosamente | Perdita di profilo, lezioni e altri dati |
| P0-02R | P0 | `storage.js` `importText`; `local-repository.js` `importData` | Backup con `state` incompleto viene accettato e sostituisce i progressi | Cancellazione dei progressi esistenti |
| P0-04R | P1 | `local-repository.js` `reset` scope `all` | `ok:true` con `deviceRemoved:false` | Falsa conferma del reset completo; device ID residuo |

### P1

| ID | File/funzione | Comportamento |
|---|---|---|
| P1-A | `storage.js` `replace` / `isStateShape` | Rifiuta stati legacy grezzi che `importText` normalizzerebbe |
| P1-B | `local-repository.js` `reset('events')` | Fallimento `clear` non valorizza `lastError`/`flush` |
| P1-C | `local-repository.js` `reset('all')` | `deviceRemoved:false` non incide su `ok` |
| P1-D | `settings-backup.js` reset handler | `sessionStorage` viene svuotato prima di sapere se il reset è riuscito |
| P1-E | `storage.js` `importText` / `validateBackup` | Validazione legacy solo superficiale |

### P2/P3

- `flush` non considera errori di import/reset non-event.
- `lastError` può restare un errore import dopo un’operazione riuscita non correlata.
- `eventStore.append` fallback in memoria con `ok:false` (P2 già noto).
- `listEvents` filtri/ordine/limite (P1 già noto, non aggravato).
- `importEvents` non atomico (P1 già noto, non aggravato).
- Contratto in `storage.js` (P2 già noto).
- `reset()` no-arg legacy (P2/P3 già noto).

---

## 11. Confronto con gli obiettivi B1-02a

| P0 | Esito |
|---|---|
| P0-01 update/replace invalidi | **PARTIALLY FIXED** — input top-level sì; tipi interni no |
| P0-02 importData falso successo | **PARTIALLY FIXED** — persistenza sì; validazione strutturale no |
| P0-03 flush falso successo | **FIXED** |
| P0-04 UI reset result.ok | **PARTIALLY FIXED** — UI sì; `reset('all')` device sì/no |

---

## 12. Raccomandazione

Prima di B1-03:

1. validare profondamente lo stato in `update`/`replace` o rifiutare i campi interni non conformi;
2. validare la completezza dello schema in `importText`/`importData` prima di sostituire lo stato;
3. includere `deviceRemoved` nel risultato `ok` di `reset('all')` e valorizzare `lastError`/errore parziale;
4. aggiungere test di regressione per i tre punti;
5. decidere esplicitamente se `replace` deve accettare stati legacy grezzi o solo stati normalizzati.

I P1/P2 già noti non devono essere corretti incidentalmente in questa fase, ma P0-01R e P0-02R sono bloccanti.

---

## 13. Conclusione

**REJECT.**

Le correzioni B1-02a hanno risolto il percorso di persistenza di `importData`, il conteggio di `flush` e il controllo `result.ok` della UI. Non hanno però eliminato tutte le modalità di perdita dati:

- uno stato formalmente valido ma con tipi interni errati viene normalizzato silenziosamente;
- un backup strutturalmente incompleto viene accettato e cancella i progressi;
- `reset('all')` può restituire successo senza rimuovere il device ID.

**B1-03: BLOCKED.**

Nessuna correzione è stata apportata durante questo audit. Il working tree è stato preservato; è stato creato solo questo report.
