# Gilda 2.9.0 — B1-02e Safe LocalStorage Recovery & Repository Boundary

**Data:** 2026-12-08  
**Branch:** `feature/increment-a-2.9.0`  
**Baseline verificata:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`  
**Ambito:** B1-02e, solo Individual. B1-03 e B1-04 non iniziati.  
**Verdetto proposto:** **READY FOR SIXTH INDEPENDENT AUDIT**

---

## 1. Stato iniziale

La verifica preliminare è stata eseguita senza reset, clean, stash o overwrite.

```text
branch: feature/increment-a-2.9.0
HEAD:   9a27246b2d5c57e045f9213bb4aee19c032060d4
```

Il working tree era già sporco per B1-02d e per il lavoro precedente. Sono state preservate tutte le modifiche esistenti, inclusi:

- `assets/js/core/learning-service.js`
- `assets/js/core/storage.js`
- `assets/js/events/event-store.js`
- `assets/js/storage/local-repository.js`
- `assets/js/storage/repository-factory.js`
- `assets/js/views/settings-backup.js`
- documentazione B1-01/B1-02/B1-02a–d
- test e tool E2E già presenti

B1-02e ha modificato esclusivamente i file elencati nella sezione 13.

---

## 2. Root cause del P0

Il flusso precedente era:

```text
localStorage.getItem('gdl.state.v1')
  -> JSON.parse
  -> validateState (solo warning)
  -> normalizeState (correzione e scarto dei campi non validi)
  -> state in memoria
  -> markOpen()
  -> store.update()
  -> persist()
  -> localStorage.setItem('gdl.state.v1', JSON.stringify(state))
```

Il payload raw originale non veniva conservato. `loadWarnings` era disponibile solo in memoria e non aveva una superficie UI. Il primo `markOpen()` sovrascriveva il dato originale con lo stato normalizzato. Il quinto audit ha riprodotto:

```text
rawChanged: true
fooLost: true
loadWarnings: ["state.profile.foo: campo sconosciuto"]
toast: ""
```

La perdita era quindi irreversibile e silenziosa.

---

## 3. Architettura di quarantena

### 3.1 Chiave e formato

```text
RECOVERY_KEY = 'gdl.recovery.v1'
RECOVERY_VERSION = 1
```

Il payload raw viene conservato **come stringa esatta**, senza parse/stringify del contenuto. La busta della quarantena è JSON e contiene:

```json
{
  "version": 1,
  "items": [
    {
      "id": "gdl.state.v1:<fingerprint>",
      "key": "gdl.state.v1",
      "raw": "<payload originale esatto>",
      "fingerprint": "<lunghezza-fnv1a>",
      "detectedAt": "2026-12-08T...Z",
      "appVersion": "2.8.2",
      "reason": "invalid_state | malformed_json",
      "malformed": false,
      "errors": ["..."],
      "warnings": ["..."],
      "status": "pending | applied_partial"
    }
  ]
}
```

La quarantena è persistente in `localStorage`, quindi sopravvive a reload e chiusura del browser. Non usa cloud, Supabase, auth o servizi esterni.

### 3.2 Deduplicazione e preservazione

- Lo stesso payload (`key` + `raw` esatto) non viene duplicato al reload.
- Una quarantena precedente non viene sovrascritta: un nuovo payload viene aggiunto in testa e i precedenti restano presenti.
- La scrittura della quarantena viene verificata con read-back.
- Se la quarantena non può essere scritta, `writeBlocked` diventa `true` e nessuna scrittura sullo stato viene eseguita.
- La quarantena viene rimossa solo dopo:
  1. scrittura dello stato recuperato;
  2. read-back;
  3. validazione canonica del read-back;
  4. rimozione verificata della voce di quarantena.

### 3.3 Stati della quarantena

| Stato | Significato |
|---|---|
| `pending` | payload conservato, recovery non ancora applicato |
| `applied_partial` | stato normalizzato applicato e verificato, ma il raw originale è ancora conservato |
| `quarantine_corrupt` | la busta di quarantena non è leggibile; scritture bloccate |
| `unrecoverable` | payload non convertibile in uno stato valido; resta esportabile |
| `quarantine_write_failed` | copia raw non garantita; nessuna scrittura distruttiva |
| `write_failed` | scrittura dello stato recuperato fallita; raw e quarantena intatti |
| `applied_unclean` | stato applicato ma quarantena non aggiornata/rimossa; copia ancora presente |

---

## 4. Bootstrap prima e dopo

### Prima

```text
createStore()
  -> parse + normalize
  -> markOpen()
  -> update()
  -> persist()
