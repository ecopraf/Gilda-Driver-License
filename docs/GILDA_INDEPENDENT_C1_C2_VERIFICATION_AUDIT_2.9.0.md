# Gilda Individual 2.9.0 — Independent Verification Audit C1/C2

**Data:** 2026-12-25 · **Auditore:** sessione indipendente read-only
**Repository:** `ecopraf/Gilda-Driver-License` · **Branch:** `recovery/2.9.0` · **HEAD:** `9251c13`
**PR #15:** `draft=true`, `state=OPEN` — invariata
**Oggetto:** verifica indipendente di `docs/GILDA_FINAL_REMEDIATION_C1_C2_REPORT_2.9.0.md`

**Verdetto: `APPROVED WITH CONDITIONS`**

C1 e C2 sono **funzionalmente corretti** e verificati su backend reale. La condizione è un **difetto di sicurezza nuovo (N-01)** introdotto proprio dall'implementazione C1: il nome del file viene interpolato **senza escaping** nell'HTML del dialog di conferma, con esecuzione di script dimostrata sperimentalmente. Correzione di una riga, ma va fatta prima della pubblicazione.

---

## 1. Stato Git iniziale e finale

**Iniziale**

```
branch: recovery/2.9.0
HEAD:   9251c13cfc3bc97d84b73493c2b475a2397d7301
 M assets/js/core/storage.js
 M assets/js/events/event-store.js
 M assets/js/storage/local-repository.js
 M assets/js/views/recovery.js
 M assets/js/views/settings-backup.js
 M tools/e2e.mjs
?? 10 file (5 report, 1 report remediation, 1 audit, 3 test files)
diff --stat: 6 file, +292/−67 · sha256 di 1308 file tracked registrato
```

**Finale (identico)**

```
$ git ls-files -z | xargs -0 sha256sum > after; diff -q before after
TRACKED: invariati          # 1308 file byte-identici
$ git status --porcelain | wc -l
16                          # invariato: 6 M + 10 ??
$ git rev-parse --short HEAD
9251c13
```

Nessun file tracked o non tracciato è stato creato, modificato o rimosso dall'audit. `dist/` **non** rigenerato. Versioni invariate: `app-meta.js` 2.8.2, `package.json` 2.8.2, `data/config/app.json` 2.8.2, `service-worker.js` root `2.8.2-30ab6003ef`, `dist/service-worker.js` `2.8.2-7170613a25d6` (fingerprint del build precedente). Nessun commit, push, merge, deploy.

Scritture dell'audit, tutte fuori dal repository: `/tmp/audit-*.mjs`, `/tmp/audit-*-tracked.sha256`. Log dei run E2E in `.agent_tmp/` (gitignored, artefatti runtime del protocollo resource-safe).

## 2. File e funzioni esaminati

| File | Funzioni / aree | Righe |
|---|---|---|
| `assets/js/views/settings-backup.js` | handler `change` di `#import-progress` | 33–66 |
| `assets/js/ui.js` | `confirmDialog`, `openModal`, `toast`, `escapeHtml` (re-export) | 35–50, 54–67, 119–142, 2–5 |
| `assets/js/core/format.js` | `escapeHtml` | 37 |
| `assets/js/storage/local-repository.js` | `importEvents`, `importData`, `sameEvent` | 327–373, 517–570, 57–59 |
| `assets/js/events/event-store.js` | `appendToDatabase`, `append`, `appendMany`, `all`, `get`, `count`, `deleteMany` | 70–80, 82–97, 99–136, 138–230 |
| `tests/remediation-c1-c2.test.js` | 14 test C1/C2 | intero |
| `tools/e2e.mjs` | scenario `importProgress` | 879–930 |
| `docs/GILDA_B1_01_…SPEC_2.9.0.md` | `ImportResult`, contratto `importEvents` | 118–135, 358–362 |

## 3. C1 — Import dei progressi

### Requisiti

