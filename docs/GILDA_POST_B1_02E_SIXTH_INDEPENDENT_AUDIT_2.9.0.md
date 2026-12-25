# Gilda 2.9.0 — Sixth Independent Audit

## B1-02e Safe Recovery and Repository Boundary

**Audit type:** read-only independent verification  
**Data audit:** 8 dicembre 2026  
**Repo:** `ecopraf/Gilda-Driver-License`  
**Branch verificato:** `feature/increment-a-2.9.0`  
**HEAD verificato:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`  
**Esito:** **REJECT — B1-03 BLOCKED**

---

## 1. Stato iniziale di branch, HEAD e working tree

### Verifica eseguita

```text
git branch --show-current
feature/increment-a-2.9.0

git rev-parse HEAD
9a27246b2d5c57e045f9213bb4aee19c032060d4
```

### Working tree

Il working tree era già sporco all'inizio dell'audit:

- **20 file modificati unstaged**;
- **21 file non tracciati** prima della creazione di questo report;
- **nessuna modifica staged**;
- `dist/`, `node_modules/`, `.agent_tmp/` e `tools/__pycache__/` presenti come artefatti ignorati.

Non ho eseguito:

- `git reset`;
- `git clean`;
- `git stash`;
- checkout distruttivi;
- ripristino automatico di file;
- commit, push, PR, merge, rebase o deploy.

Le modifiche B1-02/B1-02a/B1-02b/B1-02c/B1-02d/B1-02e sono state preservate.

### Diff rispetto alla baseline

`git diff --stat` riportava 20 file modificati, 1.952 inserzioni e 241 cancellazioni. I file non tracciati includevano i report B1-01/B1-02, i test recovery/boundary e `assets/js/views/recovery.js`.

### Artefatti generati durante l'audit

`npm run build` ha rigenerato `dist/` (1172 file, 24 MB). `dist/` è ignorato da Git; non è stato ripristinato né committato. I comandi di test e build non hanno modificato file tracciati.

---

## 2. Sintesi del quinto audit e dei finding

Il quinto audit aveva emesso **REJECT — B1-03 BLOCKED** per:

| ID | Finding | Stato dichiarato B1-02e |
|---|---|---|
| P0-D1 | Recovery localStorage perdeva il raw e i campi invalidi; `markOpen()` scriveva subito | dichiarato risolto |
| P1-D2 | `loadWarnings` non visibile nella UI | dichiarato risolto |
| P1-C1 | `repository.update`/`replace`/`importData`/`reset` restituivano stato interno mutabile | dichiarato risolto |
| P1-C2 | `store.state` e `window.__GDL__.store` consentivano bypass | dichiarato risolto |
| P2-D3 | Unknown nested non preservati | dichiarato risolto tramite raw |
| P2-D4 | Nessuna UI di recovery | dichiarato risolto |

La verifica indipendente conferma che **molte** di queste correzioni funzionano, ma non chiude il P0 in tutti i percorsi di recovery.

---

## 3. Architettura recovery verificata

### 3.1 Bootstrap corrente

Il flusso reale in `assets/js/core/storage.js` è:

```text
createStore()
  -> probe storage
  -> lettura raw della chiave gdl.state.v1
  -> JSON.parse
  -> validateState
  -> readRecovery('gdl.recovery.v1')
  -> se raw invalido:
       crea/quarantena un record con raw esatto
       scrive la quarantena
       verifica read-back della quarantena
  -> costruisce stato di fallback solo in memoria
  -> buildRecovery()
       active = recoveryItems.length > 0
                || quarantineCorrupt
                || (rawIsInvalid && !quarantinePersisted)
       writeBlocked = active
```

`assets/js/main.js` esegue:

```text
boot()
  if (store.recovery?.active)
     renderRecoveryView()
     return
  await loadData()
  markOpen()
  initChrome()
  router
  registerServiceWorker()
  window.__GDL__ = Object.freeze(...)
