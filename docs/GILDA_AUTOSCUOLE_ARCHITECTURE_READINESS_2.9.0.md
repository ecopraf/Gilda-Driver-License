# Gilda Autoscuole — Architecture & Product Readiness 2.9.0

**Repository:** `ecopraf/Gilda-Driver-License`  
**Branch:** `main`  
**HEAD verificato:** `40b73e2` — `docs: close Gilda Driver License 2.8.2 release validation`  
**Versione corrente:** **2.8.2**  
**Stato release 2.8.2:** **CLOSED**  
**Tipo di attività:** audit e pianificazione, sola documentazione  
**Data:** 21 dicembre 2026

**Documenti collegati:** [backlog 2.9.0](GILDA_AUTOSCUOLE_BACKLOG_2.9.0.md) · [ADR](adr/README.md) · [revisione ADR](GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md)

> Questo documento non implementa la 2.9.0. Non introduce Supabase, autenticazione, tenant, RLS, sincronizzazione, migrazioni o modifiche al codice applicativo. Le decisioni marcate **PROPOSTA** richiedono approvazione prima dello sviluppo.

## Legenda

- **[VERIFICATO]** — verificato nel repository, nei dati, nei test, nella CI o nella produzione.
- **[PROPOSTA]** — raccomandazione architetturale da approvare.
- **[IPOTESI]** — stima o deduzione tecnica non ancora provata con un test dedicato.
- **[VALIDAZIONE LEGALE]** — richiede consulenza legale/privacy; non è una conclusione giuridica.
- **[NON VERIFICABILE]** — richiede accesso o prova esterna non disponibile in questa fase.

---

## 1. Executive summary

Gilda Driver License 2.8.2 è un prodotto individuale maturo, local-first e ben coperto dai test. La 2.8.0 ha introdotto `LearningService`, `LocalRepository`, il modello eventi e l’event store IndexedDB; la 2.8.1 e la 2.8.2 hanno consolidato rispettivamente la semantica degli eventi non risposti e il tempo attivo delle lezioni.

**Non è ancora una piattaforma Gilda Autoscuole.** Mancano identità, workspace/tenant, ruoli, inviti, isolamento RLS, sincronizzazione, dashboard insegnante, assegnazioni e gestione commerciale. La base didattica è però riutilizzabile e il confine repository introdotto nella 2.8.0 è il punto giusto da cui partire.

### 1.1 Verdetto

**READY TO START 2.9.0 FOUNDATION, WITH CONDITIONS.**

Non è pronta per essere pubblicata come Gilda Autoscuole. È pronta per iniziare la 2.9.0 — identità, workspace, membership, ruoli, inviti, isolamento e onboarding — **solo dopo** aver approvato le decisioni architetturali e chiuso i prerequisiti privacy/legali indicati nella sezione 14.

### 1.2 Evidenze principali

| Evidenza | Stato |
|---|---|
| HEAD e branch | `40b73e2`, `main`, working tree pulito all’inizio dell’audit |
| Versione applicativa | `2.8.2` in `package.json`, `package-lock.json`, `app-meta.js`, `data/config/app.json` |
| Service worker | `2.8.2-ebea8064f2`, **1.165 risorse** in precache |
| Produzione | HTTP **200**, `app.json` **2.8.2**, service worker **2.8.2-ebea8064f2** |
| Test unitari/statici | **216/216 superati** (196 baseline 2.8.2 + 20 Increment A) |
| E2E Chromium | **14 controlli superati**, inclusi lifecycle lezioni, PWA/offline e accessibilità |
| Performance E2E | **140 ms DCL, 88 richieste, 6.123 KB** |
| Spiegazioni | copertura completa 7.011/7.011, nessun orfano |
| Auth, tenant, ruoli, RLS | **assenti** |
| Outbox e sincronizzazione | **assenti** |
| Event ledger | presente, ma **supplementare**, globale e senza metadati utente/tenant |
| Backup progressi | solo aggregati; **event ledger escluso** |
| Documentazione | migliorata, ma restano contraddizioni puntuali (sezione 2.6) |

### 1.3 Raccomandazione sintetica

1. **Congelare Gilda Individual** sulla shell attuale e su GitHub Pages.
2. Costruire **Gilda Autoscuole** come seconda shell nello stesso repository, con origine separata e motore condiviso.
3. Trattare **workspace/tenant, membership e RLS** come fondamenta della 2.9.0, non come dettagli della dashboard.
4. Non sincronizzare i progressi nella 2.9.0: preparare ora l’envelope eventi, il namespace storage e il backup v2, ma implementare la sync nella 3.0.0.
5. Non partire dalla dashboard insegnante: senza eventi affidabili e isolamento, la dashboard sarebbe una vista su dati incompleti.

---

## 2. Architettura corrente verificata

### 2.1 Mappa reale

```text
index.html
  └─ assets/js/main.js
       ├─ loadData()                    # banca ufficiale, lezioni, segnali, scenari
       ├─ markOpen()
       ├─ initChrome()
       ├─ createRouter()                # hash routing, nessun route guard
       └─ window.__GDL__ = { store, data, router, repository, eventStore }

assets/js/store.js                     # composition root individuale
  ├─ createStore({ storage: window.localStorage })
  ├─ createEventStore()                # IndexedDB gdl-events
  ├─ createLearningRepository({ identity: INDIVIDUAL_IDENTITY, ... })
  └─ createLearningService({ repository, appVersion, contentVersion })

LearningService
  ├─ core/stats.js                     # aggregati e SRS
  ├─ core/scenarios.js
  ├─ events/model.js                   # 5 tipi di evento
  └─ repository                       # LocalRepository

LocalRepository
  ├─ core/storage.js                   # gdl.state.v1
  └─ events/event-store.js             # gdl-events
```

### 2.2 Classificazione dei componenti

| Componente | Stato | Evidenza e limite |
|---|---|---|
| `LearningService` | **Implementato e verificato** | `assets/js/core/learning-service.js:18-24`; orchestra quiz, esame, scenari, lezioni e confidence. Non riceve un contesto utente/tenant/assignment. |
| Contratto `LearningRepository` | **Parzialmente implementato** | Non esiste un file di contratto esplicito. `LearningService` usa la forma di `LocalRepository`; il “contratto” è implicito nella documentazione `docs/architecture-2.8.0.md`. |
| `LocalRepository` | **Implementato e verificato** | `assets/js/storage/local-repository.js`; mantiene `gdl.state.v1`, delega gli eventi a `eventStore` e implementa reset/export/import. |
| Repository factory | **Implementato, volutamente limitato** | `assets/js/storage/repository-factory.js:4-8`: `individual` → `LocalRepository`; `school` → errore esplicito. |
| Identità | **Parzialmente implementata** | `assets/js/storage/identity.js:1-16`: `individual`/`school`, `userId`, `tenantId`, `key`. Non esistono ruoli, membership o tenant persistenti. |
| Event model | **Implementato** | `assets/js/events/model.js`: `QuestionAttempt`, `LearningSession`, `ScenarioAttempt`, `LessonProgressEvent`, `ConfidenceRating`. Nessun campo `workspaceId`, `userId`, `assignmentId`, `deviceId`, `clientSeq` o `idempotencyKey`. |
| Event store | **Implementato ma non pronto al cloud** | `assets/js/events/event-store.js:1-3`: database globale `gdl-events`, object store `events`, chiave `id`. `all()` carica tutti gli eventi (`:94-111`); non esiste outbox. |
| IndexedDB banca importata | **Implementato** | `assets/js/db.js`: database `gdl-db`, store `banks`, solo banca importata. Separato dagli eventi. |
| Stato locale | **Implementato** | `assets/js/core/storage.js:4-6`: `APP_ID`, `STATE_VERSION = 1`, `gdl.state.v1`. `normalizeState()` ricostruisce solo campi noti (`:120-223`). |
| Sessioni | **Implementato con limite** | `assets/js/core/storage.js:167-170`: massimo 250 sessioni. |
| Lifecycle lezioni | **Implementato e verificato** | `LearningService` distingue sessione attiva/in pausa (`:223-247`); `lesson.js` gestisce `visibilitychange`, `pagehide`, `pageshow`; 2.8.2 chiusa. |
| Backup/restore | **Implementato ma incompleto** | `assets/js/views/settings-backup.js:28-45`: esporta/importa solo `repository.exportText()`; `LocalRepository.exportData()` delega a `store.exportData()`. Gli eventi non sono inclusi. |
| Reset/cancellazione | **Implementato e circoscritto** | `settings-backup.js:47-73`; `LocalRepository.reset()` svuota anche `gdl-events`; `resetLearningData()` preserva profilo, impostazioni e flag. |
| Identità utente reale | **Assente** | `store.js:10-16` usa sempre `INDIVIDUAL_IDENTITY`; non esiste login. |
| Routing e guardie | **Assente come autorizzazione** | `main.js:102-121`: route hash statiche, nessun guard, nessun ruolo. |
| Configurazione | **Implementata, statica** | `data/config/app.json` contiene esame, parti, 25 argomenti, livelli; nessuna configurazione tenant. |
| PWA/offline | **Implementata per il singolo prodotto** | `manifest.json` statico; `service-worker.js:1-4`, `:1238-1252`; precache 1.165 risorse. Nessun branding o cache per tenant. |
| Test | **Implementati per l’individuale** | 216 test unitari/statici (196 baseline + 20 Increment A), 14 controlli E2E; nessun test auth/RLS/sync. |