| # | Requisito | Esito | Evidenza |
|---|---|---|---|
| 1 | Ordine: selezione → lettura → validazione → conferma → scrittura → successo solo se `ok` | **PASS** | `settings-backup.js:37` file, `:40` lettura, `:41` `validateBackup`, `:46-52` `confirmDialog`, `:54` `importData`, `:55-58` uscita se `!ok`, `:59-65` toast+reload |
| 2 | Backup invalido: nessun dialog, nessuna scrittura | **PASS** | `:42-45` guardia + `return` prima della conferma; E2E: `.modal [data-ok]` count 0, toast `danger`, `profile.name` invariato |
| 3 | Annullamento: nessuna modifica a progressi/statistiche/preferiti/sessioni/storico | **PASS** | `:53` `if (!confirmed) return;` prima di ogni accesso al repository; E2E verifica `localStorage.gdl.state.v1` invariato (nome e lezioni) e nessun toast `success` |
| 4 | Conferma: import eseguito e persistente dopo reload | **PASS** | `:54`, `:65` reload; E2E post-reload: `profile.name = Importato`, `lessons = 0` |
| 5 | Errori di persistenza non presentati come successo | **PASS** | `:55-58` toast `danger` + `return`, nessun toast di successo; unit `C1 caso 4`: `ok:false`, `code=STORAGE_UNAVAILABLE`, nessuno stato persistito, progressi precedenti intatti |
| 6 | File picker riutilizzabile | **PASS** | `:39` `importInput.value = ''` prima della lettura; E2E seleziona **due volte** lo stesso file e il secondo `change` scatta |
| 7 | Messaggi con `error.message` | **PASS** | `:35` `errorMessage` = `typeof error === 'string' ? error : error?.message`; usato a `:43` e `:56` — nessun `RepositoryError:` in UI |

### Verifica dei test

- **E2E `importProgress`** (`tools/e2e.mjs:879-930`): le asserzioni **verificano effetti sui dati** (`profile.name` e numero lezioni letti da `localStorage` prima/dopo), non solo la presenza di dialog/toast; in più asserisce l'assenza del dialog sul backup invalido e l'assenza del toast di successo sull'annullamento. `errors` (errori di pagina) asserito vuoto.
- **Unit** (`tests/remediation-c1-c2.test.js`): ordine `validateBackup` → `confirmDialog` → `importData`, presenza del `return` su annullamento, `danger:true`, testo che dichiara la sostituzione; caso 4 su percorso reale `importData`→`importText`→`persist` con storage che lancia.
- Osservazione minore: il caso "annullamento" verifica come sentinelle profilo e lezioni (lo stato è un unico blob, quindi la copertura è adeguata), ma non statistiche/sessioni esplicitamente.

### Nuovo difetto N-01 — iniezione HTML tramite nome file (**P2, condizione**)

`settings-backup.js:48` interpola `«${file.name}»` in una stringa passata come `message` a `confirmDialog`; `ui.js:136` la inserisce in `body`, e `openModal` (`ui.js:61`) la assegna a `innerHTML` **senza escaping**. Il nome del file è controllabile dall'esterno (file ricevuto da terzi).

Prova sperimentale (Chromium, `/tmp/audit-semantic-injection.mjs`, sezione B): file denominato `x<img src=x onerror="window.__pwned=1">.json` →

```
B nome file con HTML: {"pwned":1,"modal":true,
 "html":"<p class=\"muted\" ...>Il file «x<img src=\"x\" onerror=\"window.__pwned=1\">.json» sostituirà i progressi salvat"}
```

`window.__pwned` diventa `1`: lo script viene **eseguito** nell'origine dell'app (accesso a `localStorage`, quindi ai progressi). Impatto limitato (app local-first, nessun backend, nessuna esfiltrazione di rete automatica) ma reale: manomissione dati locali e spoofing dell'interfaccia.