```

`markOpen()` in `assets/js/store.js` controlla nuovamente `store.recovery?.active` e restituisce `false` senza scrivere.

### 3.2 Garanzia principale

Per il percorso **normale di primo avvio con stato invalido**:

- la chiave `gdl.state.v1` non viene sovrascritta;
- il raw esatto viene scritto in `gdl.recovery.v1`;
- la scrittura viene verificata con read-back;
- `markOpen`, `loadData`, router, onboarding e service worker non vengono eseguiti;
- `update`, `replace`, `reset`, `resetLearningData`, `importText`, `exportData` e `removeKey` sulla chiave di stato sono bloccati;
- la UI di recovery consente export, copia, recupero parziale e accettazione esplicita.

Questa parte è **verificata** e funziona nei test unitari, E2E e nelle prove browser isolate.

---

## 4. Analisi crash/interruption

Sono stati analizzati i dodici scenari richiesti. Le due chiavi sono:

```text
S = gdl.state.v1
Q = gdl.recovery.v1
```

| # | Scenario | Stato S | Stato Q | Comportamento al reload | Perdita raw? |
|---|---|---|---|---|---|
| 1 | Interruzione prima della scrittura Q | raw originale | assente | il nuovo boot rileva l'invalidità e riprova Q | No |
| 2 | Interruzione durante scrittura Q | raw originale | record atomico precedente o nuovo | `localStorage.setItem` è atomico per chiave; il boot rilegge Q | No |
| 3 | Q scritta, read-back non eseguito | raw originale | record presente | il boot successivo legge Q e attiva recovery | No |
| 4 | Q scritta, flag recovery non inizializzato | raw originale | record presente | il flag viene ricostruito da `readRecovery` al boot | No |
| 5 | Reload immediato dopo il rilevamento | raw originale | record presente | recovery attiva, nessuna scrittura su S | No |
| 6 | Chiusura browser durante il recovery | raw originale oppure stato recuperato già verificato | raw originale | il boot rilegge Q; il raw resta disponibile | No, salvo il caso P0-02E-01 descritto sotto |
| 7 | Reload dopo `applied_partial` | stato normalizzato valido | raw originale, `applied_partial` | recovery attiva, `canAccept` disponibile; il raw è ancora in Q | No, se S esiste ancora |
| 8 | Reload dopo `write_failed` | raw originale | raw originale | `canApply` disponibile; nessuna cancellazione | No |
| 9 | Reload dopo `applied_unclean` | stato recuperato valido | raw originale, stato non aggiornato | recovery attiva; il raw resta in Q | No |
| 10 | Fallimento rimozione Q | stato recuperato valido | Q ancora presente | `applied_unclean`/`cleanup_failed`; il raw resta | No |
| 11 | Q presente ma S ancora intatto | raw originale | record presente | recovery attiva; nessuna scrittura automatica | No |
| 12 | S aggiornato ma Q ancora presente | stato valido | raw originale | recovery attiva; accettazione esplicita richiesta | No, salvo il caso P0-02E-01 |

### Eccezione critica

Lo scenario 7/12 non è sicuro quando **S viene rimosso o corrotto dopo `applied_partial` e prima di `acceptRecovery`**. In quel caso `createStore` non rileva `rawIsInvalid` (S è assente) e `acceptRecovery` valida solo lo stato in memoria, non quello persistito. La quarantena viene rimossa e il raw originale viene perso. Questo è il finding **P0-02E-01**.

---

## 5. Integrità raw e quarantena

### 5.1 Verifiche superate

- **Raw esatto**: la stringa viene conservata senza parse/stringify.
- **Unicode**: nomi con emoji e caratteri accentati restano identici nel raw e nella quarantena.
- **Stringa vuota**: viene conservata; `malformed: true`; recovery automatico non offerto.
- **JSON malformato**: `{payload-non-json` resta identico; la UI lo dichiara non recuperabile automaticamente.
- **Payload grande**: un payload di circa 400 KB resta identico in memoria e in quarantena.
- **Deduplicazione**: lo stesso raw non viene duplicato a ogni reload.
- **Più quarantene**: un nuovo raw viene preposto e la quarantena precedente resta presente.
- **Metadati**: chiave, timestamp, versione app, errori e warning sono conservati.
- **Record illeggibile**: un JSON di quarantena non valido produce `quarantineCorrupt: true` e blocca le scritture.
- **Quarantena non sovrascritta**: una quarantena precedente non viene sostituita da una nuova voce.

### 5.2 Finding: record incompleti ignorati

`readRecovery` filtra silenziosamente le voci che non hanno `raw` stringa:

```js
return { ok: true, items: clone(parsed.items.filter(
  (item) => isPlainObject(item) && typeof item.raw === 'string'
)) };
```

Con uno stato valido e una quarantena:

```json
{"version":1,"items":[]}
```

oppure:

```json
{"version":1,"items":[{"foo":"bar"}]}
```

il risultato è:

```text
store.recovery === null
loadWarnings === []
scritture normali consentite
```

La quarantena incompleta/corrotta viene quindi ignorata, in contrasto con il requisito «una quarantena illeggibile non può essere ignorata silenziosamente». Il finding è **P1-02E-02**. Non ho osservato perdita del raw in questo caso, perché le voci filtrate non contenevano un raw valido; il problema è di integrità e di blocco delle scritture.

### 5.3 Deduplicazione

La deduplicazione per `key + raw` è corretta per evitare duplicati al reload. Non sovrascrive una quarantena precedente con raw diverso. Un caso limite P3 resta quando la stessa entry è già `applied_partial`: un nuovo stato invalido con lo stesso raw non crea una nuova entry pending, quindi `canApply` e `canAccept` possono diventare entrambi `false`; il raw resta esportabile ma non è recuperabile dalla UI senza intervento manuale.

---

## 6. Fallimenti di storage

Sono state eseguite prove in memoria con storage reale simulato.

| Scenario | S dopo il fallimento | Q dopo il fallimento | Risultato |
|---|---|---|---|
| quota sulla quarantena | raw originale identico | assente | `quarantine_write_failed`; scritture bloccate; raw esportabile |
| quota sullo stato recuperato | raw originale identico | raw originale presente | `write_failed`; quarantena intatta |
| `QuotaExceededError` sullo stato | raw originale identico | raw originale presente | `write_failed`; quarantena intatta |
| read-back diverso | raw originale ripristinato | raw originale presente | `write_failed`; nessuna cancellazione |
| rimozione Q fallita | stato recuperato valido | Q presente | `applied_unclean`/`cleanup_failed`; raw conservato |
| storage non disponibile | nessuna scrittura | non leggibile | nessuna scrittura distruttiva |
| eccezione `getItem` | raw non letto | non letto | `available: false`; nessuna scrittura |

### Finding critico: `acceptRecovery` non verifica S persistito

`acceptRecovery` esegue:

```js
const errors = validateState(state, { requireCanonical: true });
if (errors.length) return ...;
removeRecoveryItem(target);
```

Non esegue `storage.getItem(key)`, non verifica che S esista, non rilegge il payload persistito e non confronta lo stato in memoria con quello salvato.

Prova riprodotta:

```text
1. recovery parziale applicato
2. S = stato normalizzato valido
3. Q contiene il raw originale, status applied_partial
4. reload
5. localStorage.removeItem('gdl.state.v1')
6. store.acceptRecovery()
```

Risultato:

```text
acceptRecovery: { ok: true, status: 'accepted' }
gdl.state.v1: assente
gdl.recovery.v1: assente
reload successivo: stato default, nessuna recovery
```

Il raw originale è quindi perso. Lo stesso accade se S viene corrotto o sostituito da un'altra scheda dopo il reload. Il finding è **P0-02E-01**.

---

## 7. Verifica UI recovery

La UI reale è stata verificata con E2E browser e con prove isolate.

### Funziona

- mostra il titolo «Recupero dei dati locali»;
- spiega che i dati originali sono conservati;
- mostra gli errori `state.profile.foo`;
- esporta il raw esatto: il download è stato confrontato byte-testo con `localStorage.getItem('gdl.state.v1')`;
- consente la copia;
- offre «Tenta recupero»;
- dopo il recupero parziale mostra lo stato parziale;
- offre «Accetta recupero parziale» solo dopo `applied_partial`;
- non offre il recupero automatico per JSON malformato;
- non mostra un toast generico al posto del flusso;
- non espone `window.__GDL__` durante il recovery;
- il raw originale resta in quarantena dopo il recupero parziale.

### Limiti UI

- `canApply` è `true` anche per raw JSON primitivi o array; il pulsante «Tenta recupero» appare, ma `recover()` restituisce poi `unrecoverable`. È un problema di UX P2, non di perdita dati.
- una quarantena con voci incomplete non produce alcuna schermata, perché `readRecovery` le filtra e `recovery` resta `null` (P1-02E-02).
- dopo `applied_unclean` la UI viene ridisegnata e lo stato iniziale può non mostrare il messaggio di errore precedente; non viene però dichiarato un successo.
- il pulsante di accettazione è disponibile anche quando S è stato rimosso esternamente, perché `canAccept` non verifica S persistito (P0-02E-01).

---

## 8. Verifica repository boundary

### 8.1 API verificate

Sono state verificate:

```text
state, load, update, replace, reset,
importData, importText, exportData, exportText,
listEvents, exportEvents, deleteEvents,
eventStore.append, appendMany, all, get, exportAll,
subscribe, recovery, loadWarnings, lastError, identity
```

### 8.2 Isolamento verificato

I test unitari B1-02e e le prove indipendenti confermano:

- `repository.state` è una copia;
- `repository.load()` restituisce una copia;
- `update` restituisce una copia;
- `replace` restituisce una copia e non condivide l'input;
- `importData` restituisce una copia sia in successo sia in errore;
- `reset` restituisce una copia;
- `exportData`/`exportText` non espongono stato interno;
- `listEvents`, `exportEvents`, `eventStore.all`, `eventStore.get` restituiscono copie;
- `eventStore.append` clona l'evento in input;
- i subscriber ricevono copie;
- `store.state`, `store.update`, `store.replace`, `store.importText`, `store.reset`, `store.exportData` restituiscono copie;
- `identity` è congelata;
- `lastPersistedAt` è primitivo;
- gli errori strutturati non contengono riferimenti mutabili allo stato interno.

I vecchi casi dell'audit sono chiusi:

```text
update result mutation bypasses? no
import result mutation bypasses? no
events result mutation bypasses? no
```

### 8.3 Finding: reset/delete eventi durante recovery

`assets/js/storage/local-repository.js` non controlla `store.recovery.active` all'inizio di `reset`. Per gli scope `legacy` e `all` esegue:

```js
const events = await clearEventStore();
const state = store.resetLearningData(); // oppure store.reset()
```

`store.resetLearningData()`/`store.reset()` lancia `INTEGRITY_ERROR`, ma **gli eventi sono già stati cancellati**. Per `reset({scope:'events'})` la cancellazione riesce direttamente; `deleteEvents()` cancella ugualmente.

Prova riprodotta:

```text
stato invalido con recovery attiva
eventi presenti: 1
repository.reset({scope:'all', confirm:true})
  -> throw INTEGRITY_ERROR
eventi dopo: 0
stato raw dopo: invariato
recovery: ancora attiva
```

Lo stesso vale per `reset()` legacy e per `reset({scope:'events'})`. È una perdita di dati del ledger eventi durante il recovery. Finding **P1-02E-01**.

### 8.4 Async e concorrenza

I test esistenti coprono code di scrittura, `flush`, persistenza e notifiche. Le copie restituite non condividono riferimenti con stati successivi. Non ho trovato una condivisione diretta tra risultato e stato interno.

Resta il problema concorrente di `acceptRecovery`: una mutazione esterna di S tra il reload e l'accettazione non viene rilevata (P0-02E-01).

---

## 9. Verifica superfici globali

### 9.1 `window.__GDL__`

In produzione l'oggetto è:

```js
const isLocalHost = ['127.0.0.1', 'localhost', '::1'].includes(window.location.hostname);
const isE2E = isLocalHost && new URLSearchParams(window.location.search).has('e2e');
const diagnostics = { data, router, bankInfo, repository };
if (isE2E) Object.assign(diagnostics, { store, eventStore });
window.__GDL__ = Object.freeze(diagnostics);
```

Verifica E2E reale:

```text
hasGdl: true
hasStore: false
hasEventStore: false
hasRepository: true
frozen: true
```

Quindi una build pubblicata non espone `store` o `eventStore` mutabili, anche con `?e2e` su un hostname di produzione.

### 9.2 Freeze non profondo

`Object.freeze(diagnostics)` è solo superficiale:

- `window.__GDL__.repository` è un oggetto mutabile;
- `window.__GDL__.data` e `window.__GDL__.router` sono mutabili;
- i metodi del repository possono essere sostituiti nella pagina.

Non ho trovato un percorso che trasformi questa mutazione in una modifica dello stato interno: `repository.state` è una copia e l'app usa i moduli importati, non il riferimento globale. È un rischio teorico/diagnostico **P2-02E-02**, non un bypass effettivo.

### 9.3 Moduli interni

`assets/js/store.js` esporta `store` ed `eventStore`. I moduli applicativi li importano per letture e per API controllate. Non ho trovato scritture dirette a `localStorage` per i progressi fuori da `core/storage.js`; `views/settings-app.js` legge solo la dimensione di `gdl.state.v1`; `db.js` gestisce la banca importata, non lo stato utente.

Classificazione:

| Superficie | Classificazione |
|---|---|
| `store.state` | API interna controllata, copia difensiva |
| `store.update`/`replace` | API interna validata |
| `store.removeKey` | rischio teorico; può rimuovere `gdl.recovery.v1` durante recovery, ma non è usato dalla UI |
| `eventStore` import | API interna controllata |
| `window.__GDL__.repository` | API pubblica controllata |
| `window.__GDL__.data/router` | diagnostica non-state |
| `window.__GDL__.store/eventStore` | assente in produzione; solo host locale + `?e2e` |

---

## 10. Verifica service worker e PWA

### 10.1 Coerenza del service worker

Verifica indipendente:

```text
expected_version: 2.8.2-a7dfebbb16
service_worker_version: 2.8.2-a7dfebbb16
coherent: true
file_count: 1166
core_count: 1166
main_in_core: true
recovery_in_core: true
core_set_matches: true
```

Il service worker:

- contiene `assets/js/main.js`;
- contiene `assets/js/views/recovery.js`;
- ha 1166 risorse in precache;
- corrisponde ai sorgenti correnti;
- non è stato rigenerato durante questo audit.

### 10.2 Versione 2.8.2

`package.json`, `data/config/app.json` e `assets/js/core/app-meta.js` sono coerenti su `2.8.2`; `manifest.json` e la versione applicativa non hanno diff. La branch è `feature/increment-a-2.9.0`, ma la versione applicativa non è stata alzata, coerentemente con la strategia B1-02d. Non è un finding di per sé.

### 10.3 Finding: vecchio bootstrap e cache PWA

Il service worker usa:

```text
navigazione: networkFirst
asset JS/CSS: cacheFirst
```

`index.html` carica:

```html
<script type="module" src="./assets/js/main.js"></script>
```

senza hash o query di versione.

Un utente che ha già installato la PWA 2.8.2 e ha una cache precedente può ricevere:

1. il nuovo `index.html` dal network;
2. il vecchio `assets/js/main.js` dalla cache `cacheFirst`;
3. il vecchio bootstrap, che chiama `markOpen()` prima di qualsiasi codice B1-02e;
4. la sovrascrittura del raw prima che il nuovo `recovery.js` venga caricato.

Evidenza statica:

```text
service-worker.js HEAD: VERSION = "2.8.2-ebea8064f2"
service-worker.js B1-02e: VERSION = "2.8.2-a7dfebbb16"

git show HEAD:assets/js/main.js
  markOpen() alla riga 98
  window.__GDL__ = { store, ... } alla riga 142

git show HEAD:assets/js/core/storage.js
  createStore() normalizza e markOpen() persiste

service-worker.js
  cacheFirst() per gli asset
  networkFirst() per la navigazione
```

Il nuovo service worker `skipWaiting()`/`clients.claim()` non ricarica la pagina già aperta; il vecchio `main.js` non ha il listener `controllerchange` del nuovo codice. La prima apertura dopo il deploy può quindi eseguire il vecchio bootstrap. Se lo stato locale è invalido in quel momento, il raw viene sovrascritto prima che la nuova quarantena esista.

Questo è il finding **P1-02E-03**, bloccante per il criterio esplicito «la compatibilità PWA può causare scritture distruttive da codice precedente». La correzione richiesta è una strategia di aggiornamento che impedisca al vecchio bootstrap di eseguire prima del nuovo codice, ad esempio URL degli asset versionati/cache-busted, `networkFirst` per i moduli JS critici, oppure un pre-boot guard versionato servito dal nuovo HTML.

---

## 11. Regressioni e compatibilità

Le verifiche automatiche sono verdi:

- backup legacy 2.7.1 con metadati importabile;
- backup moderni incompleti rifiutati;
- versioni future rifiutate;
- date ISO UTC rigorose;
- schema ricorsivo;
- `unknownKeys`;
- `extensions` JSON-safe;
- reset e `statePersisted`;
- warning di import visibili;
- isolamento Individual;
- nessuna dipendenza Supabase/Autoscuole/cloud nel build;
- build senza `packages`, `tests`, `docs`, `apps`.

Non ho osservato un indebolimento della validazione o una rimozione di test. Il numero di test è aumentato da 262 a 289 e gli E2E da 18 a 21.

### Nota sui backup 2.0.2

Il repository non contiene un artefatto JSON originale scaricato da una installazione 2.0.2; la compatibilità è verificata sul formato ricostruito dal codice storico e sui fixture con metadati. Questa limitazione era già dichiarata dal quinto audit e non è stata introdotta da B1-02e.

---

## 12. Test eseguiti

### Comandi

```text
npm test
  tests 289
  pass 289
  fail 0

npm run test:e2e
  21 test E2E superati

npm run build
  Build statica: 1172 file, 24 MB in dist/

git diff --check
  pulito
```

### E2E verificati

```text
✓ route, responsive mobile e accessibilità chiaro/scuro
✓ miniature dei segnali contenute nei moduli
✓ tempo lezione
✓ spiegazioni editoriali
✓ copertura L01/L06
✓ layout desktop
✓ quiz completo
✓ reset progressi
✓ reset failure UI
✓ import failure UI
✓ import metadati mancanti
✓ import warning UI
✓ recovery raw preservato, nessuna scrittura automatica, export e recupero parziale
✓ recovery JSON malformato esportabile e non distrutto
✓ diagnostica store/eventStore non esposti in produzione
✓ esame 30 domande
✓ scenari
✓ esame personalizzato
✓ progressi
✓ PWA offline
✓ performance
```

### Test avversariali indipendenti eseguiti senza modificare file

1. **Quarantena incompleta con stato valido**  
   `gdl.recovery.v1 = {"version":1,"items":[]}` e `{"version":1,"items":[{"foo":"bar"}]}`.  
   Risultato: `store.recovery === null`, nessun warning, scritture normali consentite. Finding P1-02E-02.

2. **Accettazione dopo rimozione di S**  
   Recovery parziale, reload, rimozione di `gdl.state.v1`, `acceptRecovery()`.  
   Risultato: `ok:true`, quarantena rimossa, S assente; al reload stato default e raw perso. Finding P0-02E-01.

3. **Reset all durante recovery**  
   Un evento presente; `reset({scope:'all', confirm:true})`.  
   Risultato: eccezione `INTEGRITY_ERROR`, ma eventi da 1 a 0 e S invariato. Finding P1-02E-01.

4. **Reset events e deleteEvents durante recovery**  
   Entrambi cancellano il ledger con recovery attiva. Finding P1-02E-01.

5. **Unicode, stringa vuota, raw grande, primitivo, array**  
   Raw sempre conservato; primitive/array offrono erroneamente `canApply:true`. Finding P2-02E-01.

6. **Quarantena corrotta JSON**  
   `{quarantena rotta` produce `quarantineCorrupt:true` e blocca le scritture. Pass.

7. **Quota e read-back**  
   Quarantena non salvata, stato non salvato e read-back diverso lasciano S e Q intatti. Pass.

### Modifiche prodotte dai comandi

`npm run build` ha rigenerato l'artefatto ignorato `dist/` (1172 file, 24 MB). Non ci sono modifiche tracciate aggiuntive. Il presente report è l'unico file creato dall'audit.

---

## 13. Finding classificati

### P0

#### P0-02E-01 — `acceptRecovery` rimuove la quarantena senza verificare lo stato persistito

- **File/funzione:** `assets/js/core/storage.js`, `acceptRecovery()` (righe 891–900).
- **Comportamento riprodotto:** dopo `applied_partial`, se `gdl.state.v1` viene rimosso o corrotto prima dell'accettazione, `acceptRecovery()` valida solo `state` in memoria, cancella `gdl.recovery.v1` e restituisce `ok:true`.
- **Impatto:** perdita irreversibile dell'unica copia raw; al reload l'app crea uno stato default e non mostra recovery.
- **Evidenza:** prova browser: `state` assente, `quarantine` presente, click su «Accetta recupero parziale»; dopo: `quarantine` null, reload con stato default. Prova Node equivalente.
- **Correzione richiesta:** prima di `removeRecoveryItem`, rileggere `storage.getItem(key)`, verificare che esista, che sia JSON valido, che `validateState(..., {requireCanonical:true})` passi e che corrisponda allo stato applicato. Se la verifica fallisce, mantenere la quarantena e restituire `state_not_persisted`/`cleanup_failed`. `canAccept` deve diventare `false` quando S è assente o non valido.
- **Criterio di accettazione:** test con S rimosso/corrotto dopo `applied_partial`; `acceptRecovery()` deve fallire e Q deve restare con raw esatto.

### P1

#### P1-02E-01 — Reset e delete eventi non sono bloccati durante il recovery

- **File/funzione:** `assets/js/storage/local-repository.js`, `reset()` (righe 560–625), `deleteEvents()`.
- **Comportamento riprodotto:** `reset({scope:'legacy'|'all'})` esegue `clearEventStore()` prima di `store.reset...`; lo stato lancia `INTEGRITY_ERROR`, ma gli eventi sono già cancellati. `reset({scope:'events'})` e `deleteEvents()` cancellano direttamente.
- **Impatto:** perdita del ledger eventi durante il recovery; lo stato raw resta, ma una parte dei progressi viene distrutta e il recovery non è completo.
- **Evidenza:** prova Node: eventi 1 → 0, `reset all` lancia `INTEGRITY_ERROR`, S invariato, recovery attiva.
- **Correzione richiesta:** guard `store.recovery.active` all'inizio di `reset` per tutti gli scope e di `deleteEvents`/`clearEventStore`; restituire `INTEGRITY_ERROR` senza toccare gli eventi. Decidere esplicitamente se `saveEvent`/`importEvents` devono essere bloccati o consentiti.
- **Criterio di accettazione:** con recovery attiva, `reset` e `deleteEvents` non modificano il ledger; test con eventi reali.

#### P1-02E-02 — Quarantena incompleta ignorata con stato valido

- **File/funzione:** `assets/js/core/storage.js`, `readRecovery()` (righe 608–617), `buildRecovery()` (righe 717–733).
- **Comportamento riprodotto:** `gdl.recovery.v1` esiste ma contiene `items:[]` o solo voci senza `raw` string; `readRecovery` le filtra e restituisce `ok:true, items:[]`; `buildRecovery` non attiva recovery se lo stato è valido.
- **Impatto:** una quarantena corrotta/incompleta può essere ignorata e le normali scritture continuano; viola il requisito di non ignorare quarantene illeggibili.
- **Evidenza:** Node e browser: `recovery: null`, `loadWarnings: []`, `markOpen` aggiorna S.
- **Correzione richiesta:** se la chiave Q esiste, considerare corrotto il record quando `items` non è un array valido, quando contiene voci non valide, o quando la chiave esiste senza alcuna voce valida; restituire `ok:false`/`quarantineCorrupt` e bloccare le scritture. Conservare le voci valide eventualmente presenti.
- **Criterio di accettazione:** test con Q `{items:[]}` e Q con voce senza raw; `recovery.active` deve essere true e `writeBlocked` true.

#### P1-02E-03 — Vecchio bootstrap PWA può sovrascrivere il raw prima del nuovo codice

- **File:** `service-worker.js` (`cacheFirst`, `networkFirst`), `index.html` (script senza hash), `assets/js/main.js` vecchio in `HEAD`, `assets/js/core/storage.js` vecchio in `HEAD`.
- **Comportamento riprodotto:** un client con vecchia cache PWA riceve il nuovo `index.html` ma il vecchio `assets/js/main.js` da `cacheFirst`; il vecchio boot esegue `markOpen()` e normalizza/persiste S prima che il nuovo `recovery.js` esista.
- **Impatto:** perdita del raw per gli utenti esistenti con stato invalido, alla prima apertura dopo il deploy; è esattamente la condizione di compatibilità PWA indicata dall'audit.
- **Evidenza:** `git show HEAD:assets/js/main.js` riga 98 `markOpen()`; `service-worker.js` righe 1201–1253 `cacheFirst` per asset e `networkFirst` per navigazione; `index.html` riga 43 script non versionato.
- **Correzione richiesta:** versionare gli URL dei moduli critici (hash/query), servire i JS con strategia network-first durante l'aggiornamento, oppure introdurre un pre-boot guard versionato che blocchi il vecchio bootstrap. Il nuovo service worker deve forzare il passaggio al nuovo codice prima di qualsiasi scrittura.
- **Criterio di accettazione:** test di upgrade da cache vecchia con S invalido; S raw non deve cambiare e deve apparire la nuova recovery.

### P2

#### P2-02E-01 — `canApply` vero per raw primitivi/array

- **File/funzione:** `assets/js/core/storage.js`, `buildRecovery()` riga 749; `recover()` righe 805–818.
- **Comportamento:** `canApply` controlla solo `raw` non vuoto, `malformed`, `recoveryCorrupt` e status; un raw `42` o `[1,2]` mostra «Tenta recupero», poi restituisce `unrecoverable`.
- **Impatto:** UX ambigua; nessuna perdita dati.
- **Correzione:** `canApply` deve richiedere un oggetto plain recuperabile, oppure `malformed` deve coprire i non-oggetti.

#### P2-02E-02 — Freeze superficiale di `window.__GDL__`

- **File/funzione:** `assets/js/main.js` riga 151.
- **Comportamento:** `Object.freeze(diagnostics)` congela solo la superficie; `repository`, `data` e `router` restano mutabili.
- **Impatto:** rischio teorico di sostituzione dei metodi nella console; nessun percorso osservato verso lo stato interno. `store`/`eventStore` non sono esposti in produzione.
- **Correzione:** wrapper read-only/deep-freeze o rimozione dei riferimenti non necessari.

#### P2-02E-03 — Solo la prima quarantena è recuperabile dalla UI

- **File/funzione:** `assets/js/views/recovery.js`, `buildRecovery()`.
- **Comportamento:** la UI esporta ogni voce, ma «Tenta recupero»/«Accetta» operano solo su `recoveryItems[0]`.
- **Impatto:** con più quarantene, l'utente deve esportare manualmente le altre; nessuna perdita automatica.
- **Correzione:** azioni per-entry o selezione esplicita della voce.

### P3

#### P3-02E-01 — `store.removeKey('gdl.recovery.v1')` durante recovery

- **File/funzione:** `assets/js/core/storage.js`, `removeKey`.
- **Comportamento:** il guard blocca solo la chiave di stato; la chiave di quarantena può essere rimossa.
- **Impatto:** rischio teorico interno; non usato dalla UI e il raw di stato resta finché S non viene scritto.
- **Correzione:** bloccare tutte le chiavi di recovery durante `writeBlocked`.

#### P3-02E-02 — Deduplicazione con entry `applied_partial`

- **File/funzione:** `assets/js/core/storage.js`, `createStore`/`buildRecovery`.
- **Comportamento:** lo stesso raw già `applied_partial` non crea una nuova entry pending; con S nuovamente invalido `canApply` e `canAccept` possono essere entrambi false.
- **Impatto:** recupero manuale necessario; raw conservato.
- **Correzione:** riaprire la entry o creare una nuova entry pending con stesso raw e stato corrente.

#### P3-02E-03 — Versione 2.8.2 vs branch 2.9.0

- **File:** `package.json`, `assets/js/core/app-meta.js`, `data/config/app.json`, `service-worker.js`.
- **Comportamento:** versione app 2.8.2, branch 2.9.0, cache `2.8.2-a7dfebbb16`.
- **Impatto:** documentazione/versionamento; nessun rischio dati osservato.
- **Nota:** è coerente con la strategia B1-02d di non alzare la versione; non è classificato come difetto bloccante.

---

## 14. Rischi residui

1. **Concorrenza cross-tab**: `acceptRecovery` non verifica S persistito; una seconda scheda o un'altra operazione può rendere S assente/invalido mentre Q viene rimossa (P0-02E-01).
2. **Upgrade PWA**: la cache vecchia può servire il vecchio bootstrap alla prima apertura dopo il deploy (P1-02E-03).
3. **Event ledger**: reset/delete eventi non sono bloccati durante recovery (P1-02E-01).
4. **Quarantena incompleta**: record Q senza voci valide non attiva il blocco (P1-02E-02).
5. **Storage eviction**: se il browser elimina S ma conserva Q, il percorso di accettazione può distruggere Q; se elimina entrambe, il raw non è recuperabile.
6. **Diagnostica**: freeze superficiale; nessun bypass di stato osservato.
7. **Più quarantene**: recupero UI limitato alla prima voce.

---

## 15. File modificati dai comandi di verifica

| Percorso | Effetto |
|---|---|
| `dist/` | rigenerato da `npm run build`; ignorato da Git; 1172 file, 24 MB |
| `docs/GILDA_POST_B1_02E_SIXTH_INDEPENDENT_AUDIT_2.9.0.md` | creato da questo audit |
| altri file tracciati | nessuna modifica dai comandi di audit |

`git diff --check` è pulito. Non ho eseguito `git reset`, `clean`, `stash`, commit, push, PR, merge, rebase o deploy.

---

## 16. Matrice di tracciabilità rispetto al quinto audit

| Finding quinto audit | Verifica B1-02e | Esito |
|---|---|---|
| P0-D1 perdita raw al bootstrap | quarantena raw, boot bloccato, E2E raw esatto | **PARTIAL / NON CHIUSO** per P0-02E-01 nell'accettazione |
| P1-D2 `loadWarnings` non UI | recovery UI mostra errori/warning | **FIXED** |
| P1-C1 risultati repository mutabili | update/replace/import/reset/load/export/eventi isolati | **FIXED** per le API verificate |
| P1-C2 `store`/`window.__GDL__` | store/eventStore assenti in produzione; repository snapshot | **FIXED**; freeze superficiale P2 |
| P2-D3 unknown nested non preservati | raw esatto in Q; stato normalizzato solo dopo recovery | **FIXED** per il raw |
| P2-D4 nessuna UI recovery | schermata, export, copia, apply, accept | **FIXED** |
| P2-R1 reset `statePersisted` | test suite | **FIXED** |
| P2-X1 unknownKeys | test suite | **FIXED** |
| P2-X2 date ISO | test suite | **FIXED** |
| P2-X3 schema ricorsivo | test suite | **FIXED** |
| P2-X4 extensions JSON-safe | test suite | **FIXED** |
| P2-B1 legacy migration removal | test suite | **FIXED** |
| — | reset/delete eventi durante recovery | **NUOVO P1** |
| — | quarantena incompleta ignorata | **NUOVO P1** |
| — | vecchio bootstrap PWA | **NUOVO P1** |
| — | accept senza verifica S persistito | **NUOVO P0** |

---

## 17. Verdetto finale

**REJECT — B1-03 BLOCKED**

Motivazione:

- **P0-02E-01**: `acceptRecovery()` può rimuovere la quarantena senza verificare che lo stato recuperato sia ancora presente e valido in `localStorage`. La prova browser ha prodotto `ok:true` con S assente, Q rimossa e raw perduto al reload.
- **P1-02E-01**: `reset` e `deleteEvents` possono cancellare il ledger eventi mentre il recovery è attivo.
- **P1-02E-02**: una quarantena incompleta/corrotta con stato valido viene ignorata e non blocca le scritture.
- **P1-02E-03**: la cache PWA precedente può servire il vecchio bootstrap e sovrascrivere il raw prima del nuovo codice.

I 289 test unitari e i 21 E2E superati non sostituiscono la verifica architetturale: i percorsi sopra non sono coperti dalla suite dichiarata e sono riproducibili.

**B1-03 non è autorizzato.**
