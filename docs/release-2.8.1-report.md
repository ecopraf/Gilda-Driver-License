# Release 2.8.1 — consolidamento event ledger, reset e tempi

Data: 21 dicembre 2026  
Branch: `main`  
Versione di partenza: `2.8.0`  
Versione obiettivo: `2.8.1`

## 1. Baseline verificata

- HEAD di partenza: `8ab4bdd` (`Finalize 2.8.0 production report`).
- Versione effettiva: `2.8.0` in `package.json`, `package-lock.json`, `data/config/app.json` e `assets/js/core/app-meta.js`.
- Suite iniziale: **182 test superati, 0 falliti**.
- Architettura 2.8.0 confermata: `LearningService` → contratto `LearningRepository` → `LocalRepository` → store locale + event store IndexedDB.

## 2. Difetti confermati con evidenza

### 2.1 Domande non risposte

In `assets/js/views/exam-runner.js` il ciclo di consegna chiamava `answerQuestion` per tutte le 30 domande, anche quando `answers[id]` era `undefined`. Il servizio derivava comunque una risposta:

- domanda con risposta corretta `FALSO` e nessuna risposta data → `answerGiven: true`;
- `answerCorrect` veniva forzato a `false` dal modello;
- `responseMs: null` diventava `0` perché `Number(null) === 0`.

Riproduzione prima della correzione:

```text
unanswered attempt: { answerGiven: true, answerCorrect: false }
```

### 2.2 Reset e archivio eventi

`LocalRepository.reset()` chiamava solo `store.resetLearningData()`. L’event store disponeva già di `clear()`, ma non veniva richiamato.

Riproduzione prima della correzione:

```text
events after reset: 1
```

### 2.3 Tempo delle lezioni

`completeLesson()` calcolava `elapsedMs` come `now - startedAt`, dove `startedAt` è la prima apertura della lezione. Dopo due giorni di pausa il tempo registrato era l’intero intervallo.

Riproduzione prima della correzione:

```text
lesson elapsed after 2 days: 172800000
```

## 3. Correzioni implementate

### A. Semantica delle domande non risposte

- `createQuestionAttempt` distingue in modo rigoroso:
  - risposta data: `answerGiven` boolean, `answerCorrect` boolean;
  - domanda non risposta: `answerGiven: null`, `answerCorrect: null`.
- La coerenza è imposta nel modello: se `answerGiven` è `null`, anche `answerCorrect` è `null`.
- `responseMs` resta `null` quando non c’è risposta; `nonNegative()` non converte più `null` in `0`.
- `LearningService.answerQuestion()` accetta `answerGiven` e `answerCorrect` espliciti e mantiene la derivazione precedente per i chiamanti che non li passano.
- `exam-runner.js` passa i valori espliciti per tutte le domande.
- La valutazione dell’esame non cambia: `evaluateExam()` continua a conteggiare le domande non risposte come errori e la soglia resta 3 errori massimi.

### B. Reset che cancella gli eventi

- `EventStore.clear()` restituisce `{ ok, backend, error? }`.
- `LocalRepository.reset()` esegue:
  1. `eventStore.clear()`;
  2. `store.resetLearningData()`;
  3. restituisce `{ state, eventsCleared, eventBackend, eventError }`.
- Se la cancellazione IndexedDB fallisce, gli aggregati vengono comunque azzerati e l’interfaccia mostra un avviso esplicito; il profilo resta invariato.
- `settings-backup.js` attende il risultato e distingue successo da errore parziale.

### C. Tempo effettivo delle lezioni

- `state.lessons[id].activeMs` accumula il tempo delle sessioni di apertura.
- `LearningService` mantiene una sessione in memoria per ogni lezione aperta.
- `saveLessonScroll()` accumula il tempo trascorso e riparte, così il tempo viene persistito durante la lettura.
- `endLessonSession()` chiude la sessione quando la vista viene smontata; la pausa successiva non viene conteggiata.
- `completeLesson()` registra in `LessonProgressEvent.elapsedMs` il totale `activeMs`, non la differenza da `startedAt`.
- `sanitizeLesson()` normalizza e preserva `activeMs`; i dati 2.8.0 e precedenti senza il campo partono da zero.