```

### Dopo

```text
createStore()
  -> legge raw esatto
  -> valida il payload
  -> se invalido:
       scrive la quarantena e verifica il read-back
       crea uno stato di fallback solo in memoria
       imposta writeBlocked = true
  -> main.boot()
       se store.recovery.active:
           renderRecoveryView()
           return (nessun loadData, markOpen, router, onboarding o service worker)
```

`markOpen()` controlla `store.recovery?.active` e non esegue update. `update`, `replace`, `reset`, `resetLearningData`, `importText`, `exportData` e `removeKey('gdl.state.v1')` sono bloccati durante il recovery. `store.exportRecoveryRaw()` è l'unica esportazione disponibile.

---

## 5. Garanzie sul payload raw

Il payload raw è recuperabile in ogni scenario di errore:

- campo sconosciuto annidato;
- campo sconosciuto top-level;
- data non valida;
- lesson status non valido;
- metadati obbligatori mancanti;
- JSON malformato;
- oggetto JSON valido ma semanticamente invalido;
- più anomalie contemporanee;
- quarantena già presente al successivo avvio;
- reload durante il recovery;
- fallimento scrittura quarantena;
- fallimento scrittura stato recuperato;
- quota exceeded;
- quarantena illeggibile.

Il payload originale resta nella chiave `gdl.state.v1` finché non viene esplicitamente applicato un recovery. In caso di recupero parziale, il raw originale resta anche nella quarantena e viene rimosso solo con `acceptRecovery()` esplicito.

---

## 6. Gestione dei fallimenti di storage

| Scenario | Comportamento |
|---|---|
| quota su quarantena | `quarantinePersisted: false`, `writeBlocked: true`, stato originale intatto |
| quota su stato recuperato | `write_failed`, stato precedente ripristinato, quarantena intatta |
| read-back stato diverso | `write_failed`, ripristino del raw precedente |
| rimozione quarantena fallita | `applied_unclean`, stato recuperato ma quarantena conservata |
| aggiornamento parziale quarantena fallito | `applied_unclean`, raw originale conservato |
| storage non disponibile | nessuna scrittura distruttiva; stato in memoria secondo il comportamento precedente |

---

## 7. Interfaccia di recovery

La nuova vista `assets/js/views/recovery.js` viene mostrata prima di `loadData()` e sostituisce l'intera vista applicativa.

Contiene:

- spiegazione dei dati non validi;
- sintesi degli errori e degli avvisi;
- indicazione della quarantena persistente;
- export del payload raw esatto;
- copia del payload;
- pulsante `Tenta recupero` quando il payload è interpretabile;
- pulsante `Accetta recupero parziale` solo dopo un recupero verificato;
- stato esplicito per recupero riuscito, parziale, impossibile e scrittura fallita.

Non viene mostrato un toast generico al posto del flusso. Un JSON malformato non offre il recovery automatico: consente solo export/copia. Non viene eseguito alcun reset automatico.

---

## 8. Test di recovery

Sono stati aggiunti 15 test unitari in `tests/recovery.test.js`:

1. campo sconosciuto annidato;
2. campo top-level sconosciuto;
3. data non valida;
4. lesson status non valido e metadati mancanti;
5. JSON malformato;
6. payload semanticamente invalido;
7. più anomalie contemporanee;
8. quarantena già presente;
9. reload durante recovery;
10. fallimento scrittura quarantena;
11. fallimento scrittura stato recuperato (raw intatto);
12. quota exceeded;
13. recovery completato e verificato;
14. snapshot difensive di `store.state` e `store.recovery`;
15. quarantena illeggibile.

Sono stati aggiunti 12 test in `tests/repository-boundary.test.js`, inclusi update/replace/import/reset, subscriber, event store, lista eventi ed errori.

Sono stati aggiunti 3 test E2E:

- recovery reale con `rawChanged`, `fooLost`, export raw esatto, recovery parziale e accettazione;
- JSON malformato esportabile e non distrutto;
- diagnostica di produzione senza `store` o `eventStore`.

Il test E2E del quinto audit viene riprodotto con il nuovo comportamento: il raw resta identico, la quarantena contiene il raw esatto e la UI mostra il recovery.

---

## 9. Audit delle API repository

### Store

| API | Protezione |
|---|---|
| `store.state` | `clone` |
| `store.update()` | draft `clone`, risultato `clone`, validazione canonica |
| `store.replace()` | validazione, risultato `clone` |
| `store.reset()` / `resetLearningData()` | risultato `clone` |
| `store.exportData()` | stato `clone`; bloccato durante recovery |
| `store.importText()` | stato `clone`; bloccato durante recovery |
| `store.recovery` | `clone` |
| `store.loadWarnings` | array `slice` |
| `store.subscribe()` | listener riceve `clone` |
| `store.removeKey()` | blocco della chiave di stato durante recovery |

### LocalRepository

| API | Protezione |
|---|---|
| `state` | `cloneState` |
| `load()` | `cloneState`; errore `INTEGRITY_ERROR` in recovery |
| `update()` / `replace()` | risultato `cloneState` |
| `importData()` | `state` di successo/errore `cloneState` |
| `reset()` | `state` `cloneState` |
| `listEvents()` | `cloneState` |
| `exportEvents()` | `cloneState` |
| `exportData()` | passa da `store.exportData()` |
| `identity` | oggetto congelato da `createIdentity` |
| `lastPersistedAt` | primitivo |
| `lastError` | errore diagnostico, senza riferimenti allo stato interno |
| `flush()` | nessun `state`; `errors` è una lista diagnostica |
| `reset()` | `state` `cloneState` |

Gli errori strutturati possono contenere `details` diagnostici, ma non riferimenti mutabili allo stato interno. Ogni campo `state` presente in un risultato è una copia.

### EventStore

| API | Protezione |
|---|---|
| `append()` / `appendMany()` | input `cloneEvent` |
| `all()` | output `cloneEvent` |
| `get()` | output `cloneEvent` |
| `exportAll()` | output derivato da `all()` clonato |

I test di mutazione dell'audit sono ora verdi:

```text
update result mutation bypasses? no
import result mutation bypasses? no
events result mutation bypasses? no
repository.state snapshot isolated? sì
```

---

## 10. Superficie diagnostica `window.__GDL__`

In produzione `window.__GDL__` è congelato e contiene solo:

```text
data, router, bankInfo, repository
```

`store` e `eventStore` sono esposti **solo** quando l'URL contiene il parametro `e2e` **e** l'host è locale (`127.0.0.1`, `localhost` o `::1`). In una build pubblicata non è quindi possibile usare `window.__GDL__.store` o `window.__GDL__.eventStore` per modificare direttamente lo stato o il ledger, anche aggiungendo `?e2e` all'URL.

Il repository esposto resta il percorso pubblico validato (`update`, `replace`, `importData`, `reset`); non restituisce riferimenti mutabili allo stato interno.

Non sono state trovate altre superfici globali equivalenti.

---

## 11. Test di mutazione e isolamento

Verificati:

- mutazione del risultato di `update`;
- mutazione del risultato di `replace`;
- mutazione del risultato di `importData`;
- mutazione del risultato di `reset`;
- mutazione di `repository.state`;
- mutazione di oggetti annidati e array;
- mutazione dello stato ricevuto da un subscriber;
- mutazione dell'evento passato a `eventStore.append`;
- mutazione di `listEvents`, `get`, `exportEvents`;
- reload e persistenza dopo i tentativi di mutazione.

Tutti i test passano senza alterare lo stato interno o persistito.

---

## 12. Regressioni e compatibilità

Nessuna regressione rilevata:

- backup storici autentici 2.0.2 e 2.7.1 ancora importabili;
- backup moderni incompleti ancora rifiutati;
- versioni future ancora rifiutate;
- validazione calendariale delle date invariata;
- schema ricorsivo e `unknownKeys` invariati;
- `extensions` JSON-safe invariato;
- reset con `statePersisted` invariato;
- warning di import visibili;
- isolamento Individual invariato;
- nessuna dipendenza Supabase/auth/cloud/Autoscuole;
- nessun cambio a `package.json`, `manifest.json` o versione applicativa.

`service-worker.js` è stato rigenerato con `tools/build_sw.py` per includere il nuovo modulo `assets/js/views/recovery.js` e recepire l'aggiornamento di `assets/js/main.js` nella cache offline. Il cambiamento è limitato all'elenco risorse e all'hash della cache generata.

---

## 13. File modificati da B1-02e

Nuovi:

- `assets/js/views/recovery.js`
- `tests/recovery.test.js`
- `tests/repository-boundary.test.js`
- `docs/GILDA_B1_02E_SAFE_RECOVERY_REPOSITORY_BOUNDARY_REPORT_2.9.0.md`

Modificati:

- `assets/js/core/storage.js`
- `assets/js/storage/local-repository.js`
- `assets/js/events/event-store.js`
- `assets/js/store.js`
- `assets/js/main.js`
- `assets/js/icons.js`
- `service-worker.js` (rigenerato)
- `tools/e2e.mjs`

Non modificati: manifest, versione applicativa, database, auth, servizi cloud, runtime Autoscuole.

---

## 14. Comandi e risultati

Confronto con la baseline B1-02d:

| Verifica | B1-02d | B1-02e |
|---|---:|---:|
| Unit test | 262/262 | **289/289** |
| E2E | 18/18 | **21/21** |
| Build Individual | 1171 file | **1172 file** |

```text
npm test
  tests 289
  pass 289
  fail 0

