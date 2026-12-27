# Gilda Individual 2.9.0 — Independent Final Audit

**Data:** 2026-12-25 · **Auditore:** sessione indipendente read-only
**Repository:** `ecopraf/Gilda-Driver-License` · **Branch:** `recovery/2.9.0` · **HEAD:** `9251c13cfc3bc97d84b73493c2b475a2397d7301`
**PR #15:** `state=OPEN`, `isDraft=true`, `headRefOid=9251c13…`, `mergeable=MERGEABLE` — invariata.

**Verdetto: `APPROVED WITH CONDITIONS`**

Approvazione **tecnica**: nessun P0/P1, nessuna corruzione silenziosa dei dati, aggiornamento da 2.7.1/2.8.2 verificato sugli stati canonici reali. Restano **2 difetti P2 nuovi** (uno di contratto, uno di protezione di un'azione distruttiva) e 5 lacune documentali/test P3, più le condizioni di rilascio già note (versione, collaudo iOS). Dettaglio in §11–§12.

---

## 1. Executive summary

Ho verificato **direttamente** codice, test, build e comportamento runtime, senza fidarmi delle dichiarazioni del report di consolidamento.

**Confermato (verificato in modo indipendente)**

- **322 test unitari PASS / 0 FAIL** (eseguiti in questa sessione).
- **18/18 scenari E2E PASS**, 18 definiti, 18 eseguiti, exit 0, un solo browser, sequenziale (cgroup 2167 MB, Node 325 MB, nessun trip, `oom_kill 0`, zero processi residui).
- **Build: 1172 file** in `dist/`; bundle **senza dipendenze cloud**, senza file proibiti, con le correzioni applicate **byte-identiche** ai sorgenti (sha256).
- **R-16, R-11, R-06, D-07 (accettazione)** corretti e funzionanti: verificati con codice + probe runtime, non solo con i test.
- **Compatibilità 2.7.1 → 2.9.0 e 2.8.2 → 2.9.0**: lo stato canonico prodotto dai **moduli reali** delle due versioni passa `validateState` con **0 errori**, il boot non attiva la recovery, e i backup ufficiali (envelope) si importano correttamente.
- **D-05/R-14**: `gdl.device.v1` è realmente usata (`local-repository.js:16,664`), rimossa solo da reset-all, con esito che fallisce se la rimozione non riesce. Non è un riferimento phantom.

**Nuovi difetti trovati (non presenti nel report di consolidamento)**

| ID | Gravità | Sintesi |
|---|---|---|
| A-01 | **P2** | `importEvents` **non è atomico**: con un conflitto a metà batch l'operazione lancia `CONFLICT` ma gli eventi precedenti **restano scritti** (probe: count 1 → 2). Il contratto B1-01 dichiara "scrittura atomica per batch". |
| A-02 | **P2** | L'**importazione dei progressi** sostituisce lo stato **senza conferma** (`settings-backup.js:34-52`). Reset e accettazione recovery sono protetti, l'import no: D-07 è quindi chiuso solo parzialmente. |
| A-03 | P3 | Gli errori di import arrivano alla UI come oggetto: l'utente legge `RepositoryError: …` da `String(error)` (`ui.js:38`). |
| A-04 | P3 | **R-13 non è definito in nessun documento** del repository: rilievo non verificabile. |
| A-05 | P3 | Il "24 MB" dichiarato è il conteggio MiB del builder; `du` riporta 27 MB. Nessun difetto, solo unità. |
| A-06 | P3 | Dopo il fix R-16 il **bare state JSON** (senza envelope) è rifiutato, mentre `importText` lo accetta ancora: cambiamento di comportamento non documentato (nessun export ufficiale produce bare state). |
| A-07 | P3 | **Nessun test E2E** copre l'import dalla UI (file chooser → sostituzione stato): il percorso più critico è coperto solo a livello unitario. |
| A-08 | P3 | La versione è in **quattro** punti, non tre: `app-meta.js`, `package.json`, `data/config/app.json`, oltre al `VERSION` del service worker. `KNOWN_LIMITATIONS` (L-04) ne cita solo due/tre. |
| A-09 | P3 | Il `service-worker.js` **committato nella root** ha un fingerprint vecchio (`2.8.2-30ab6003ef`) rispetto al build (`2.8.2-daefa89d105c`). Non è un difetto perché `pages.yml` pubblica `dist/` (rigenerato in CI), ma va saputo. |

## 2. Repository e stato iniziale

| Voce | Valore |
|---|---|
| Repository | `github.com/ecopraf/Gilda-Driver-License` (origin, tracking `origin/recovery/2.9.0`) |
| Branch | `recovery/2.9.0` |
| HEAD | `9251c13cfc3bc97d84b73493c2b475a2397d7301` |
| PR #15 | OPEN, **Draft**, mergeable, head = HEAD locale/nemoto |
| File modificati (tracked) | `assets/js/core/storage.js`, `assets/js/storage/local-repository.js`, `assets/js/views/recovery.js`, `tools/e2e.mjs` |
| File non tracciati | `docs/GILDA_R2_…md`, `docs/GILDA_E2E_…md`, `docs/GILDA_INDIVIDUAL_2_9_0_CONSOLIDATION_REPORT.md`, `…_RELEASE_CHECKLIST.md`, `…_KNOWN_LIMITATIONS.md`, `tests/e2e-harness.test.js`, `tests/individual-stability.test.js` |
| Risorse | 16 GB RAM, 13.6 GB disponibili, `memory.events`: `max 0`, `oom_kill 0`, disco 25 GB |
| Processi iniziali | nessun Node, nessun Chromium, porta 4173 libera |

**Conferma esplicita:** il consolidamento **non** è dentro `9251c13`. Il commit `9251c13` è "restore uncommitted work after sandbox loss" e il lavoro di consolidamento (fix R-16/R-11/R-06/D-07 e documenti) vive **solo nel working tree**. Chi facesse `git checkout .` o `git clean -fd` perderebbe l'intero consolidamento.

## 3. Metodo e perimetro

- **Read-only**: nessuna scrittura su file tracciati, nessun commit/push, nessun bump, nessuna modifica a PR, manifest, service worker o dati.
- Snapshot sha256 di **1308 file tracciati** + file chiave prima e dopo (§13). Scritture consentite solo in `.agent_tmp/` (gitignored) e `/tmp`.
- **Probe runtime** con i moduli reali dell'app (`.agent_tmp/audit/probe.mjs`, `probe282.mjs`, `probe271.mjs`), inclusa l'estrazione dei moduli **storici** `2.7.1` (`10977ad`) e `2.8.2` (`main`) in `/tmp` per testare la compatibilità con gli stati canonici veri, non con forme ipotizzate.
- **Non ho eseguito la build** (`build_site.mjs` è un generatore che scrive file: vietato). Ho verificato il bundle esistente: conteggio file, output proibiti/richiesti, assenza di stringhe cloud, **sha256 dei file modificati vs copia in `dist/`**.
- Test eseguiti: `npm test` e aggregato E2E completo con heap cap, watchdog e circuit breaker.

## 4. Verifica delle correzioni

### R-16 — importazione sicura — **confermato**

- `local-repository.js:515-527`: `validateBackup` viene eseguito e il suo esito **blocca** la scrittura; nessuna chiamata a `store.importText` in caso di rifiuto.
- `store.importText` (`storage.js:1158-1180`) valida prima di assegnare `state` e **ripristina** lo stato precedente se `persist()` fallisce (1174-1177): nessuna scrittura parziale.
- Difesa in profondità: se `validateBackup` lanciasse, il flusso ricade su `importText`, che rivalida autonomamente.
- Probe: backup v2 → `UNSUPPORTED_VERSION`, **stato byte-identico**; backup incompleto → `IMPORT_ERROR`, stato invariato; backup di altra app → rifiutato; backup valido → importato.
- Limite della verifica: **bare state** ora rifiutato (A-06). Nessun export ufficiale (2.7.1, 2.8.2, 2.9.0) produce bare state: `exportData()` è identico nelle tre versioni e restituisce `{app, version, exportedAt, state}`.

### R-11 — durabilità eventi — **confermato**

- `local-repository.js:248-252` (`eventResult`): `durable = ok && backend !== 'memory'`.
- `local-repository.js:262-268`: il ramo duplicato ora usa **lo stesso criterio** (`eventStore.backend !== 'memory'`), non più `true` hardcoded.
- Ramo errore (282-292): `durable:false`, `status:'memory'`. Nessun percorso dichiara durabilità non dimostrata.

### R-06 — annidamento estensioni — **confermato, con semantica precisa**

- `storage.js:219-224`: guardia `depth > 64` con messaggio `annidamento eccessivo`.
- Probe sul confine: profondità **64 livelli → 0 errori**, **65 livelli → 1 errore**. Il limite effettivo è 64 livelli di oggetti annidati.
- Nessun falso rifiuto: stato 2.7.1 e 2.8.2 canonici → 0 errori; estensioni realistiche (array + oggetti) → 0 errori.
- Cicli: gestiti da `seen` (WeakSet) con messaggio `riferimento circolare` (non verificato in questa sessione con un oggetto ciclico reale: il ciclo non è rappresentabile in JSON, quindi il caso riguarda solo chiamate interne con oggetti vivi).

### D-07 — protezione delle azioni distruttive — **parzialmente confermato**

| Azione distruttiva | Conferma | Esito |
|---|---|---|
| Reset progressi (`settings-backup.js:52-58`) | `confirmDialog` con testo esplicito, escursione su annulla, gestione di `eventsCleared`/`deviceRemoved` | OK |
| Accettazione recovery (`recovery.js:135-146`) | `confirmDialog` danger + `if (!confirmed) return;`; E2E verifica **annulla** (quarantena e stato invariati) e **conferma** | OK |
| Import banca dati (`settings-bank.js:131`) | `confirmDialog` | OK |
| **Import progressi (`settings-backup.js:34-52`)** | **nessuna conferma**: selezionato il file, lo stato viene sostituito subito | **A-02 (P2)** |

Successo dichiarato solo dopo persistenza: `importData` marca lo stato persistito solo dopo `persist()` riuscito; `acceptRecovery` verifica il read-back (suite B1-02f, 12 test) e non chiude la quarantena senza verifica.

### E — Integrità della recovery — **confermato nel runtime**

- Il payload originale resta in `gdl.recovery.v1` e viene esportato byte-equal (E2E `testRecovery`, `testRecoveryAcceptMissingState`).
- Scrittura sulla chiave corretta: `target.key` + verifica `key`/`raw` prima della rimozione; `assertRecoveryClear` blocca `saveEvent`, `importEvents`, `deleteEvents`, `reset`, `clearEventStore`.
- Nessuna sovrascrittura di progressi più recenti senza decisione: `canAccept` richiede coincidenza candidato/stato in memoria e il commit riverifica lo stato persistito (`state_missing` → rifiuto, quarantena intatta).
- Multi-tab: **non** protetto (L-01).

## 5. Tabella completa dei rilievi

Legenda: **CLOSED-FIX** (corretto e verificato) · **CLOSED-DESIGN** (comportamento intenzionale, verificato) · **OPEN-DEFECT** · **INSUFFICIENT-EVIDENCE** · **ACCEPTED LIMITATION** · **N/A**.

| ID | Verdetto indipendente | Evidenza (file:riga / test / probe) | Limiti |
|---|---|---|---|
| D-01 provenienza ricostruzione | CLOSED-DESIGN | `9251c13` "restore uncommitted work"; report B1 tracciano B1-01…B1-02f | la cronologia pre-perdita non è ricostruibile: corretto non ricrearla |
| D-02 differenze vs 2.8.2 | CLOSED-DESIGN | `main`=`40b73e2`; `git diff main...HEAD` + working tree | il diff include modifiche non committate |
| D-03 accuratezza report | CLOSED-FIX (in questa sessione) | conteggi verificati: 322 test, 18 E2E, 1172 file | "24 MB" = MiB del builder (A-05) |
| D-04 commit vs test dichiarati | CLOSED-FIX | 322/322 e 18/18 rieseguiti oggi | — |
| D-05 / R-14 `gdl.device.v1` | CLOSED-DESIGN | `local-repository.js:16`, `:664` (reset-all), docs B1-01/B1-01a coerenti | nessuno: la chiave è usata |
| D-06 fixture storica 2.7.1 | CLOSED-FIX (prova reale) | modulo 2.7.1 reale (`10977ad`) → stato canonico → 0 errori, boot OK, envelope import OK | nessuna fixture byte-autentica nel repo; bare state rifiutato (A-06) |
| D-07 conferme azioni distruttive | **OPEN-DEFECT (parziale)** | confirm su reset/accettazione/banca; **assente su import progressi** | **A-02** |
| D-08 boot recovery + servizi PWA | CLOSED-FIX | E2E `testProductionDiagnostics` (store non esposto), `testOffline` (SW + offline reale), `main.js:57-72` registrazione SW | — |
| R-01 raw recuperabile | CLOSED-FIX | suite B1-02f (quarantena corrotta/valida esportabile) + E2E export byte-equal | — |
| R-02 chiave store | CLOSED-FIX | `target.key` + verifica key/raw; `assertRecoveryClear` | — |
| R-03 sovrascrittura/multi-tab | ACCEPTED LIMITATION | nessun `storage` listener/`BroadcastChannel`; protezioni locali presenti | L-01 |
| R-04 contratto `update()` | CLOSED-DESIGN | `tests/repository-semantics.test.js`, `repository-contract.test.js` | verificato via test, non riga per riga |
| R-05 costo copie profonde | CLOSED-DESIGN | `cloneState` sui confini; nessuna copia nel percorso caldo | non misurato con benchmark |
| R-06 annidamento | CLOSED-FIX | `storage.js:219-224` + probe confine 64/65 | ciclo non esercitato end-to-end |
| R-07 quarantena vuota | CLOSED-FIX | test `quarantine: chiave assente… vuota o corrotta sì` | — |
| R-08 backup storici | CLOSED-FIX | probe 2.7.1 e 2.8.2 (validate/boot/import) | L-02; A-06 |
| R-09 `lastPersistedAt` | CLOSED-FIX | `storage.js:946-959` ripristino su errore | — |
| R-10 classificazione errori | CLOSED-FIX con riserva | mappatura codici coerente (`local-repository.js:531-546`) | **A-03**: prefisso `RepositoryError:` in UI |
| R-11 `durable` memoria | CLOSED-FIX | `local-repository.js:248-252, 262-268` + test | — |
| R-12 `flush()` | CLOSED-DESIGN | esito per scrittura + ripristino stato; `tests/storage.test.js` | verificato via test |
| R-13 | **INSUFFICIENT-EVIDENCE** | **nessun documento del repo definisce R-13** | **A-04** |
| R-14 device key | CLOSED-DESIGN | vedi D-05 | — |
| R-15 uniformità risultati | CLOSED-DESIGN | `importEvents` → `{ok, importedEvents, duplicateEvents, warnings}` documentato e testato | **A-01** (atomicità, non uniformità) |
| R-16 import vs validate | CLOSED-FIX | `local-repository.js:515-527` + probe (stato invariato) | A-06, A-07 |

**Conteggio indipendente:** 12 CLOSED-FIX, 5 CLOSED-DESIGN, **1 OPEN-DEFECT parziale (D-07)**, **1 INSUFFICIENT-EVIDENCE (R-13)**, 1 ACCEPTED LIMITATION (R-03). Il report di consolidamento dichiarava "17 chiusi, 1 limite": **non è esatto** — D-07 era chiuso solo sull'accettazione, non sull'import, e R-13 non era mai stato censito.

## 6. Valutazione delle limitazioni dichiarate

### L-01 — Multi-tab (last-write-wins) — **accettabile, rischio basso**

- Si manifesta solo con **due schede aperte contemporaneamente** e scritture interlacciate; nell'uso normale (una scheda/PWA installata) non si verifica.
- Nessuna corruzione: lo stato viene validato a ogni boot e a ogni import; una scrittura "vecchia" non produce stati invalidi.
- Recuperabilità: il payload precedente resta esportabile finché non viene sovrascritto; l'app espone export continuo.
- Valutazione: **accettabile** per un'app Individual local-first. Raccomandazione (non bloccante): `BroadcastChannel` di invalidazione con test multi-contesto, quando si affronterà B1-05.

### L-02 — Backup legacy senza ledger eventi — **accettabile, percorso sicuro presente**

- Supportati: backup **envelope stato** di 2.7.1/2.8.2/2.9.0 (importabili, verificato), backup eventi separato (`exportEvents`), archivio canonico v2 **parsabile** ma **rifiutato in import** con messaggio esplicito: *"Il formato backup v2 sarà introdotto in B1-05."*
- Ripristinati: profilo, impostazioni, lezioni, statistiche domande/scenari/argomenti, sessioni, attività, streak, preferiti, flags, meta.
- Perché non soddisfa il contratto canonico v2: manca il ledger eventi e non esiste un singolo file ricostruttivo completo.
- Percorso sicuro: due export (stato + eventi) dichiarati nella UI; il rifiuto v2 è **esplicito e comprensibile** (manca solo la rifinitura A-03).
- Valutazione: **accettabile**, coerente con quanto dichiarato all'utente.

### L-03 — Ultimo intervallo perso su kill — **non risolto, impatto limitato al conteggio del tempo**

- Nessun heartbeat: solo `visibilitychange` nella vista lezione (`views/lesson.js:421`).
- Può compromettere: **solo** il tempo di studio (minuti) dell'intervallo interrotto. **Non** progressi, risposte, sessioni concluse, streak già registrate, né dati persistiti.
- Verifica tecnica: assenza di heartbeat confermata per ispezione; **non** esiste prova di correttezza del conteggio in caso di kill → non dichiarato risolto.

### L-04 — Versione 2.8.2 — **coerente ma non pronta per il bump**

- Coerenza attuale: `app-meta.js` = `package.json` = **2.8.2**; `data/config/app.json` = **2.8.2**; `manifest.json` **senza campo version**; `service-worker.js` root `2.8.2-30ab6003ef`, `dist/service-worker.js` `2.8.2-daefa89d105c` (rigenerato).
- `app.json` alla radice **non esiste** nel repository: la voce del mandato va riferita a `data/config/app.json`.
- Giudizio: il repository è **tecnicamente pronto** al passaggio (un solo punto di verità per il codice, SW rigenerato in build, `pages.yml` pubblica `dist/`), ma il bump richiede **4 punti** e non 3 (**A-08**).

### L-05 — Collaudo iOS/iPadOS — **checklist completa, collaudo NON eseguito**

- Automatizzabile e già coperto: avvio, quiz, esame, reset, backup/ripristino, offline, recovery, assenza asset mancanti (18 E2E, incluso `setOffline(true)` + precache > 1000 risorse).
- Desktop non eseguito in questa sessione (nessun browser interattivo): gli E2E girano su Chromium headless, che **non** equivale a un collaudo desktop.
- Richiede dispositivo reale: installazione PWA, VoiceOver, aree di tocco, tema, rotazione, prestazioni, aggiornamento SW su iOS.
- **Non dichiaro superato il collaudo iOS.**

## 7. Autonomia della build Individual

| Verifica | Esito |
|---|---|
| Dipendenze runtime (`package.json`) | nessuna (`dependencies: {}`; dev solo `axe-core`, `playwright-core`) |
| Stringhe `supabase|vercel|firebase|auth0|clerk|amplify` nel sorgente | nessuna occorrenza applicativa: solo **guardie di build** in `tools/build/individual.mjs:24-62` che *escludono/rifiutano* `vercel.json`, `.vercelignore`, `@supabase/`, `apps/autoscuole` |
| Stringhe cloud nel bundle `dist/` | **nessuna** |
| Output proibiti in `dist/` | assenti: `tools`, `tests`, `packages`, `docs`, `package.json`, `vercel.json`, `.vercelignore` |
| Output richiesti | presenti: `index.html`, `manifest.json`, `service-worker.js`, `data/config/app.json` |
| Autenticazione / workspace / multi-tenant | nessun riferimento in sorgente né bundle |
| Chiamate di rete | un solo `fetch` in `assets/js/data.js:34`, verso **path relativi same-origin** (banca dati statica); nessuna origine esterna |
| Asset esterni in `index.html` | nessuno: solo `./assets/...`, `./manifest.json`, `./icons/...` |
| URL esterne nei sorgenti | solo link citazionali (`w3.org`, `mit.gov.it`, `normattiva.it`, `portaleautomobilista.it`) |
| Offline | E2E `testOffline`: precache > 1000 risorse, `setOffline(true)`, reload, dashboard operativa |

**Conclusione: la build Individual è autonoma.** Non ho trovato dipendenze cloud o backend obbligatori, diretti o indiretti.

## 8. Test unitari ed E2E

| Verifica | Dichiarato | Misurato oggi | Esito |
|---|---|---|---|
| Test unitari/statici | 322 | **322 PASS / 0 FAIL** | confermato |
| File di test | 32 | 32 (`tests/*.test.js`) | confermato |
| Scenari E2E definiti | 18 | **18** (registry = funzioni) | confermato |
| Scenari E2E eseguiti | 18 | **18** (`executed=18`) | confermato |
| Esito E2E | 18/18 PASS | **18/18 PASS**, exit 0, 18 righe `PASS` | confermato |
| Risorse E2E | — | cgroup 2167 MB, Node 325 MB, breaker non scattato, `oom_kill 0`, 0 processi residui | conforme al protocollo |
| Heap cap / watchdog | — | 1024 MB, watchdog attivo, un browser alla volta | conforme |

Copertura non ridotta, nessun test disabilitato, nessun retry dopo anomalia.

## 9. Build e bundle

- **1172 file** in `dist/` — confermato (`find dist -type f | wc -l`).
- Dimensione: **24 MiB** secondo il builder (`Build statica: 1172 file, 24 MB in dist/`); `du -sh` riporta 27 MB per overhead di blocchi (A-05, cosmetico).
- I tre file applicativi modificati nel working tree sono presenti in `dist/` con **sha256 identico** al sorgente: bundle allineato al codice.
- `pages.yml` pubblica `path: dist` su push a `main`: il service worker servito è quello rigenerato in CI (fingerprint nuovo), non quello committato nella root (A-09, informativo).
- Build **non rieseguita** in questa sede (generatore che scrive: vietato dal mandato); la verifica è sull'artefatto esistente + corrispondenza hash con i sorgenti.

## 10. Compatibilità 2.8.2 → 2.9.0

| Aspetto | Metodo | Esito |
|---|---|---|
| Schema di stato | `STATE_VERSION = 1` in 1.1.0, 2.7.1, 2.8.2 e 2.9.0 (`git log -S`) | invariato |
| Stato canonico 2.8.2 reale | modulo 2.8.2 (`main`) + `normalizeState` → `validateState` | **0 errori** |
| Boot 2.9.0 con stato 2.8.2 | `createStore` + storage precompilato | nessuna recovery, dati caricati (nome, lezioni, sessioni) |
| Backup 2.8.2 (envelope) | `repository.importData` | **ok**, dati ripristinati |
| Stato canonico 2.7.1 reale | modulo 2.7.1 (`10977ad`) → `validateState` | **0 errori** |
| Boot 2.9.0 con stato 2.7.1 | `createStore` | nessuna recovery, dati caricati |
| Backup 2.7.1 (envelope) | `importData` | **ok** |
| Bare state (senza envelope) | `importData` | **rifiutato** (A-06); nessun export ufficiale lo produce |
| Aggiornamento service worker | codice `main.js:57-72` (`controllerchange`, `skipWaiting`) + SW `activate` (pulizia cache `gdl-*`) + E2E offline | conforme per ispezione e test |
| Collaudo su dispositivo reale | non eseguibile qui | **non verificato** (L-05) |
| Dati personali reali | mai usati | conforme al mandato |

**Giudizio:** l'aggiornamento **non** può provocare perdita o sovrascrittura dei dati per gli stati canonici di 2.7.1 e 2.8.2: lo stato viene letto, validato e normalizzato; in caso di anomalia scatta la quarantena con export del payload originale. Resta non dimostrato su dispositivo reale.

## 11. Rischi residui

| ID | Rischio | Gravità | Impatto | Recuperabilità |
|---|---|---|---|---|
| A-01 | `importEvents` non atomico: fallimento a metà batch con eventi già scritti | **P2** | contratto B1-01 violato; oggi **nessun percorso UI** usa `importEvents` | eventi append-only, import ripetibile; nessuna corruzione |
| A-02 | Import progressi senza conferma | **P2** | sovrascrittura dei progressi su selezione file errata | solo se l'utente ha esportato prima |
| A-03 | Errore di import mostrato come `RepositoryError: …` | P3 | messaggio meno leggibile | — |
| A-04 | R-13 non definito | P3 | rilievo non verificabile | richiede il testo originale |
| A-06 | Bare state rifiutato ma non documentato | P3 | confusione per file prodotti a mano | envelope sempre accettato |
| A-07 | Nessun E2E sull'import UI | P3 | regressioni UI non intercettate | coperto a livello unitario |
| A-08 | Versione in 4 punti | P3 | bump incompleto al rilascio | — |
| A-09 | SW root committato ≠ SW del build | P3 | solo se si pubblicasse la root invece di `dist` | `pages.yml` pubblica `dist` |
| L-01 | Multi-tab last-write-wins | P3 accettato | perdita dell'ultima modifica di una scheda | export/quarantena |
| L-02 | Backup legacy senza eventi | P3 accettato | due file da conservare | UI lo dichiara |
| L-03 | Ultimo intervallo su kill | P3 accettato | solo minuti di studio | nessun dato perso |

Nessun rischio P0/P1. Nessun percorso di **corruzione silenziosa** dei dati individuato.

## 12. Azioni necessarie prima del rilascio

**Condizioni bloccanti dell'approvazione (P2)**

1. **C1 — A-02**: aggiungere `confirmDialog` prima dell'import dei progressi (testo: sostituzione dei progressi attuali, export consigliato) e un test E2E/unitario del percorso annulla.
2. **C2 — A-01**: rendere `importEvents` atomico (pre-verifica dei conflitti prima di ogni `append`, oppure rollback via `deleteMany` degli id già scritti) **oppure** modificare il contratto B1-01 dichiarando esplicitamente la semantica non atomica. Senza una delle due, il contratto e il codice restano incoerenti.

**Condizioni pre-pubblicazione già note**

3. **C3 — L-04/A-08**: bump coordinato a 2.9.0 di `app-meta.js`, `package.json`, `data/config/app.json` + rebuild (nuovo `VERSION` SW in `dist/`).
4. **C4 — L-05**: collaudo manuale su iPhone/iPad con la checklist esistente; nessuna dichiarazione di superamento senza esecuzione.
5. **C5 — A-04**: fornire il testo originale del rilievo R-13 (o dichiararlo ritirato) affinché la chiusura dei rilievi sia completa e tracciabile.

**Raccomandazioni non bloccanti**

6. A-03: `toast(result.error?.message || result.error)` in `settings-backup.js`.
7. A-06: documentare in `KNOWN_LIMITATIONS` che i file "bare state" non sono importabili mentre gli export ufficiali sì.
8. A-07: aggiungere uno scenario E2E di import rifiutato (verifica messaggio) e di import riuscito.
9. Aggiornare `docs/GILDA_INDIVIDUAL_2_9_0_CONSOLIDATION_REPORT.md`: 17 rilievi chiusi **non è corretto** (D-07 parziale, R-13 assente).

## 13. Verifica finale di non modificazione

```
$ git ls-files -z | xargs -0 sha256sum > after-tracked.sha256
$ diff -q before-tracked.sha256 after-tracked.sha256
(identici)

$ sha256sum -c before-key.sha256
(tutti OK)

$ git status --porcelain
 M assets/js/core/storage.js
 M assets/js/storage/local-repository.js
 M assets/js/views/recovery.js
 M tools/e2e.mjs
?? docs/GILDA_E2E_COVERAGE_COMPLETION_REPORT_2.9.0.md
?? docs/GILDA_INDIVIDUAL_2_9_0_CONSOLIDATION_REPORT.md
?? docs/GILDA_INDIVIDUAL_2_9_0_RELEASE_CHECKLIST.md
?? docs/GILDA_INDIVIDUAL_KNOWN_LIMITATIONS.md
?? docs/GILDA_R2_PLAYWRIGHT_MEMORY_DIAGNOSIS_REPORT_2.9.0.md
?? tests/e2e-harness.test.js
?? tests/individual-stability.test.js

$ git rev-parse --short HEAD
9251c13
```

- **1308 file tracciati: byte-identici** prima e dopo l'audit.
- **Nessun documento esistente modificato**: `CONSOLIDATION_REPORT`, `KNOWN_LIMITATIONS`, `RELEASE_CHECKLIST`, report R2/E2E e test invariati (hash verificati).
- Unico file creato dall'audit: **questo report**.
- Scritture confinate a `.agent_tmp/` (gitignored) e `/tmp`.
- HEAD, branch e PR #15 invariati; nessun commit, push, merge, deploy, bump o modifica a manifest/SW.

---

# Esito finale

**Verdetto: `APPROVED WITH CONDITIONS`.**

Approvazione **tecnica** del consolidamento 2.9.0: le correzioni dichiarate sono reali e verificate, i test dichiarati sono riproducibili, la build è autonoma, la compatibilità con i dati 2.7.1/2.8.2 è dimostrata sugli stati canonici reali. **Non** è autorizzazione alla pubblicazione: restano due condizioni P2 (conferma sull'import, atomicità di `importEvents`) e le condizioni di rilascio già note (versione, collaudo iOS).

**Blocchi:** nessun P0/P1. Condizioni C1 e C2 prima di qualsiasi autorizzazione; C3–C5 prima della pubblicazione.

**Limitazioni accettabili:** L-01 (multi-tab), L-02 (backup legacy senza ledger), L-03 (ultimo intervallo), con le motivazioni del §6.

**Interventi necessari:** §12, punti 1–9.

**Raccomandazione conclusiva:** correggere C1 e C2 in un intervento mirato (entrambi piccoli e circoscritti: un `confirmDialog` e una pre-verifica conflitti), poi richiedere una nuova verifica puntuale delle sole due aree toccate e procedere con il bump di versione e il collaudo su dispositivo. Nessuna delle due correzioni richiede modifiche architetturali.
