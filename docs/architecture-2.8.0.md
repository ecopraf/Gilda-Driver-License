# Architettura 2.8.0 — Gilda Driver License

Stato: **implementata nel repository**.
Versione applicativa: **2.8.0**.
Documento di riferimento: [`GILDA_AUTOSCUOLE_ARCHITECTURE_AUDIT.md`](GILDA_AUTOSCUOLE_ARCHITECTURE_AUDIT.md).

La release 2.8.0 non introduce autenticazione, tenant, ruoli, Supabase o schermate cloud. Prepara il motore individuale a ricevere un adapter cloud nella release successiva, senza cambiare l’esperienza dell’utente.

## 1. Architettura precedente

Prima della 2.8.0:

- `assets/js/store.js` era il punto unico in cui confluivano azioni didattiche, calcolo degli aggregati e scrittura su `localStorage`;
- `assets/js/core/storage.js` conteneva lo store sincrono e la normalizzazione dello stato;
- quiz, esame, scenari e lezioni chiamavano direttamente le funzioni di `store.js`;
- non esisteva un event ledger: le statistiche erano solo aggregate (`questionStats`, `topicStats`, `scenarioStats`, `sessions`);
- non esisteva un contratto di persistenza sostituibile;
- non esisteva una separazione esplicita tra identità individuale e futura identità autoscuola.

Il motore puro (`quiz.js`, `exam.js`, `scenarios.js`, `srs.js`, `stats.js`, `insights.js`, `mistakes.js`) era già indipendente dal DOM. Il problema principale era il livello applicativo che mescolava orchestrazione, aggregati e persistenza.

## 2. Architettura 2.8.0

```text
assets/js/
├── core/
│   ├── app-meta.js             # versione app, versione schema eventi
│   ├── learning-service.js     # orchestrazione didattica su repository
│   ├── quiz.js                 # motore quiz puro
│   ├── exam.js                 # motore esame puro
│   ├── scenarios.js            # motore scenari puro
│   ├── srs.js                  # ripasso programmato puro
│   ├── stats.js                # aggregati e indicatori didattici
│   ├── insights.js             # priorità e suggerimenti
│   ├── mistakes.js             # errori ricorrenti
│   └── storage.js              # stato locale normalizzato
├── events/
│   ├── model.js                # QuestionAttempt, LearningSession, ...
│   └── event-store.js          # IndexedDB append-only con fallback memoria
├── storage/
│   ├── identity.js             # identità individuale / futura scuola
│   ├── local-repository.js     # adapter locale
│   └── repository-factory.js   # selezione adapter per identità
├── store.js                    # composition root dell’app individuale
└── views/                      # UI invariata nel comportamento
```

Non è stata creata una cartella `schools/`: una shell vuota sarebbe stata codice inutilizzato. La cartella verrà introdotta nella 2.9.0, quando esisteranno una shell, un’identità e un adapter reali.

## 3. Dipendenze

```text
views/
  └── store.js
        ├── core/learning-service.js
        │     ├── core/stats.js
        │     ├── core/scenarios.js
        │     ├── events/model.js
        │     └── packages/repository-contract (contratto esplicito 2.9.0)
        ├── core/storage.js
        ├── events/event-store.js
        └── storage/repository-factory.js
              └── storage/local-repository.js
                    ├── core/storage.js
                    └── events/event-store.js
```

Regole rispettate:

- il motore puro non importa `document`, `window`, `localStorage`, `sessionStorage`, IndexedDB o Supabase;
- `learning-service.js` non importa `localStorage` né IndexedDB: usa solo il contratto del repository;
- `local-repository.js` è l’unico punto che collega il contratto allo store locale e all’event store;
- le viste continuano a leggere `store.state` per il rendering, ma le azioni didattiche passano dal servizio.

## 4. Contratto del repository

Il contratto **implicito** implementato da `LocalRepository` nella 2.8.2 è:

| Operazione | Comportamento |
|---|---|
| `load()` | restituisce lo snapshot dello stato locale |
| `state` | lettura sincrona dello stato per il rendering |
| `update(mutator)` | aggiorna lo stato locale con la normalizzazione esistente |
| `replace(state)` | sostituisce lo stato locale |
| `subscribe(listener)` | notifica i cambiamenti di stato |
| `saveAttempt(attempt)` | accoda un `QuestionAttempt` |
| `saveSession(session)` | accoda una `LearningSession` |
| `saveScenarioAttempt(attempt)` | accoda uno `ScenarioAttempt` |
| `saveLessonProgress(event)` | accoda un `LessonProgressEvent` |
| `saveConfidence(event)` | accoda una valutazione di sicurezza |
| `listEvents(options)` | legge gli eventi, con filtri per tipo/sessione/limite |
| `countEvents(options)` | conta gli eventi |
| `exportData()` / `exportText()` | esporta il backup dello stato |
| `importData(backup)` | importa un backup JSON o un oggetto |
| `reset()` | azzera i dati didattici e, dalla 2.8.1, anche l’event store `gdl-events`; preserva profilo, impostazioni e flag |

