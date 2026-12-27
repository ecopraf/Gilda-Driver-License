# Gilda 2.9.0 — B1-02a P0 Remediation Report

**Esito:** **READY FOR INDEPENDENT RE-AUDIT**
**Data:** 21 dicembre 2026
**Branch:** `feature/increment-a-2.9.0`
**HEAD iniziale:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`
**HEAD finale:** `9a27246b2d5c57e045f9213bb4aee19c032060d4` — nessun commit creato

---

## 1. Stato iniziale e finale

| Verifica | Iniziale | Finale |
|---|---|---|
| Branch | `feature/increment-a-2.9.0` | invariato |
| HEAD | `9a27246b2d5c57e045f9213bb4aee19c032060d4` | invariato |
| Working tree | B1-02 + documentazione preesistente | B1-02 + remediation + report |
| Modifiche preesistenti | Presenti | Preservate |
| Commit / push / PR | Assenti | Assenti |
| Deploy | Assente | Assente |

Il working tree conteneva già modifiche B1-02 e documentazione non tracciata di B1-01/B1-01a, audit post-Increment A, roadmap e audit indipendente B1-02. Non sono state ripristinate, sovrascritte, eliminate o riformattate.

---

## 2. File modificati in B1-02a

Codice:

| File | Intervento |
|---|---|
| `assets/js/core/storage.js` | Validazione della forma dello stato; rifiuto di `update`/`replace` invalidi; `importText` con rollback su persistenza fallita |
| `assets/js/storage/local-repository.js` | `lastError` con sorgente; error ledger per scritture evento; `flush` corretto; `importData` con errore e rollback |
| `assets/js/views/settings-backup.js` | Reset UI subordinato a `result.ok === true`; nessun reload su fallimento |

Test:

| File | Intervento |
|---|---|
| `tests/repository-semantics.test.js` | 8 test di regressione P0-01/P0-02/P0-03 |
| `tools/e2e.mjs` | 2 test E2E: reset UI fallito e import UI fallito |

Report:

- `docs/GILDA_B1_02A_P0_REMEDIATION_REPORT_2.9.0.md`

Nessun altro file è stato modificato. In particolare non sono stati toccati banca domande, contenuti, statistiche, quiz, scenari, esami, manifest, service worker, versioni, workflow, dipendenze o deployment.

---

## 3. P0-01 — update/replace non azzerano più lo stato

### Causa radice

`store.update` faceva:

```js
const result = mutator(draft);
state = normalizeState(result === undefined ? draft : result, now());
```

`normalizeState(null)`, `normalizeState('x')` e `normalizeState({ not: 'valid' })` restituivano `defaultState()`. `store.replace` faceva lo stesso con qualsiasi input. Non c'erano validazione, errore, `lastError` o blocco delle notifiche.

### Soluzione

In `assets/js/core/storage.js`:

- aggiunta `isStateShape(value)` che richiede un oggetto completo con le sezioni dello stato;
- `update` accetta `undefined` come “usa il draft”, ma rifiuta `null`, primitive, array e oggetti incompleti con `RepositoryError` `VALIDATION_ERROR`;
- `replace` rifiuta input non conformi con lo stesso errore;
- nessuna normalizzazione distruttiva viene eseguita prima del rifiuto.

In `assets/js/storage/local-repository.js`:

- `update`/`replace` catturano l'errore, lo registrano in `lastError` con sorgente `state` e lo rilanciano;
- un successivo aggiornamento valido può ripulire l'errore di stato.

### Test

- `update(() => null)` → `VALIDATION_ERROR`, stato invariato, nessuna notifica.
- `update(() => 'x')` → `VALIDATION_ERROR`, stato invariato.
- `update(() => 42)` e `update(() => [])` → rifiutati.
- `update(() => ({ not: 'valid' }))` → rifiutato.
- `replace({ not: 'valid' })` → rifiutato.
- Callback che lancia → stato invariato, nessuna notifica (test esistente).
- `update(() => undefined)` → nessuna modifica ai progressi.
- Successivo update valido → funziona.
- `lastError` → `VALIDATION_ERROR` dopo il rifiuto.

**Stato: FIXED AND TESTED**

---

## 4. P0-02 — importData non dichiara successo senza persistenza

### Causa radice

`store.importText` eseguiva:

```js
state = normalizeState(candidate, now());
persist();
notify();
return { ok: true, state };
```

`persist()` restituiva `false` in caso di quota o storage non disponibile, ma il risultato era ignorato. `LocalRepository.importData` restituiva quindi `ok:true` con lo stato solo in memoria. La UI mostrava successo e ricaricava.

### Soluzione

In `assets/js/core/storage.js`:

- `importText` conserva lo stato precedente;
- applica il nuovo stato, tenta `persist()`;
- se la persistenza fallisce:
  - ripristina lo stato precedente in memoria;
  - non notifica i subscriber;
  - restituisce `{ ok:false, code:'STORAGE_UNAVAILABLE', error, cause, state: previous }`;
- se riesce, notifica e restituisce `ok:true`.

In `assets/js/storage/local-repository.js`:

- `importData` converte l'errore in `RepositoryError` `STORAGE_UNAVAILABLE` o `IMPORT_ERROR`;
- valorizza `lastError` con sorgente `import`;
- su successo aggiorna `lastPersistedAt` e ripulisce l'errore di import;
- non introduce journal o recovery B1-05.

### Test

- Import valido con persistenza riuscita → `ok:true`, stato persistito e ricaricabile.
- Import con storage non disponibile/quota → `ok:false`, `STORAGE_UNAVAILABLE`, stato precedente preservato.
- Import malformato → `ok:false`, `IMPORT_ERROR`, stato precedente preservato.
- Nessuna notifica subscriber in caso di fallimento.
- `lastError` valorizzato.
- Import successivo valido → funziona.
- UI import: con `ok:false` mostra errore e non ricarica.

**Stato: FIXED AND TESTED**

### Limite residuo

Non esiste ancora una transazione unica tra localStorage e IndexedDB e non è stato introdotto il journal B1-05/B1-06. Il comportamento implementato è il più sicuro possibile senza anticipare quel sistema: lo stato precedente viene ripristinato e il fallimento viene dichiarato.

---

## 5. P0-03 — flush rileva gli errori delle scritture evento

### Causa radice

`enqueue` considerava completato qualsiasi task che risolveva:

```js
writeChain = run.then(
  () => { completedWrites += 1; lastWriteError = null; },
  ...
);
```

`saveEvent` restituiva `{ok:false}` senza lanciare. Il task risolveva, quindi:

- `completedWrites` aumentava;
- `lastWriteError` veniva azzerato;
- un successivo `update` riuscito cancellava `lastError`;
- `flush()` restituiva `ok:true` e `persisted:1`.

### Soluzione

In `assets/js/storage/local-repository.js`:

- ogni scrittura riceve una sequenza (`writeSeq`);
- gli errori vengono registrati in `writeErrors` con la sequenza;
- un risultato `{ok:false}` viene registrato come errore, non come successo;
- `successfulWriteSeqs` contiene solo scritture realmente riuscite;
- `lastError` ha una sorgente (`state`, `event`, `import`) e un successivo update di stato non cancella un errore evento;
- `flush()` cattura la sequenza al momento della chiamata, attende la catena, considera solo gli errori con `seq <= target`, restituisce `ok:false` se presenti e conta `persisted` solo dalle sequenze riuscite;
- gli errori riportati da un `flush` vengono rimossi dal ledger; un errore non ancora riportato resta disponibile;
- le scritture avviate dopo la chiamata non rientrano nel perimetro.

### Test

- Append riuscito + flush → `ok:true`, `persisted:1`.
- Append fallito + flush → `ok:false`, `persisted:0`, errore `STORAGE_UNAVAILABLE`.
- Append fallito + update riuscito + flush → `ok:false`, `persisted:0`, `lastError` resta evento.
- Fallimento intermedio + successo successivo nello stesso perimetro → `ok:false`, `persisted:1`, un errore.
- Due append riusciti → `ok:true`, `persisted:2`.
- Flush con scrittura pendente → attende, `persisted:1`.
- Fallimento già riportato, poi successo → nuovo flush `ok:true`, `persisted:1`.
- `lastError` non viene cancellato da un update di stato riuscito.

**Stato: FIXED AND TESTED**

### Limite residuo

La serializzazione è per istanza repository. Non c'è coordinamento cross-tab o cross-device e non è stato introdotto. Questo resta un limite dichiarato, non una garanzia di atomicità globale.

---

## 6. P0-04 — la UI di reset rispetta result.ok

### Causa radice

`assets/js/views/settings-backup.js` controllava solo `result.eventsCleared`. Se lo stato non veniva persistito ma gli eventi sì, mostrava “Progressi azzerati” e ricaricava.

### Soluzione

Il handler ora:

1. mostra errore e termina se `result.ok !== true`;
2. distingue il caso parziale `stateReset:true` + `eventsCleared:false`;
3. non esegue reload in caso di fallimento o esito parziale;
4. mostra il messaggio positivo e ricarica solo con `ok:true` e `eventsCleared:true`.

### Test

- Reset riuscito: test E2E esistente, messaggio positivo e reload invariati.
- `result.ok:false` con eventi cancellati: messaggio di errore, nessun reload, profilo invariato.
- `result.ok:false` con eventi non cancellati: messaggio parziale, nessun reload.
- Import UI fallito: messaggio di errore, nessun reload.
- Nessun errore console.

**Stato: FIXED AND TESTED**

---

## 7. Test di regressione introdotti

### Unit/statici — `tests/repository-semantics.test.js`

1. `P0-01 update e replace rifiutano input invalidi senza toccare stato o subscriber`
2. `P0-02 importData non dichiara successo se la persistenza fallisce e ripristina lo stato`
3. `P0-02 importData rifiuta un backup malformato senza modificare lo stato`
4. `P0-03 flush non conta come persistito un append evento fallito`
5. `P0-03 un update riuscito non cancella l’errore evento e flush resta fallito`
6. `P0-03 un fallimento intermedio non viene trasformato in successo da scritture successive`
7. `P0-03 flush conta solo le scritture realmente persistite`
8. `P0-03 flush riporta il fallimento già avvenuto e non lo nasconde con un successivo append`

### E2E — `tools/e2e.mjs`

1. `reset: la UI non dichiara successo se result.ok è false`
2. `import: la UI non dichiara successo se result.ok è false`

---

## 8. Risultati test e build

| Verifica | Risultato |
|---|---|
| Unit/static | **240/240 passati** |
| E2E | **16/16 passati** |
| Build Individual | **1171 file, 24 MB in `dist/`** |
| `git diff --check` | Pulito |
| Sintassi moduli modificati | OK |
| Isolamento bundle | Nessun `packages/`, `tests/`, `docs/`, `apps/` |
| Supabase / auth / workspace / Autoscuole | Nessun riferimento nel bundle |
| Service worker / manifest / versioni | Non modificati |
| Contratto nel bundle | Presente in `dist/assets/js/core/storage.js` |

Differenze rispetto ai riferimenti:

- unit/static: **240** invece di 232, per 8 test di regressione aggiunti;
- E2E: **16** invece di 14, per 2 test UI aggiunti;
- build: invariata a 1171 file/24 MB.

---

## 9. Finding P1/P2/P3 non affrontati

Non sono stati corretti e restano aperti:

- P1-01 filtri `listEvents`/`countEvents`;
- P1-02 atomicità batch `importEvents`;
- P1-03 `lastError` per reset eventi fallito;
- P1-04 fallimento rimozione device in `reset('all')`;
- P1-05 opzioni/validazione `exportText`;
- P1-06 storage corrotto in `load`;
- P1-07 tipo evento nei wrapper `save*`;
- P2/P3 dell'audit B1-02.

Nessun P1 è stato dichiarato risolto per effetto dei test verdi.

---

## 10. Rischi residui

1. **Validazione stretta dello stato**: `replace` richiede la forma completa; eventuali chiamanti futuri con stati parziali riceveranno `VALIDATION_ERROR`. È coerente con “sostituzione completa”, ma va documentato.
2. **Import senza journal**: il rollback dello stato è sicuro per `importData`, ma non esiste ancora compensazione eventi/stato di B1-05/B1-06.
3. **Flush per istanza**: la semantica è deterministica nella singola istanza; non è una garanzia cross-tab.
4. **Errori evento dopo flush**: un errore riportato viene rimosso dal ledger; resta in `lastError` fino a un flush riuscito o a una nuova operazione. È il comportamento documentato dai test.
5. **UI**: la protezione `result.ok` è nel handler di reset/import; altre schermate che usano il repository non sono state cambiate.

---

## 11. Conclusione

I quattro P0 sono corretti e coperti da test di regressione:

| Finding | Stato |
|---|---|
| P0-01 update/replace invalidi | **FIXED AND TESTED** |
| P0-02 importData falso successo | **FIXED AND TESTED** |
| P0-03 flush falso successo | **FIXED AND TESTED** |
| P0-04 UI reset ignora result.ok | **FIXED AND TESTED** |

**READY FOR INDEPENDENT RE-AUDIT.**

B1-03 non è stato iniziato. Nessun commit, push, pull, merge, rebase, cherry-pick, deploy, PR o modifica alla produzione è stato eseguito.