## 4. Compatibilità

- Chiave `gdl.state.v1` invariata.
- Formato dei backup invariato; `activeMs` è un campo opzionale e viene preservato.
- Aggregati, SRS, quiz, esami, scenari, statistiche e ripasso restano invariati.
- Gli eventi restano supplementari e non sono inclusi nel backup dei progressi.
- Nessuna modifica alla banca ministeriale, alle domande o alle spiegazioni.
- Nessun backend, login, tenant, ruolo o servizio cloud.

## 5. File modificati

Codice:

- `assets/js/events/model.js`
- `assets/js/events/event-store.js`
- `assets/js/core/learning-service.js`
- `assets/js/core/storage.js`
- `assets/js/storage/local-repository.js`
- `assets/js/store.js`
- `assets/js/views/exam-runner.js`
- `assets/js/views/lesson.js`
- `assets/js/views/settings-backup.js`
- `assets/js/core/app-meta.js`
- `package.json`, `package-lock.json`, `data/config/app.json`

Test e strumenti:

- `tests/events.test.js`
- `tests/repository.test.js`
- `tests/learning-service.test.js`
- `tests/storage.test.js`
- `tools/e2e.mjs`

Documentazione:

- `CHANGELOG.md`
- `README.md`
- `AGENTS.md`
- `docs/release-2.8.1-report.md`

## 6. Verifiche

| Verifica | Risultato |
|---|---|
| Test unitari e statici | **186/186 superati** |
| Domanda non risposta | `answerGiven: null`, `answerCorrect: null`, `responseMs: null` |
| Risposta data | `answerGiven` e `answerCorrect` boolean |
| Reset | eventi cancellati, profilo e impostazioni preservati |
| Errore cancellazione eventi | `eventsCleared: false` e avviso UI |
| Lezione con pausa di 2 giorni | tempo effettivo 8 minuti, non 2 giorni |
| E2E | tutte le verifiche superate, inclusi reset e semantica esame |
| PWA/offline | verificata dalla suite E2E |

## 7. Limiti residui

- Gli eventi non sono esportati nel backup JSON dei progressi; la scelta è invariata rispetto alla 2.8.0.
- Il tempo di lettura viene accumulato mentre la vista è aperta. Se il browser viene terminato senza eseguire il cleanup, l’ultimo intervallo non viene salvato; non viene comunque conteggiata la pausa successiva.
- Non esiste ancora una sincronizzazione cloud o un’outbox per gli eventi.
- La verifica manuale su iPhone/iPad fisico resta un controllo separato.

## 8. Build e deploy

- Build statica: **1.202 file, 25 MB** in `dist/`.
- Service worker generato: **`2.8.1-f9177ecfa0`**, **1.165 risorse** in precache.
- E2E: route, accessibilità, quiz, reset, esame, scenari, esame personalizzato, progressi, PWA offline e performance tutti superati.
- Deploy: esclusivamente tramite il workflow GitHub Pages già presente, dopo il push su `main`.

La verifica di produzione viene aggiunta in fondo a questo report dopo il push.

## 9. Verifica di produzione

- Commit applicativo: `75a8e4b` (`Release 2.8.1: consolidate event semantics, reset and lesson time`).
- Workflow **Deploy GitHub Pages** `50612727619`: **success** (job `test` 2m37s, job `deploy` 16s).
- Produzione: <https://ecopraf.github.io/Gilda-Driver-License/>.
- Verifica HTTP: **200**.
- `data/config/app.json` in produzione: versione **2.8.1**, `contentUpdated` **2026-12-20**.
- `service-worker.js` in produzione: versione **2.8.1-f9177ecfa0**, **1.165 risorse** in precache.
- Il workflow ha eseguito test unitari/statici, E2E, accessibilità e PWA/offline prima del deploy.

Il report è stato aggiornato dopo la verifica di produzione con un commit documentale; il codice applicativo verificato è quello di `75a8e4b`.