`LocalRepository` mantiene la chiave `gdl.state.v1` e il formato del backup della 2.7.1. Non elimina dati esistenti e non richiede una migrazione dello stato.

Dalla 2.9.0 Increment A il contratto è formalizzato in `packages/repository-contract/index.js` e verificato da `tests/repository-contract.test.js`. Il package non è ancora importato dalla shell Individual: l’adozione runtime richiederebbe una rigenerazione del service worker e sarà fatta nell’Increment B. La compatibilità con `LocalRepository` è già testata.

La factory `createLearningRepository()` accetta un’identità. In 2.8.0 supporta solo `individual`; per `school` restituisce un errore esplicito. La 2.9.0 potrà aggiungere `SchoolRepository` senza modificare `learning-service.js`, dopo l’adozione runtime del contratto.

## 5. Event model

Sono definiti in `assets/js/events/model.js`:

### QuestionAttempt

`id`, `questionId`, `topicId`, `sessionId`, `mode`, `answerGiven`, `answerCorrect`, `responseMs`, `occurredAt`, `confidence`, `appVersion`, `contentVersion`.

### LearningSession

`id`, `sessionType`, `mode`, `startedAt`, `finishedAt`, `durationMs`, `total`, `correct`, `wrong`, `unanswered`, `passed`, `topics`, `appVersion`, `contentVersion`.

### ScenarioAttempt

`id`, `scenarioId`, `topicId`, `sessionId`, `selectedChoice`, `isCorrect`, `responseMs`, `occurredAt`, `appVersion`, `contentVersion`.

### LessonProgressEvent

`id`, `lessonId`, `sessionId`, `eventType`, `occurredAt`, `elapsedMs`, `appVersion`, `contentVersion`.

È inoltre presente `ConfidenceRating`, necessario per conservare la valutazione di sicurezza senza alterare la correttezza della risposta.

Gli ID usano `crypto.randomUUID()` quando disponibile, con fallback basato su timestamp e random. I timestamp sono ISO 8601. Non vengono salvati il testo integrale delle domande né dati personali superflui.

## 6. Persistenza degli eventi

Gli eventi sono scritti in IndexedDB:

- database `gdl-events`, versione 1;
- object store `events`, chiave `id`;
- indici `occurredAt`, `type`, `sessionId`;
- fallback in memoria se IndexedDB non è disponibile;
- `append()` restituisce `{ ok, backend }` e non blocca l’esercitazione;
- gli errori di scrittura non interrompono quiz, esame o scenari.

L’event ledger è **supplementare**: gli aggregati `questionStats`, `topicStats`, `scenarioStats` e `sessions` restano la fonte usata dall’interfaccia 2.8.0. Questo evita una migrazione rischiosa e permette di confrontare eventi e aggregati nei test.

Il backup dei progressi continua a contenere solo lo stato aggregato. Gli eventi possono essere esportati separatamente con `eventStore.exportAll()` e non vengono importati automaticamente. La scelta evita di gonfiare il backup e mantiene la compatibilità con la 2.7.1.

## 7. Flusso di una risposta

```text
UI
 → store.answerQuestion()
 → learningService.answerQuestion()
      → repository.update(recordAnswer)      # aggregati + SRS + attività
      → createQuestionAttempt()              # evento normalizzato
      → repository.saveAttempt(event)        # IndexedDB, non bloccante
```

Per quiz, esame, lezioni e scenari la vista genera un `sessionId` stabile e lo passa al servizio. Per l’esame il tempo di risposta viene misurato dalla visualizzazione della domanda alla prima risposta; se l’utente cambia risposta, il tempo resta quello del primo tentativo.

Le domande non risposte producono un tentativo con `answerGiven: null`, `answerCorrect: null` e `responseMs: null`: l’event ledger non inventa una risposta VERO/FALSO. La valutazione dell’esame continua a conteggiarle come errori, con la soglia invariata di 3 errori massimi.

> **Evoluzione 2.8.1–2.8.2.** La 2.8.0 forzava `answerCorrect` a `false` anche per le domande senza risposta. La 2.8.1 ha introdotto la semantica `null`/`null`; la 2.8.2 la mantiene e la documenta come comportamento corrente.

## 8. Compatibilità

- La chiave `gdl.state.v1` non cambia.
- `normalizeState()` accetta i dati 2.7.1 e precedenti.
- I backup 2.7.1 restano importabili.
- Le sessioni, le statistiche, l’SRS, il ripasso e l’esame mantengono lo stesso comportamento.
- `store.reset()` resta disponibile come reset completo tecnico; l’interfaccia usa `resetProgress()` → `LocalRepository.reset()` → `resetLearningData()`, che preserva profilo, impostazioni e flag.
- Le lezioni esistenti non richiedono un nuovo campo obbligatorio: `startedAt` e `activeMs` sono opzionali; i dati senza `activeMs` partono da zero.
- Il service worker precacha i nuovi moduli `assets/js/events/*.js` e `assets/js/storage/*.js`.

