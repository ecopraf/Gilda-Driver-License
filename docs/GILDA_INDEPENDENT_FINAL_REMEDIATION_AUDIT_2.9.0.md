# Gilda Individual 2.9.0 — Independent Final Remediation Audit (N-01…N-05)

**Data:** 2026-12-26 · **Auditore:** sessione indipendente read-only
**Repository:** `ecopraf/Gilda-Driver-License` · **Branch:** `recovery/2.9.0` · **HEAD:** `9251c13` · **PR #15:** Draft / OPEN (invariata)
**Oggetto:** `docs/GILDA_REMEDIATION_N01_N02_N03_N04_REPORT_2.9.0.md` e `docs/GILDA_INDEPENDENT_C1_C2_VERIFICATION_AUDIT_2.9.0.md`

**Verdetto: `APPROVED WITH CONDITIONS`**

Le correzioni N-01, N-02, N-04 sono **verificate sul codice e sul DOM reale**; N-03 è corretta ma contiene **un conteggio già superato** (N-06) che farebbe fallire il passo A5 della checklist di release. N-05 è **risolvibile**: la suite completa gira in isolamento senza toccare gli artefatti originali (dimostrato).

---

## 1. Stato Git e integrità degli artefatti

**Iniziale**

```
branch: recovery/2.9.0
HEAD:   9251c13cfc3bc97d84b73493c2b475a2397d7301
log:    9251c13 (HEAD -> recovery/2.9.0, origin/recovery/2.9.0) chore(2.9.0): restore uncommitted work after sandbox loss
tracked modificati (8): assets/js/core/storage.js, events/event-store.js,
  storage/local-repository.js, ui.js, views/recovery.js, views/settings-backup.js,
  docs/GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md, tools/e2e.mjs
untracked (13): 8 report/audit in docs/, 3 test preesistenti, tests/remediation-n01-n04.test.js
diff --stat: 8 file, +361/−73
sha256: 1308 file tracked, 13 untracked, 1172 file in dist
```

**Finale (identico, salvo il report autorizzato)**

```
tracked 1308: invariati (diff dei manifest sha256 vuoto)
untracked: 13 preesistenti invariati + 1 nuovo = docs/GILDA_INDEPENDENT_FINAL_REMEDIATION_AUDIT_2.9.0.md
dist: 1172 file byte-identici (confronto sha256 completo)
dist/service-worker.js  bcf459e96a85be8af67528477efd21e8a30e04e9854d117df9772e932e43d958  mtime 2026-12-26 20:53:26
service-worker.js       81a961cced8ede53c5ad21db40dfb79f36e853f43986950f3d610132a6dca810  mtime 2026-12-25 02:12:32
branch: recovery/2.9.0 · HEAD: 9251c13 · git status: 21 voci (identiche, +1 report)
```

Nessun commit, push, merge, rebase, deploy, version bump. `app-meta.js`, `package.json`, `data/config/app.json`, `manifest.json`, `service-worker.js` a **zero diff**.

## 2. File e funzioni esaminati