### 2.3 Flusso di scrittura attuale

```text
UI
 → store.answerQuestion()
 → LearningService.answerQuestion()
      → repository.update(recordAnswer)      # aggregati + SRS + attività
      → createQuestionAttempt()              # evento
      → repository.saveAttempt(event)        # IndexedDB, fire-and-forget
```

`LearningService` chiama `safeEventSave()` e non attende la conferma dell’event store. La scrittura dell’aggregato è sincrona su `localStorage`; la scrittura dell’evento è asincrona e, in caso di errore, resta nel fallback in memoria (`event-store.js:63-75`). Questo è accettabile per l’individuale, ma non è una base di sincronizzazione: non c’è outbox, retry, conferma server o indicazione UI dello stato dell’evento.

### 2.4 Punti di forza verificati

- Il motore puro `assets/js/core/` non importa DOM, `localStorage`, `sessionStorage`, IndexedDB o Supabase.
- `LearningService` non conosce `localStorage`/IndexedDB: usa solo il repository.
- `LocalRepository` è l’unico punto che collega il contratto allo store locale e all’event store.
- La 2.8.2 ha risolto il conteggio del tempo in background con pausa/ripresa idempotente.
- Il reset 2.8.1 cancella anche gli eventi e segnala l’errore senza perdere i progressi.
- La suite individuale è ampia e la CI esegue test, E2E, accessibilità, PWA e build prima del deploy.

### 2.5 Debito tecnico e limiti architetturali

| # | Problema | Evidenza | Impatto per Autoscuole | Gravità |
|---:|---|---|---|---|
| 1 | Contratto repository implicito | Nessun `learning-repository.js`; la forma è dedotta da `LearningService` e `LocalRepository` | Un adapter cloud può divergere senza test di contratto | Alta |
| 2 | Store singleton globale | `assets/js/store.js:10` crea lo store all’import con `window.localStorage` | Impossibile due utenti/workspace nello stesso tab | Alta |
| 3 | Event store globale | `gdl-events` non ha namespace `workspace/user/device` | Rischio di mescolare eventi su dispositivo condiviso | Alta |
| 4 | Envelope eventi incompleto | `events/model.js`: nessun tenant/user/assignment/device/seq/idempotency | Sync, audit e analytics multi-tenant non affidabili | Alta |
| 5 | `normalizeState` scarta campi sconosciuti | `core/storage.js:120-223` | Metadati sync/tenant nel vecchio stato vengono persi | Alta |
| 6 | Sessioni limitate a 250 | `core/storage.js:167-170` | Storico insegnante incompleto | Alta |
| 7 | Risultato esame in `sessionStorage` | `views/exam-session.js:3-60` | Dettaglio non sopravvive alla chiusura tab, non è nel backup | Media |
| 8 | Eventi esclusi dal backup | `settings-backup.js:28-45`; `LocalRepository.exportData()` | Migrazione/ripristino storico incompleto | Alta |
| 9 | Nessuna outbox/retry | `safeEventSave()` fire-and-forget; `event-store.js` senza coda | Offline e sync non affidabili | Alta |
| 10 | Quiz visivo segnali senza eventi per segnale | `views/signs.js:90-102` chiama solo `addSession()` | Analytics insegnante sui segnali incompleta | Media |
| 11 | `eventStore.all()` carica tutto | `event-store.js:94-116` | Crescita eventi non paginata | Media |
| 12 | PWA e manifest statici | `manifest.json`; `index.html:6-13` | Branding multi-tenant non installabile senza refactor | Media |
| 13 | Cache same-origin per `data/` | `service-worker.js:1247-1250` | Una futura API sotto `data/` sarebbe cachata | Alta se si sbaglia il path |
| 14 | Nessun CSP/HSTS/frame-ancestors | `vercel.json` ha solo `nosniff` e `Referrer-Policy` | Superficie XSS/clickjacking per la shell autenticata | Media |
| 15 | Nessun auth/tenant/RLS | `main.js:102-121`; `repository-factory.js:4-8` | Nessun isolamento tra scuole | Alta |
| 16 | Caricamento iniziale pesante | `data.js:84-94` carica 4,8 MB di banca ufficiale prima del render; `main.js:89-91` attende `loadData()` | Primo avvio lento su rete mobile | Media |
| 17 | Documentazione disallineata | `docs/pwa-ios-verification.md`; `docs/quality-report.md`; `docs/architecture-2.8.0.md` | Decisioni basate su stato vecchio | Media |
| 18 | Nessun test auth/RLS/sync | `tests/` | Rischio di regressioni di sicurezza nella 2.9/3.0 | Alta |

### 2.6 Contraddizioni documentali verificate

| Documento | Contraddizione | Stato corrente verificato |
|---|---|---|
| `docs/pwa-ios-verification.md:12-13` | Manuale iPhone/iPad “Da eseguire” | `docs/release-2.8.2-report.md` sezione 10 registra i 7 test manuali iOS come **PASSED**, confermati dall’utente. La checklist PWA non è stata riconciliata. |
| `docs/quality-report.md:80` | E2E “1.159 risorse” e performance 2.6.0 | E2E 2.8.2: **1.165 risorse**, **140 ms DCL, 88 richieste, 6.123 KB**. |
| `docs/architecture-2.8.0.md:59` | “`storage/learning-repository` (contratto)” | Non esiste un file di contratto; il contratto è implicito. |
| `docs/GILDA_AUTOSCUOLE_ARCHITECTURE_AUDIT.md` | Baseline 2.7.1 e conclusione “2.8.0 prossima” | Documento storico; gli aggiornamenti 2.8.0–2.8.2 sono in testa, ma le sezioni centrali non sono riscritte. |
| `assets/js/views/settings-bank.js` | Copy che parla di spiegazioni sintetiche | I conteggi sono dinamici; oggi `synthetic = 0`, ma il testo resta formulato come se fossero presenti. |
| `README.md:373` | “Non ci sono account né sincronizzazione” | **Vero** per la 2.8.2; non sarà vero per Gilda Autoscuole. |

