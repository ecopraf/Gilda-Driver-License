# GILDA_AUTOSCUOLE_ARCHITECTURE_AUDIT.md

**Audit architetturale — Gilda Driver License 2.7.1 → Gilda Autoscuole**

- Repository: `ecopraf/Gilda-Driver-License`
- Branch: `main`
- HEAD verificato: `10977ad` — “Record 2.7.1 production verification”
- Versione di riferimento: **2.7.1** (non 2.0.5)
- Data audit: 8 dicembre 2026
- Modalità: analisi read-only; il presente file è stato aggiunto al repository su richiesta esplicita dell’utente dopo l’audit.

**Aggiornamento 2.8.0 (20 dicembre 2026):** sono stati implementati il contratto `LearningRepository`, l’adapter `LocalRepository`, `LearningService`, il modello eventi e l’event store IndexedDB, insieme all’identità astratta individuale/scuola. Non sono stati implementati Supabase, autenticazione, tenant, ruoli, RLS, outbox o dashboard insegnante; restano rinviati alla 2.9.0. Dettagli in [`architecture-2.8.0.md`](architecture-2.8.0.md) e [`release-2.8.0-report.md`](release-2.8.0-report.md).

**Aggiornamento 2.8.1 (21 dicembre 2026):** consolidamento senza nuove funzionalità cloud. Le domande non risposte sono eventi distinti (`answerGiven: null`, `answerCorrect: null`), il reset locale cancella anche `gdl-events`, e il tempo delle lezioni è un aggregato di sessioni attive (`activeMs`). Dettagli in [`release-2.8.1-report.md`](release-2.8.1-report.md).

**Aggiornamento 2.8.2 (21 dicembre 2026):** il tempo delle lezioni viene sospeso con scheda in background tramite `visibilitychange`, `pagehide` e `pageshow`; le sessioni sono idempotenti e una lezione completata non viene riaperta. Nessuna modifica a banca dati, autenticazione, tenant o cloud. Dettagli in [`release-2.8.2-report.md`](release-2.8.2-report.md).

**Legenda:**

- **[FATTO]** verificato direttamente nel codice, nei dati, nei test, nella CI o nella produzione.
- **[IPOTESI]** deduzione tecnica plausibile, non ancora provata con un test dedicato.
- **[PROPOSTA]** scelta architetturale suggerita, da approvare.
- **[NON VERIFICABILE]** richiede accesso esterno, documentazione legale o prova su dispositivo non eseguibile in questa fase.

---

## 1. Executive summary

**Gilda Driver License 2.7.1 è un prodotto individuale maturo e ben testato, con un motore didattico riutilizzabile. Non è però una base pronta per diventare una piattaforma multi-autoscuola senza una fase architetturale intermedia.**

Il progetto eccelle in:

- contenuti didattici: 25 moduli, 210 sezioni, 125 mini quiz;
- banca quiz: 7.011 domande ufficiali + 305 originali;
- quiz, esame, scenari, ripasso programmato;
- PWA offline;
- statistiche individuali;
- test automatici e pipeline GitHub Pages.

Mancano invece, in modo strutturale:

- identità utente, ruoli e tenant;
- isolamento tra autoscuole;
- eventi di apprendimento granulari;
- sincronizzazione cloud e outbox offline;
- dashboard insegnante;
- assegnazioni e percorsi;
- branding multi-tenant;
- licenze, posti e abbonamenti;
- RLS e modello di sicurezza server-side.

### 1.1 Giudizio per area

| Area | Stato 2.7.1 | Riuso per Gilda Autoscuole | Giudizio |
|---|---|---|---|
| Motore quiz/esame/scenari | Completo e testato | Alto | Riutilizzare quasi integralmente |
| Statistiche e ripasso | Completo, ma aggregato | Medio-alto | Estrarre selettori e aggiungere eventi |
| Persistenza | Solo locale, sincrona | Basso per cloud | Rifattorizzare con adapter |
| Routing e shell | Monoutente, hash routing | Basso per ruoli/tenant | Nuova shell scuole |
| PWA/offline | Buona per individuale | Medio | Separare cache pubblica e dati autenticati |
| Contenuti | 25 moduli, 7.011 quiz, 271 segnali | Alto | Condividere, con verifica legale |
| Test | 163 unit + E2E | Alto per regressione individuale | Estendere a RLS, sync, ruoli |
| Deploy | GitHub Pages | Basso per SaaS | Vercel per scuole, Pages per individuale |

### 1.2 Evidenze principali

1. **[FATTO]** Versione coerente: `package.json`, `package-lock.json`, `data/config/app.json` = 2.7.1; service worker `2.7.1-237702d154`.
2. **[FATTO]** Produzione 2.7.1; ultima pipeline GitHub Actions sul commit `10977ad` = success.
3. **[FATTO]** `npm test`: 163/163 test superati.
4. **[FATTO]** `npm run test:e2e`: tutti i controlli superati, 1.159 risorse in cache, 133 ms DCL, 81 richieste, 6.097 KB.
5. **[FATTO]** `npm run check:explanations`: copertura completa, 0 domande scoperte, 0 spiegazioni orfane.
6. **[FATTO]** Banca ufficiale: 7.011 domande, ID unici, 3.959 associazioni immagine.
7. **[FATTO]** Spiegazioni: 7.011/7.011 `verified`, 0 `synthetic`, 0 `module-link`.
8. **[FATTO]** Motore `assets/js/core/` quasi interamente puro e testabile senza DOM.
9. **[FATTO]** Persistenza singleton sincrona su `localStorage`: `store = createStore({ storage: window.localStorage })` in `assets/js/store.js:6`.
10. **[FATTO]** Stato aggregato, non event-sourced: `questionStats`, `topicStats`, `scenarioStats`, `sessions` non contengono i singoli tentativi con ID domanda, timestamp e tempo di risposta.
11. **[FATTO]** Sessioni limitate a 250 (`core/storage.js:165-168`, `core/stats.js:121-125`).
12. **[FATTO]** Dettaglio esame in `sessionStorage`, non nel backup e non in cloud (`views/exam-session.js:3-60`).
13. **[FATTO]** Nessuna integrazione Supabase/Vercel nel codice: nessuna dipendenza Supabase, nessuna variabile d’ambiente applicativa, nessun workflow Vercel.
14. **[FATTO]** PWA: 1.159 risorse / circa 28 MB; include anche `data/quizzes/explanations-verified-additions.json` (2,3 MB), artefatto di generazione non usato dal runtime (`service-worker.js:1152`).

### 1.3 Raccomandazione

**[PROPOSTA]** Non aggiungere Supabase direttamente all’app attuale. Procedere in due binari:

1. **Gilda Individual**: congelare la shell attuale, mantenere `localStorage`, backup JSON, offline e GitHub Pages.
2. **Gilda Autoscuole**: nuova shell `schools/` nello stesso repository, che riusa `assets/js/core/`, aggiunge identità, tenant, event ledger, sync, dashboard insegnante e branding.

La prima release tecnica non deve essere la dashboard insegnante. Deve essere **2.8.0 — separazione del motore e della persistenza**, senza cambiare il comportamento dell’app individuale.

---
## 2. Stato reale della versione 2.7.1

### 2.1 Versioni e pubblicazione

| Elemento | Valore verificato |
|---|---|
| `package.json` | 2.7.1 |
| `package-lock.json` | 2.7.1 |
| `data/config/app.json` | 2.7.1, `contentUpdated: 2026-12-20` |
| Service worker | `2.7.1-237702d154` |
| HEAD | `10977ad` |
| Branch | `main`, pulito |
| Produzione | `https://ecopraf.github.io/Gilda-Driver-License/` |
| Produzione `app.json` | 2.7.1 |
| CI ultima run | success su `10977ad` |
| Tag Git | nessuno |

**Conclusione [FATTO]**: la base di analisi è effettivamente la 2.7.1, non la 2.0.5. La versione dichiarata coincide con quella pubblicata.

### 2.2 Struttura e dimensione

| Area | Quantità |
|---|---:|
| Moduli lezione | 25 |
| Sezioni didattiche totali | 210 |
| Mini quiz totali | 125 |
| Moduli con audit `reviewed` | 25/25 |
| Segnali in enciclopedia | 271 |
| Categorie segnali | 12 |
| Segnali con immagine ufficiale | 266 |
| Domande ufficiali | 7.011 |
| Domande didattiche originali | 305 |
| Scenari | 34 |
| Figure uniche quesiti | 744 |
| Associazioni figura-domanda | 3.959 |
| Spiegazioni editoriali | 7.011 |
| Risorse precache | 1.159 |
| Dimensione `dist/` locale | circa 28 MB |

### 2.3 Dipendenze, build e test

- **[FATTO]** Nessuna dipendenza runtime: l’app è vanilla HTML/CSS/ES modules.
- **[FATTO]** Dev dependencies: `axe-core`, `playwright-core`.
- **[FATTO]** Build: `npm run build` → `tools/build_site.mjs` copia l’artefatto in `dist/`, escludendo test, tools e documentazione di sviluppo.
- **[FATTO]** Service worker generato da `tools/build_sw.py`, non modificabile a mano.
- **[FATTO]** Test: `npm test` (Node test runner), `npm run test:e2e` (Playwright/Chromium).
- **[FATTO]** CI: `.github/workflows/pages.yml` esegue `npm ci`, `npm test`, Playwright, E2E, build e deploy su GitHub Pages solo da `main`.
- **[FATTO]** Non esiste una pipeline Vercel né una pipeline Supabase.
- **[FATTO]** Non esistono tag di release; la versioning è affidata a `package.json`, commit e documentazione.

### 2.4 Documentazione: stato e incoerenze

