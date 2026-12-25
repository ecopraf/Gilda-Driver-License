# Gilda 2.9.0 — Fifth Independent Audit

## B1-02d Strict Backup and Data Integrity

**Audit type:** read-only independent verification
**Data:** 21 dicembre 2026
**Repo:** `ecopraf/Gilda-Driver-License`
**Branch verificato:** `feature/increment-a-2.9.0`
**HEAD verificato:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`
**Esito:** **REJECT — B1-03 BLOCKED**

---

## 1. Repository state and working-tree integrity

### Verifica eseguita

```text
git branch --show-current
feature/increment-a-2.9.0

git rev-parse HEAD
9a27246b2d5c57e045f9213bb4aee19c032060d4
```

Branch e HEAD corrispondono ai valori attesi.

### Working tree

Il working tree è sporco e contiene le modifiche B1-02/B1-02a/B1-02b/B1-02c/B1-02d già presenti. Non ho eseguito:

- reset;
- clean;
- stash;
- checkout distruttivo;
- commit;
- push;
- PR;
- merge;
- rebase;
- deploy.

Le modifiche preesistenti sono state preservate.

### File modificati osservati

Modifiche applicative già presenti e rilevanti per l'audit:

```text
assets/js/core/learning-service.js
assets/js/core/storage.js
assets/js/events/event-store.js
assets/js/storage/local-repository.js
assets/js/storage/repository-factory.js
assets/js/views/settings-backup.js
packages/repository-contract/index.js
tests/repository.test.js
tools/e2e.mjs
```

Report e documentazione non tracciati:

```text
docs/GILDA_B1_01A_DECISION_CLOSURE_2.9.0.md
docs/GILDA_B1_01_IMPLEMENTATION_PLAN_2.9.0.md
docs/GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md
docs/GILDA_B1_01_TRACEABILITY_2.9.0.md
docs/GILDA_B1_02A_P0_REMEDIATION_REPORT_2.9.0.md
docs/GILDA_B1_02B_DEEP_VALIDATION_RESET_REPORT_2.9.0.md
docs/GILDA_B1_02C_CONTRACT_INTEGRITY_REMEDIATION_REPORT_2.9.0.md
docs/GILDA_B1_02D_STRICT_BACKUP_AND_DATA_INTEGRITY_REPORT_2.9.0.md
docs/GILDA_B1_02_IMPLEMENTATION_REPORT_2.9.0.md
docs/GILDA_INCREMENT_B_ROADMAP_2.9.0.md
docs/GILDA_POST_B1_02A_INDEPENDENT_AUDIT_2.9.0.md
docs/GILDA_POST_B1_02B_INDEPENDENT_AUDIT_2.9.0.md
docs/GILDA_POST_B1_02C_INDEPENDENT_AUDIT_2.9.0.md
docs/GILDA_POST_B1_02_INDEPENDENT_AUDIT_2.9.0.md
docs/GILDA_POST_INCREMENT_A_AUDIT_2.9.0.md
tests/repository-semantics.test.js
```

Il report B1-02d elenca correttamente i file B1-02d; i file applicativi B1-02/B1-02a/B1-02b/B1-02c restano modifiche preesistenti.

---

## 2. Historical format evidence

Ho verificato direttamente i commit storici, non soltanto il report B1-02d.

### 2.0.2 — commit `a7e3cb2`

Comando:

```bash
git show a7e3cb2:assets/js/core/storage.js
```

Evidenza:

- `defaultState()` contiene `version`, `createdAt` e `updatedAt`;
- `exportData()` restituisce `app`, `version`, `exportedAt`, `state`;
- lo stato esportato contiene i tre metadati obbligatori.

### 2.7.1 — commit `10977ad`

Comando:

```bash
git show 10977ad:assets/js/core/storage.js
```

Stessa struttura:

- `version`;
- `createdAt`;
- `updatedAt`;
- `exportData()` con `exportedAt` e `state` metadatato.

### 2.8.2 e contratto B1-01a

Anche il codice corrente e il contratto B1-01a richiedono gli stessi tre metadati.

### Conclusione storica

I backup autentici 2.0.2 e 2.7.1 contenevano già i metadati obbligatori. Non esiste un formato storico genuino senza metadati.

Il fixture originale del test 2.7.1 era sintetico e non rappresentava il formato realmente esportato. Il fixture corretto con metadati è fedele al codice storico, ma **un fixture derivato dal sorgente non sostituisce un artefatto JSON originale**: nel repository non è presente un file di backup originale 2.0.2/2.7.1. La compatibilità è pertanto verificata per struttura e per codice storico, non su un file scaricato da un'installazione storica.

Il fixture modificato non è un allargamento arbitrario: replica esattamente la struttura `defaultState`/`exportData` dei commit ispezionati.

---

## 3. P0-02R-B — Legacy migration removal

### Codice ispezionato

- `assets/js/storage/local-repository.js`
  - `validateBackup`
  - `importData`
- `assets/js/core/storage.js`
  - `validateState`
  - `importText`
  - `normalizeState`
  - `createStore`
- percorsi di export;
- inizializzazione.

### Esito

- `migrateLegacyState` non esiste più;
- `LEGACY_STATE_MODERN_KEYS` non esiste più;
- nessun percorso di `validateBackup`/`importData`/`importText` ricostruisce metadati mancanti;
- `validateState` richiede i tre metadati;
- `store.importText` valida lo stato importato e non lo migra;
- `normalizeState` viene invocato solo dopo la validazione nei percorsi `update`, `replace`, `importText`;
- l'inizializzazione legge lo stato con `normalizeState`, ma questo è il percorso separato di recovery localStorage, trattato al punto 9.

### Matrice backup eseguita

Script Node reale, non solo ispezione:

| Caso | `validateBackup` | `importData` | Codice |
|---|---|---|---|
| 2.0.2-like con metadati | `true` | `true` | — |
| 2.7.1-like con metadati | `true` | `true` | — |
| stesso core senza metadati | `false` | `false` | `IMPORT_ERROR` |
| manca solo `version` | `false` | `false` | `IMPORT_ERROR` |
| manca solo `createdAt` | `false` | `false` | `IMPORT_ERROR` |
| manca solo `updatedAt` | `false` | `false` | `IMPORT_ERROR` |
| metadati invalidi | `false` | `false` | `IMPORT_ERROR` |
| `exportedAt` invalido | `false` | `false` | `IMPORT_ERROR` |
| `version: 2` futuro | `false` | `false` | `UNSUPPORTED_VERSION` |
| formato ambiguo con sole chiavi core | `false` | `false` | `IMPORT_ERROR` |

**P0-02R-B: FIXED AND VERIFIED.**

La migrazione euristica non è più attiva. I backup storici autentici con metadati restano importabili.

---

## 4. Strict date validation

### Implementazione ispezionata

`assets/js/core/storage.js`:

- `ISO_UTC_RE`;
- `isDateString`;
- `ISO_DATE_RE`;
- `isDateOnly`;
- `isValidCalendarParts`;
- `isLeapYear`;
- `isNullableDate`.

### Regole verificate

Formato timestamp accettato:

```text
YYYY-MM-DDTHH:mm:ss[.S[S[S]]]Z
```

Formato data senza ora accettato:

```text
YYYY-MM-DD
```

Verifiche:

- UTC con `Z`;
- timezone diverse da `Z` rifiutate;
- mesi 01–12;
- giorni ammessi per il mese, compreso febbraio;
- anni bisestili;
- ore 00–23;
- minuti 00–59;
- secondi 00–59;
- millisecondi 0–999;
- valori non stringa rifiutati;
- stringa vuota rifiutata.

### Test eseguiti

Valid:

- `2026-01-01T00:00:00.000Z`;
- `2024-02-29T23:59:59.999Z`;
- `2026-12-31T12:30:45Z`;
- fine mese valida.

Invalid:

- `2026-02-30T00:00:00.000Z`;
- `2026-02-29T00:00:00.000Z`;
- `2026-04-31T00:00:00.000Z`;
- mese 13;
- giorno 00;
- ora 24;
- minuti 60;
- secondi 60;
- timezone `+00:00`;
- data-only dove serve un timestamp;
- `null`, `123`, stringa vuota.

Percorsi verificati:

- `update`;
- `replace`;
- `validateState`;
- `validateBackup`;
- `importData`;
- `importText`;
- `exportedAt`;
- caricamento localStorage.

**P1 date: FIXED AND VERIFIED.**

Nota importante: la validazione del backup e dell'import è rigorosa; il percorso di caricamento localStorage accetta fallback e produce il problema separato descritto al punto 9.

---

## 5. Recursive schema validation

### Sezioni verificate

- `profile`;
- `settings`;
- `lessons`;
- `questionStats`;
- `scenarioStats`;
- `topicStats`;
- `sessions`;
- `activity`;
- `streak`;
- `favorites`;
- `flags`;
- `meta`;
- SRS;
- `confidenceCounts`;
- `confidenceLog`;
- array e oggetti annidati.

### Chiavi dinamiche

Verificate come supportate:

- ID lezione;
- ID domanda;
- ID scenario;
- topic;
- date di attività;
- session topics.

Le chiavi dinamiche non consentono campi arbitrari: i valori sono validati con schema dedicato.

### Casi adversariali eseguiti

- proprietà sconosciuta in `profile`;
- proprietà sconosciuta in `settings`;
- proprietà sconosciuta in lesson;
- proprietà sconosciuta in question-stat;
- proprietà sconosciuta in session;
- proprietà annidata sconosciuta in session topics;
- proprietà sconosciuta in `meta`;
- proprietà sconosciuta in SRS;
- proprietà sconosciuta in oggetto dentro array (`confidenceLog`);
- proprietà nota invalida;
- proprietà opzionale valida;
- chiave dinamica valida.

Tutti i casi sconosciuti producono `VALIDATION_ERROR`; non vengono accettati e poi scartati in `update`/`replace`/backup/import.

**P1 recursive schema: FIXED AND VERIFIED.**

---

## 6. JSON-safe extensions and mutation isolation

### Valori accettati

- `null`;
- stringhe;
- booleani;
- numeri finiti;
- array;
- oggetti plain/JSON-safe.

### Valori rifiutati

- `Date`;
- `Map`;
- `Set`;
- `RegExp`;
- funzioni;
- `undefined`;
- `BigInt`;
- simboli;
- `NaN`;
- `Infinity`;
- riferimenti ciclici;
- istanze non plain.

Sono stati testati anche valori annidati, non solo top-level.

### Round-trip

Eseguito:

```text
update → export → import → state
```

La struttura JSON-safe risultante è equivalente all'originale supportato.

### Mutation isolation

Verificati:

- mutazione dell'oggetto originale dopo `update`;
- mutazione di oggetti annidati originali;
- mutazione di `repository.state`;
- mutazione di oggetti annidati restituiti;
- mutazione di array restituiti;
- letture ripetute;
- export dopo tentata mutazione esterna.

`repository.state` restituisce una copia difensiva e le mutazioni dello snapshot non modificano lo stato interno.

**P1 extensions/mutation isolation: FIXED AND VERIFIED per `repository.state`.**

Tuttavia questa protezione non copre tutti i valori restituiti dalle API del repository; vedi P1-C1 al punto 10.

---

## 7. P1 — Warning propagation in UI

### Ispezione

`assets/js/storage/local-repository.js` propaga `validation.warnings` da `validateBackup` nel risultato di `importData`.

`assets/js/views/settings-backup.js`:

- import normale senza warning → toast success;
- import con warning → toast `warn` con elenco;
- errore → toast danger;
- reload solo dopo import riuscito.

### E2E eseguito

Il test reale importa un backup valido con un campo top-level sconosciuto e verifica che la UI mostri il warning, non un generico successo.

Risultato E2E:

```text
✓ import: warning visibile nella UI
```

**P1 warning propagation: FIXED AND VERIFIED per i warning di import.**

La migrazione legacy non esiste più; non c'è quindi un warning di migrazione ordinario. I warning residui di import sono propagati.

---

## 8. P1 — unknownKeys completeness

`validateBackup` usa `collectUnknownKeys` e riporta:

- campi top-level del backup;
- campi top-level dello stato;
- percorsi annidati;
- esclusione dei metadati mancanti.

### Matrice eseguita

| Input | `unknownKeys` |
|---|---|
| backup con `futureField` top-level | `['futureField']` |
| stato con `futureField` | `['futureField']` |
| `state.profile.foo` | `['state.profile.foo']` |
| stato senza `version` | `[]` |
| campi top-level e annidati insieme | percorsi distinti, deduplicati |

### Verifiche

- chiavi dinamiche legittime non vengono segnalate;
- `extensions` non viene segnalato;
- metadati mancanti sono errori di validazione, non `unknownKeys`;
- i warning non affermano che i campi top-level sconosciuti siano stati importati;
- campi rifiutati non sono descritti come preservati.

**P1 unknownKeys: FIXED AND VERIFIED.**

---

## 9. P2 — LocalStorage invalid-state recovery

Questo è il punto critico dell'audit.

### Codice ispezionato

`createStore` in `assets/js/core/storage.js`:

1. legge `localStorage`;
2. esegue `validateState(parsed)`;
3. salva gli errori in `loadWarnings`;
4. conserva i campi top-level sconosciuti in `extensions.__legacyUnknownTopLevel`;
5. chiama `normalizeState(parsed, now)`;
6. non conserva il payload raw originale;
7. non mostra `loadWarnings` nella UI.

`main.js` chiama `markOpen()` durante il boot. `markOpen()` esegue `store.update(touchDay)` e quindi persiste lo stato normalizzato.

### Test Node eseguiti

Casi:

1. stato valido;
2. data invalida;
3. campo top-level sconosciuto;
4. campo annidato `profile.foo`;
5. campo annidato in sessione;
6. stato lesson invalido;
7. metadati obbligatori mancanti;
8. più campi invalidi simultanei;
9. JSON malformato.

Risultati rilevanti:

| Caso | `loadWarnings` | Raw cambiato al primo update | Dato originale recuperabile |
|---|---|---|---|
| stato valido | vuoto | no | sì, invariato |
| data invalida | `state.createdAt: data non valida` | sì | no |
| top-level sconosciuto | warning + preservato in `extensions.__legacyUnknownTopLevel` | sì | solo valore in extension, non struttura raw |
| `profile.foo` | `state.profile.foo: campo sconosciuto` | sì | no |
| session field | warning | sì | no |
| lesson status invalido | `stato non valido` | sì | no |
| metadati mancanti | tre warning | sì | no |
| più invalidi | molteplici warning | sì | no |
| JSON malformato | `Stato locale illeggibile` | sì | no |

### Test browser reale

Scenario:

1. applicazione avviata e onboarding completato;
2. `localStorage` contiene `profile.foo = 'bar'`;
3. reload dell'applicazione;
4. boot e `markOpen()`;
5. ispezione di `localStorage` e `loadWarnings`.

Risultato:

```text
rawChanged: true
fooLost: true
loadWarnings: ["state.profile.foo: campo sconosciuto"]
toast: ""
```

Il payload raw è stato sostituito con lo stato normalizzato; `profile.foo` non esiste più; la UI non ha mostrato alcun warning.

### Valutazione di integrità

Il comportamento è **irreversible data loss**, non “recoverable normalization”.

Motivi:

- viene conservato solo lo stato normalizzato, non il payload raw;
- i campi annidati sconosciuti vengono eliminati;
- le date invalide vengono sostituite con default;
- gli stati lesson invalidi vengono sostituiti con `started`;
- i metadati mancanti vengono ricostruiti;
- JSON malformato viene sostituito dallo stato iniziale;
- `markOpen()` persiste immediatamente durante il boot;
- non esiste un backup automatico del raw;
- `loadWarnings` non è esposto all'utente;
- un export successivo esporta solo lo stato normalizzato, non il raw perso.

Non è possibile dimostrare che il payload originale resti recuperabile fino a un'accettazione esplicita dell'utente. La condizione richiesta dall'audit non è soddisfatta.

**P2 localStorage recovery: NOT FIXED — P0 data-integrity finding.**

### Severity

**P0.** Riguarda progressi utente, non solo metadati tecnici. Un dato locale non valido o parzialmente corrotto può essere sovrascritto automaticamente al primo boot senza che l'utente veda un avviso o possa recuperare l'originale.

---

## 10. P2 — store.state mutability and repository API exposure

### Usi applicativi di `store.state`

Ispezione statica di `assets/js`:

- `assets/js/chrome.js` legge tema, profilo, streak, statistiche;
- `assets/js/store.js` legge preferiti, flag, statistiche;
- `assets/js/views/*` legge stato per rendering e scelte;
- `assets/js/core/learning-service.js` usa `repository.state` per letture;
- non ho trovato scritture dirette di `store.state` nei moduli applicativi ordinari.

Tuttavia `store.state` è un getter pubblico che restituisce l'oggetto interno. Il modulo `assets/js/store.js` esporta `store`, e `assets/js/main.js` riga 142 espone:

```js
window.__GDL__ = { store, data, router, bankInfo, repository, eventStore };
```

Qualsiasi codice nella pagina può quindi fare:

```js
window.__GDL__.store.state.profile.name = 'manomesso';
```

senza validazione, persistenza, subscriber notification o gestione `lastError`.

### API repository

`repository.state` getter è difensivo, ma altri percorsi restituiscono lo stato interno:

- `repository.update()` restituisce lo stato interno di `store.update`;
- `repository.replace()` restituisce lo stato interno;
- `repository.importData()` in successo restituisce `result.state` interno;
- `repository.importData()` in errore restituisce `state: store.state`;
- `repository.reset({scope:'events'})` restituisce `state: store.state`;
- `reset` restituisce lo stato interno del reset.

Test Node eseguito:

```text
update result mutation bypasses? Hacked
import result mutation bypasses? ImportedHacked
events result mutation bypasses? ResetHacked
repository.state snapshot isolated? ResetHacked
```

La prima, la seconda e la terza mutazione hanno modificato lo stato interno bypassando il repository; solo `repository.state` è difensivo.

### Valutazione

- `repository.state` è protetto;
- la protezione non è sistemica;
- il layer `store` è esposto globalmente tramite `window.__GDL__`;
- i valori restituiti da `update`, `replace`, `importData` e `reset` non sono difensivi;
- nessun consumer applicativo corrente usa questi return per mutare, ma il contratto pubblico lo consente.

**P2 store.state/API mutability: PARTIALLY FIXED.**

Ai fini dell'accettazione “no repository contract bypass through application code”, il confine non è chiuso.

---

## 11. P2 — Reset persistence accuracy

### Verifiche eseguite

- `statePersisted` presente nel risultato di reset;
- reset in memoria con persistenza fallita restituisce `ok:false` e `statePersisted:false`;
- reset eventi lascia `statePersisted:null` e `stateReset:false`;
- reset completo distingue `stateReset`, `statePersisted`, `eventsCleared`, `deviceRemoved`;
- errori event clear e device removal producono esiti parziali;
- `settings-backup.js` controlla `result.ok` e non mostra successo completo in caso di fallimento.

Test unitari eseguiti:

```text
B1-02d reset distingue stateReset da statePersisted
P0-04R reset all segnala il fallimento della rimozione device
P0-04R reset all riuscito rimuove il device
P0-04R reset all con removeItem che lancia resta un fallimento parziale
P0-03 un update riuscito non cancella l’errore evento e flush resta fallito
```

**P2 reset persistence accuracy: FIXED AND VERIFIED.**

Resta il leak del valore `state` restituito, già classificato in P2-C1.

---

## 12. Previous P0 regressions

Le protezioni precedenti sono state rieseguite nella suite completa:

- metadati obbligatori;
- update/replace invalidi;
- import rollback;
- device read-back;
- event-clear errors;
- P0-03 append/flush;
- subscriber notification;
- isolamento Individual.

Nessuna regressione osservata nella suite unit.

---

## 13. Verification commands

Eseguiti:

```text
npm test
npm run test:e2e
npm run build
git diff --check
```

Risultati:

| Comando | Risultato |
|---|---|
| `npm test` | **262/262 passati** |
| `npm run test:e2e` | **18/18 passati** |
| `npm run build` | **1171 file, 24 MB in `dist/`** |
| `git diff --check` | **pulito** |

E2E verificati:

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
✓ esame 30 domande
✓ scenari
✓ esame personalizzato
✓ progressi
✓ PWA offline
✓ performance
```

I test non coprono la perdita del raw localStorage: il test E2E aggiunto da B1-02d verifica il warning di import, non la sopravvivenza del payload raw dopo un boot con stato locale invalido.

---

## 14. Individual compatibility and build boundary

### Compatibilità

- 2.8.2 valido: caricamento senza warning, dati invariati;
- 2.0.2 con metadati: importabile;
- 2.7.1 con metadati: importabile;
- backup moderno incompleto: rifiutato;
- backup ambiguo: rifiutato;
- nessuna ricostruzione di metadati nei percorsi backup/import;
- normalizzazione localStorage: problema separato P0.

### Build

- `dist/` contiene 1171 file;
- nessuna directory `packages`, `tests`, `docs`, `apps`;
- nessun riferimento Supabase/Autoscuole/workspace;
- `manifest.json`, `service-worker.js` e versioni non modificati;
- nessuna nuova dipendenza.

**Isolamento Individual: VERIFIED.**

---

## 15. Adversarial test matrix

| # | Scenario | Tipo | Risultato |
|---|---|---|---|
| 1 | 2.0.2 autentico con metadati | eseguito | pass |
| 2 | 2.7.1 autentico con metadati | eseguito | pass |
| 3 | storico con tutti i metadati | eseguito | pass |
| 4 | moderno senza tutti i metadati | eseguito | rifiutato, pass |
| 5 | stesso core senza metadati | eseguito | rifiutato, pass |
| 6 | manca solo `version` | eseguito | rifiutato, pass |
| 7 | manca solo `createdAt` | eseguito | rifiutato, pass |
| 8 | manca solo `updatedAt` | eseguito | rifiutato, pass |
| 9 | metadati invalidi | eseguito | rifiutato, pass |
| 10 | versione futura | eseguito | `UNSUPPORTED_VERSION`, pass |
| 11 | formato ambiguo | eseguito | rifiutato, pass |
| 12 | date invalide, tutti i confini | eseguito | rifiutate, pass |
| 13 | schema ricorsivo, tutte le sezioni | eseguito | rifiutato, pass |
| 14 | chiavi dinamiche legittime | eseguito | accettate |
| 15 | extensions JSON-safe/non-safe | eseguito | conforme |
| 16 | mutazione original/snapshot | eseguito | isolata per `repository.state` |
| 17 | warning import UI | E2E reale | pass |
| 18 | unknownKeys top/nested/missing | eseguito | conforme |
| 19 | localStorage profile.foo | Node + browser reale | **fallito: perdita raw** |
| 20 | localStorage invalid date | Node | **fallito: perdita raw** |
| 21 | localStorage missing metadata | Node | **fallito: perdita raw** |
| 22 | localStorage malformed JSON | Node | **fallito: perdita raw** |
| 23 | repository.update return mutation | Node | **fallito: bypass** |
| 24 | repository.import return mutation | Node | **fallito: bypass** |
| 25 | repository.reset return mutation | Node | **fallito: bypass** |
| 26 | reset persistence fields | unit | pass |
| 27 | P0-03/P0-04 regressioni | unit | pass |
| 28 | build isolation | build + find/grep | pass |

---

## 16. Final findings

### P0

| ID | Finding | Stato |
|---|---|---|
| P0-D1 | Il recovery localStorage perde irreversiblemente il raw e i dati invalidi annidati; `markOpen()` persiste subito; nessun warning UI; nessun backup del raw | **NOT FIXED — BLOCKING** |

### P1

| ID | Finding | Stato |
|---|---|---|
| P1-D2 | `loadWarnings` non è esposto nella UI | **NOT FIXED** |
| P1-C1 | `repository.update`/`replace`/`importData`/`reset` restituiscono stato interno mutabile | **PARTIALLY FIXED** |
| P1-C2 | `store.state` è esportato e `window.__GDL__.store` è globale; bypass pubblico del repository | **PARTIALLY FIXED** |

### P2

| ID | Finding | Stato |
|---|---|---|
| P2-D3 | Preservation dei soli unknown top-level in `extensions.__legacyUnknownTopLevel`; i nested non sono preservati | **PARTIALLY FIXED** |
| P2-D4 | Nessuna UI di recovery / accettazione esplicita; nessuna copia raw | **NOT FIXED** |
| P2-R1 | Reset `statePersisted` corretto | **FIXED AND VERIFIED** |
| P2-X1 | `unknownKeys` corretto | **FIXED AND VERIFIED** |
| P2-X2 | Date rigorose | **FIXED AND VERIFIED** |
| P2-X3 | Schema ricorsivo | **FIXED AND VERIFIED** |
| P2-X4 | Extensions JSON-safe | **FIXED AND VERIFIED** |
| P2-B1 | Legacy migration removal | **FIXED AND VERIFIED** |

### Historical / backup verdict

- P0-02R-B: **FIXED AND VERIFIED**;
- backup storici autentici: **compatibili**;
- backup ambigui: **rifiutati deterministicamente**;
- nessun percorso ricostruisce metadati nei backup/import.

---

## 17. Critical acceptance criteria

### 1. Backup storici

**PASS.** La compatibilità è dimostrata sul formato realmente generato da 2.0.2/2.7.1, con la precisazione che non esiste un artefatto JSON originale nel repository.

### 2. LocalStorage recovery senza perdita progressi

**FAIL.** Il payload raw non viene conservato. I dati annidati sconosciuti, le date invalide, gli stati lesson invalidi, i metadati mancanti e il JSON malformato vengono normalizzati e sovrascritti al primo boot. `loadWarnings` non è mostrato all'utente. La perdita è irreversibile e avviene automaticamente.

### 3. Confini del repository

**FAIL.** `repository.state` è difensivo, ma:

- `repository.update`/`replace` restituiscono stato interno;
- `importData` restituisce stato interno;
- `importData` in errore restituisce `state: store.state`;
- `reset` restituisce stato interno;
- `store.state` è esportato;
- `window.__GDL__.store` è accessibile globalmente.

La protezione non è sistemica e non soddisfa “no repository contract bypass through application code”.

---

## 18. Remaining technical debt

1. Implementare un backup raw persistente prima della normalizzazione e una UI esplicita di recovery/rollback.
2. Non persistere lo stato normalizzato durante il boot se `loadWarnings` contiene errori di integrità.
3. Restituire copie difensive da tutte le API repository, non solo dal getter `state`.
4. Rimuovere o confinare `window.__GDL__.store`; non esporre lo store mutabile in produzione.
5. Conservare anche i dati annidati invalidi, o rifiutare il caricamento con recovery esplicita.
6. Esporre `loadWarnings` nella UI.
7. Aggiungere test di regressione per raw localStorage, mutazione dei return API e store globale.
8. Valutare `packages/progress-engine/backup.js` nel percorso B1-05.

---

## 19. Final verdict

**REJECT — B1-03 BLOCKED**

Motivazione:

- il backup storico e la rimozione della migrazione euristica sono corretti;
- date, schema ricorsivo, extensions, unknownKeys, warning import e reset sono corretti;
- sussiste un **P0 di perdita dati localStorage**: il raw viene sovrascritto durante il boot, i dati invalidi annidati sono persi e il warning non è visibile;
- sussiste un **bypass del contratto repository** tramite `repository.update`/`importData`/`reset` e tramite `window.__GDL__.store`;
- l'accettazione richiede “no silent data loss in localStorage recovery” e “no repository contract bypass through application code”: entrambe non sono soddisfatte.

**B1-03 NON autorizzato.**