**Giudizio:** la documentazione è utile ma non è una fonte sufficiente per l’audit. Il codice e i test prevalgono. La riconciliazione è un task P0 della backlog.

---

## 3. Confronto con l’audit precedente

L’audit precedente (`docs/GILDA_AUTOSCUOLE_ARCHITECTURE_AUDIT.md`) è stato scritto sulla 2.7.1 e aggiornato in testa fino alla 2.8.2. Le sue conclusioni centrali non sono tutte valide oggi.

| Affermazione precedente | Stato 2.8.2 verificato | Giudizio |
|---|---|---|
| Nessun event ledger | Event ledger presente, ma supplementare e globale | **Superata** |
| Nessun contratto/adapter di persistenza | `LocalRepository` + factory + `LearningService` presenti | **Parzialmente superata**: manca il contratto esplicito |
| Reset troppo ampio | `resetLearningData()` preserva profilo/settings/flags; eventi cancellati | **Superata** |
| Tempo lezioni assente | `activeMs` + pausa/ripresa 2.8.2 | **Superata** |
| 163 test | 196 test | **Superata** |
| 1.159 risorse | 1.165 risorse | **Superata** |
| Verifica iOS manuale da eseguire | Release report 2.8.2 la registra PASSED; PWA doc non aggiornato | **Superata con contraddizione documentale** |
| Nessuna auth/tenant/ruolo/RLS | Confermato | **Ancora valida** |
| Nessuna outbox/sync | Confermato | **Ancora valida** |
| PWA cache rischiosa per dati auth | Confermato come rischio futuro | **Ancora valida** |
| Dashboard insegnante da costruire | Confermato | **Ancora valida** |
| Contenuti condivisibili | Confermato: 25 moduli, 7.011 ufficiali, 305 originali, 271 segnali, 34 scenari | **Ancora valida** |

### 3.1 Cosa cambia nella raccomandazione

L’audit precedente raccomandava 2.8.0 come “separazione del motore e della persistenza”. Quella fase è stata fatta. La prossima fase **non** deve essere una dashboard: deve essere la fondazione identità/workspace/RLS. La dashboard dipende da eventi e dati cloud che oggi non esistono.

### 3.2 Cosa non va dato per scontato

- L’event ledger non è la fonte di verità: gli aggregati restano la fonte UI.
- Il contratto repository non è formalizzato: è una convenzione.
- L’identità “school” è solo un’etichetta: non c’è tenant, ruolo o membership.
- La PWA è single-tenant per costruzione: manifest, cache e branding sono statici.
- La verifica manuale iOS è registrata nel release report, ma la checklist PWA è ancora “Da eseguire”.

---

## 4. Gap architetturali

### 4.1 Gap di prodotto

- Nessun account, login, recupero password o eliminazione account.
- Nessun workspace/autoscuola, invito, ruolo o classe.
- Nessuna dashboard insegnante, assegnazione, scadenza o feedback.
- Nessun branding per scuola.
- Nessuna gestione posti/licenze.
- Nessun percorso per allievi senza email personale.

### 4.2 Gap di dominio e persistenza

- Le viste importano direttamente `store` e `data`; non esiste un contesto applicativo (`workspace`, `user`, `role`).
- `LearningService` non riceve `workspaceId`, `userId`, `assignmentId` o `deviceId`.
- Gli eventi non contengono il tenant/utente: sono globali per origine.
- Il backup non include gli eventi e non ha un formato versionato oltre `version: 1`.
- Il risultato d’esame dettagliato è in `sessionStorage`, non nel repository.
- Il quiz visivo dei segnali non produce eventi per singolo segnale.

### 4.3 Gap di sincronizzazione

- Nessuna outbox, nessun inbox, nessun ack server.
- Nessuna sequenza per dispositivo, nessun `idempotency_key`.
- Nessuna strategia di conflitto per progressi, preferiti, impostazioni o SRS.
- Nessuna migrazione da `gdl.state.v1` a un workspace cloud.
- Nessuna separazione tra stato utente, eventi storici, statistiche derivate e metadati di sync.

### 4.4 Gap di sicurezza

- Nessuna RLS, nessun ruolo, nessuna policy.
- Nessun audit log delle operazioni amministrative.
- Nessun CSP/HSTS/frame-ancestors sulla shell futura.
- Nessun test negativo cross-tenant.
- La cache del service worker va separata dalle API/auth prima di introdurre dati autenticati.

### 4.5 Gap di operations

- Nessun ambiente staging/produzione Supabase.
- Nessuna migrazione versionata.
- Nessun tag di release.
- Nessun monitoraggio errori/uptime.
- La CI attuale copre solo l’individuale statico.

---

## 5. Architettura target raccomandata

### 5.1 Principio guida

**Un motore didattico condiviso, due prodotti separati.**

```text
                         ┌──────────────────────────────┐
                         │ assets/js/core/              │
                         │ quiz, exam, scenarios, srs,  │
                         │ stats, insights, mistakes    │
                         │ event model, analytics       │
                         └──────────────┬───────────────┘
                                        │
              ┌─────────────────────────┴─────────────────────────┐
              │                                                   │
   ┌──────────▼───────────┐                          ┌────────────▼────────────┐
   │ Gilda Individual     │                          │ Gilda Autoscuole        │
   │ GitHub Pages         │                          │ Vercel / app.gilda.it    │
   │ no auth obbligatoria │                          │ Supabase Auth + Postgres│
   │ LocalRepository      │                          │ SchoolRepository + RLS  │
   │ localStorage + IDB   │                          │ outbox + sync (3.0)     │
   └──────────────────────┘                          └─────────────────────────┘
```

### 5.2 Confini

**Condiviso**

- `assets/js/core/quiz.js`, `exam.js`, `scenarios.js`, `srs.js`, `stats.js`, `insights.js`, `mistakes.js`, `rng.js`, `date.js`, `format.js`.
- `assets/js/events/model.js` (con envelope esteso, non con logica tenant).
- Contenuti `data/lessons`, `data/quizzes`, `data/signs`, `data/scenarios`, `data/config` (con versioning).
- Componenti UI generici, token CSS, icone, diagrammi.
- Selettori analitici per studente/insegnante.
- Fixture e test del motore.

**Separato**

- Shell, bootstrap, routing e guardie.
- Auth, sessione, workspace attivo, ruoli.
- Namespace di storage e outbox.
- Repository cloud e sincronizzazione.
- Dashboard insegnante, classi, assegnazioni, amministrazione.
- Branding, manifest e cache per scuola.
- Deployment e ambienti.

### 5.3 Struttura futura proposta

```text
assets/js/
├── core/                       # condiviso, puro
│   ├── learning-service.js
│   └── ...                     # packages/repository-contract: contratto esplicito + JSDoc
├── events/
│   ├── model.js                # envelope versionato
│   └── event-store.js          # locale, con namespace
├── storage/
│   ├── identity.js
│   ├── local-repository.js     # individuale
│   ├── school-repository.js    # nuovo, 3.0
│   └── repository-factory.js
├── schools/                    # nuova shell, 2.9
│   ├── main.js
│   ├── auth.js
│   ├── workspace.js
│   ├── routes.js
│   └── views/
├── sync/                       # 3.0
│   ├── outbox.js
│   ├── sync-manager.js
│   └── merge.js
└── analytics/                  # 3.1
    ├── student.js
    └── teacher.js
```

Non creare `schools/` vuota nella 2.8.2. La cartella nasce nella 2.9.0 con una shell reale.

### 5.4 Confini di runtime