Correzione necessaria (non applicata, audit read-only): `escapeHtml(message)` in `confirmDialog` (`ui.js:136`) oppure `escapeHtml(file.name)` al call site. `escapeHtml` è già disponibile (`core/format.js:37`, riesportato da `ui.js:5`) ed è già usato per `toast` e per le etichette dei pulsanti. Gli altri `confirmDialog` dell'app usano stringhe costanti e non sono interessati.

## 4. C2 — Atomicità di `importEvents`

### Requisiti

| # | Requisito | Esito | Evidenza |
|---|---|---|---|
| 1 | Classificazione del batch prima della scrittura | **PASS** | `local-repository.js:339-357`: validazione, `batch` Map per id ripetuti, `get` per id esistenti, accumulo in `toImport`; nessuna scrittura in questa fase |
| 2 | Una sola transazione IndexedDB `readwrite` per il batch | **PASS** | `event-store.js:122` (unica `db.transaction(STORE,'readwrite')` nel percorso batch; le altre a 73/198/218 sono `append`, `deleteMany`, `clear`) |
| 3 | `add()` e non `put()` | **PASS** | `event-store.js:125` `store.add(event)`; `put(` residuo solo a `:75` in `appendToDatabase`, usato esclusivamente da `append` singolo |
| 4 | Conflitto di chiave → abort dell'intera transazione | **PASS** | Semantica IDB + assenza di `preventDefault` sui `request.onerror` (`:126`); probe reale: `appendMany([nuovo, esistente, nuovo])` → `ok:false`, `conflict:true`, `Key already exists in the object store.`, `count 3→3`, **nessuno** dei nuovi scritto |
| 5 | Nessun fallback in memoria per un batch fallito | **PASS** | `appendMany` non ha più `memory.push` nel ramo d'errore; `memory.push(...valid)` a `:108` è il percorso **success** del backend memoria; `:87/:94` appartengono al solo `append` singolo |
| 6 | Esito corretto (`CONFLICT`/`IMPORT_ERROR`), nessuna durabilità dichiarata su transazione fallita | **PASS (con riserva N-02)** | `local-repository.js:360-371`: `conflict → CONFLICT`, altrimenti `IMPORT_ERROR`, `details.wrote = 0`; su fallimento si **lancia**, quindi nessun risultato `ok` e nessuna dichiarazione di durabilità |
| 7 | Errore a inizio/metà/fine batch senza scritture parziali | **PASS** | unit casi 2/3/4 (conteggio invariato, eventi del batch assenti via `get`) + probe reale caso 3 (`CONFLICT`, `count 3→3`) |
| 8 | Due schede sullo stesso IndexedDB | **PASS** | probe reale caso 4: scheda A `imported:3`, scheda B `CONFLICT`, DB 6 eventi / 6 id unici |

### Punto critico: cosa è *dentro* la transazione

Verificato per ispezione e per prova:

- **Dentro la transazione** c'è **solo** `store.add(event)` per evento, in un'unica `readwrite`, con `oncomplete` = successo e `onabort`/`onerror` = fallimento totale. Nessun controllo applicativo viene eseguito dentro la transazione.
- **Fuori** (pre-verifica, `local-repository.js:344-356`) stanno: validazione di forma, duplicati identici, id ripetuti nel batch, conflitti su id esistenti.
- La garanzia contro la corsa fra pre-verifica e scrittura deriva **dai vincoli del database**, non dalla pre-verifica: la chiave primaria `id` rende `add()` un'operazione che fallisce se la riga esiste, e il fallimento annulla l'intera transazione. Prova diretta (A1, due schede, stesso id, payload **diversi**, in parallelo):

```
A1 stesso id payload diversi: [{"ok":true,"imported":1,"dup":0},{"ok":false,"code":"CONFLICT"}] | righe in DB: [0]
```

