# Release 2.8.0 — report di implementazione

Data: **20 dicembre 2026**.
Repository: `ecopraf/Gilda-Driver-License`.
Branch: `main`.
Versione: **2.8.0**.

## 1. Commit

- Commit iniziale della release: `751782c` — “Add Gilda Autoscuole architecture audit report”.
- Commit finale dell’implementazione: `ddf2327` — “Release 2.8.0: repository adapter and event ledger”.
- Il presente report è aggiunto in un commit successivo a `ddf2327`.

## 2. File creati, modificati e rimossi

### Creati

- `assets/js/core/app-meta.js`
- `assets/js/core/learning-service.js`
- `assets/js/events/model.js`
- `assets/js/events/event-store.js`
- `assets/js/storage/identity.js`
- `assets/js/storage/local-repository.js`
- `assets/js/storage/repository-factory.js`
- `tests/events.test.js`
- `tests/learning-service.test.js`
- `tests/repository.test.js`
- `docs/architecture-2.8.0.md`
- `docs/release-2.8.0-report.md`

### Modificati

- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `assets/js/core/storage.js`
- `assets/js/main.js`
- `assets/js/store.js`
- `assets/js/views/exam-runner.js`
- `assets/js/views/lesson.js`
- `assets/js/views/quiz.js`
- `assets/js/views/scenarios.js`
- `assets/js/views/settings-backup.js`
- `data/config/app.json`
- `docs/GILDA_AUTOSCUOLE_ARCHITECTURE_AUDIT.md`
- `docs/pwa-ios-verification.md`
- `docs/quality-report.md`
- `package.json`
- `package-lock.json`
- `service-worker.js`
- `tools/build_sw.py`
- `tools/e2e.mjs`

### Rimossi

Nessun file applicativo rimosso.

## 3. Architettura prima e dopo

### Prima della 2.8.0

`store.js` conteneva sia l’orchestrazione didattica sia la scrittura dello stato; le viste chiamavano direttamente le funzioni dello store. Non esisteva un event ledger né un contratto di persistenza sostituibile. Gli aggregati (`questionStats`, `topicStats`, `scenarioStats`, `sessions`) erano l’unica rappresentazione dei tentativi.

### Dopo la 2.8.0

```text
views
  → store.js (composition root)
      → learning-service.js
          → repository (contratto)
              → local-repository.js
                  → core/storage.js
                  → events/event-store.js
```

- Il motore puro resta in `assets/js/core/` e non usa DOM o storage diretto.
- `LearningService` orchestra quiz, esame, scenari e lezioni usando solo il contratto del repository.
- `LocalRepository` mantiene la chiave `gdl.state.v1`, il formato dei backup e gli aggregati esistenti.
- `EventStore` aggiunge un ledger in IndexedDB `gdl-events`, con fallback in memoria.
- `identity.js` distingue l’identità individuale dalla futura identità scuola; in 2.8.0 è attiva solo quella individuale.

## 4. Adapter implementato

`LocalRepository` implementa:

- `load`, `state`, `update`, `replace`, `subscribe`;
- `saveAttempt`, `saveSession`, `saveScenarioAttempt`, `saveLessonProgress`, `saveConfidence`;
- `listEvents`, `countEvents`;
- `exportData`, `exportText`, `importData`;
- `reset`.

Il reset dell’interfaccia è circoscritto ai dati didattici: profilo, impostazioni e flag restano invariati. `store.reset()` resta disponibile come reset completo tecnico per i test.

La factory `createLearningRepository()` supporta l’identità `individual` e rifiuta esplicitamente `school` in 2.8.0. Non esiste ancora un `SupabaseRepository`.

## 5. Event model implementato

In `assets/js/events/model.js`:

- `QuestionAttempt`: domanda, argomento, sessione, modalità, risposta data, correttezza, tempo, timestamp, sicurezza, versione app e contenuti.
- `LearningSession`: tipo, modalità, inizio, fine, durata, totali, corrette, errate, non risposte, esito, argomenti, versioni.
- `ScenarioAttempt`: scenario, argomento, sessione, scelta, correttezza, tempo, timestamp.
- `LessonProgressEvent`: lezione, sessione, tipo evento, timestamp, tempo trascorso.
- `ConfidenceRating`: valutazione di sicurezza collegata alla domanda.

Gli ID usano `crypto.randomUUID()` quando disponibile, con fallback. Gli eventi non contengono il testo integrale delle domande.

## 6. Strategia di compatibilità

- La chiave `gdl.state.v1` non cambia.
- `normalizeState()` accetta i dati 2.7.1 e precedenti.
- I backup 2.7.1 restano importabili; il test `repository.test.js` lo verifica.
- Gli aggregati esistenti restano la fonte dell’interfaccia.
- L’SRS, il ripasso, i quiz, l’esame, gli scenari e le statistiche mantengono il comportamento precedente.
- `startedAt` è un campo opzionale aggiunto ai nuovi avvii delle lezioni; i dati vecchi restano validi.
- Il service worker precacha i nuovi moduli `events/` e `storage/`.