- **Individuale:** nessun import Supabase, nessun token, nessuna rete oltre ai contenuti statici.
- **Scuole:** Supabase client solo nella shell scuole; nessuna `service_role` nel browser.
- **Contenuti:** pubblici e condivisi; nessun dato personale nella cache pubblica.
- **Service worker:** due scope/origini separati; la shell scuole esclude `/api/`, `/auth/`, Supabase e risposte autenticate.
- **Storage:** chiavi separate per workspace/utente; mai riusare lo storage dell’utente precedente.

---

## 6. Gilda Individual vs Gilda Autoscuole

### 6.1 Esperienze

| Dimensione | Gilda Individual | Gilda Autoscuole |
|---|---|---|
| Account | Non obbligatorio | Obbligatorio per staff e allievi invitati |
| Dati | Locali, sul dispositivo | Cloud per workspace, con cache locale |
| Offline | Completo dopo il primo caricamento | Studio offline con outbox, sync al ritorno online |
| Persone | Una persona | Owner/admin/teacher/student |
| Contenuti | Banca condivisa | Banca condivisa, contenuti assegnati |
| Dashboard | Personale | Personale + insegnante |
| Branding | Gilda Drive | Gilda Autoscuole + branding scuola |
| Hosting | GitHub Pages | Vercel + Supabase |
| Backup | JSON locale | Export personale + export scuola, con eventi |
| Privacy | Bassa superficie, dati locali | Titolare/responsabile, minori, retention, DPIA |

### 6.2 Matrice di condivisione

| Componente | Condividere? | Motivo |
|---|---|---|
| Motore quiz/esame/scenari/SRS | **Sì** | Logica pura, già testata, nessun dato utente |
| Banca domande e spiegazioni | **Sì** | Unica fonte editoriale, versionata |
| Moduli lezione e segnali | **Sì** | Contenuti didattici comuni |
| Event model | **Sì, con envelope esteso** | Stessa semantica, più metadati |
| Contratto repository | **Sì, esplicito** | Evita divergenze tra locale e cloud |
| Statistiche/selettori | **Sì** | Riusabili per studente e insegnante |
| Shell e routing | **No** | Auth, ruoli e cache sono diversi |
| Storage/namespace | **No** | Isolamento utente/workspace |
| Sync/outbox | **No** | Solo scuole/cloud |
| Dashboard insegnante | **No** | Dominio e autorizzazione diversi |
| Branding/manifest | **No** | Multi-tenant e installazione |
| Auth/RLS | **No** | Solo scuole |

### 6.3 Opzioni confrontate

| Opzione | Vantaggi | Svantaggi | Giudizio |
|---|---|---|---|
| A. Un’unica shell con “modalità scuola” | Un deploy, una codebase | Auth, cache, PWA, routing e sicurezza mescolati; rischio di leak | **Sconsigliata** |
| B. Due shell, motore condiviso, origini separate | Isolamento, release indipendenti, PWA distinta, minore rischio | Due bootstrap e due pipeline | **Raccomandata** |
| C. Due repository separati | Isolamento massimo | Duplicazione di motore, contenuti e test; drift | **Sconsigliata** per un solo sviluppatore |
| D. Monorepo con package/build tool | Confini forti | Toolchain e manutenzione eccessivi per la scala attuale | **Rinviata** |

### 6.4 Utenti che appartengono a più scuole

Un utente può avere più `workspace_memberships`. L’app scuole deve:

- mostrare un selettore “workspace attivo”;
- non mescolare cache, outbox o dati tra workspace;
- usare RLS sulla membership, non su un `tenant_id` scelto dal client;
- gestire il logout con flush/warning se ci sono eventi non sincronizzati.

---

## 7. Modello dati concettuale

### 7.1 Principi

- **Workspace = confine di tenant.** Ogni dato di apprendimento appartiene a un workspace e a un utente.
- **Nessun dato personale non necessario.** Niente data di nascita, indirizzo, telefono o codice fiscale per la didattica.
- **Eventi append-only.** I progressi aggregati sono derivati/ricostruibili.
- **ID client-generated per gli eventi**, con idempotenza server-side.
- **Contenuti globali, non tenant.** La banca e le spiegazioni sono condivise e versionate.
- **Audit separato dai dati didattici.**

### 7.2 Entità

| Entità | Scopo | Relazioni principali | Tenant | Dati sensibili | Release |
|---|---|---|---|---|---|
| `auth.users` | Identità Supabase | 1─1 `profiles`; N─N workspace via membership | No | Email, credenziali | 2.9.0 |
| `profiles` | Nome visualizzato, locale | `user_id` = auth user | No | Nome | 2.9.0 |
| `workspaces` | Scuola o workspace personale | 1─N memberships/classes/assignments/events | È il tenant | Nome scuola, slug, stato | 2.9.0 |
| `workspace_memberships` | Ruolo e stato di un utente nel workspace | `workspace_id`, `user_id`, `role`, `status` | Sì | Ruolo, stato | 2.9.0 |
| ruoli (enum) | `owner`, `admin`, `teacher`, `student` | Usati da membership e policy | Sì | No | 2.9.0 |
| `classes` | Classe/gruppo di allievi | `workspace_id`; N─N studenti/insegnanti | Sì | Nome classe | 2.9.0 |
| `class_memberships` | Allievi nella classe | `class_id`, `user_id` | Sì | Appartenenza | 2.9.0 |
| `class_teachers` | Insegnanti della classe | `class_id`, `user_id` | Sì | Appartenenza | 2.9.0 |
| `invitations` | Invito staff/allievo | `workspace_id`, `created_by`, `email`/`code_hash`, `role`, `expires_at` | Sì | Email, token hash | 2.9.0 |
| `audit_logs` | Audit azioni privilegiate | `workspace_id`, `actor_user_id`, `action`, `target_type/id` | Sì | ID e metadati minimi | 2.9.0 |
| `content_versions` | Versione banca/spiegazioni | `source`, `version`, `checksum`, `active` | No | No | 2.9.0/3.0 |
| `learning_events` | Ledger append-only | `workspace_id`, `user_id`, `device_id`, `type`, `payload`, `occurred_at`, `client_seq` | Sì | Risposte, tempi | 3.0.0 |
| `learning_progress` | Aggregato per domanda | `workspace_id`, `user_id`, `question_id`, conteggi, SRS | Sì | Performance didattica | 3.0.0 |
| `lesson_progress` | Avanzamento lezione | `workspace_id`, `user_id`, `lesson_id`, scroll, tempo | Sì | Performance didattica | 3.0.0 |
| `assignments` | Compito/percorso | `workspace_id`, `created_by`, target, scadenza, stato | Sì | Titolo, note | 3.2.0 |
| `assignment_targets` | Classi/studenti destinatari | `assignment_id`, `class_id`/`user_id` | Sì | Appartenenza | 3.2.0 |
| `assignment_progress` | Stato per allievo | `assignment_id`, `user_id`, stato, punteggio | Sì | Performance | 3.2.0 |
| `subscriptions` | Abbonamento scuola | `workspace_id`, `plan_id`, stato, periodo | Sì | Dati commerciali | 3.3.0+ |
| `license_seats` | Posti allievo | `subscription_id`, `user_id`, stato | Sì | Assegnazione | 3.3.0+ |
| `outbox` (client) | Eventi in attesa di sync | `workspace_id`, `user_id`, `device_id`, `event_id`, `state` | Locale | Eventi | 3.0.0 |

`teacher_student` non è una tabella separata nella prima versione: la relazione si deriva da `class_teachers` + `class_memberships`. Una tabella esplicita serve solo se il prodotto richiede accessi individuali fuori classe.