Si scrive **una sola** riga (quella del tab che vince la serializzazione), il secondo import ottiene `CONFLICT`, nessuna sovrascrittura silenziosa: è esattamente la differenza fra `add()` e il `put()` precedente.

- **Conflitti semantici non coincidenti con la chiave primaria**: non sono coperti e non sono copribili con questo modello dati. Prova (A2):

```
A2 id diversi contenuto identico: {"imported":2,"rows":2}
```

Due eventi con contenuto identico e id diversi vengono **entrambi scritti**: l'idempotenza è per `id`, non per contenuto. Non è una violazione del contratto (l'identità dell'evento è `id`), ma va dichiarato come limite: un archivio ri-esportato con id rigenerati produrrebbe duplicati logici. Il confronto per id è comunque **conservativo**: `sameEvent` è uguaglianza JSON completa (`local-repository.js:57-59`), quindi stesso id con payload diverso è `CONFLICT`, mai una fusione silenziosa.

### Nuovo difetto N-02 — forma del risultato vs contratto `ImportResult` (P3)

Il contratto (`docs/GILDA_B1_01_…SPEC_2.9.0.md:118-135`) definisce `ImportResult` con `stateCommitted`, `eventsCommitted`, `importedEvents`, `duplicateEvents`, `warnings`, `unknownKeys`, `rollback?`. Il risultato reale di `importEvents` (misurato):

```
A3 chiavi risultato importEvents: ["duplicateEvents","importedEvents","ok","warnings"]
```

Mancano `stateCommitted`, `eventsCommitted`, `unknownKeys`. `unknownKeys` esiste invece sui risultati di `validateBackup` (asserito in `tests/backup-contract.test.js:70`, `tests/repository-semantics.test.js:794,818,1058-1064`). **Pre-esistente**, non introdotto da C2; non c'è consumatore UI che dipenda da quei campi. Va allineato il contratto o l'implementazione, non il test.

## 5. R-13

| Condizione | Esito | Evidenza |
|---|---|---|
| Nessuna chiamata consecutiva duplicata a `assertRecoveryClear` | **PASS** | 5 occorrenze, una per operazione: `local-repository.js:258` (`saveEvent`), `:328` (`importEvents`), `:376` (`deleteEvents`), `:579` (`clearEventStore`), `:619` (`reset`); controllo automatico sulle coppie consecutive: nessuna; il diff mostra la rimozione delle 3 doppie |
| Nessun mojibake in `assets/js` | **PASS** | `grep -rnP "â€™|â€œ|Ã¨|dellâ"` → nessuna occorrenza |
| Nessun `console.log` diagnostico in recovery/repository/storage | **PASS** | `assets/js/views/recovery.js` non contiene alcun `console.*`; nessun `console.log` in `local-repository.js`, `core/storage.js` |

**Nota obbligatoria:** la **definizione originaria di R-13 non è tracciata in alcun documento del repository**. La verifica è condotta sulle tre condizioni fornite dal committente nell'audit precedente, non su un testo reperito nel repo. L'esito `PASS` vale quindi come "condizioni soddisfatte", non come "provenienza del rilievo ricostruita".

### Affermazioni documentali ora obsolete (segnalate, non modificate)