- **[FATTO]** `docs/pwa-ios-verification.md` dichiara versione 2.0.3, 1.156 risorse e 154 test (`docs/pwa-ios-verification.md:4,22,28`). Il codice attuale è 2.7.1, 1.159 risorse, 163 test.
- **[FATTO]** `docs/quality-report.md` contiene ancora una sezione “Stato della versione” centrata sulla 2.0.3 (`docs/quality-report.md:24-31`), pur avendo in testa le note 2.7.1.
- **[FATTO]** `README.md:361` dice che l’integrità della banca è verificata “sui dati, non domanda per domanda contro il PDF”; `data/quizzes/official.json` contiene invece un oggetto `verification` che dichiara il confronto con il PDF: 7.011 domande, 0 testi diversi, 0 risposte diverse, 0 mancanti.
- **[FATTO]** `tools/generate_explanations.py` ha un docstring che descrive ancora il vecchio modello “202 hand-reviewed + synthetic/module-link”.
- **[FATTO]** `data/quizzes/explanations.json` ha `version: "2.0.0"`, mentre l’app è 2.7.1.

**Giudizio [IPOTESI]**: la documentazione è ricca e utile, ma non è una fonte sufficiente per l’audit. Il codice e i dati devono prevalere. Prima della fase 2.8 conviene riconciliare queste incoerenze.

---
## 3. Architettura attuale

### 3.1 Schema logico

```text
index.html
  └─ assets/js/main.js
       ├─ loadData()
       │    ├─ data/config/app.json
       │    ├─ data/lessons/index.json + 25 moduli
       │    ├─ data/quizzes/bank.json          (305 originali)
       │    ├─ data/quizzes/official.json      (7.011 ufficiali)
       │    ├─ data/quizzes/explanations-meta.json
       │    ├─ data/signs/signs.json
       │    ├─ data/assets/catalog.json
       │    └─ data/scenarios/scenarios.json
       ├─ initChrome()  → sidebar, topbar, tabbar, onboarding locale
       ├─ createRouter() → hash routing
       └─ store (localStorage) ↔ core/stats, quiz, exam, srs, insights
            └─ views/*  (DOM)

service-worker.js
  ├─ precache 1.159 risorse
  ├─ cache-first per asset
  ├─ network-first per navigazione
  └─ stale-while-revalidate per data/

db.js (IndexedDB)
  └─ solo banca importata dall’utente
```

### 3.2 Boot e routing

- **[FATTO]** `main.js:89-142`: `boot()` attende `loadData()` prima di inizializzare chrome e router.
- **[FATTO]** Routing hash-based (`#/impara`, `#/lezione/L01`, `#/esame/run`), definito in `main.js:103-127` e implementato in `router.js:3-52`.
- **[FATTO]** Non esistono route guard, ruoli, tenant o redirect di autenticazione.
- **[FATTO]** `chrome.js:201-240` mostra un onboarding non dismissibile che chiede il nome e lo salva nel profilo locale.
- **[FATTO]** `window.__GDL__` espone `store`, `data`, `router`, `bankInfo` per test/E2E (`main.js:142`).

### 3.3 Separazione attuale

| Livello | File | DOM | Accoppiamento individuale |
|---|---|---|---|
| Logica pura | `core/quiz.js`, `core/exam.js`, `core/scenarios.js`, `core/srs.js`, `core/stats.js`, `core/insights.js`, `core/mistakes.js`, `core/rng.js`, `core/date.js`, `core/format.js`, `core/import.js`, `core/sign-study.js` | No | Basso |
| Storage | `core/storage.js` | No | Medio: schema e chiavi individuali |
| Store | `store.js` | No, ma usa `window.localStorage` all’import | Alto |
| Dati | `data.js` | No, ma usa `fetch` e singleton globale | Alto |
| UI | `ui.js`, `icons.js`, `diagrams.js` | Sì | Medio |
| Viste | `views/*` | Sì | Alto |
| Shell | `main.js`, `chrome.js`, `router.js` | Sì | Alto |

### 3.4 PWA attuale

- **[FATTO]** `manifest.json` statico: “Gilda Drive License”, “Gilda Drive”, icone 192/512/maskable, `start_url: "./"`, `scope: "./"`.
- **[FATTO]** `service-worker.js:1194-1246`: cache-first per asset, network-first per navigazione, stale-while-revalidate per `data/`.
- **[FATTO]** Le richieste cross-origin sono ignorate (`url.origin !== self.location.origin`), quindi una futura chiamata diretta a `https://*.supabase.co` non verrebbe cachata.
- **[FATTO]** Le richieste same-origin sotto `data/` vengono cachate; una futura API same-origin con dati personali sarebbe a rischio se non esclusa.
- **[FATTO]** `networkFirst` mette in cache anche le risposte di navigazione same-origin; oggi la shell è statica, ma in futuro potrebbe cachare HTML autenticato se servito same-origin.
- **[FATTO]** La PWA è verificata solo in Chromium; iOS fisico è ancora “Da eseguire” in `docs/pwa-ios-verification.md`.

---
## 4. Componenti riutilizzabili e refactoring

### 4.1 Matrice di riuso

| Componente | Riuso individuale | Riuso autoscuole | Azione |
|---|---|---|---|
| `core/quiz.js` | Sì | Sì | Estrarre come servizio condiviso |
| `core/exam.js` | Sì | Sì | Riutilizzare; aggiungere `assignment_id` e timing per domanda |
| `core/scenarios.js` | Sì | Sì | Riutilizzare; aggiungere `response_ms` e eventi |
| `core/srs.js` | Sì | Sì | Riutilizzare come motore derivato; non sincronizzare lo stato SRS come verità primaria |
| `core/stats.js` | Sì | Sì, con refactor | Separare selettori da mutatori; aggiungere snapshot cloud |
| `core/insights.js` | Sì | Sì | Riutilizzare per dashboard insegnante |
| `core/mistakes.js` | Sì | Sì | Riutilizzare; serve storico eventi per finestre temporali |
| `core/rng.js`, `date.js`, `format.js` | Sì | Sì | Nessuna modifica |
| `core/sign-study.js` | Sì | Sì | Riutilizzare |
| `core/import.js` | Sì | Solo superadmin/content admin | Non esporre all’allievo in modalità scuole |
| `core/storage.js` | Sì | No, da rifattorizzare | Introdurre adapter e migrazioni |
| `store.js` | Sì | No, da sostituire | LearningService + repository per identità |
| `data.js` | Sì | Sì, con versioning | Aggiungere content service e tenant config |
| `ui.js` | Sì | Sì, con branding | Estrarre token e componenti condivisi |
| `views/quiz.js`, `lesson.js`, `exam-runner.js`, `scenarios.js` | Sì | Sì, con hook eventi | Aggiungere `LearningService` e contesto assegnazione |
| `views/dashboard.js`, `progress.js` | Sì | Parziale | Riusare selettori, non l’intera vista |
| `chrome.js` | Sì | No | Nuova shell con auth, ruoli, branding |
| `exam-session.js` | Sì | No | Sostituire `sessionStorage` con repository |
| `db.js` | Sì | Sì, estendere | Aggiungere store per outbox e cache eventi |
| `service-worker.js` | Sì | Sì, con separazione cache | Escludere API/auth, versionare per target |

### 4.2 Cosa è troppo accoppiato alla modalità individuale

- **[FATTO]** `store` è un singleton creato all’import con `window.localStorage` (`store.js:6`). Non può rappresentare due utenti o due tenant nello stesso tab.
- **[FATTO]** Le viste importano direttamente `store` e `data`; non ricevono un contesto applicativo.
- **[FATTO]** `data` è un singleton globale con la banca ufficiale e le domande originali; non esiste un livello “contenuti del tenant”.
- **[FATTO]** `chrome.js` contiene nome, brand e onboarding locale.
- **[FATTO]** `exam-session.js` usa `sessionStorage` con chiavi globali `gdl.exam.active` e `gdl.exam.result.<id>`.
- **[FATTO]** `settings-backup.js` esporta solo `store.state`; non include banca importata né risultati dettagliati in `sessionStorage`.
- **[FATTO]** `resetProgress()` chiama `store.reset()`, che azzera profilo e impostazioni, non solo i progressi (`store.js:146-148`, `core/storage.js:287-292`).

### 4.3 Struttura target proposta

**[PROPOSTA]** Un unico repository, due shell sottili e un motore condiviso:

```text
/assets/js/core/                  # motore puro condiviso
  events/                         # event model, outbox, sync (nuovo)
  analytics/                      # selettori per studente/insegnante (nuovo)
  storage/                        # adapter e migrazioni (nuovo)
  quiz.js, exam.js, scenarios.js, srs.js, stats.js, insights.js, mistakes.js
/assets/js/content/               # caricamento contenuti e versioning (nuovo)
/assets/js/individual/            # shell attuale, congelata
  main.js, chrome.js, store.js, views/
/assets/js/schools/               # nuova shell
  main.js, auth.js, tenant.js, store.js, sync.js, views/
/assets/css/                      # stili condivisi + token brand
/data/                            # contenuti condivisi e versionati
/schools/index.html               # entry point scuole
```

Per non rompere l’app individuale, la migrazione può essere graduale:

1. mantenere gli import attuali;
2. introdurre `core/learning-service.js` e `core/storage-adapter.js`;
3. far delegare `store.js` all’adapter locale;
4. aggiungere la shell `schools/` solo dopo che la regressione individuale è verde.

---
## 5. Debito tecnico e punti critici