### 7.3 Relazioni

```text
auth.users 1──1 profiles
auth.users 1──N workspace_memberships N──1 workspaces
workspaces 1──N classes
classes N──N users (class_memberships / class_teachers)
workspaces 1──N invitations
workspaces 1──N learning_events N──1 profiles
workspaces 1──N learning_progress
workspaces 1──N lesson_progress
workspaces 1──N assignments
assignments N──N classes/users (assignment_targets)
assignments 1──N assignment_progress N──1 profiles
workspaces 1──N audit_logs
workspaces 1──N subscriptions
```

### 7.4 Identità dello studente e minori

La 2.9.0 deve decidere se l’allievo deve avere un’email personale. Raccomandazione:

- **Staff (owner/admin/teacher):** email obbligatoria, password e recupero via Supabase Auth.
- **Allievi nella prima versione:** invito via email o email del genitore/tutore, per ridurre complessità e garantire recupero account.
- **Alternativa da validare:** codice di attivazione emesso dalla scuola, riscattato tramite Edge Function, per allievi senza email. Non usare email sintetiche o account anonimi come scorciatoia senza una decisione esplicita.
- **Non raccogliere data di nascita.** Se serve una policy per minori, usare un flag `is_minor` attestato dalla scuola o una fascia d’età, con validazione legale. Il flag è comunque un dato sensibile: minimizzarlo e non mostrarlo agli insegnanti se non necessario.

---

## 8. Sicurezza e isolamento tenant

### 8.1 Ruoli e permessi

| Capacità | Owner | Admin | Teacher | Student |
|---|---|---|---|---|
| Gestire branding e dati scuola | Sì | Sì | No | No |
| Invitare/rimuovere staff | Sì | Sì (non owner) | No | No |
| Creare classi | Sì | Sì | Sì | No |
| Vedere tutti gli allievi del workspace | Sì | Sì | No (solo classi assegnate) | No |
| Creare assegnazioni | Sì | Sì | Sì | No |
| Leggere i propri dati | Sì | Sì | Sì | Sì |
| Modificare i propri dati didattici | Sì | Sì | Sì | Sì (solo eventi propri) |
| Gestire abbonamento/posti | Sì | No (default) | No | No |

Le capability esatte sono una decisione di prodotto. Il principio è least privilege: l’insegnante non deve vedere tutti gli allievi della scuola se gestisce solo una classe.

### 8.2 Principi RLS

- `workspace_id` non è mai fidato dal client: si legge dalla riga e si verifica con la membership di `auth.uid()`.
- Il client usa solo la chiave pubblica Supabase; la `service_role` resta su Edge Function/server.
- RLS attiva su tutte le tabelle esposte.
- Gli eventi sono append-only: l’allievo non può modificare il passato.
- L’insegnante legge solo gli allievi delle proprie classi, salvo policy scolastica diversa.
- L’admin non può promuoversi a owner o superadmin.
- L’ultimo owner non può essere rimosso senza trasferimento.
- Le operazioni privilegiate passano da Edge Function con audit.
- Le risposte di autenticazione/API non vengono cachate dal service worker.

### 8.3 Esempi concettuali di autorizzazione

> Esempi descrittivi, **non** policy da eseguire e **non** migrazioni.

**Lettura eventi**

```text
consenti SELECT su learning_events
se workspace_id è tra i workspace attivi di auth.uid()
e (
  user_id = auth.uid()
  oppure ruolo in (owner, admin)
  oppure ruolo = teacher e lo studente appartiene a una classe dell’insegnante
)
```

**Inserimento evento**

```text
consenti INSERT su learning_events
se user_id = auth.uid()
e workspace_id è un workspace attivo dell’utente
e ruolo = student (o staff che agisce sul proprio account)
e l’evento è immutabile dopo l’inserimento
```

**Inviti**

```text
consenti SELECT/INSERT su invitations
solo a owner/admin del workspace
il token è salvato come hash; l’accettazione avviene via Edge Function
```

**Audit**

```text
consenti SELECT audit_logs a owner/admin del workspace
INSERT solo da service role/Edge Function
nessuna UPDATE/DELETE
```

### 8.4 Minacce e mitigazioni

| Minaccia | Mitigazione |
|---|---|
| Accesso cross-tenant | RLS + test negativi per ogni tabella |
| Escalation di ruolo | Edge Function, vincoli, audit, protezione ultimo owner |
| Service role nel browser | Mai; solo server/Edge |
| Cache di dati autenticati | Origine separata, bypass `/api` e `/auth`, `no-store` |
| Dispositivo condiviso | Namespace per utente/workspace, logout con flush e pulizia |
| Duplicati eventi | `event_id` univoco + idempotency key + `ON CONFLICT DO NOTHING` |
| Enumerazione workspace | Branding via RPC con slug, niente listing pubblico |
| XSS/token theft | Escaping esistente + CSP + token in storage sicuro |
| Audit mancante | `audit_logs` append-only per inviti, ruoli, posti, cancellazioni |

### 8.5 Deploy e header

- Individuale: GitHub Pages, nessun header personalizzato; rischio accettabile perché statico e senza auth.
- Scuole: Vercel con CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`.
- Supabase: chiave anon solo client; service role solo Edge.
- Non usare la stessa origine per individuale e scuole: il service worker e la cache diventerebbero ambigui.

---

## 9. Backup e strategia di sincronizzazione

### 9.1 Classi di dati

| Classe | Esempi attuali | Fonte di verità | Backup | Sync |
|---|---|---|---|---|
| Stato progressi | `lessons`, `questionStats`, `scenarioStats`, `topicStats`, `sessions`, `activity`, `streak`, `favorites`, `settings` | Oggi aggregati locali | Sì | 3.0 |
| Eventi storici | `QuestionAttempt`, `LearningSession`, `ScenarioAttempt`, `LessonProgressEvent`, `ConfidenceRating` | Event ledger | **No, oggi** | 3.0 |
| Statistiche derivate | SRS, mastery, readiness, insight | Calcolate | Non necessarie se ricostruibili | Ricalcolo |
| Metadati sync | outbox, ack, device, lastSyncedAt | Client/server | Separati | 3.0 |

### 9.2 Limiti attuali

- `LocalRepository.exportData()` esporta solo lo stato aggregato.
- `eventStore.exportAll()` esiste ma non è collegato alla UI e non ha import.
- Il risultato d’esame dettagliato è in `sessionStorage` e non è nel backup.
- Gli eventi non hanno `workspaceId`/`userId`/`deviceId`.
- Non c’è ordine per dispositivo né idempotenza esplicita.
- Non c’è outbox, retry o conferma server.
- `eventStore.all()` carica tutti gli eventi: inadatto a storie grandi.
- La stima misurata di un evento `QuestionAttempt` è circa **353 byte**; 10.000 eventi ≈ **3,37 MB** di JSON. Un backup che include gli eventi cresce rapidamente.

### 9.3 Envelope eventi proposto per la 3.0

Campi minimi aggiuntivi rispetto al modello attuale:

| Campo | Scopo |
|---|---|
| `eventId` | UUID client, chiave di idempotenza |
| `workspaceId` | Tenant |
| `userId` | Autore, da auth |
| `deviceId` | ID casuale del dispositivo, non fingerprint |
| `clientSeq` | Sequenza monotona per dispositivo |
| `occurredAt` | Ora client |
| `receivedAt` | Ora server |
| `schemaVersion` | Versione envelope |
| `appVersion` | Versione app |
| `contentVersion` | Versione contenuti |
| `assignmentId` | Nullable, solo se assegnato |
| `syncState` | Solo outbox/client, non nel server |

### 9.4 Outbox/inbox

```text
Azione utente
 → LearningService
 → repository locale (stato + evento)
 → outbox IndexedDB (stessa transazione)
 → UI immediata