npm run test:e2e
  21 test E2E superati
  incluse recovery, malformed recovery e diagnostica

npm run build
  Build statica: 1172 file, 24 MB in dist/

python3 tools/build_sw.py
  SW 2.8.2-a7dfebbb16 1166 risorse

git diff --check
  nessun errore
```

I test E2E hanno incluso le 18 prove preesistenti più:

- `recovery: raw preservato, nessuna scrittura automatica, export e recupero parziale`
- `recovery: JSON malformato esportabile e non distrutto`
- `diagnostica: store/eventStore non esposti in produzione`

---

## 15. Limiti residui e rischi

1. Il recupero di uno stato non valido è intenzionalmente **parziale**: la normalizzazione applica solo i campi canonici e lascia fuori i campi non riconosciuti. Il raw completo resta in quarantena fino all'accettazione esplicita.
2. Un payload JSON malformato o una quarantena illeggibile non hanno recovery automatico: restano esportabili/copiabili e bloccano le scritture.
3. La quarantena è locale al browser. Non è una sincronizzazione cloud e non protegge da cancellazione del profilo browser o pulizia manuale di `localStorage`.
4. `store` resta un modulo interno importabile dal codice applicativo, ma `store.state` e i risultati sono copie difensive e le mutazioni passano da validazione/persistenza.
5. `window.__GDL__` in produzione espone il repository pubblico validato per diagnostica; non espone `store` o `eventStore`.
6. La build `dist/` è un artefatto generato e non è stata committata.

---

## 16. Tracciabilità rispetto al quinto audit

| Finding | Esito B1-02e | Evidenza |
|---|---|---|
| P0: perdita irreversibile localStorage | **FIXED AND VERIFIED** | quarantena raw persistente, boot bloccato, test unit/E2E |
| P1: risultati repository mutabili | **FIXED AND VERIFIED** | clone su update/replace/import/reset/load/events |
| P2: `store.state` mutabile | **FIXED AND VERIFIED** | getter `clone`, subscriber clone, test mutazione |
| P2: `window.__GDL__` espone store/eventStore | **FIXED AND VERIFIED** | esposti solo in `?e2e`; produzione congelata |
| P1: warning UI | **FIXED AND VERIFIED** | schermata recovery con errori/avvisi e export raw |
| P1: unknownKeys | **FIXED AND VERIFIED** | test B1-02d invariati |
| P2: reset persistence | **FIXED AND VERIFIED** | test reset invariati e test recovery bloccato |
| Backup storici 2.0.2/2.7.1 | **FIXED AND VERIFIED** | test B1-02d invariati |
| Individual build isolation | **FIXED AND VERIFIED** | suite build-isolation invariata |

Nessun P0 o problema di integrità dati resta aperto.

---

## 17. Verdetto

**READY FOR SIXTH INDEPENDENT AUDIT**

B1-03 e B1-04 restano non iniziati. Non sono stati eseguiti commit, push, PR, merge, rebase o deploy.