## 7. Test eseguiti e risultati

### Test unitari e statici

```text
npm test
tests 182
pass 182
fail 0
```

I nuovi test coprono:

- ID, timestamp, campi e validazione del modello eventi;
- append, filtri, conteggi, export e clear dell’event store in memoria;
- load, save, export/import, backup 2.7.1, reset circoscritto, errore di quota e factory del repository;
- quiz, sicurezza, sessioni, scenari e lezioni nel learning service;
- compatibilità del service worker e precache dei nuovi moduli.

### E2E, accessibilità e PWA

```text
npm run test:e2e
✓ route, responsive mobile e accessibilità chiaro/scuro
✓ miniature dei segnali contenute nei moduli
✓ spiegazioni editoriali, badge non ministeriale e link ai moduli
✓ copertura verificata L01 e L06
✓ layout desktop
✓ quiz completo, feedback, spiegazioni, salvataggio e accessibilità
✓ esame 30 domande, timer persistente, consegna, esito e salvataggio
✓ scenari: risposta corretta/errata, ripasso errori e salvataggio
✓ esame personalizzato: argomenti, 10 domande, timer, esito e salvataggio
✓ progressi: metriche scenari separate, grafico a quattro tipologie e legenda accessibile
✓ PWA offline con 1165 risorse in cache
✓ performance: 146 ms DCL, 88 richieste, 6117 KB
```

L’E2E verifica anche che `QuestionAttempt`, `LearningSession` e `ScenarioAttempt` siano presenti in IndexedDB e che i tentativi siano collegati alla sessione corretta. Non sono stati rilevati errori JavaScript.

## 8. Verifica build

```text
npm run build
Build statica: 1200 file, 25 MB in dist/
```

La build include i nuovi moduli, i test non vengono copiati in `dist/` e l’artefatto è pronto per GitHub Pages.

## 9. Verifica PWA e offline

- `service-worker.js` è stato rigenerato con versione `2.8.0-699d58733d`.
- Il precache contiene **1.165 risorse**.
- `data/quizzes/explanations-verified-additions.json` è escluso dal precache perché non è usato a runtime.
- La verifica offline in Chromium è passata.
- I nuovi moduli `events/` e `storage/` sono disponibili offline.
- Il test manuale su iPhone/iPad fisico resta da eseguire; non è sostituibile dalla CI.

## 10. Problemi residui

- Gli eventi sono supplementari: gli aggregati restano la fonte dell’interfaccia.
- Non esiste ancora una sincronizzazione cloud, un’outbox o una strategia di risoluzione dei conflitti.
- Gli eventi non sono inclusi nel backup dei progressi.
- Il fallback in memoria dell’event store non sopravvive alla chiusura della scheda.
- La verifica manuale su Safari iOS non è stata eseguita in questa sessione.
- Il service worker mantiene il meccanismo di aggiornamento esistente; non è stata introdotta una nuova strategia di versionamento oltre alla cache versionata.

## 11. Funzionalità non implementate

- Supabase o qualunque backend.
- Autenticazione, ruoli, tenant, RLS.
- Dashboard insegnante.
- Sincronizzazione multi-dispositivo e outbox.
- Shell `schools/`, branding runtime e manifest per tenant.
- Importazione degli eventi nel backup.

## 12. Conferma su Supabase e autenticazione

**Supabase, autenticazione, login, tenant, ruoli e database esterni non sono stati introdotti.** La release 2.8.0 usa solo `localStorage` per gli aggregati e IndexedDB per gli eventi, come previsto.

## 13. Prontezza per la 2.9.0

La 2.8.0 è pronta per iniziare la 2.9.0, non per considerarla completata. La base consente di aggiungere un `SupabaseRepository` senza modificare il motore didattico, ma la 2.9.0 dovrà ancora definire:

- schema multi-tenant e RLS;
- autenticazione e ruoli;
- outbox, idempotenza e sincronizzazione offline;
- test di sicurezza cross-tenant;
- dashboard insegnante;
- strategia di migrazione degli eventi e dei dati locali.

## 14. Deploy e verifica produzione

- Commit di implementazione: `ddf2327`.
- Push iniziale su `main`: `f9dde42`; workflow **Deploy GitHub Pages** `50557499437`: **success**.
- Correzione finale (await del reset e service worker rigenerato): commit `b323a29`; workflow **Deploy GitHub Pages** `50558314827`: **success**.
- Produzione: <https://ecopraf.github.io/Gilda-Driver-License/>.
- Verifica HTTP: **200**.
- `data/config/app.json` in produzione: versione **2.8.0**, `contentUpdated` **2026-12-20**.
- `service-worker.js` in produzione: versione **2.8.0-699d58733d**.
- Il workflow ha eseguito test unitari/statici, E2E, accessibilità e PWA/offline prima del deploy.

Il report è stato aggiornato dopo la verifica di produzione con un commit documentale; il codice applicativo verificato è quello di `b323a29`.