SyncManager
 → batch di eventi pending
 → Supabase insert/RPC
 → ack per eventId
 → outbox marcata synced
 → retry con backoff su errore
```

Regole:

- flush su `online`, apertura app, visibility e fine sessione;
- niente affidamento esclusivo su Background Sync (iOS);
- batch piccoli e backoff;
- outbox separata per workspace/utente/device;
- logout con flush o warning esplicito;
- dopo logout: cancellare stato, cache e outbox dell’utente;
- se il token scade offline, consentire studio locale e riprovare al ritorno online;
- se la membership è revocata, bloccare sync e avvisare.

### 9.5 Conflitti

| Dato | Regola |
|---|---|
| Tentativi/eventi | Append-only; nessun last-write-wins; idempotenza per `eventId` |
| `lesson_progress` | `completed` vince su `started`; `scroll` = massimo; `updatedAt` più recente a parità |
| Impostazioni/preferiti | Last-write-wins per campo, con `updatedAt` |
| SRS | Ricalcolo dagli eventi o dato locale derivato; non sincronizzare lo stato come verità |
| Assegnazioni | Server autoritativo; il client non inventa stato o completamento |
| Statistiche | Ricalcolabili; non sono la verità primaria |

### 9.6 Backup v2 proposto

```json
{
  "app": "gilda-drive-license",
  "backupVersion": 2,
  "stateVersion": 1,
  "eventSchemaVersion": 1,
  "appVersion": "3.0.0",
  "contentVersion": "2026-12-20",
  "exportedAt": "2026-12-21T10:00:00.000Z",
  "state": {},
  "events": [],
  "meta": { "workspaceKind": "individual", "eventCount": 0 }
}
```

Regole di compatibilità:

- L’importatore 3.0 accetta backup v1 e v2; v1 produce solo aggregati.
- Il backup v2 è importabile da 3.0; non è un formato supportato dalla 2.8.2, che ignorerebbe gli eventi. Documentarlo esplicitamente.
- Gli eventi sono opzionali: un backup “solo progressi” resta valido.
- Per backup grandi, valutare un archivio separato o compressione; non inserire eventi nel backup di default senza una scelta dell’utente.
- Il backup scuola non deve includere dati di altri allievi; l’export scuola è un’operazione amministrativa separata e auditata.

### 9.7 Migrazione da 2.8.2

1. L’utente individuale continua a usare `gdl.state.v1`; nessun account obbligatorio.
2. Quando la 3.0 introduce il cloud, l’utente sceglie esplicitamente “attiva sincronizzazione” e crea un workspace personale.
3. Gli aggregati vengono importati una sola volta, con un ID di migrazione e un backup pre-migrazione.
4. Gli eventi locali possono essere importati come archivio storico, ma solo dopo una scelta esplicita e con verifica di integrità.
5. Un utente invitato in una scuola **non** porta automaticamente i dati individuali nel workspace scuola; l’import è separato e richiede conferma.
6. Nessuna migrazione automatica tra account/workspace diversi.

---

## 10. Privacy, GDPR e minori

### 10.1 Stato attuale

L’app individuale:

- salva solo il nome scelto, le impostazioni e i progressi in `localStorage`;
- salva gli eventi didattici in IndexedDB locale;
- non ha account, backend, analytics, tracker o cookie di profilazione;
- carica risorse same-origin;
- non invia dati a Supabase o a terzi.

Il rischio privacy attuale è quindi basso, ma il nome e i dati di apprendimento sono comunque dati personali sul dispositivo.

### 10.2 Dati futuri e minimizzazione

| Dato | Necessario? | Raccomandazione |
|---|---|---|
| Nome visualizzato | Sì | Minimo, modificabile |
| Email | Per auth/inviti | Non duplicare in `profiles`; usare `auth.users` |
| Workspace e ruolo | Sì | Necessari per autorizzazione |
| Eventi e progressi | Sì | Funzione didattica |
| Classi/appartenenza | Sì | Necessario per dashboard |
| Note insegnante | Da limitare | Solo se previste; evitare dati sensibili |
| Data di nascita | **No** | Non necessaria; usare eventualmente `is_minor` o fascia d’età |
| Indirizzo, telefono, codice fiscale | **No** | Non necessari |
| IP/fingerprint | **No** | Non necessari per la didattica |
| Device ID | Solo se serve | ID casuale, non fingerprint |

### 10.3 Ruoli privacy

**[VALIDAZIONE LEGALE]** È probabile che:

- l’autoscuola sia **titolare** del trattamento dei dati dei propri allievi;
- Gilda sia **responsabile** del trattamento o fornitore di piattaforma;
- Supabase e Vercel siano **subresponsabili**;
- servano DPA, informativa e accordi con i subresponsabili.

Queste qualifiche non sono conclusioni giuridiche e vanno validate da un legale privacy.

### 10.4 Minori

Il target dichiarato è 18 anni, ma una scuola può trattare dati di minori o neomaggiorenni. Prima della 2.9.0:

- verificare base giuridica, consenso e autorizzazione del genitore/tutore;
- valutare una **DPIA** per monitoraggio sistematico dell’apprendimento;
- limitare l’accesso dell’insegnante ai soli dati necessari;
- vietare marketing profilato;
- definire retention più breve per i minori;
- prevedere export e cancellazione;
- non raccogliere data di nascita se non strettamente necessario.

### 10.5 Retention, export, cancellazione

**[PROPOSTA, da validare legalmente]**

- Dati attivi: durata del rapporto + periodo contrattuale.
- Eventi didattici: conservazione limitata (ad esempio 24 mesi), poi aggregazione o cancellazione.
- Export: JSON/CSV per allievo e per scuola.
- Cancellazione: richiesta allievo o scuola, con cascade e audit.
- Backup: retention definita, cifratura, accesso limitato.
- Audit log: conservazione separata, senza contenuti didattici non necessari.

### 10.6 Hosting e data location

- Scegliere una regione Supabase **EU** per staging e produzione, se compatibile con i requisiti legali.
- Verificare DPA, subresponsabili, data residency e backup.
- Vercel: verificare regione/funzioni e log.
- Non affermare conformità GDPR senza validazione legale.
- Documentare il flusso dei dati e i tempi di conservazione.

### 10.7 Breach e accessi

- Audit log per inviti, ruoli, posti, cancellazioni e accessi amministrativi.
- Procedura di incident response e notifica.
- Accesso Gilda ai dati degli allievi solo per assistenza autorizzata e tracciata.
- Test di sicurezza periodici e revisione RLS.

### 10.8 Contenuti, licenze e modello commerciale

La banca include 7.011 domande ufficiali, 305 domande originali, 271 segnali/spie, 34 scenari e 7.011 spiegazioni editoriali. Le figure dei quesiti sono dichiarate di pubblico dominio dal committente; le immagini dei segnali provengono dal listato e da raccolte con licenze tracciate; gli schemi originali sono CC0. La dichiarazione e le attribuzioni sono in `THIRD_PARTY_NOTICES.md` e `data/assets/credits.json`.

**[VALIDAZIONE LEGALE]** Prima di vendere l’accesso a una scuola:

- verificare che la dichiarazione di pubblico dominio copra l’uso commerciale e la ridistribuzione;
- verificare licenze, attribuzioni e limiti delle immagini di terze parti;
- non presentare l’app come prodotto ufficiale del Ministero o del Portale dell’Automobilista;
- mantenere notice, crediti e disclaimer;
- chiarire che le spiegazioni sono editoriali, non ministeriali;
- valutare termini di servizio, limitazione di responsabilità, supporto e SLA.

**[PROPOSTA]** Modello commerciale iniziale: abbonamento per scuola con posti allievo, fatturazione manuale nella 2.9/3.0, entitlement e limiti posti nella 3.3. I contenuti restano condivisi e versionati, non venduti come contenuto esclusivo per tenant. Nessun pagamento automatico nella 2.9.0.

---

## 11. Performance e scalabilità

### 11.1 Fasce

| Fascia | Utenti | Eventi/anno (stima) | Architettura | Note |
|---|---:|---:|---|---|
| Piccola scuola | 1–5 staff, 50–200 allievi | 50k–200k | Supabase singolo progetto, indici, paginazione | Nessuna infrastruttura speciale |
| Più scuole | 10–20 scuole, 1k–3k allievi | 1M–3M | Indici composti, viste/materializzazioni, cache | Monitoraggio query lente |
| Grande | 100+ scuole, 10k+ allievi | 10M+ | Partizionamento per workspace/tempo, archiviazione, read model | Non necessario nella 2.9 |

Le stime sono **[IPOTESI]** e dipendono dall’uso reale; non sono misure di produzione.

### 11.2 Collo di bottiglia attuali

- `localStorage` risincronizza l’intero stato a ogni update (`core/storage.js:256-268`). Una stima con 7.011 domande compilate è circa **3,01 MiB** di JSON, prima di sessioni, attività e banca importata.
- `sessions` è limitato a 250: lo storico insegnante non può basarsi su questo campo.
- `eventStore.all()` carica tutti gli eventi; `count()` fa la stessa cosa.
- `loadData()` carica la banca ufficiale da 4,8 MB prima del primo render.
- Il precache è di 1.165 risorse / circa 25 MB; iOS può evacuare cache/storage.
- Il service worker cachea `data/` con stale-while-revalidate: va separato da API/auth.
- RLS con subquery su membership/classi può diventare costoso senza indici.

### 11.3 Salvaguardie

- Indici `(workspace_id, user_id, occurred_at desc)`, `(workspace_id, class_id)`, `(assignment_id, user_id)`.
- Paginazione cursor-based per eventi e dashboard.
- Aggregati giornalieri/materializzati per il teacher dashboard.
- Batch di sync piccoli e idempotenti.
- `select` espliciti, niente `select *`.
- Cache pubblica solo per contenuti statici.
- Monitoraggio query lente, dimensioni tabelle e error rate.
- Archiviazione/partizionamento solo oltre una soglia misurata, non per anticipazione.

### 11.4 Vincolo solo developer

La soluzione deve restare gestibile da una persona:

- un repository, due shell;
- Supabase gestito, niente microservizi;
- Edge Functions solo per operazioni privilegiate;
- una pipeline CI con test e migrazioni;
- niente Kubernetes, code o event bus dedicati nella 2.9/3.0.

---

## 12. Strategia di test

### 12.1 Baseline attuale

- **216/216** test unitari/statici (196 baseline 2.8.2 + 20 Increment A).
- **14** controlli E2E Chromium.
- Accessibilità WCAG 2.1 A/AA su 13 route, tema chiaro/scuro.
- PWA/offline con 1.165 risorse.
- `check:explanations`: copertura completa, nessun orfano.

### 12.2 Piramide da aggiungere

| Livello | Cosa testare | Tool |
|---|---|---|
| Unit | Event envelope, merge, permessi, selettori, migrazioni | `node:test` |
| Contract | `LearningRepository` locale/cloud con la stessa suite | `node:test` |
| Integration | Auth, membership, inviti, classi, audit | Supabase locale + test runner |
| RLS | Isolamento per ruolo/workspace/classe | SQL/pgTAP o test API negativi |
| Sync | Outbox, retry, idempotenza, ordine, conflitti | Test deterministici + fake clock |
| Offline/recovery | Airplane, reload, tab multipli, quota, IDB bloccato | Playwright |
| Migration | Backup 2.8.2 → 3.0; eventi → cloud | Fixture versionate |
| Backup/restore | v1/v2, eventi opzionali, integrità | `node:test` + E2E |
| PWA | Cache, service worker, install, no auth cache | Playwright |
| Accessibility | Nuove viste login/teacher/student | axe-core |
| Performance | Dashboard, lista allievi, query eventi | Playwright + metriche DB |

### 12.3 Scenari critici di accettazione

1. Un utente 2.8.2 apre la 3.0 e importa il backup senza perdere progressi.
2. Un utente individuale non è obbligato a creare un account.
3. Owner crea la scuola, invita un teacher e uno student.
4. Teacher vede solo gli allievi delle proprie classi.
5. Teacher non può leggere eventi di un’altra scuola.
6. Student non può leggere eventi di un altro studente.
7. Admin non può promuoversi a owner/superadmin.
8. Ultimo owner non può essere rimosso senza trasferimento.
9. Membership revocata perde accesso immediato.
10. Invito scaduto/riusato viene rifiutato.
11. Evento offline viene sincronizzato una sola volta.
12. Retry dello stesso batch non duplica eventi.
13. Conflitto lesson progress rispetta completed/scroll/updatedAt.
14. Export/delete account rimuove i dati previsti e lascia audit.
15. Service worker non cachea risposte auth/API.
16. PWA scuole installabile e offline con dati già sincronizzati.
17. Dashboard insegnante non espone dati di altre classi/scuole.
18. Test axe sulle nuove viste senza violazioni gravi/critiche.

### 12.4 CI/CD

- `npm test` + E2E individuale sempre verdi.
- Nuova suite contract/auth/RLS in CI con Supabase locale.
- Migrazioni testate su database vuoto e su fixture.
- Deploy staging automatico; produzione manuale/approvata.
- Nessun test con service role nel browser.
- Nessun segreto nei log o nelle fixture.

---

## 13. Roadmap proposta

La sequenza dell’ipotesi iniziale è valida, con una correzione: **la 3.0 va divisa** in sync core e migrazione/backup, perché insieme sono troppo grandi per un solo sviluppatore.

### 13.1 2.9.0 — Identity and school foundation

| Voce | Dettaglio |
|---|---|
| Scope | Supabase Auth, profili, workspace, membership, ruoli, inviti, classi minime, RLS, audit, onboarding |
| Dependencies | ADR approvati; progetto Supabase staging EU; dominio; decisione privacy/minori |
| Risks | RLS errata, inviti, minori, UX auth, doppia shell |
| Acceptance | Login/logout/reset; owner crea scuola; inviti; ruoli; isolamento cross-tenant; audit; 2.8.2 invariata |
| Exclusions | Nessuna sync progressi, dashboard insegnante, assegnazioni, pagamenti |
| Complexity | **XL** |

### 13.2 3.0.0 — Cloud persistence and sync core

| Voce | Dettaglio |
|---|---|
| Scope | Envelope eventi, tabelle eventi/progressi, outbox, SyncManager, idempotenza, conflitti, migrazione locale |
| Dependencies | 2.9.0; RLS; IndexedDB; contratto repository esplicito |
| Risks | Perdita/duplicazione eventi, conflitti, performance, cambio utente |
| Acceptance | Studio offline; sync confermata; nessun duplicato; migrazione 2.8.2; export eventi |
| Exclusions | Dashboard insegnante, assegnazioni, pagamenti |
| Complexity | **XL**; consigliata divisione in 3.0.0 (core) e 3.0.1 (migrazione/backup) |

### 13.3 3.1.0 — Teacher dashboard

| Voce | Dettaglio |
|---|---|
| Scope | Elenco allievi, attività, precisione per argomento, errori ricorrenti, domande fragili, trend, classi |
| Dependencies | 3.0; read model/aggregati; RLS classi |
| Risks | Interpretazione indicatori, privacy, query lente |
| Acceptance | Teacher vede solo classi assegnate; metriche corrette; paginazione; a11y |
| Exclusions | Assegnazioni, pagamenti, branding avanzato |
| Complexity | **L** |

### 13.4 3.2.0 — Assignments

| Voce | Dettaglio |
|---|---|
| Scope | Assegnazioni, destinatari, scadenze, simulazioni, risultati, feedback insegnante |
| Dependencies | 3.1; assignment schema; eventi con `assignmentId` |
| Risks | Scope creep, offline, notifiche, stato server |
| Acceptance | Ciclo bozza→pubblicata→chiusa; stato allievo; risultati; RLS |
| Exclusions | Pagamenti, marketplace contenuti |
| Complexity | **L** |

### 13.5 3.3.0+ — Commercial capabilities

| Voce | Dettaglio |
|---|---|
| Scope | Branding runtime, manifest/icone premium, piani, posti, scadenze, sospensioni, report avanzati |
| Dependencies | 2.9/3.1; Vercel; decisioni commerciali |
| Risks | PWA scope, custom domain, seat bypass, fatturazione |
| Acceptance | Limite posti atomico; sospensione; audit; branding installabile |
| Exclusions | Pagamenti automatici nella prima iterazione |
| Complexity | **XL** |

### 13.6 Stime

**[IPOTESI]** Per un senior full-stack solo developer: 2.9.0 6–10 settimane; 3.0 8–12; 3.1 4–6; 3.2 3–5; 3.3 4–6, oltre a legal/privacy e revisione contenuti. Non è un impegno contrattuale.

---

## 14. Rischi e decisioni aperte

### 14.1 Rischi principali

| Rischio | Probabilità | Impatto | Mitigazione |
|---|---|---|---|
| RLS errata / leak cross-tenant | Media | Critico | Test negativi per tabella, review, least privilege |
| Perdita/duplicazione eventi | Media | Alto | Outbox, idempotenza, ack, retry, test |
| Regressione individuale | Media | Alto | Shell congelata, suite 196, E2E |
| Cache auth nel service worker | Media | Critico | Origine separata, bypass API/auth, no-store |
| Minori/GDPR | Media | Alto | DPIA, DPA, minimizzazione, legal review |
| Licenza contenuti | Media | Alto | Verifica legale, notice, fallback |
| Costi Supabase/Vercel | Media | Medio | Monitoraggio, limiti, piani |
| Dashboard con metriche fuorvianti | Media | Medio | Etichette “supporto didattico”, affidabilità |
| Debito documentale | Alta | Medio | Riconciliazione P0 |

### 14.2 Decisioni richieste all’utente

1. **Modello prodotto:** due shell/origini separate o un’unica app con modalità? Raccomandazione: due.
2. **Workspace:** `workspaces` con `kind individual|school` e membership multiple? Raccomandazione: sì.
3. **Auth:** Supabase Auth email/password + inviti? Raccomandazione: sì.
4. **Allievi senza email:** email-first nella 2.9 o codice di attivazione? Decisione di prodotto/legale.
5. **Visibilità insegnante:** solo classi assegnate o tutti gli allievi della scuola? Raccomandazione: classi, con override admin.
6. **Individuale:** account obbligatorio? Raccomandazione: no; account solo per sync 3.0.
7. **Event ledger:** fonte canonica per analytics e backup? Raccomandazione: sì, con aggregati derivati.
8. **Backup eventi:** incluso di default o opzionale? Raccomandazione: opzionale, con export separato.
9. **Minori:** DPIA e policy genitore/tutore? **[VALIDAZIONE LEGALE]**
10. **Regione Supabase/DPA:** EU? **[VALIDAZIONE LEGALE]**
11. **Branding:** runtime standard o manifest per tenant? Raccomandazione: runtime nella 2.9, premium dopo.
12. **Licenze/pagamenti:** rinviati alla 3.3? Raccomandazione: sì.

### 14.3 Blocchi

- Approvazione ADR.
- Parere legale su privacy/minori/DPA.
- Progetto Supabase staging e dominio.
- Decisione su onboarding allievi.
- Disponibilità a mantenere due shell e due pipeline.

---

## 15. Valutazione finale

### 15.1 Readiness

| Dimensione | Valutazione |
|---|---|
| Motore didattico | **Pronto** |
| Contenuti | **Pronto** (con revisione legale/editoriale separata) |
| Persistenza individuale | **Pronta** |
| Contratto repository | **Da formalizzare** |
| Event ledger | **Presente, ma non pronto al multi-tenant/sync** |
| Auth/tenant/RLS | **Assente** |
| Dashboard/assegnazioni | **Assente** |
| Privacy/minori | **Da validare** |
| Test sicurezza/sync | **Assenti** |
| Documentazione | **Buona, con contraddizioni da riconciliare** |

### 15.2 Verdetto finale

**Gilda Driver License 2.8.2 è pronta per iniziare la 2.9.0 foundation, non per essere pubblicata come Gilda Autoscuole.**

La 2.9.0 può partire se e solo se:

1. le ADR vengono approvate;
2. il contratto repository diventa esplicito e testato;
3. l’envelope eventi e il namespace storage vengono decisi prima della shell scuole;
4. RLS e test cross-tenant sono parte del primo incremento, non un follow-up;
5. la validazione legale privacy/minori è avviata;
6. la 2.9.0 resta senza sync progressi e senza dashboard.

La 2.8.2 resta formalmente chiusa. Questo audit non modifica codice, banca dati, contenuti, versione o service worker.

---

## 16. ADR review addendum

La revisione tecnica degli ADR è stata completata in [`docs/GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md`](GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md).

- I sette ADR sono `PROPOSED — REVIEWED`, **non ancora approvati**.
- Le decisioni D1–D12 e le domande Q1–Q12 sono elencate nella revisione.
- La sequenza P0 è stata corretta: E4-01 è P0, E5-02 dipende da E2-02, E1-02 dipende da E5-01.
- Il primo incremento eseguibile è **Incremento A — Contract & boundary hardening**, senza Supabase/auth/dati reali.
- Il primo slice cloud (**Incremento B**) resta bloccato dai gate G0.1, G0.5, G0.6, G0.7, G0.8, G0.9.
- La 2.8.2 resta chiusa e invariata; nessun codice è stato modificato.

---

## 17. Addendum — Increment A implementato (21 dicembre 2026)

L’Increment A è stato implementato come contratto eseguibile, specifica e test, senza modificare Gilda Individual 2.8.2, la versione o il service worker.

Artefatti:

- `packages/repository-contract/index.js`
- `packages/learning-events/envelope.js`
- `packages/storage-namespace/index.js`
- `packages/progress-engine/backup.js`
- `tools/build/individual.mjs`
- `tools/build_site.mjs` con superficie di build esplicita
- `docs/GILDA_2.9.0_CONTRACTS.md`
- 20 nuovi test di contratto, envelope, namespace, backup e isolamento build

Risultati: **216/216 test**, **14/14 E2E**, build Individual **1.171 file / 24 MB** senza `docs/`, `tests/`, `tools/`, `apps/` o `packages/`, versione **2.8.2** e service worker **`2.8.2-ebea8064f2` invariati**.

Limite: i package non sono ancora importati dalla shell Individual. L’adozione runtime richiede rigenerazione SW e bump versione e appartiene all’Increment B. Gli ADR restano `PROPOSED — REVIEWED`.

Dettagli: [`GILDA_INCREMENT_A_2.9.0_IMPLEMENTATION_REPORT.md`](GILDA_INCREMENT_A_2.9.0_IMPLEMENTATION_REPORT.md).