| # | Problema | Evidenza | Impatto | Gravità |
|---:|---|---|---|---|
| 1 | Store singleton legato a `localStorage` | `store.js:6` | Impossibile multiutente/multi-tenant nello stesso tab | Alta |
| 2 | Persistenza sincrona e monolitica | `core/storage.js:224-327` | Nessun adapter async, nessuna coda, nessuna conferma server | Alta |
| 3 | `normalizeState` ricostruisce solo campi noti | `core/storage.js:118-221` | Nuovi campi sync/tenant vengono scartati se non aggiunti esplicitamente | Alta |
| 4 | Sessioni limitate a 250 | `core/storage.js:165-168` | Storico insegnante incompleto | Alta |
| 5 | Nessun event ledger | `core/stats.js:30-125` | Solo aggregati; niente tempi per domanda, sequenza, tentativi | Alta |
| 6 | Esame in `sessionStorage` | `views/exam-session.js:3-60` | Dettaglio perso alla chiusura tab; non esportabile | Alta |
| 7 | Risposte esame senza `responseMs` | `views/exam-runner.js:189-191` | Impossibile analizzare tempi nell’esame | Alta |
| 8 | Scenari senza `responseMs` | `core/scenarios.js:50-80` | Impossibile analizzare tempi/scelte per scenario | Media |
| 9 | Quiz segnali solo aggregato | `views/signs.js:90-99` | Nessun dettaglio per segnale | Media |
| 10 | `activity.minutes` stimato | `core/stats.js:75,103`; `core/scenarios.js:77` | Non è tempo effettivo; rischio di metriche ingannevoli | Alta |
| 11 | Backup incompleto | `views/settings-backup.js:29`; `store.exportData` | Non include banca importata e risultati esame dettagliati | Media |
| 12 | Reset troppo ampio | `store.js:146-148` | In modalità scuole azzererebbe profilo/impostazioni | Alta |
| 13 | Nessuna auth/tenant/ruolo | `main.js:103-127`; `chrome.js:201` | Nessun isolamento, nessuna dashboard | Alta |
| 14 | Branding hardcoded | `index.html:6-13`; `chrome.js:82`; `ui.js:287`; `manifest.json` | White label non sostenibile senza refactor | Alta |
| 15 | Manifest PWA statico | `manifest.json` | Impossibile branding/install per tenant senza dinamismo | Media |
| 16 | Precache troppo grande e con file inutile | `service-worker.js:1152`; 1.159 risorse / 28 MB | Primo caricamento pesante, cache iOS a rischio | Alta |
| 17 | Boot carica 4,6 MB di banca prima del render | `data.js:84-174`; `main.js:89-91` | Dashboard non visibile finché la banca non è caricata | Media |
| 18 | Nessuna separazione API/cache | `service-worker.js:1232-1246` | Rischio cache di dati autenticati same-origin | Alta |
| 19 | Nessun CSP/security header completo | `vercel.json`; `index.html` | Superficie XSS/clickjacking non mitigata | Media |
| 20 | Documentazione disallineata | `docs/pwa-ios-verification.md`; `README.md:361`; `docs/quality-report.md` | Decisioni basate su dati vecchi | Media |
| 21 | `difficulty` ufficiale tutto `medium` | `data/quizzes/official.json` | Adattività e analytics non distinguono difficoltà ufficiale | Media |
| 22 | `makeId` non crittografico | `core/format.js` | ID evento non adatti a idempotenza globale | Media |
| 23 | Nessuna telemetria/error monitoring | assente | Diagnosi in produzione difficile | Bassa/media |
| 24 | Nessun test RLS/auth/sync | `tests/` | Rischio regressioni di sicurezza nella fase cloud | Alta |

---
## 6. Analisi della persistenza

### 6.1 Stato attuale

| Storage | Chiave / database | Uso |
|---|---|---|
| `localStorage` | `gdl.state.v1` | Stato completo: profilo, impostazioni, lezioni, statistiche, sessioni, attività, streak, preferiti, flag |
| `sessionStorage` | `gdl.exam.active` | Esame in corso |
| `sessionStorage` | `gdl.exam.result.<id>` | Dettaglio risultato esame |
| `sessionStorage` | `gdl.retry.ids` | IDs per ripasso errori |
| `sessionStorage` | `gdl.retry.scenarios` | IDs per ripetizione scenari |
| IndexedDB | `gdl-db` / `banks` | Solo banca importata dall’utente |
| localStorage (lettura diretta) | `gdl.state.v1` | Calcolo dimensione in `settings-app.js:36` |

### 6.2 Caratteristiche

- **[FATTO]** `createStore` è sincrono: `getItem`, `setItem`, `removeItem` (`core/storage.js:224-327`).
- **[FATTO]** Ogni `update` clona l’intero stato, applica il mutatore, normalizza e riscrive l’intero JSON (`core/storage.js:269-276`).
- **[FATTO]** Se il salvataggio fallisce per quota, viene emesso solo un `console.warn`; l’interfaccia continua a mostrare lo stato in memoria (`core/storage.js:253-260`).
- **[FATTO]** `normalizeState` ricostruisce un oggetto con campi espliciti; i campi sconosciuti vengono scartati (`core/storage.js:181-219`).
- **[FATTO]** `STATE_VERSION = 1`; non esiste una catena di migrazioni versionate (`core/storage.js:5`).
- **[FATTO]** `sessions` è limitato a 250 elementi (`core/storage.js:165-168`).
- **[FATTO]** `questionStats` non ha limite; può contenere tutte le 7.011 domande.
- **[FATTO]** `activity` è per giorno e contiene `questions`, `lessons`, `minutes`; i minuti sono stimati, non cronometrati.
- **[FATTO]** `lesson` contiene `status`, `scroll`, `completedAt`, `updatedAt`; non contiene tempo di lettura effettivo.
- **[FATTO]** `srs` è salvato dentro `questionStats[id].srs`; è uno stato derivato dalla sequenza di risposte.

### 6.3 Dimensione stimata

**[IPOTESI]** Simulando uno stato con tutte le 7.011 domande viste 3 volte, confidence, SRS e tempi, il JSON risultante è circa **3,54 MB**, cioè circa **529 byte per domanda**. È una stima, non una misura su un dispositivo reale.

Questo è rilevante perché:

- il limite tipico di `localStorage` è circa 5 MB per origin;
- iOS Safari può evacuare i dati;
- sessioni, attività, preferiti e banca importata consumano spazio aggiuntivo;
- non esiste fallback automatico a IndexedDB per i progressi.

### 6.4 Proposta di adapter

**[PROPOSTA]** Introdurre un contratto unico, senza imporre i nomi:

```text
LearningRepository
  load(identity)                  → snapshot locale
  saveAttempt(attempt)            → conferma locale
  saveSession(session)            → conferma locale
  saveLessonProgress(progress)    → conferma locale
  export(identity)                → backup JSON
  import(backup, identity)        → ripristino
  reset(identity)                 → reset circoscritto
```

Implementazioni:

- **LocalRepository** per Gilda Individual: `localStorage` + eventuale IndexedDB per archivio sessioni; mantiene il formato `gdl.state.v1` e il backup attuale.
- **SupabaseRepository** per Gilda Autoscuole: scrittura locale immediata + outbox IndexedDB + sync verso Supabase.
- **SyncManager**: flush, retry, idempotenza, conferma server, stato “synced/pending/error”.

### 6.5 Regole per non compromettere l’individuale

- **[PROPOSTA]** L’individuale non importa mai il codice Supabase.
- **[PROPOSTA]** L’individuale continua a usare `gdl.state.v1`, `APP_ID = gilda-drive-license`, `STATE_VERSION = 1`.
- **[PROPOSTA]** La modalità scuole usa chiavi separate, ad esempio `gdl.school.<tenantId>.<userId>`, e IndexedDB separato.
- **[PROPOSTA]** Il backup individuale resta importabile; il backup scuole è un formato distinto con `app: "gilda-autoscuole"` e `schemaVersion`.
- **[PROPOSTA]** Le modifiche al motore condiviso devono passare la suite individuale completa prima del merge.

---
## 7. Proposta event ledger

### 7.1 Cosa c’è oggi

| Dato | Forma | Contenuto | Limite per la dashboard insegnante |
|---|---|---|---|
| `questionStats` | Aggregato per domanda | `seen`, `correct`, `wrong`, `lastCorrect`, `lastSeen`, `flagged`, confidence counts/log, slow count, response totals, SRS | Nessun singolo tentativo, nessuna sequenza, nessun tempo per tentativo |
| `topicStats` | Aggregato per argomento | `seen`, `correct`, `wrong`, `lastSeen` | Nessuna finestra temporale, nessun trend |
| `scenarioStats` | Aggregato per scenario | `seen`, `correct`, `wrong`, `lastSeen`, `lastChoice` | Nessun tempo, nessun evento per scelta |
| `sessions` | Aggregato per sessione | tipo, mode, totali, correct/wrong, durata, topics | Nessun ID domanda, nessun dettaglio per risposta, cap 250 |
| `activity` | Aggregato giornaliero | domande, lezioni, minuti stimati | Minuti non reali |
| `lessons` | Stato per lezione | status, scroll, completedAt, updatedAt | Nessun tempo di lettura, nessun evento di completamento |
| `srs` | Stato derivato per domanda | ease, interval, repetitions, lapses, dueAt, confidence | Ricostruibile solo se si conservano gli eventi |
| `confidence` | Conteggi + log limitato a 8 | low/medium/high, timestamp | Log troncato; non è un event ledger completo |

### 7.2 Conclusione

**[FATTO]** I dati attuali sono sufficienti per la dashboard individuale, ma **non** per una dashboard insegnante affidabile nel tempo. Mancano:

- ID domanda per ogni risposta;
- timestamp del singolo tentativo;
- tempo di risposta per ogni tentativo, soprattutto negli esami;
- modalità di esercitazione per ogni tentativo;
- collegamento a un’assegnazione;
- storico oltre 250 sessioni;
- dettaglio delle scelte negli scenari;
- eventi di completamento lezione con tempo reale.

### 7.3 Modello proposto

**[PROPOSTA]** Event ledger append-only, con due tabelle principali e tabelle derivate.

#### `question_attempts`