| File | Aree | Righe |
|---|---|---|
| `assets/js/ui.js` | `confirmDialog`, `openModal`, `toast`, re-export `escapeHtml` | 2–5, 35–50, 54–113, 119–151 |
| `assets/js/core/format.js` | `escapeHtml` | 37 |
| `assets/js/views/settings-backup.js` | handler `change` di `#import-progress`, dialog di reset | 33–66, 68–75 |
| `assets/js/views/settings-bank.js` | dialog di rimozione banca, modal "Listato importato" | 119–136 |
| `assets/js/views/signs.js` | `field()`, modal dettaglio segnale | 8–12, 200–215 |
| `assets/js/chrome.js` | modal onboarding (HTML intenzionale) | 204–212 |
| `assets/js/views/custom-exam.js`, `recovery.js`, `exam-runner.js` | altri chiamanti `confirmDialog` | 152, 136, 166 |
| `assets/js/storage/local-repository.js` | `importEvents`, `importData`, `unknownKeysOf`, `sameEvent` | 57–59, 327–373, 517–571 |
| `assets/js/events/event-store.js` | `appendMany` (contratto e rami d'errore) | 99–136 |
| `tests/remediation-n01-n04.test.js`, `tests/remediation-c1-c2.test.js`, `tools/e2e.mjs` | test N-01…N-04, C1/C2, scenario `importProgress` | intero, 879–931 |

## 3. N-01 — Sicurezza XSS

### Contratto verificato

```js
// ui.js:138-147
const body = document.createElement('p');
body.className = 'muted'; body.style.margin = '0';
body.textContent = String(message ?? '');
const modal = openModal({ title: escapeHtml(String(title ?? '')), body, footer: …, onClose: … });
```

| # | Requisito | Esito | Evidenza |
|---|---|---|---|
| 1 | Messaggio inserito come testo | **PASS** | `textContent` su nodo creato con `createElement('p')`; `openModal` appende il nodo (`ui.js:61,66`) |
| 2 | Nessun dato dinamico attraversa un parser HTML | **PASS** | nessun template con `${message}`; `body` non è una stringa |
| 3 | Titolo con escaping adeguato | **PASS** | `title: escapeHtml(...)` prima dell'interpolazione in `<h2>` |
| 4 | Nessun chiamante dipende dall'HTML del messaggio | **PASS** | 6 chiamanti, tutti con testo semplice (verificato per ispezione e da test statico) |
| 5 | `openModal` mantiene l'HTML intenzionale e non è un percorso vulnerabile | **PASS** | modal segnale: 62 elementi, `<dl>`, badge, titolo "Curva a destra"; onboarding: `#onb-name` presente; i valori dinamici nei suoi chiamanti sono escapati (`settings-bank.js:122`, `signs.js:203-210`, `chrome.js:212`, `field()` `signs.js:8-12`) |
| 6 | Altri dialog senza vulnerabilità analoghe | **PASS** | dialog banca con nome file ostile: `pwned 0`, `img 0`, nome mostrato come testo dentro `<code>` |

### Prove DOM (Chromium, percorso reale `#/impostazioni` → `#import-progress`)

Payload obbligatorio e varianti, ciascuno con backup valido (il dialog si apre davvero):

| Payload | `__pwned` | elementi `img/svg/script` | figli del body | markup in `innerHTML` | testo letterale |
|---|---|---|---|---|---|
| `x<img src=x onerror="window.__pwned=1">.json` | **0** | **0** | `[P]` | no | sì |
| `a<svg onload="window.__pwned=1">.json` | 0 | 0 | `[P]` | no | sì |
| `b<script>window.__pwned=1</script>.json` | 0 | 0 | `[P]` | no | sì |
| `c"' onmouseover="window.__pwned=1" data-x=".json` | 0 | 0 | `[P]` | no | sì |
| `d&lt;img src=x onerror=window.__pwned=1&gt;.json` | 0 | 0 | `[P]` | no | sì |
| `e<b>`×60 `.json` | 0 | 0 | `[P]` | no | sì |
| `f` + 240 caratteri + payload `<img…>` | 0 | 0 | `[P]` | no | sì |
| `.json` (nome minimo) | 0 | 0 | `[P]` | no | sì |

### Controllo negativo (prova che il test è significativo)

Copia usa-e-getta del working tree in `/tmp` con **solo** `confirmDialog` riportato alla costruzione precedente (`body: \`<p …>${message}</p>\``), stesso probe:

| Payload | `__pwned` | elementi creati | markup |
|---|---|---|---|
| `<img src=x onerror=…>` | **1** | **1** | **sì** |
| `<svg onload=…>` | 0 | **1** | **sì** |
| `<script>…</script>` | 0 | **1** | **sì** |

Il payload originale **esegue** codice sul codice precedente e non lo esegue su quello attuale: la correzione è reale e le asserzioni E2E (`pwned === 0`, `img === 0`, `elements <= 1`) fallirebbero sul vecchio comportamento.

## 4. N-02 — Contratto `ImportResult`

| # | Requisito | Esito | Evidenza |
|---|---|---|---|
| 1 | `unknownKeys` restituito dove applicabile | **PASS** | `importData`: `{ok, state, unknownKeys, warnings, error?}` in tutte le varianti (`local-repository.js:521,529,543,558,565-570`) |
| 2 | Chiavi sconosciute individuate correttamente | **PASS** | backup con `futureField` e `altroCampo` → `unknownKeys: ['futureField','altroCampo']` |
| 3 | Backup con chiavi sconosciute rifiutato senza scrittura | **PASS** | `ok:false`, `error.code = IMPORT_ERROR`, `localStorage` invariato (confronto stringa prima/dopo) |
| 4 | `ProgressImportResult` / `EventsImportResult` coerenti con le proprietà reali | **PASS** | misurato: `importData` → `ok, state, unknownKeys, warnings`; `importEvents` → `duplicateEvents, importedEvents, ok, warnings`; spec aggiornata in §`ImportResult` |
| 5 | Nessun consumatore attende campi inesistenti | **PASS** | unico consumatore: `settings-backup.js:54-64` (`ok`, `error`, `warnings`); nessun riferimento a `stateCommitted`/`eventsCommitted`/`rollback` in `assets/js`, `tests` (solo l'asserzione di assenza), `tools` |
| 6 | Nessuna durabilità dichiarata su errore/abort/fallback non durevole | **PASS** | `importEvents` lancia su conflitto/errore (nessun `ok`); `importData` con `QuotaExceededError` → `ok:false`, `STORAGE_UNAVAILABLE`, stato non persistito |
| 7 | Assenza dei tre campi è scelta esplicita e motivata | **PASS** | spec: `ImportResult` riservato all'import canonico completo (B1-05, non implementato); `rollback` non applicabile perché le due operazioni sono atomiche per costruzione |

## 5. N-03 — Audit documentale

| Controllo | Esito | Dettaglio |
|---|---|---|
| Conteggio unit test aggiornato | **FAIL (parziale)** | vedi **N-06**: la checklist di release (A5) e la nota di stato del report di consolidamento indicano **336**; il valore corrente è **347** |
| Conteggio E2E aggiornato | **PASS** | checklist A6: `expected=19 executed=19 passed=19`; nota di stato nel report E2E (18 → 19); consolidamento marcato storico |
| Distinzione definiti/eseguiti/superati | **PASS** | `E2E TOTAL expected=19 executed=19 passed=19 failed=0` riportato correttamente |
| Conteggio e classificazione dei rilievi | **PASS** | consolidamento: 12 CLOSED-FIX, 5 CLOSED-DESIGN, 1 OPEN-DEFECT parziale (D-07), 1 INSUFFICIENT-EVIDENCE (R-13), 1 ACCEPTED LIMITATION (R-03); nessun "17 rilievi" presentato come stato corrente |
| Quattro punti di versione | **PASS** | `KNOWN_LIMITATIONS` L-04 e checklist A1 elencano `app-meta.js`, `package.json`, `data/config/app.json`, `service-worker.js` (rebuild), con nota che `manifest.json` non ha `version` |
| Report storici identificabili come fotografie | **PASS (con riserva)** | i report con nota di stato sono espliciti; `B1_02D`, `B1_02E`, `POST_B1_02D_INDEPENDENT_AUDIT` riportano "18/18" senza nota, ma sono datati e titolati come report di task precedenti |

**Nessuna contraddizione di merito** trovata tra i documenti aggiornati e il codice. L'unico disallineamento è numerico e riguarda il conteggio dei test unitari (N-06).

## 6. N-04 — Idempotenza di `importEvents`

| Comportamento | Verifica diretta | Esito |
|---|---|---|
| Stesso `id` + stesso payload → duplicato | `imported: 0`, `duplicateEvents: 1`, `count: 1` | **PASS** |
| Stesso `id` + payload diverso → `CONFLICT`, nessuna sovrascrittura | `throw` con `code: CONFLICT`; payload memorizzato resta `{"n":1}` | **PASS** |
| `id` diversi + contenuto identico → entrambi importati | `importedEvents: 2`, `count: 3` | **PASS** |
| Nessuna deduplica semantica introdotta | nessun `createHash`/`subtle.digest`/`normalizeEvent`/`dedupe` in `event-store.js` e `local-repository.js` | **PASS** |
| Implementazione, test e documentazione concordano | spec §`importEvents` + `KNOWN_LIMITATIONS` L-07 + 3 test dedicati | **PASS** |

## 7. N-05 — Esecuzione della suite senza toccare gli artefatti originali

Procedura eseguita:

1. ispezione: `tests/build-isolation.test.js:36,48` eseguono `tools/build_site.mjs`; nessun altro test invoca la build o `git`;
2. copia isolata del working tree in `/tmp/gilda-audit` (tar con esclusione di `node_modules`, `dist`, `.agent_tmp`), `node_modules` copiato dall'originale, `dist` **assente** all'inizio;
3. fedeltà della copia verificata: 1308 file tracked e 13 untracked con **sha256 identico** all'originale;
4. esecuzione nella copia con runner resource-safe proprio (`cd /tmp/gilda-audit`, log in `/tmp/audit-logs`, heap cap, watchdog, circuit breaker);
5. risultati registrati (§8);
6. copia e log eliminati; nessun processo residuo.

| Verifica | Esito | Evidenza |
|---|---|---|
| La suite completa gira in isolamento | **PASS** | 347/347 unitari, 19/19 E2E nella copia |
| La build rigenera `dist` solo nella copia | **PASS** | `/tmp/gilda-audit/dist` creato con 1172 file; `dist` originale invariato (1172 file byte-identici, stessi hash e mtime) |
| `npm test` non è stato eseguito nel repository originale | **PASS** | solo letture e `git` nell'originale; tutti i run in `/tmp/gilda-audit` |
| Nessun artefatto temporaneo residuo | **PASS** | `/tmp/gilda-audit`, `/tmp/gilda-vuln`, `/tmp/audit-logs`, probe e baseline rimossi |

N-05 **non è un difetto applicativo**: è una proprietà del processo di test. La soluzione strutturale (rendere la directory di build configurabile nei test) resta consigliata ma non necessaria per l'auditabilità.

## 8. Test eseguiti

Preflight (prima di ogni run): RAM 13807–13833 MB disponibili su 15990 (riserva ≥4,8 GB rispettata), swap 0, `memory.max=max`, `memory.current` 1,4 GB, `oom_kill 0`, porta 4173 libera, nessun processo Node/Chromium, disco 54 GB liberi.

| Run (tutti in `/tmp/gilda-audit`) | Comando | Esito | Peak cgroup | Node VmRSS | OOM | Residui |
|---|---|---|---|---|---|---|
| Unit completi | `npm test` | **347 PASS / 0 FAIL** | 1494 MB | 7 MB | 0 | 0/0 |
| E2E aggregato | `node tools/e2e.mjs` | **19/19** (`expected=19 executed=19 passed=19 failed=0`) | 2488 MB | 322 MB | 0 | 0/0 |
| Remediation C1/C2 + N | `node --test tests/remediation-c1-c2.test.js tests/remediation-n01-n04.test.js` | **25 PASS / 0 FAIL** | — | — | — | — |
| XSS N-01 (8 payload) | probe DOM | 8/8 puliti | 1921 MB | 131 MB | 0 | 0/0 |
| XSS N-01 controllo negativo | probe DOM su copia vulnerabile | payload originale **eseguito** | 1903 MB* | 122 MB | 0 | 0/0 |
| Altri dialog (banca, onboarding) | probe DOM | puliti | 1955 MB | 125 MB | 0 | 0/0 |
| Modal HTML intenzionale (`#/ripassa`) | probe DOM | 62 elementi, `<dl>`, badge | 1903 MB | 122 MB | 0 | 0/0 |
| C2 su IndexedDB reale | probe `idb-atomicity` | 4/4 riprodotte | 2076 MB | 125 MB | 0 | 0/0 |

\* valore del run sulla copia con `confirmDialog` vulnerabile (picco registrato nella stessa fascia).

## 9. Preservazione C1 / C2

| Garanzia | Verifica | Esito |
|---|---|---|
| C1 validazione prima della conferma | `settings-backup.js:41-45` prima di `confirmDialog` `:46` | **PASS** |
| C1 annullamento senza scritture | `:53` `if (!confirmed) return;`; E2E: dati invariati (anche dopo payload N-01) | **PASS** |
| C1 backup invalido senza scritture | `:42-45`; E2E: nessun dialog, toast `danger`, dati invariati | **PASS** |
| C1 successo solo dopo import riuscito | `:54-58` | **PASS** |
| C1 nessun falso successo su errore di persistenza | probe: `QuotaExceededError` → `ok:false`, `STORAGE_UNAVAILABLE`, `localStorage` invariato, `store.state` = "Prima" | **PASS** |
| C2 singola transazione IndexedDB per batch | `event-store.js:122` (unica nel percorso batch) | **PASS** |
| C2 `add()` nel percorso batch | `:125`; `put()` resta solo a `:75` per l'append singolo | **PASS** |
| C2 abort completo su conflitto | probe reale: `conflict:true`, `count 3→3`, nessuno dei nuovi scritto | **PASS** |
| C2 nessun fallback in memoria nel batch fallito | `memory.push` solo nel ramo `backend === 'memory'` (`:107-109`), assente nei rami d'errore | **PASS** |
| C2 concorrenza tra schede senza sovrascritture | probe reale: batch scritto una volta, 6 eventi/6 id, secondo import `CONFLICT` | **PASS** |

## 10. Nuovi difetti

| ID | Gravità | Difetto | Evidenza |
|---|---|---|---|
| **N-06** | P3 (documentale) | Il conteggio dei test unitari è fermo a **336**: `GILDA_INDIVIDUAL_2_9_0_RELEASE_CHECKLIST.md` A5 ("atteso 336 PASS") e `GILDA_INDIVIDUAL_2_9_0_CONSOLIDATION_REPORT.md` nota di stato (`:9`, `:74`, `:75` "oggi 336") sono superati dai **347** test attuali. Al momento della release A5 fallirebbe | run isolato: `tests 347 / pass 347`; `grep 336` nei documenti |

Nessun altro difetto applicativo rilevato. Osservazione minore (non difetto): `B1_02D`, `B1_02E`, `POST_B1_02D_INDEPENDENT_AUDIT` riportano "18/18" senza nota di stato; sono datati e identificabili come storici, ma una nota esplicita li renderebbe inequivocabili.

## 11. Limitazioni residue

1. **N-06**: aggiornare 336 → 347 nei due punti indicati (condizione, non bloccante per il codice).
2. I test unitari N-01 sono strutturali: il DOM reale è verificato solo in Chromium (in Node non c'è DOM e `jsdom` non è installato per non modificare `package.json`).
3. `append` singolo conserva `put()` e il fallback in memoria (fuori ambito, invariato).
4. Idempotenza per `id` senza deduplica per contenuto (L-07, scelta dichiarata).
5. Collaudo su dispositivo iOS/iPadOS non eseguito (L-05).
6. Il processo di test continua a rigenerare `dist` nella directory di lavoro (N-05): mitigato proceduralmente, non strutturalmente.
7. I 36 processi Chromium zombie (RSS 0) restano nel namespace PID: innocui, non consumano memoria; nessun processo vivo.

---

# Verdetto

**`APPROVED WITH CONDITIONS`**

Verificato in modo indipendente:

- **N-01**: contratto testo-semplice, payload originale e 7 varianti senza esecuzione né elementi creati, controllo negativo che dimostra l'efficacia della correzione, HTML intenzionale di `openModal` preservato, nessun altro dialog vulnerabile.
- **N-02**: `unknownKeys` corretto e applicato, forme dei risultati coerenti con il contratto aggiornato, nessun consumatore di campi inesistenti, nessuna durabilità dichiarata su errore.
- **N-04**: idempotenza per `id` verificata nei tre casi, nessuna deduplica semantica introdotta.
- **N-05**: la suite completa (347 unitari, 19/19 E2E) gira in isolamento senza alterare gli artefatti originali; `dist` e service worker originali byte-identici.
- **C1/C2**: garanzie intatte, verificate su codice, test e IndexedDB reale.

**Condizione prima della release:**

1. **N-06** — allineare il conteggio dei test unitari a **347** nella checklist di release (A5) e nella nota di stato del report di consolidamento.

Questa approvazione **non** autorizza version bump, rigenerazione degli artefatti di release nel repository originale, commit, push, merge della PR, pubblicazione o deploy. Nessun commit, push, merge, rebase, deploy o bump è stato eseguito; branch `recovery/2.9.0` e HEAD `9251c13` invariati; PR #15 Draft.