## 9. Multi-identità

`assets/js/storage/identity.js` definisce:

- `individual`;
- `school`;
- `userId`, `tenantId`, `key`.

In 2.8.0 l’unica identità usata è `INDIVIDUAL_IDENTITY`. Non esistono login, ruoli, tenant persistenti o namespace scolastici. La separazione è solo architetturale e non è visibile all’utente.

## 10. PWA e service worker

`tools/build_sw.py` è stato aggiornato per:

- includere `assets/js/storage/*.js` e `assets/js/events/*.js`;
- escludere dal precache `data/quizzes/explanations-verified-additions.json`, file editoriale non usato a runtime;
- mantenere la cache versionata e il precache completo delle risorse necessarie.

La verifica E2E 2.8.0 ha confermato il funzionamento offline con **1.165 risorse** in cache. Il service worker continua a escludere le richieste cross-origin e non cachea dati autenticati, che non esistono ancora.

## 11. Test

La suite 2.8.0 comprende:

- test del modello eventi: ID, timestamp, campi, validazione;
- test dell’event store in memoria: append, filtri, conteggi, export, clear;
- test del repository: load, save, export/import, backup 2.7.1, reset circoscritto, errori di quota;
- test del learning service: quiz, sicurezza, sessioni, scenari, lezioni;
- test E2E che verificano anche la presenza di `QuestionAttempt`, `LearningSession` e `ScenarioAttempt` in IndexedDB;
- test PWA/offline e accessibilità già presenti.

## 12. Limiti residui

- L’event ledger non è ancora la fonte unica degli aggregati.
- Non esiste sincronizzazione cloud, outbox o risoluzione dei conflitti.
- Non esistono autenticazione, tenant, ruoli, RLS o dashboard insegnante.
- Gli eventi non sono inclusi nel backup dei progressi.
- Il fallback in memoria non sopravvive alla chiusura della scheda.
- La migrazione a un adapter cloud richiederà una strategia di idempotenza e una verifica di compatibilità con i dati 2.8.0.

## 13. Decisioni rinviate alla 2.9.0

- `SupabaseRepository` e schema multi-tenant.
- Autenticazione e ruoli.
- Outbox e sincronizzazione offline.
- RLS e test di sicurezza cross-tenant.
- Dashboard insegnante.
- Shell `schools/` e branding runtime.
- Importazione degli eventi nel backup o in un archivio separato.

## 14. Aggiornamento 2.8.1

La 2.8.1 non cambia il contratto tra viste, `LearningService` e repository. Consolida tre punti dell’adapter locale:

- `QuestionAttempt` rappresenta una domanda non risposta con `answerGiven: null` e `answerCorrect: null`; il risultato dell’esame continua a trattarla come errore.
- `LocalRepository.reset()` cancella anche `gdl-events` e restituisce l’esito della cancellazione, così un futuro adapter cloud potrà adottare lo stesso contratto senza modificare le viste.
- Il tempo delle lezioni è un aggregato `activeMs` alimentato da sessioni di apertura esplicite (`endLessonSession()`); `LessonProgressEvent.elapsedMs` registra il tempo effettivo, non l’intervallo di calendario.

Dettagli e verifiche in [`release-2.8.1-report.md`](release-2.8.1-report.md).

## 15. Aggiornamento 2.8.2 — sessioni di lettura

La 2.8.2 completa il conteggio del tempo delle lezioni senza cambiare il contratto del repository.

- `LearningService` distingue una sessione **attiva** da una **in pausa**. `pauseLessonSession()` chiude l’intervallo attivo e aggiorna `activeMs`; `resumeLessonSession()` riapre l’intervallo solo se la lezione non è completata.
- `startLesson()` è idempotente: una seconda chiamata sulla stessa lezione non azzera il timer né crea una nuova sessione. Una lezione `done` non viene riavviata automaticamente.
- `completeLesson()` salva il tempo una sola volta e chiude la sessione; una seconda chiamata non produce un evento duplicato.
- `lesson.js` ascolta `visibilitychange`, `pagehide` e `pageshow`. Quando la scheda è nascosta mette in pausa e salva la posizione; quando torna visibile riprende solo una lezione ancora attiva. `pagehide` mette in pausa senza chiudere, così il ripristino dalla back-forward cache può riprendere senza perdere il tempo già accumulato.
- Il cleanup della vista rimuove tutti i listener, salva la posizione e chiude la sessione. Il debounce dello scroll viene annullato quando la pagina diventa nascosta e non può estendere il conteggio.

Dettagli e matrice dei test in [`release-2.8.2-report.md`](release-2.8.2-report.md).