| Campo | Tipo | Note |
|---|---|---|
| `id` | `uuid` | Generato dal client con `crypto.randomUUID()` |
| `tenant_id` | `uuid` | Obbligatorio |
| `user_id` | `uuid` | Da JWT, non dal client |
| `session_id` | `uuid` | Collega a `learning_sessions` |
| `assignment_id` | `uuid null` | Se l’attività è assegnata |
| `question_id` | `text` | ID della banca, es. `OFF-21810` |
| `topic_id` | `text` | Argomento |
| `mode` | `text` | `quiz`, `lesson`, `exam`, `custom-exam`, `review`, `assignment` |
| `answer_given` | `boolean` | VERO/FALSO |
| `answer_correct` | `boolean` | Calcolato server-side o validato |
| `response_ms` | `integer null` | Tempo di risposta |
| `confidence` | `text null` | `low`, `medium`, `high` |
| `occurred_at` | `timestamptz` | Ora del client |
| `client_created_at` | `timestamptz` | Ora di creazione evento |
| `received_at` | `timestamptz` | Ora server |
| `app_version` | `text` | Versione app |
| `content_version` | `text` | Versione banca/spiegazioni |
| `device_id` | `uuid null` | ID anonimo del dispositivo, se necessario |
| `idempotency_key` | `text` | Chiave univoca per retry |

Vincoli:

- `unique (tenant_id, user_id, idempotency_key)`;
- indici `(tenant_id, user_id, occurred_at desc)`, `(tenant_id, question_id)`, `(session_id)`;
- nessun testo libero della domanda: solo ID.

#### `learning_sessions`

| Campo | Tipo | Note |
|---|---|---|
| `id` | `uuid` | Client-generated |
| `tenant_id` | `uuid` | Obbligatorio |
| `user_id` | `uuid` | Da JWT |
| `assignment_id` | `uuid null` | Se assegnata |
| `type` | `text` | `quiz`, `exam`, `custom-exam`, `scenario`, `lesson`, `sign-quiz` |
| `mode` | `text` | Modalità specifica |
| `started_at` | `timestamptz` | Inizio |
| `finished_at` | `timestamptz` | Fine |
| `duration_ms` | `integer` | Durata effettiva |
| `total` | `integer` | Domande/scenari |
| `correct` | `integer` | Corrette |
| `wrong` | `integer` | Errate |
| `unanswered` | `integer` | Non risposte |
| `passed` | `boolean null` | Solo esame |
| `max_errors` | `integer null` | Soglia |
| `topic_distribution` | `jsonb` | Distribuzione argomenti |
| `app_version` | `text` | Versione |
| `content_version` | `text` | Versione contenuti |
| `received_at` | `timestamptz` | Conferma server |

#### Tabelle derivate

- **`learning_progress`**: materializzazione per `(tenant_id, user_id, question_id)` dei campi oggi in `questionStats`. È derivata da `question_attempts`, non è la verità primaria.
- **`lesson_progress`**: stato per lezione, scroll, started/completed, tempo reale.
- **`scenario_attempts`**: alternativa scelta, correttezza, tempo, sessione, assegnazione.
- **`assignment_progress`**: stato aggregato per assegnazione/allievo.

### 7.4 Idempotenza, duplicati, conflitti

- **[PROPOSTA]** Ogni evento ha un `idempotency_key` generato dal client.
- **[PROPOSTA]** Il server usa `INSERT ... ON CONFLICT DO NOTHING` e restituisce l’evento esistente.
- **[PROPOSTA]** La sincronizzazione è ripetibile: un batch può essere reinviato senza duplicare.
- **[PROPOSTA]** Gli eventi sono append-only: nessun “last write wins” sui tentativi.
- **[PROPOSTA]** Per `lesson_progress`, la merge policy è: `completed` vince su `started`; `scroll` è il massimo; `updated_at` più recente vince a parità di stato.
- **[PROPOSTA]** Per SRS, non sincronizzare lo stato come verità: ricalcolarlo dagli eventi ordinati, oppure considerarlo un dato locale derivato.
- **[PROPOSTA]** Per le assegnazioni, il server è autoritativo; il client non può inventare `assignment_id` o stato completato.

### 7.5 Attività offline e cambio utente

- **[PROPOSTA]** Outbox in IndexedDB, separata per `tenant_id` e `user_id`.
- **[PROPOSTA]** Scrittura locale e outbox nella stessa transazione.
- **[PROPOSTA]** Flush su `online`, visibility, apertura app e fine sessione.
- **[PROPOSTA]** Dopo il logout: flush obbligatorio o warning esplicito; poi cancellazione di stato, cache e outbox dell’utente.
- **[PROPOSTA]** Su dispositivo condiviso, mai riusare la chiave di storage dell’utente precedente.
- **[PROPOSTA]** Non mettere token o dati personali nella cache del service worker.

---
## 8. Schema database multi-tenant

### 8.1 Tabelle e responsabilità

| Tabella | Finalità | Campi principali | `tenant_id` | Lettura | Scrittura |
|---|---|---|---|---|---|
| `tenants` | Anagrafica autoscuola | `id`, `slug`, `name`, `status`, `plan_id`, `custom_domain`, `settings` | No, è il tenant | Membro del tenant; superadmin | Admin tenant; superadmin |
| `tenant_branding` | Branding | `tenant_id`, `display_name`, `short_name`, `logo_url`, `primary_color`, `accent_color`, `manifest_icons`, `login_message` | Sì | Pubblico solo per tenant attivi, o RPC | Admin tenant; superadmin |
| `profiles` | Profilo utente | `id` = `auth.users.id`, `full_name`, `locale`, `is_minor`, `created_at`, `last_seen_at` | No | Utente stesso; staff tenant per allievi; superadmin | Utente stesso; superadmin |
| `tenant_memberships` | Ruolo nel tenant | `id`, `tenant_id`, `user_id`, `role`, `status`, `seat_id`, `joined_at` | Sì | Utente stesso; admin tenant; superadmin | Admin tenant; superadmin |
| `invitations` | Inviti | `id`, `tenant_id`, `email`, `role`, `token_hash`, `expires_at`, `accepted_at`, `status` | Sì | Admin tenant | Admin tenant; Edge Function |
| `plans` | Catalogo piani | `id`, `code`, `name`, `seats_included`, `price_cents`, `currency`, `features`, `active` | No | Pubblico per piani attivi; superadmin | Superadmin/service role |
| `subscriptions` | Abbonamento | `id`, `tenant_id`, `plan_id`, `status`, `period_start`, `period_end`, `seats_included`, `seats_extra`, `provider_ref` | Sì | Admin tenant; superadmin | Service role/Edge Function |
| `license_seats` | Posti | `id`, `tenant_id`, `subscription_id`, `student_user_id`, `status`, `assigned_at`, `revoked_at` | Sì | Admin tenant; superadmin | RPC/Edge Function |
| `learning_sessions` | Sessioni | `id`, `tenant_id`, `user_id`, `type`, `mode`, `assignment_id`, `started_at`, `finished_at`, `duration_ms`, `total`, `correct`, `wrong`, `passed`, `topic_distribution` | Sì | Allievo stesso; staff tenant; superadmin | Allievo stesso; service role per correzioni |
| `question_attempts` | Tentativi domanda | `id`, `tenant_id`, `user_id`, `session_id`, `question_id`, `topic_id`, `mode`, `answer_given`, `answer_correct`, `response_ms`, `confidence`, `occurred_at`, `assignment_id` | Sì | Allievo stesso; staff tenant; superadmin | Allievo stesso; append-only |
| `learning_progress` | Aggregato per domanda | `tenant_id`, `user_id`, `question_id`, `seen`, `correct`, `wrong`, `last_correct`, `last_seen`, `flagged`, `confidence_counts`, `confidence_log`, `srs`, `updated_at` | Sì | Allievo stesso; staff tenant; superadmin | Derivata da eventi; service role/RPC |
| `lesson_progress` | Avanzamento lezione | `tenant_id`, `user_id`, `lesson_id`, `status`, `scroll`, `started_at`, `completed_at`, `updated_at` | Sì | Allievo stesso; staff tenant; superadmin | Allievo stesso; merge server-side |
| `learning_assignments` | Percorsi assegnati | `id`, `tenant_id`, `created_by`, `title`, `description`, `target_type`, `target_ref`, `settings`, `due_at`, `published_at`, `status` | Sì | Allievi del tenant; staff tenant; superadmin | Staff tenant; superadmin |
| `assignment_progress` | Avanzamento assegnazione | `assignment_id`, `user_id`, `tenant_id`, `status`, `completed_at`, `score`, `attempts`, `last_activity_at`, `teacher_note` | Sì | Allievo stesso; staff tenant; superadmin | Allievo per stato limitato; staff tenant |
| `audit_logs` | Audit azioni | `id`, `tenant_id`, `actor_user_id`, `action`, `target_type`, `target_id`, `metadata`, `created_at` | Sì/null | Admin tenant; superadmin | Service role/Edge Function; append-only |
| `content_versions` | Versioni contenuti | `id`, `source`, `version`, `checksum`, `active`, `published_at`, `notes` | No | Pubblico per attivi; superadmin | Superadmin/service role |

### 8.2 Relazioni principali

```text
auth.users 1──1 profiles
auth.users 1──N tenant_memberships N──1 tenants
tenants 1──1 tenant_branding
tenants 1──N invitations
tenants 1──N subscriptions N──1 plans
subscriptions 1──N license_seats
tenants 1──N learning_sessions N──1 profiles
learning_sessions 1──N question_attempts
learning_sessions 1──N scenario_attempts
learning_assignments 1──N assignment_progress N──1 profiles
learning_assignments 1──N learning_sessions
tenants 1──N audit_logs
```

### 8.3 Indici minimi

- `tenant_memberships (tenant_id, user_id)` unico.
- `tenant_memberships (tenant_id, role, status)`.
- `learning_sessions (tenant_id, user_id, started_at desc)`.
- `question_attempts (tenant_id, user_id, occurred_at desc)`.
- `question_attempts (tenant_id, question_id)`.
- `question_attempts (session_id)`.
- `lesson_progress (tenant_id, user_id, lesson_id)` unico.
- `assignment_progress (assignment_id, user_id)` unico.
- `audit_logs (tenant_id, created_at desc)`.