| Documento | Riga | Testo da aggiornare |
|---|---|---|
| `GILDA_INDIVIDUAL_2_9_0_CONSOLIDATION_REPORT.md` | 66 | "18 E2E/322 test" |
| idem | 67, 93, 117 | "322/322" (ora 336) |
| idem | 70 | "17 rilievi chiusi con evidenza" (l'audit indipendente ha rilevato D-07 parziale e R-13 non censito) |
| idem | 99, 167 | "18/18 PASS", "18/18 E2E" (ora 19/19) |
| `GILDA_E2E_COVERAGE_COMPLETION_REPORT_2.9.0.md` | 124, 157 | "18/18" — corretto come fotografia storica di quel task, ma la suite corrente è 19 |
| `GILDA_INDIVIDUAL_KNOWN_LIMITATIONS.md` | L-04 | cita 3 punti di versione; i punti sono **4** (`app-meta.js`, `package.json`, `data/config/app.json`, `service-worker.js`) |

## 6. Risultati dei test effettivamente eseguiti

### Preflight

| Voce | Valore |
|---|---|
| RAM totale / disponibile | 15990 MB / **13641 MB** (riserva richiesta ≥ 4,8 GB: rispettata) |
| Swap | 0 MB |
| `/sys/fs/cgroup/memory.max` | `max` (nessun limite hard) |
| `/sys/fs/cgroup/memory.current` | ~1161 MB a inizio audit |
| `/sys/fs/cgroup/memory.events` | `max 0`, `oom_kill 0` |
| Processi | Node 0, Chromium vivi 0, porta 4173 libera |
| Disco | 25 GB, 2% usato |

### Esecuzioni

| Run | Comando | Esito | Peak cgroup | Node VmRSS | OOM | Residui |
|---|---|---|---|---|---|---|
| Unit completi | `npm test` | **336 PASS / 0 FAIL** | — | — | — | — |
| IndexedDB reale | probe `idb-atomicity` (4 prove) | **4/4 riprodotte** | 1620 MB | 129 MB | 0 | 0/0 |
| Conflitti semantici + iniezione | probe `/tmp/audit-semantic-injection` | A1/A2/A3 + **B: iniezione confermata** | 1943 MB | 137 MB | 0 | 0/0 |
| E2E aggregato | `tools/e2e.mjs` (heap cap 1024, watchdog, breaker) | **19/19** (`expected=19 executed=19 passed=19 failed=0`) | 2208 MB | 326 MB | 0 | 0/0 |

- Copertura non ridotta; heap cap, watchdog e circuit breaker mantenuti; esecuzione sequenziale, un browser per volta; nessun retry dopo anomalia.
- **Build non eseguita**: il mandato vieta di rigenerare `dist`. La dichiarazione del report ("1172 file, 24 MB") è stata verificata **sull'artefatto esistente**: 1172 file, e `dist/assets-v/*/js/{views/settings-backup.js, events/event-store.js, storage/local-repository.js}` hanno **sha256 identico** ai sorgenti (bundle conforme alle remediation).

## 7. Nuovi difetti

| ID | Gravità | Difetto | Prova | Stato |
|---|---|---|---|---|
| **N-01** | **P2** | Iniezione HTML tramite `file.name` nel dialog di conferma C1 (`settings-backup.js:48` → `ui.js:136` → `ui.js:61` innerHTML senza escaping) | probe B: `window.__pwned = 1`, markup iniettato nel DOM | **APERTO (condizione)** |
| N-02 | P3 | `ImportResult` implementato solo parzialmente (`stateCommitted`, `eventsCommitted`, `unknownKeys` assenti) — pre-esistente | probe A3 + confronto con spec 118-135 | aperto, fuori ambito C1/C2 |
| N-03 | P3 | Documenti con conteggi non più correnti (18/18, 322, 17 rilievi) e L-04 con 3 punti di versione invece di 4 | §5 | segnalato |
| N-04 | limite | Nessuna deduplica per contenuto: id diversi con contenuto identico vengono entrambi importati | probe A2 | da documentare |

## 8. Limitazioni residue

1. **N-01** richiede una correzione prima della pubblicazione (una riga: escaping del messaggio o del nome file).
2. L'idempotenza dell'import eventi è per `id`; duplicati logici con id diversi non sono riconosciuti (N-04). Nessun percorso UI espone `importEvents`, quindi l'impatto utente è latente.
3. `append` singolo (`saveEvent`) conserva `put()` e il fallback in memoria su errore IDB: fuori ambito, ma resta una differenza di garanzie rispetto al percorso batch (il risultato dichiara `durable:false`, quindi non produce falsi successi).
4. Coordinamento multi-tab dello **stato** (L-01) assente: solo gli eventi sono transazionalmente protetti.
5. Verifiche eseguite su Chromium headless desktop: comportamento IndexedDB e `confirmDialog` su Safari/iOS non esercitati (confluisce in L-05).
6. Nessuna verifica di quota/limiti reali di IndexedDB (spazio esaurito): il percorso d'errore è coperto da test con backend che fallisce, non da un'esaurimento reale dello storage.

## 9. Confronto fra dichiarazioni del report di remediation e risultati indipendenti

| Dichiarazione (`GILDA_FINAL_REMEDIATION_C1_C2_REPORT_2.9.0.md`) | Riscontro indipendente | Esito |
|---|---|---|
| Conferma prima dell'import, annullamento innocuo, invalido rifiutato prima della conferma, successo solo dopo persistenza | Confermato su codice e su UI reale | **CONFERMATO** |
| `importEvents` atomico con transazione unica, `add()`, nessun fallback in memoria | Confermato su codice e su IndexedDB reale (rollback, due schede) | **CONFERMATO** |
| 336 test unitari PASS | 336 PASS, 0 FAIL | **CONFERMATO** |
| 19/19 E2E PASS | 19/19, `expected=19 executed=19` | **CONFERMATO** |
| Build 1172 file, `dist` allineato | 1172 file, sha256 identici (senza rigenerare) | **CONFERMATO** |
| R-13 `CLOSED — FIX VERIFIED` | Tre condizioni soddisfatte; provenienza non tracciata nel repo | **CONFERMATO CON RISERVA** |
| "Nessuna nuova funzionalità, solo C1/C2" | Vero; ma la modifica C1 ha introdotto N-01 (non rilevato nel report) | **INCOMPLETO** |
| Rischi residui elencati (append singolo, multi-tab, iOS descritto) | Confermati; **manca** il rischio di iniezione via nome file | **INCOMPLETO** |

## 10. Valutazione complessiva

- **C1**: requisiti 1–7 `PASS`. Il blocco dell'audit precedente (import senza conferma) è risolto correttamente, con verifica su UI reale e sugli effetti sui dati. Un nuovo difetto di sicurezza (N-01) è stato introdotto nella stessa modifica.
- **C2**: requisiti 1–8 `PASS`. L'atomicità è garantita da una transazione unica e dal vincolo di chiave primaria con `add()`, non dalla sola pre-verifica; il comportamento in concorrenza è dimostrato su IndexedDB reale con due schede. Il contratto B1-01 ("scrittura eventi atomica per batch") è rispettato.
- **R-13**: `PASS` sulle tre condizioni, con la riserva esplicita sulla provenienza della definizione.

---

# Verdetto

**`APPROVED WITH CONDITIONS`**

Le remediation C1 e C2 sono **tecnicamente corrette e verificate in modo indipendente**, incluse le garanzie di atomicità sul backend IndexedDB reale e il comportamento con due schede concorrenti.

**Condizioni prima della pubblicazione** (nessuna richiede revisione architetturale):

1. **N-01 (obbligatoria)**: applicare escaping al messaggio del dialog (`escapeHtml(message)` in `ui.js:136`) o al nome file in `settings-backup.js:48`, con un test che verifichi l'assenza di markup iniettato.
2. **N-02**: allineare `ImportResult` (implementazione o contratto) per `stateCommitted`, `eventsCommitted`, `unknownKeys`.
3. **N-03**: aggiornare i conteggi nei documenti (336 unitari, 19 E2E, esito dei rilievi) e i 4 punti di versione in L-04.
4. **N-04**: documentare nei limiti che l'idempotenza dell'import eventi è per `id`.

Questa approvazione riguarda esclusivamente la correttezza tecnica di C1/C2. **Non** costituisce autorizzazione al version bump, alla pubblicazione o al deploy, e non modifica lo stato della PR #15, che resta Draft.