### 8.4 Nota su `learning_progress`

**[PROPOSTA]** Non duplicare la verità. `question_attempts` è la fonte append-only; `learning_progress` è una materializzazione per letture veloci, ricostruibile e cancellabile. Se diverge, si ricalcola dagli eventi. Questo evita conflitti tra dispositivi e rende la dashboard insegnante spiegabile.

---
## 9. Sicurezza e policy RLS

### 9.1 Ruoli

1. **Superadmin Gilda**: accesso di piattaforma, gestione tenant, piani, audit. Non è un membro di una singola autoscuola.
2. **Admin autoscuola**: gestisce utenti, branding, assegnazioni e posti del proprio tenant.
3. **Insegnante**: legge gli allievi del proprio tenant, crea assegnazioni, commenta.
4. **Allievo**: legge/scrive solo i propri dati nel tenant.

### 9.2 Principi

- **[PROPOSTA]** Il `tenant_id` non arriva mai come fiducia dal client: si ricava dal JWT e dalla membership attiva.
- **[PROPOSTA]** Il client usa solo `anon key`; la `service_role key` resta su Edge Functions/Vercel server.
- **[PROPOSTA]** RLS attiva su tutte le tabelle esposte.
- **[PROPOSTA]** Nessuna tabella pubblica senza policy esplicita.
- **[PROPOSTA]** Gli eventi sono append-only; gli allievi non possono modificare il passato.
- **[PROPOSTA]** Gli insegnanti non possono cambiare ruoli o posti.
- **[PROPOSTA]** Gli admin non possono escalare a superadmin.
- **[PROPOSTA]** Le operazioni privilegiate passano da RPC/Edge Function con controlli server-side.
- **[PROPOSTA]** Audit log immutabile per inviti, ruoli, posti, sospensioni, accessi a report.

### 9.3 Esempi concettuali di RLS

> **Solo esempi, non migration da eseguire.**

Helper:

```sql
create or replace function public.is_tenant_member(
  p_tenant uuid,
  p_roles text[] default null
) returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tenant_memberships m
    where m.tenant_id = p_tenant
      and m.user_id = auth.uid()
      and m.status = 'active'
      and (p_roles is null or m.role = any(p_roles))
  );
$$;
```

`question_attempts`:

```sql
alter table public.question_attempts enable row level security;

create policy attempts_insert_own
on public.question_attempts
for insert to authenticated
with check (
  user_id = auth.uid()
  and public.is_tenant_member(tenant_id, array['student'])
);

create policy attempts_select_own_or_staff
on public.question_attempts
for select to authenticated
using (
  user_id = auth.uid()
  or public.is_tenant_member(tenant_id, array['teacher','admin','owner'])
);
```

`learning_assignments`:

```sql
alter table public.learning_assignments enable row level security;

create policy assignments_read_students
on public.learning_assignments
for select to authenticated
using (
  status = 'published'
  and public.is_tenant_member(tenant_id, array['student'])
);

create policy assignments_write_staff
on public.learning_assignments
for all to authenticated
using (
  public.is_tenant_member(tenant_id, array['teacher','admin','owner'])
)
with check (
  public.is_tenant_member(tenant_id, array['teacher','admin','owner'])
);
```

`tenant_branding` per la pagina di login:

```sql
-- Opzione A: lettura pubblica limitata ai tenant attivi.
create policy branding_public_read
on public.tenant_branding
for select to anon, authenticated
using (
  exists (
    select 1 from public.tenants t
    where t.id = tenant_id
      and t.status in ('trial','active')
  )
);
```

**[IPOTESI]** La lettura pubblica del branding può esporre l’elenco dei tenant. Se questo è un problema commerciale, usare una RPC `get_tenant_branding(slug)` con rate limit invece di una policy `select` ampia.

### 9.4 Inviti, recupero password, revoca

- **[PROPOSTA]** Inviti con token monouso, salvato solo come hash, scadenza breve, email tramite Edge Function.
- **[PROPOSTA]** Accettazione invito solo con email corrispondente o con verifica esplicita.
- **[PROPOSTA]** Recupero password gestito da Supabase Auth; nessun token custom nel frontend.
- **[PROPOSTA]** Revoca accesso: `tenant_memberships.status = 'revoked'`, revoca sessione, blocco RLS immediato.
- **[PROPOSTA]** Cambio ruolo: solo owner/admin, con audit e protezione dell’ultimo owner.
- **[PROPOSTA]** MFA per admin e superadmin; policy password e rate limit.

### 9.5 Minacce principali

| Minaccia | Mitigazione |
|---|---|
| Accesso cross-tenant | RLS + test negativi per ogni tabella |
| Escalation di ruolo | RPC controllata, trigger, audit, nessuna update diretta del ruolo |
| Service role nel frontend | Mai; solo server/Edge |
| XSS e furto token | CSP, escaping, token in storage sicuro, scadenza breve |
| Cache di dati autenticati | Service worker bypass per `/api/`, `/auth/`, Supabase; `Cache-Control: no-store` |
| Replay/duplicati eventi | `idempotency_key` univoca, `ON CONFLICT DO NOTHING` |
| Dispositivo condiviso | Logout con flush e pulizia; chiavi per utente |
| Enumerazione tenant | RPC branding con rate limit, niente listing pubblico |
| Seat bypass | Funzione DB `assign_seat` con conteggio atomico |
| Audit mancante | `audit_logs` append-only per operazioni privilegiate |

---
## 10. Offline e sincronizzazione

### 10.1 Stato attuale

- **[FATTO]** Service worker: precache completo, cache-first per asset, network-first per navigazione, stale-while-revalidate per `data/`.
- **[FATTO]** IndexedDB usato solo per la banca importata (`db.js`).
- **[FATTO]** Nessuna outbox, nessun retry, nessuna conferma server.
- **[FATTO]** L’app individuale funziona offline dopo il primo caricamento; è verificato in Chromium.
- **[FATTO]** iOS Safari può evacuare cache e storage; il backup JSON è l’unico recupero.

### 10.2 Proposta

```text
Azione UI
  → LearningService
      → LocalRepository (IndexedDB / localStorage)
      → Outbox (IndexedDB)
      → aggiornamento UI immediato
  → SyncManager (online)
      → Supabase RPC/insert batch
      → conferma server
      → marca eventi synced
```

Regole:

- **[PROPOSTA]** Il server conferma la ricezione prima di considerare un evento sincronizzato.
- **[PROPOSTA]** Batch piccoli, con backoff esponenziale.
- **[PROPOSTA]** Flush su `online`, visibility, apertura app e fine sessione.
- **[PROPOSTA]** Background Sync non è affidabile su iOS: non farne la strategia principale.
- **[PROPOSTA]** Outbox separata per tenant/utente; mai mescolare code.
- **[PROPOSTA]** Service worker esclude API, auth e Supabase; cache solo asset pubblici.
- **[PROPOSTA]** Header `Cache-Control: no-store` su risposte autenticate.
- **[PROPOSTA]** Dopo logout: flush o warning; cancellazione di stato, cache, outbox e token locale.
- **[PROPOSTA]** Al login di un altro utente: namespace diverso e nessun riuso della cache precedente.
- **[PROPOSTA]** Se il token è scaduto offline: consentire studio locale, mettere in coda, rinnovare al ritorno online; se l’accesso è revocato, bloccare sync e avvisare.

### 10.3 PWA e tenant

- **[FATTO]** Il manifest statico non può rappresentare più tenant con nomi/icone diversi.
- **[PROPOSTA]** Versione standard: una PWA “Gilda Autoscuole” installabile, con branding runtime dentro l’app.
- **[PROPOSTA]** Versione Premium: manifest e icone per tenant, generati da Edge Function o build dedicata, con dominio personalizzato.
- **[PROPOSTA]** Non creare un repository per autoscuola: un solo codice, configurazione data-driven.

---

## 11. Dashboard insegnante

### 11.1 Cosa riusare

| Componente attuale | Riuso | Note |
|---|---|---|
| `topicBreakdown` | Alto | Adattare a snapshot cloud |
| `weakTopics` | Alto | Utile per priorità |
| `recurringMistakes` | Alto | Richiede storico eventi per finestre temporali |
| `fragileQuestions` | Alto | Già basato su errori, lentezza, confidence, SRS |
| `examStats`, `bestExam` | Alto | Adattare a sessioni cloud |
| `readiness` | Medio | Utile come indicatore, non come previsione |
| `sessionTrend` | Alto | Grafico andamento |
| `scenarioSummary` | Medio | Separare metriche scenari |
| `lineChart` in `views/progress.js` | Medio | Estrarre in componente condiviso |
| `MASTERY`, `masteryOf` | Alto | Classificazione argomenti |

### 11.2 Cosa sviluppare

- elenco allievi con ricerca/filtri;
- scheda allievo con attività recente;
- avanzamento complessivo;
- precisione per argomento;
- errori ricorrenti;
- domande fragili;
- simulazioni e storico esami;
- andamento nel tempo;
- lezioni completate;
- assegnazioni e stato;
- report individuale;
- note insegnante;
- alert didattici (inattività, calo, assegnazione scaduta).

### 11.3 Assegnazioni

**[PROPOSTA]** Un’assegnazione contiene:

- titolo, descrizione, scadenza;
- destinatari (classe, gruppo, singolo allievo);
- target: argomento, lezione, quiz, esame, ripasso;
- numero domande, modalità, soglia;
- stato: bozza, pubblicata, chiusa;
- `assignment_id` propagato a sessioni e tentativi.

L’allievo vede l’assegnazione nella dashboard; l’insegnante vede stato, punteggio, tentativi e ultima attività.

### 11.4 Indicatori

**[PROPOSTA]** Presentare sempre come **strumenti di supporto didattico**, non come previsione certa:

- “indicatore di preparazione”, non “probabilità di superare l’esame”;
- mostrare affidabilità e copertura;
- evitare classifiche pubbliche;
- spiegare che il simulatore non è il generatore ministeriale.

---
## 12. Branding e white label

### 12.1 Limiti attuali

- **[FATTO]** `manifest.json` è statico e contiene “Gilda Drive License”.
- **[FATTO]** `index.html:6-13` contiene titolo, description, apple title, OG title hardcoded.
- **[FATTO]** `chrome.js:82` contiene “Gilda Drive”; `ui.js:287` contiene il titolo documento.
- **[FATTO]** `icons/icon.svg` e `icons/favicon.svg` hanno `aria-label` “Gilda Drive License”.
- **[FATTO]** `core/storage.js:4` usa `APP_ID = 'gilda-drive-license'`.
- **[FATTO]** Non esiste un oggetto branding runtime.

### 12.2 Opzioni

| Opzione | Vantaggi | Svantaggi | Giudizio |
|---|---|---|---|
| A. Un’app, branding runtime, PWA generica | Semplice, un solo deploy, cache unica | Nome/icona installata non personalizzati | **Consigliata per standard** |
| B. Path per tenant + manifest per tenant | URL dedicato, branding installabile | Service worker scope, cache e routing più complessi | Buona per premium |
| C. Sottodominio per tenant | Isolamento e scope semplici | Gestione DNS/certificati per tenant | Buona per premium |
| D. Build separata per tenant | Massimo controllo | Molti artefatti, manutenzione pesante | **Sconsigliata** |

### 12.3 Proposta

- **[PROPOSTA]** `tenant_branding` con nome, short name, logo, colori, icone, messaggio login, support email.
- **[PROPOSTA]** Standard: `app.gilda.it/a/:slug`, branding runtime, manifest generico “Gilda Autoscuole”.
- **[PROPOSTA]** Premium: dominio personalizzato + manifest/icone per tenant, generati da Edge Function o build dedicata.
- **[PROPOSTA]** CSS variables per colori; `applyBranding()` prima del render.
- **[PROPOSTA]** Nessun repository per autoscuola.
- **[PROPOSTA]** Cache branding con `stale-while-revalidate` e versione; nessun dato privato nella cache pubblica.

---
## 13. Licenze e modello commerciale

### 13.1 Struttura tecnica

| Tabella | Funzione |
|---|---|
| `plans` | Catalogo piani, posti inclusi, prezzo, features |
| `subscriptions` | Stato abbonamento, periodo, posti extra, provider |
| `license_seats` | Posti assegnati/revocati per allievo |
| `license_events` (opzionale) | Storico attivazioni, rinnovi, sospensioni |
| `audit_logs` | Tracciamento operazioni privilegiate |

### 13.2 Stati

- `trial`
- `active`
- `past_due`
- `suspended`
- `canceled`
- `expired`

### 13.3 Regole

- **[PROPOSTA]** Il numero di allievi attivi non supera `seats_included + seats_extra`.
- **[PROPOSTA]** L’assegnazione posto è atomica via RPC `assign_seat`.
- **[PROPOSTA]** Alla revoca di un allievo, il posto torna `available`; i dati storici restano secondo la retention.
- **[PROPOSTA]** Alla scadenza, il tenant entra in `past_due` con periodo di grazia; poi `suspended` in sola lettura o con accesso limitato.
- **[PROPOSTA]** Rinnovo e sospensione sono operazioni server-side, tracciate in `license_events` e `audit_logs`.
- **[PROPOSTA]** Nessun pagamento in questa fase: gestione manuale da superadmin; integrazione pagamenti solo in una release successiva.
- **[PROPOSTA]** Lo storico delle operazioni non viene sovrascritto.

### 13.4 Punti da validare

- **[NON VERIFICABILE]** Prezzi, soglie e pacchetti: richiedono validazione commerciale.
- **[IPOTESI]** Il modello “canone annuo + posti inclusi + pacchetti extra” è tecnicamente rappresentabile con `plans`, `subscriptions` e `license_seats`, ma le regole di fatturazione vanno definite prima dello sviluppo.

---
## 14. Audit contenuti didattici

### 14.1 Verifiche strutturali

| Verifica | Esito |
|---|---|
| Domande ufficiali | **7.011** |
| ID unici | **7.011**, nessun duplicato |
| ID mancanti | **0** |
| Spiegazioni | **7.011** |
| Domande scoperte | **0** |
| Spiegazioni orfane | **0** |
| Stato `verified` | **7.011** |
| `synthetic` | **0** |
| `module-link` | **0** |
| Formule `Regola del modulo` | **0** |
| Formule `non ha il significato indicato` | **0** |
| Riferimenti normativi presenti | **7.011/7.011** |
| Testo minimo | 60 caratteri |
| Testi sotto 80 caratteri | 43 |
| Gruppi di testi duplicati | 72, massimo 6 ripetizioni |
| Incoerenza “La risposta è VERO/FALSO” vs risposta ufficiale | **0** |

**[FATTO]** `npm run check:explanations` restituisce copertura completa e zero orfani.

### 14.2 Distinzione ministeriale/editoriale

**[FATTO]** L’interfaccia distingue:

- risposta ufficiale del listato;
- spiegazione editoriale marcata **non ministeriale**;
- fonte della domanda;
- modulo collegato.

La logica è in `assets/js/ui.js:213-241`. Le domande ufficiali non vengono presentate come se avessero una spiegazione ministeriale.

### 14.3 Rischi qualitativi

La classificazione `verified` è **strutturale e redazionale**, non una certificazione giuridica. I test verificano copertura, lunghezza minima, presenza di riferimenti e assenza di segnaposto; **non verificano il merito di ogni spiegazione**.

Esempi di spiegazioni che meritano una revisione indipendente:

- **OFF-24627** — domanda sulla sospensione della patente per documenti assicurativi falsificati; la spiegazione parla in generale dei documenti da esibire. **[FATTO]** il testo è generico rispetto alla condizione specifica; **[IPOTESI]** potrebbe non spiegare adeguatamente il fondamento della sospensione.
- **OFF-18554** — domanda “I ciclomotori non sono soggetti a revisione periodica” (FALSO); la spiegazione definisce il ciclomotore e il divieto in autostrada, ma non richiama direttamente l’obbligo di revisione. **[FATTO]** il contenuto è adjacent, non specifico.
- **OFF-24317** — domanda sul pulsante del pretensionatore delle cinture (FALSO); la spiegazione è una regola generale di sicurezza. **[FATTO]** non spiega il pulsante.
- **OFF-22999** — domanda sulla perdita di punti per mancata precedenza nell’immissione; la spiegazione parla della precedenza, non dei punti. **[FATTO]** il tema “punti” non è sviluppato.
- **OFF-23000** — domanda su fermata senza segnalazione e punti; la spiegazione parla della segnalazione, non dei punti. **[FATTO]** stesso limite.
- **OFF-24624** — domanda sulla sospensione per rifiuto degli accertamenti alcol; la spiegazione dice “sospensione per guida in stato di ebbrezza”. **[FATTO]** non distingue il rifiuto.

Questi esempi non dimostrano che le risposte siano sbagliate: le risposte VERO/FALSO sono ufficiali. Dimostrano che **la spiegazione può essere meno specifica del quesito**. È un rischio didattico, non un errore di scoring.

### 14.4 Riferimenti normativi

**[FATTO]** Tutte le 7.011 spiegazioni hanno almeno un riferimento, ma sono raggruppate in **27 insiemi distinti**. Molti riferimenti sono ampi, ad esempio `artt. 39-49` per 2.848 domande. Questo è accettabile come orientamento, ma non equivale a una citazione puntuale per ogni quesito.

### 14.5 Coerenza con i moduli

**[FATTO]** Le spiegazioni sono associate ai 25 moduli tramite `lessonId`; la copertura è 25/25. Il riferimento normativo è spesso derivato dal modulo, non dal singolo quesito. **[IPOTESI]** Per una piattaforma commerciale è preferibile un riferimento più specifico per i temi sensibili: obblighi, divieti, sanzioni, alcol, sostanze, neopatentati, cinture, casco, revisione, assicurazione, primo soccorso.

### 14.6 Documentazione

Incoerenze rilevate:

- `docs/pwa-ios-verification.md` è ferma alla 2.0.3, 1.156 risorse, 154 test.
- `docs/quality-report.md` contiene una sezione “Stato della versione” ancora centrata sulla 2.0.3.
- `README.md:361` dice che l’integrità è verificata “sui dati, non domanda per domanda contro il PDF”; `official.json` dichiara invece una verifica completa contro il PDF con 0 mismatch.
- `tools/generate_explanations.py` ha un docstring che descrive il vecchio modello sintetico.
- `explanations.json` ha `version: "2.0.0"` mentre l’app è 2.7.1.

**Giudizio**: la documentazione va riconciliata prima di una due diligence commerciale.

### 14.7 Diritti d’uso

**[FATTO]** Il repository contiene:

- `THIRD_PARTY_NOTICES.md`;
- `licenses/QuizPatenteB-LICENSE.txt` (MIT);
- `data/assets/credits.json` con 1.024 record;
- dichiarazione del committente dell’8 dicembre 2026 sulle 744 figure ministeriali;
- crediti Wikimedia per i segnali e le spie.

**[NON VERIFICABILE]** La validità legale della dichiarazione di pubblico dominio sulle figure e l’uso commerciale del testo ministeriale richiedono una verifica legale professionale. Non ho potuto verificare licenze, titolarità o condizioni della fonte ministeriale.

### 14.8 Processo di revisione consigliato

**[PROPOSTA]**

1. Campionamento stratificato per rischio, non casuale.
2. Priorità a: obblighi, divieti, sanzioni, alcol, sostanze, neopatentati, cinture, casco, revisione, assicurazione, primo soccorso, precedenze e rotatorie.
3. Revisione indipendente da un istruttore qualificato e, per i punti sanzionatori, da un consulente legale.
4. Nuovi campi: `reviewedBy`, `reviewMethod`, `normVersion`, `reviewNotes`, `confidenceLevel`.
5. Distinguere `verified` (editoriale) da `legal_reviewed` (revisione legale).
6. Non usare “verified” come garanzia nell’interfaccia commerciale.
7. Conservare un registro delle revisioni e delle fonti.

---
## 15. Privacy e GDPR

### 15.1 Stato attuale

**[FATTO]** L’app individuale:

- salva solo il nome scelto nel profilo, in `localStorage`;
- non ha account;
- non invia dati a un backend;
- non usa cookie di profilazione;
- non include analytics o tracker;
- carica solo risorse same-origin.

Il rischio privacy attuale è quindi basso, ma il nome è comunque un dato personale e resta sul dispositivo.

### 15.2 Dati futuri della piattaforma

**[PROPOSTA]** Inventario minimo:

| Dato | Necessario | Note |
|---|---|---|
| Nome visualizzato | Sì | Minimo |
| Email | Sì | Autenticazione/inviti |
| Tenant e ruolo | Sì | Autorizzazione |
| Tentativi, sessioni, progressi | Sì | Funzione didattica |
| Assegnazioni e stato | Sì | Funzione didattica |
| Note insegnante | Da limitare | Rischio dati sensibili |
| Data di nascita | **No** | Non necessaria; usare eventualmente `is_minor` o fascia d’età |
| Indirizzo, codice fiscale, telefono | **No** | Non necessari |
| IP, fingerprint | **No** | Non necessari per la didattica |
| Device ID | Solo se serve | Preferire ID casuale, non fingerprint |

### 15.3 Ruoli privacy

**[PROPOSTA]** Da validare legalmente:

- l’autoscuola è probabilmente **titolare** del trattamento dei dati dei propri allievi;
- Gilda è probabilmente **responsabile** del trattamento o fornitore di piattaforma;
- Supabase e Vercel sono **subresponsabili**;
- serve un DPA con l’autoscuola e un accordo con i subresponsabili;
- il superadmin Gilda non deve avere accesso illimitato ai dati degli allievi se non per assistenza autorizzata e tracciata.

**[NON VERIFICABILE]** Le qualifiche giuridiche esatte richiedono un legale privacy.

### 15.4 Minorenni

**[FATTO]** Il target dichiarato è 18 anni, ma una piattaforma per autoscuole può trattare dati di minori o neomaggiorenni.

**[PROPOSTA]** Verificare con un legale:

- base giuridica e consenso;
- eventuale autorizzazione del genitore/tutore;
- DPIA per monitoraggio sistematico dell’apprendimento;
- limitazione dell’accesso insegnante ai soli dati necessari;
- divieto di marketing profilato;
- retention più breve per i minori;
- cancellazione su richiesta.

### 15.5 Retention, export, cancellazione

**[PROPOSTA]**

- Dati attivi: per la durata del rapporto + periodo contrattuale.
- Tentativi e sessioni: conservazione limitata, ad esempio 24 mesi, poi aggregazione o cancellazione.
- Export: JSON/CSV per allievo e per autoscuola.
- Cancellazione: su richiesta, con cascade e audit.
- Backup: retention definita, cifratura, accesso limitato.
- Audit log: conservazione separata, senza contenuti didattici non necessari.

### 15.6 Dispositivi condivisi

- **[PROPOSTA]** Logout con flush o warning se ci sono eventi non sincronizzati.
- **[PROPOSTA]** Cancellazione di stato, cache e outbox dell’utente.
- **[PROPOSTA]** Nessun dato dell’utente precedente visibile dopo il logout.
- **[PROPOSTA]** Non cachare risposte API autenticate nel service worker.
- **[PROPOSTA]** Token in storage sicuro, scadenza breve, revoca server-side.

### 15.7 Sicurezza

- RLS su tutte le tabelle;
- MFA per admin/superadmin;
- audit accessi;
- cifratura at-rest e in-transit;
- backup e disaster recovery;
- rate limiting;
- CSP;
- incident response;
- test di sicurezza periodici.

**[NON VERIFICABILE]** Conformità GDPR completa: da sottoporre a verifica professionale.

---
## 16. Hosting e deploy

### 16.1 Stato attuale

| Elemento | Stato |
|---|---|
| GitHub Pages | **Attivo** |
| Workflow Pages | **Presente** |
| Vercel | Solo `vercel.json`; nessun deploy verificato |
| Supabase | **Assente** |
| Variabili d’ambiente applicative | **Assenti** |
| Tag di release | **Assenti** |
| Ambienti staging/prod | Non formalizzati |

**[FATTO]** `vercel.json` imposta `cleanUrls`, `trailingSlash`, cache per `service-worker.js` e `data/*`, content-type del manifest e due header di sicurezza. Non contiene rewrite per tenant.

### 16.2 Proposta

**[PROPOSTA]**

- **Gilda Individual**: resta su GitHub Pages, stesso repository, stessa pipeline.
- **Gilda Autoscuole**: Vercel (o equivalente) su origine separata, ad esempio `app.gilda.it`.
- **Supabase**: progetto EU separato per staging e produzione.
- **Tenant routing**: `app.gilda.it/a/:slug`; rewrite Vercel verso la shell scuole.
- **Premium**: dominio personalizzato per tenant, con mapping in `tenants.custom_domain`.
- **PWA**: origine separata per evitare conflitti di service worker con l’individuale; manifest generico per standard, per-tenant per premium.

### 16.3 Variabili e credenziali

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` (pubblica, protetta da RLS)
- `APP_ENV`
- `TENANT_BASE_DOMAIN`
- `SERVICE_ROLE_KEY` **solo** su Edge Function/Vercel server, mai nel client
- GitHub Actions secrets per test/deploy
- Vercel environment variables per staging/prod

### 16.4 Build e deploy

**[PROPOSTA]**

- `npm run build:individual` → `dist/individual`
- `npm run build:schools` → `dist/schools`
- service worker generato per target
- esclusione di `explanations-verified-additions.json` dal runtime
- checksum dei contenuti
- deploy individuale su Pages; scuole su Vercel
- staging separato con Supabase staging
- migrazioni DB versionate e testate prima del deploy

### 16.5 Header di sicurezza

**[PROPOSTA]** Per la piattaforma scuole:

- `Content-Security-Policy`
- `Strict-Transport-Security`
- `X-Content-Type-Options`
- `Referrer-Policy`
- `Permissions-Policy`
- `frame-ancestors 'none'`
- `Cache-Control: no-store` per API/auth

GitHub Pages non consente header personalizzati; l’individuale resta a rischio più basso perché statico e senza auth.

---
## 17. Roadmap release

### 17.1 2.8.0 — Preparazione architetturale

| Voce | Dettaglio |
|---|---|
| Obiettivo | Separare motore, persistenza e shell senza cambiare l’individuale |
| Funzionalità | LearningService, LocalRepository, event model, adapter interface, content versioning |
| File | `assets/js/core/learning-service.js`, `core/event-model.js`, `core/storage-adapter.js`, `store.js`, `core/storage.js`, test |
| Dipendenze | Nessuna |
| Rischi | Regressione individuale, schema, backup |
| Test | 163 esistenti + nuovi test adapter/eventi; E2E individuale; backup/import |
| Completamento | Comportamento individuale identico; nessuna rete; test verdi; budget rispettati |
| Complessità | **M — 3/5 settimane** |

### 17.2 2.9.0 — Fondamenta Supabase, auth e multi-tenancy

| Voce | Dettaglio |
|---|---|
| Obiettivo | Login, tenant, ruoli, inviti, branding di base |
| Funzionalità | Supabase Auth, `tenants`, `profiles`, `tenant_memberships`, `invitations`, `tenant_branding`, login/logout |
| File | `assets/js/schools/main.js`, `auth.js`, `tenant.js`, `views/login.js`, `views/admin/*`, vendor Supabase |
| Dipendenze | 2.8; progetto Supabase; dominio; email |
| Rischi | RLS, UX auth, minori, inviti |
| Test | Auth E2E, RLS negativi, inviti, ruoli, revoca |
| Completamento | Isolamento tenant; login/logout; branding; nessun dato progressi ancora sincronizzato |
| Complessità | **L — 4/6 settimane** |

### 17.3 3.0.0 — Progressi cloud, event ledger e sync

| Voce | Dettaglio |
|---|---|
| Obiettivo | Studiare offline, sincronizzare, conservare eventi |
| Funzionalità | `question_attempts`, `learning_sessions`, `scenario_attempts`, `lesson_progress`, outbox IDB, SyncManager |
| File | `core/events.js`, `core/outbox.js`, `schools/sync.js`, `schools/store.js`, hook in quiz/lesson/exam/scenari |
| Dipendenze | 2.9; RLS; IndexedDB |
| Rischi | Duplicati, perdita eventi, conflitti, performance, cambio utente |
| Test | Idempotenza, retry, offline, multi-device, RLS, export |
| Completamento | Eventi offline conservati; sync confermata; nessun duplicato; individuale invariato |
| Complessità | **XL — 8/12 settimane**. Consiglio di dividerla in 3.0.0 e 3.0.1 |

### 17.4 3.1.0 — Dashboard insegnante

| Voce | Dettaglio |
|---|---|
| Obiettivo | Monitoraggio didattico senza gestionale completo |
| Funzionalità | Elenco allievi, attività, precisione per argomento, errori, fragili, esami, trend, report |
| File | `schools/views/teacher/*`, `core/analytics.js`, selettori condivisi |
| Dipendenze | 3.0 |
| Rischi | Interpretazione indicatori, privacy, query lente |
| Test | Metriche, accessi, a11y, performance |
| Completamento | Dashboard leggibile, dati corretti, nessun accesso cross-tenant |
| Complessità | **L — 4/6 settimane** |

### 17.5 3.2.0 — Percorsi e assegnazioni

| Voce | Dettaglio |
|---|---|
| Obiettivo | Assegnare argomenti, lezioni, quiz, esami e ripassi |
| Funzionalità | `learning_assignments`, `assignment_progress`, viste insegnante/allievo, stato e scadenze |
| File | `schools/views/assignments/*`, `core/assignments.js`, hook `assignment_id` |
| Dipendenze | 3.1 |
| Rischi | Scope creep, assegnazioni offline, notifiche |
| Test | Ciclo di vita, scadenze, offline, RLS |
| Completamento | Assegnazione completa; avanzamento visibile; nessun dato fuori tenant |
| Complessità | **M/L — 3/5 settimane** |

### 17.6 3.3.0 — Branding e amministrazione autoscuole

| Voce | Dettaglio |
|---|---|
| Obiettivo | White label sostenibile |
| Funzionalità | Branding runtime, logo, colori, icone, URL tenant, manifest premium |
| File | `tenant_branding`, `schools/views/admin/branding.js`, Edge Function manifest, build |
| Dipendenze | 2.9; Vercel |
| Rischi | PWA scope, cache, custom domain, icone |
| Test | Branding, manifest, install, cache isolation |
| Completamento | Standard path branding; premium custom domain; nessun repository per scuola |
| Complessità | **L — 4/6 settimane** |

### 17.7 3.4.0 — Licenze e funzionalità commerciali

| Voce | Dettaglio |
|---|---|
| Obiettivo | Piani, posti, scadenze, sospensioni, storico |
| Funzionalità | `plans`, `subscriptions`, `license_seats`, `license_events`, admin, cron |
| File | `schools/views/admin/billing.js`, RPC `assign_seat`, Edge Function |
| Dipendenze | 2.9/3.3 |
| Rischi | Logica posti, grazia, sospensione, audit |
| Test | Limite posti, scadenza, sospensione, revoca, audit |
| Completamento | Gestione manuale completa; nessun pagamento; storico affidabile |
| Complessità | **L — 4/6 settimane** |

### 17.8 Stima complessiva

**[IPOTESI]** Per un senior full-stack: **28/40 settimane-uomo** circa, senza contare la revisione legale e la revisione editoriale indipendente. La stima non è un impegno contrattuale.

---
## 18. Matrice dei rischi

| Rischio | Probabilità | Impatto | Mitigazione |
|---|---|---|---|
| Errore RLS / leak cross-tenant | Media | Critico | Test negativi per tabella, review security, least privilege |
| Perdita o duplicazione eventi offline | Media | Alto | Outbox, idempotency key, conferma server, retry |
| Regressione app individuale | Media | Alto | Shell congelata, feature flag, suite 163 + E2E |
| Licenza contenuti ministeriali | Media | Alto | Verifica legale, fallback a banca originale, notice |
| Quota/eviction localStorage | Alta | Alto | Backup, monitor dimensione, migrazione IDB per scuole |
| Cache service worker con dati auth | Media | Critico | Bypass API/auth, no-store, cache pubblica separata |
| Dispositivo condiviso | Media | Alto | Logout con flush, namespace utente, pulizia cache |
| Interpretazione errata indicatori | Media | Medio | Etichette “supporto didattico”, mostrare affidabilità |
| Prestazioni dashboard insegnante | Media | Medio | Indici, materialized view, paginazione |
| Manifest/PWA per tenant | Media | Medio | Standard generico; premium per-tenant |
| Documentazione obsoleta | Alta | Medio | Riconciliare prima di 2.8 |
| Costi Supabase/Vercel | Media | Medio | Monitoraggio, limiti, piano |
| Revoca accesso non immediata | Bassa | Alto | Revoca sessione + RLS + test |
| Seat bypass | Media | Medio | RPC atomica, vincoli DB, audit |
| Minori/GDPR | Media | Alto | DPIA, consenso, minimizzazione, legal review |
| Perdita dati per assenza backup | Media | Alto | Backup/PITR, export, test restore |

---
## 19. Decisioni architetturali da approvare

| # | Decisione | Raccomandazione | Motivo |
|---:|---|---|---|
| 1 | Due shell o una sola app con modalità? | **Due shell, motore condiviso** | Preserva l’individuale e separa auth/tenant |
| 2 | Stessa origine o origini separate? | **Origini separate**: Pages individuale, Vercel scuole | Evita conflitti PWA/cache e semplifica security header |
| 3 | Event ledger come fonte di verità? | **Sì, append-only** | Dashboard spiegabile, sync affidabile |
| 4 | `learning_progress` materializzata? | **Sì, derivata** | Letture veloci senza duplicare la verità |
| 5 | SRS sincronizzato o ricalcolato? | **Ricalcolato dagli eventi** | Evita conflitti tra dispositivi |
| 6 | Outbox dove? | **IndexedDB** | Più capiente e transazionale di localStorage |
| 7 | Routing tenant? | **`app.gilda.it/a/:slug`** | Semplice, coerente con il modello standard |
| 8 | PWA standard? | **Manifest generico “Gilda Autoscuole”** | Sostenibile; branding dentro l’app |
| 9 | PWA premium? | **Manifest/icone per tenant** | Solo per clienti premium |
| 10 | Auth? | **Supabase Auth, inviti, MFA admin** | Riduce custom auth |
| 11 | Ruoli? | **Superadmin, owner/admin, teacher, student** | Separazione chiara |
| 12 | Pagamenti? | **Rinviati** | Prima validare piani e posti |
| 13 | Individuale congelato? | **Sì, 2.7.x manutenzione** | Riduce rischio regressione |
| 14 | Contenuti condivisi? | **Sì, banca unica versionata** | Evita fork e duplicazioni |
| 15 | Revisione spiegazioni? | **Sì, indipendente e stratificata** | “verified” non è garanzia legale |
| 16 | Retention? | **Da definire legalmente; proposta 24 mesi** | Privacy e costi |
| 17 | Dati minori? | **DPIA e consenso da verificare** | Rischio legale |
| 18 | Tag/release? | **Introdurre tag Git e changelog** | Tracciabilità commerciale |

---
## 20. Checklist prima dello sviluppo

### 20.1 Legale e contenuti

- [ ] Verificare licenza/uso commerciale del testo ministeriale.
- [ ] Verificare la dichiarazione di pubblico dominio delle 744 figure.
- [ ] Conservare `THIRD_PARTY_NOTICES`, licenza MIT QuizPatenteB, crediti Wikimedia.
- [ ] Definire privacy policy, DPA, subresponsabili.
- [ ] Valutare DPIA per minori e monitoraggio didattico.
- [ ] Definire retention, export e cancellazione.
- [ ] Avviare revisione editoriale indipendente delle spiegazioni a rischio.

### 20.2 Architettura

- [ ] Approvare due shell + motore condiviso.
- [ ] Approvare origini separate Pages/Vercel.
- [ ] Definire schema eventi e idempotenza.
- [ ] Definire adapter e migrazioni.
- [ ] Definire strategia SRS (ricalcolo vs locale).
- [ ] Definire policy di merge per lesson progress.
- [ ] Definire namespace storage per tenant/utente.
- [ ] Definire strategia cache/service worker.

### 20.3 Supabase

- [ ] Progetto EU staging e produzione.
- [ ] Schema e migration versionate.
- [ ] RLS per ogni tabella.
- [ ] Test RLS negativi per ruolo/tenant.
- [ ] Auth email, inviti, recupero password, MFA admin.
- [ ] Bucket Storage solo se necessario.
- [ ] Backup/PITR e test restore.
- [ ] Rate limit e audit log.

### 20.4 Prodotto

- [ ] Definire ruoli e permessi esatti.
- [ ] Definire onboarding autoscuola.
- [ ] Definire branding standard/premium.
- [ ] Definire dashboard insegnante e indicatori.
- [ ] Definire assegnazioni e scadenze.
- [ ] Definire piani, posti e regole di sospensione.
- [ ] Definire testi UI e disclaimer “supporto didattico”.

### 20.5 Test e qualità

- [ ] Suite individuale 163 + E2E sempre verde.
- [ ] Test unitari eventi/outbox/sync.
- [ ] Test RLS e autorizzazione.
- [ ] Test offline e cambio utente.
- [ ] Test accessibilità nuove viste.
- [ ] Test performance dashboard.
- [ ] Test export/import e cancellazione.
- [ ] Test sicurezza: CSP, token, service role assente.

### 20.6 Operations

- [ ] Ambienti staging/prod.
- [ ] CI/CD con test prima del deploy.
- [ ] Tag e changelog.
- [ ] Monitoraggio errori e uptime.
- [ ] Incident response.
- [ ] Supporto e runbook.
- [ ] Backup e disaster recovery.

---
## Conclusione

**L’audit tecnico read-only è completato.** Le evidenze principali sono:

- **[FATTO]** Base 2.7.1, HEAD `10977ad`, produzione 2.7.1.
- **[FATTO]** 163 test unitari e E2E superati.
- **[FATTO]** 7.011 domande ufficiali, 7.011 spiegazioni, 0 orfane.
- **[FATTO]** Nessuna integrazione Supabase/Vercel nel codice.
- **[FATTO]** Persistenza locale, aggregata, non event-sourced.
- **[FATTO]** Nessun tenant, ruolo, auth, RLS o outbox.
- **[FATTO]** PWA statica con 1.159 risorse e 28 MB di artefatto.
- **[FATTO]** Documentazione in parte disallineata.
- **[NON VERIFICABILE]** Validità legale delle licenze, conformità GDPR completa, comportamento su iPhone/iPad fisici.

**Raccomandazione finale:** procedere con **2.8.0 — separazione del motore e della persistenza**, poi **2.9.0 — Supabase/auth/tenant**, poi **3.0.0 — event ledger e sync**. Non partire dalla dashboard insegnante.

**Nessun file di codice è stato modificato durante l’audit.** Il presente documento è stato aggiunto al repository su richiesta esplicita dell’utente.

---
