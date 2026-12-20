# Changelog

## 2.8.2 — 21 dicembre 2026

Branch: `main`.

### Corretto

- **Tempo delle lezioni in background**: il conteggio viene messo in pausa quando `document.hidden` diventa vero e riprende solo al ritorno visibile. Il tempo trascorso con scheda, browser o app in background non viene attribuito alla lettura.
- **Lifecycle completo**: `lesson.js` gestisce `visibilitychange`, `pagehide` e `pageshow`; `pagehide` mette in pausa senza chiudere, così il ripristino dalla back-forward cache può riprendere la stessa sessione.
- **Idempotenza**: `startLesson()` non azzera una sessione già attiva, `pauseLessonSession()` e `resumeLessonSession()` ignorano eventi ripetuti, `completeLesson()` salva il tempo una sola volta e una lezione `done` non viene riaperta automaticamente.
- **Scroll nascosto**: il callback e il debounce dello scroll non eseguono conteggio mentre la pagina è nascosta.
- **Cleanup**: la vista rimuove `scroll`, `visibilitychange`, `pagehide` e `pageshow`, annulla i timer, salva la posizione e chiude la sessione.

### Documentazione

- Corretta la sezione 7 di `docs/architecture-2.8.0.md`: le domande non risposte sono `answerGiven: null`, `answerCorrect: null`, `responseMs: null`; la valutazione dell’esame continua a contarli come errori.
- Aggiunta la sezione 15 sull’evoluzione delle sessioni di lettura 2.8.2.
- Nuovo `docs/release-2.8.2-report.md`.

### Test

- **196 test unitari e statici** superati, 0 falliti.
- Nuovi test deterministici su pausa/ripresa, eventi lifecycle ripetuti, `pagehide` + cleanup, navigazione, completamento singolo, ritorno dopo completamento, scroll nascosto e back-forward cache simulata.
- E2E aggiornato con un controllo reale di `visibilitychange`, `pagehide`, `pageshow` e navigazione sulla lezione.

### Note

- Nessuna modifica alla banca ministeriale, alle domande o alle spiegazioni.
- Nessun backend, login, tenant, ruolo o servizio cloud.
- Gli eventi restano supplementari e non sono inclusi nel backup dei progressi.



## 2.8.1 — 21 dicembre 2026

Branch: `main`.

### Corretto

- **Domande non risposte negli esami**: `QuestionAttempt` usa `answerGiven: null` e `answerCorrect: null`, con `responseMs: null`. Non viene più inventata una risposta VERO/FALSO. La valutazione dell’esame continua a conteggiare le domande non risposte come errori.
- **Reset dei progressi**: `LocalRepository.reset()` svuota anche l’event store IndexedDB `gdl-events`. Restituisce `{ state, eventsCleared, eventBackend, eventError }`; l’interfaccia avvisa se la cancellazione degli eventi non riesce, senza perdere la conferma del reset degli aggregati.
- **Tempo effettivo delle lezioni**: `LessonProgressEvent.elapsedMs` non usa più la differenza tra `startedAt` e il completamento. Il tempo viene accumulato in `activeMs` per sessione di apertura; `endLessonSession()` chiude la sessione quando si lascia la lezione, quindi le pause tra aperture diverse non vengono conteggiate.
- **Compatibilità dati**: `activeMs` è normalizzato e preservato nei backup; i dati 2.8.0 e precedenti senza `activeMs` partono da zero. La chiave `gdl.state.v1` e il formato dei backup restano invariati.

### Test

- **186 test unitari e statici** superati, 0 falliti.
- Nuovi test su domanda non risposta, coerenza `answerGiven`/`answerCorrect`, reset con cancellazione eventi, errore di cancellazione, persistenza di `activeMs` e pausa tra due aperture della stessa lezione.
- E2E aggiornato: 29 domande non risposte su 30 hanno `answerGiven: null` e `answerCorrect: null`; il reset cancella gli eventi e conserva il profilo; tutte le verifiche precedenti restano verdi.

### Note

- Nessuna modifica alla banca ministeriale, alle domande o alle spiegazioni.
- Nessun backend, login, tenant, ruolo o servizio cloud.
- Gli eventi restano supplementari rispetto agli aggregati e non sono inclusi nel backup dei progressi.
- Documentazione in `docs/release-2.8.1-report.md`.



## 2.8.0 — 20 dicembre 2026

Branch: `main`.

### Architettura

- Nuovo `assets/js/core/learning-service.js`: orchestrazione delle azioni didattiche tramite un contratto di persistenza, senza accesso diretto a DOM, `localStorage` o IndexedDB.
- Nuovo `assets/js/storage/local-repository.js`: adapter locale che mantiene la chiave `gdl.state.v1` e il formato dei backup esistenti.
- Nuovo `assets/js/storage/repository-factory.js` e `assets/js/storage/identity.js`: predisposizione per l’identità individuale e per la futura identità autoscuola, senza login, tenant o ruoli visibili.
- Nuovo `assets/js/events/model.js`: `QuestionAttempt`, `LearningSession`, `ScenarioAttempt`, `LessonProgressEvent` e `ConfidenceRating`.
- Nuovo `assets/js/events/event-store.js`: event ledger in IndexedDB `gdl-events`, con fallback in memoria e scrittura non bloccante.
- Il reset dei progressi è circoscritto ai dati didattici: profilo, impostazioni e flag restano invariati.

### Compatibilità

- I progressi e i backup 2.7.1 restano compatibili.
- Le statistiche aggregate, l’SRS, il ripasso, i quiz, l’esame e gli scenari mantengono il comportamento precedente.
- Il service worker precacha i nuovi moduli `events/` e `storage/` e non precarica il file editoriale `explanations-verified-additions.json`.

### Test e documentazione

- **182 test unitari e statici** superati; E2E, accessibilità e PWA/offline verificati.
- Nuovi test per event model, event store, repository, compatibilità 2.7.1, reset circoscritto, quota e learning service.
- Documentazione in `docs/architecture-2.8.0.md` e `docs/release-2.8.0-report.md`.
- Versione applicativa **2.8.0**.

### Note

- Nessuna dipendenza da Supabase, autenticazione, database esterno o API a pagamento.
- Gli eventi sono supplementari: gli aggregati restano la fonte dell’interfaccia 2.8.0.
- La sincronizzazione cloud, la dashboard insegnante e il multi-tenant sono rinviati alla 2.9.0.



## 2.7.1 — 20 dicembre 2026

Branch: `main`.

### Migliorato

- **390 spiegazioni** che usavano la sintesi del modulo ricevono una regola specifica.
- **123 spiegazioni di segnaletica** con la formula generica «non ha il significato indicato» ricevono la descrizione del gruppo immagine.
- Nessuna spiegazione usa più le formule `Regola del modulo` o `non ha il significato indicato`.
- Restano **7.011 spiegazioni verificate**, **0 sintetiche** e **0 ripassi guidati**.

### Aggiunto

- `tools/fallback_rules.py`: regole e descrizioni per i casi residui.
- `tools/improve_fallbacks.py`: script riproducibile che applica le regole alle aggiunte 2.7.0.
- Documentazione 2.7.1 in `docs/audit-2.7.1.md`.

### Note

- Le spiegazioni restano editoriali, non ministeriali; la risposta VERO/FALSO ufficiale non cambia.
- Versione applicativa **2.7.1**; service worker `2.7.1-237702d154`.


## 2.7.0 — 19 dicembre 2026

Branch: `main`.

### Aggiunto

- **Tutti i 25 moduli** hanno spiegazioni verificate: **7.011 `verified`**, **0 `synthetic`**, **0 `module-link`**.
- **L01, L05, L12, L13, L15, L19, L21, L22, L23, L24, L25** convertiti integralmente: 2.805 domande normative.
- **L03, L07, L08, L10, L11, L16, L20** convertiti con descrizioni dei segnali e confronto con il quesito VERO più vicino: 1.492 domande.
- Nuovo generatore riproducibile `tools/add_rule_explanations.py` e base di regole `tools/verified_rules.py`.
- Test aggiornati a **7.011 verificate**.
- Documentazione 2.7.0 in `docs/audit-2.7.0.md`.

### Metodo

- 2.279 domande normative usano una regola didattica specifica del modulo.
- 136 domande FALSO usano il quesito VERO più simile dello stesso listato.
- 390 domande usano la sintesi del modulo come regola di contesto.
- Le 1.492 domande di segnaletica usano la descrizione del gruppo immagine e il quesito VERO più vicino.

### Note

- Nessuna spiegazione è ministeriale e nessuna modifica la risposta VERO/FALSO ufficiale.
- Le 390 spiegazioni basate sulla sintesi del modulo sono dichiarate nel report di audit: sono corrette come contesto, ma meno specifiche delle altre.
- Versione applicativa **2.7.0**; service worker `2.7.0-5ca51733ab`.

## 2.6.0 — 19 dicembre 2026

Branch: `main`.

### Aggiunto

- **L04 — Segnali di divieto** interamente verificato: 495 spiegazioni specifiche.
- **L06 — Segnali di obbligo** interamente verificato: 429 spiegazioni specifiche.
- La banca passa a **3.116 `verified`** e **3.895 `synthetic`**, con **zero `module-link`**.
- Sette moduli interamente verificati: L02, L04, L06, L09, L14, L17, L18.
- Test aggiornati a 3.116 verificate.
- Documentazione 2.6.0 in `docs/audit-2.6.0.md`.

### Note

- Nessuna spiegazione è ministeriale e nessuna modifica la risposta VERO/FALSO ufficiale.
- Le 3.895 sintetiche restano confronti automatici e sono etichettate **da verificare**.
- Versione applicativa **2.6.0**; service worker rigenerato.

## 2.5.0 — 19 dicembre 2026

Branch: `main`.

### Aggiunto

- **L02 — Segnali di pericolo** interamente verificato: 660 spiegazioni specifiche.
- **L09 — Segnali di indicazione** interamente verificato: 586 spiegazioni specifiche.
- La banca passa a **2.240 `verified`** e **4.771 `synthetic`**, con **zero `module-link`**.
- L02 e L09 non hanno più voci sintetiche.
- Test aggiornati a 2.240 verificate.
- Documentazione 2.5.0 in `docs/audit-2.5.0.md`.

### Note

- Nessuna spiegazione è ministeriale e nessuna modifica la risposta VERO/FALSO ufficiale.
- Le 4.771 sintetiche restano confronti automatici e sono etichettate **da verificare**.
- Versione applicativa **2.5.0**; service worker rigenerato.

## 2.4.0 — 19 dicembre 2026

Branch: `main`.

### Aggiunto

- **342 spiegazioni verificate per L18** su incroci e rotatorie: tutte le domande del modulo hanno ora una spiegazione specifica.
- La banca passa a **1.018 `verified`** e **5.993 `synthetic`**, con **zero `module-link`**.
- **Tutti i 25 moduli** hanno almeno una spiegazione verificata.
- Le 816 aggiunte editoriali complessive restano in `data/quizzes/explanations-verified-additions.json`.
- Test aggiornati a 1.018 verificate e controllo esplicito che tutti i 25 moduli siano coperti.
- Documentazione 2.4.0 in `docs/audit-2.4.0.md`.

### Note

- Nessuna spiegazione è ministeriale e nessuna modifica la risposta VERO/FALSO ufficiale.
- Le 5.993 sintetiche restano confronti automatici e sono etichettate **da verificare**.
- Versione applicativa **2.4.0**; service worker rigenerato.

## 2.3.0 — 19 dicembre 2026

Branch: `main`.

### Aggiunto

- **474 nuove spiegazioni verificate**: tutti i quesiti che nella 2.2.0 rimandavano al modulo hanno ora una spiegazione specifica.
- La banca passa a **676 `verified`** (202 storiche L14/L17 + 474 nuove) e **6.335 `synthetic`** con confronto nel listato.
- **Zero `module-link` residui**: il ripasso guidato resta solo come fallback tecnico nell’interfaccia.
- Nuovo file sorgente `data/quizzes/explanations-verified-additions.json`, applicato in modo riproducibile da `tools/generate_explanations.py`.
- Copertura verificata per L01–L13, L15–L16 e L19–L25; L14/L17 restano le 202 voci storiche. L18 resta interamente `retrieval`.
- Test aggiornati a 676 verificate, con controllo esplicito di `moduleLink: 0`.
- E2E aggiornato: una voce sintetica e una voce verificata di L06.
- Documentazione 2.3.0 in `docs/audit-2.3.0.md`.

### Note

- Nessuna spiegazione è ministeriale e nessuna modifica la risposta VERO/FALSO ufficiale.
- Le 6.335 sintetiche restano confronti automatici e sono etichettate **da verificare**.
- Versione applicativa **2.3.0**; service worker rigenerato.

## 2.2.0 — 19 dicembre 2026

Branch: `main`.

### Aggiunto

- **Copertura editoriale completa** delle 7.011 domande ufficiali: 202 spiegazioni `verified` per L14 e L17, 6.335 spiegazioni `synthetic` con confronto nel listato e 474 `module-link` con ripasso guidato.
- Generatore `tools/generate_explanations.py`: preserva le voci verificate, seleziona affermazioni corrette simili per le sintetiche e produce un fallback trasparente quando non esiste una corrispondenza sufficiente.
- Controllo `tools/check_explanations.py` e script `npm run check:explanations`: rileva domande scoperte, spiegazioni orfane, conteggi e distribuzione per modulo.
- Interfaccia a tre livelli: **Spiegazione didattica** (verificata), **Spiegazione sintetica · da verificare**, **Ripasso guidato**. Il badge **non ministeriale** resta sempre visibile.
- Sezione **Impostazioni → Banca dati** con copertura, conteggi per livello e metodi.
- Test su copertura completa, orfani, schema, metadati, integrità delle risposte e rendering UI dei tre livelli.
- Controllo E2E su una spiegazione sintetica e un ripasso guidato.

### Note

- Nessuna spiegazione è ministeriale e nessuna modifica la risposta VERO/FALSO ufficiale.
- Le 202 voci verificate della 2.1.0 restano invariate.
- Le sintetiche sono confronti automatici con affermazioni corrette del listato e richiedono una verifica umana prima di un uso estensivo; i ripassi guidati rimandano al modulo.
- Versione applicativa **2.2.0**; service worker rigenerato.

## 2.1.0 — 18 dicembre 2026

Branch: `feature/editorial-explanations`.

### Aggiunto

- Banca separata `data/quizzes/explanations.json` con **202 spiegazioni didattiche editoriali** per le domande ufficiali dei moduli **L14 — Distanza di sicurezza** (133) e **L17 — Norme sulla precedenza** (69).
- Ogni spiegazione contiene testo specifico, riferimenti al Codice della Strada, stato `verified`, fonte `editorial` e data di revisione.
- Caricamento opzionale in `assets/js/data.js`: le spiegazioni vengono unite alle domande ufficiali per ID, senza modificare `answer`, `question` o gli altri campi del listato.
- Interfaccia: badge **non ministeriale**, riferimenti normativi e nota che la risposta VERO/FALSO resta quella ufficiale. Il pulsante **Ripassa il modulo** e il collegamento `lessonId` restano invariati.
- Sezione **Impostazioni → Banca dati** aggiornata con il conteggio delle spiegazioni e i moduli coperti.

### Test

- `tests/explanations.test.js`: copertura esatta delle 202 domande L14/L17, schema, riferimenti, stato, assenza di segnaposto e integrità della risposta ufficiale.
- `tests/ui.test.js`: rendering della spiegazione editoriale con badge e riferimenti.
- `tools/e2e.mjs`: quiz di ripasso con una domanda L14 e una L17, verifica del badge, dei riferimenti e del pulsante del modulo.

### Rilascio

- Versione applicativa **2.1.0**, service worker `2.1.0-ac795d832b` (rigenerato dopo le ultime modifiche a CSS, JavaScript e dati).
- Nessuna modifica a risposte ufficiali, banca originale, scenari, statistiche, storage, SRS o timer d’esame.

## 2.0.5 — 18 dicembre 2026

Branch: `hotfix/lesson-sign-thumbnails`.

### Corretto

- Miniature della “Segnaletica del modulo”: le immagini più alte che larghe non escono più dal riquadro e non coprono più il nome del segnale.
- Causa: la riga implicita della griglia `.sign-ref__art` cresceva sull’altezza intrinseca dell’immagine; `height:100%` si risolveva sulla riga, non sul riquadro.
- Correzione: riga e colonna della griglia a `100%`, `overflow:hidden` e media a `100%` con `object-fit:contain`.
- Interessati e verificati: L03, L04, L07, L08, L09, L10, L11 e L18, oltre a tutti gli altri moduli.

### Test

- Nuovo controllo E2E su tutti i 25 moduli a 390×844: nessuna immagine o SVG oltre il riquadro.
- Audit desktop e mobile completato con 0 overflow.

### Rilascio

- Versione applicativa **2.0.5**, service worker `2.0.5-c29f31f09d`.
- Nessuna modifica a contenuti didattici, banca quiz, scenari, statistiche, storage o logica applicativa.

## 2.0.4 — 10 dicembre 2026

Branch: `hotfix/s33-normative-correction`.

- S33: distinta la condotta prudenziale di indossare il giubbotto prima di scendere dall’obbligo giuridico dell’art. 162, comma 4-ter, che richiama i casi del comma 1 ed è esteso alle corsie di emergenza e alle piazzole.
- Aggiunta alla situazione la visibilità buona di giorno; la spiegazione chiarisce che il giubbotto può non essere obbligatorio per legge in quella scena, ma resta la scelta sicura.
- Confermato il triangolo secondo l’art. 176, comma 8: non richiesto in corsia di emergenza di giorno con luci di posizione funzionanti; a 100 m negli altri casi previsti.
- Aggiornato il test di regressione S33; nessuna modifica a versione, service worker, altri scenari, banca quiz, statistiche, storage o PWA.
- Verifica normativa su Normattiva il 10 dicembre 2026. Versione applicativa 2.0.4 e service worker rigenerato.

## 2.0.3 — 10 dicembre 2026

Branch: `feature/2.0.3-quality-improvements`.

### Verificato e corretto

- Banca ufficiale A/B: separati data della pagina (30/10/2026), data del PDF corrente (29/10/2026), data del PDF storico `210926` (17/09/2026) e data della verifica (10/12/2026).
- Aggiunti a `official.json`: `sourcePageUpdatedAt`, `sourceDocument`, `sourceDocumentDate`, `sourceDocumentUrl`, `sourceDocumentSha256`, `sourceDocumentPages`, `sourceDocumentQuestions`, `verifiedAt` e blocco `verification`.
- Confronto reale con `tools/verify_official_pdf.py` su entrambi i PDF: 7.011 domande, 0 testi diversi, 0 risposte diverse, 0 mancanti.
- S31: esplicitata la categoria M1 nella situazione e nella spiegazione, con test dedicato.

### Pipeline

- GitHub Actions esegue `npm ci`, `npm test`, installazione Chromium, `npm run test:e2e` e `npm run build` prima del deploy.
- Il deploy è condizionato a `main`; un `workflow_dispatch` su un branch esegue i test senza pubblicare.
- Aggiunto `tools/build_site.mjs` e lo script `npm run build`.

### Documentazione

- Aggiornata la checklist PWA iOS con verifiche automatiche, manuali e ancora da eseguire.
- Aggiunto `docs/audit-2.0.3.md` con analisi di statistiche, grafico, copertura scenari e ripasso.

### Statistiche e grafico

- C1: “Precisione sulle domande” distinta dalle metriche degli scenari; nuova `scenarioSummary` con risposte, accuratezza, scenari completati e rimanenti.
- Card Scenari in Dashboard e card dedicata in Progressi; `readiness()` invariata e nessuna migrazione dei dati.
- D1: un solo grafico cronologico con punti colorati per Quiz, Esame ministeriale, Esame personalizzato e Scenari, legenda, tooltip e descrizione accessibile.

### Scenari

- E1: aggiunti S32 (nebbia in autostrada), S33 (avaria in corsia di emergenza) e S34 (primo soccorso a un motociclista).
- 34 scenari totali; risposte corrette distribuite 11 A / 11 B / 12 C.
- S34 evita la rimozione indiscriminata del casco e lo spostamento non necessario dell’infortunato.
- F0: nessun SRS o modifica alla pianificazione del ripasso degli scenari.

### Qualità

- 154 test unitari e statici superati; E2E completo con nuova verifica di Progressi, legenda e accessibilità.
- Build statica in `dist/`; deploy GitHub Pages solo dopo unit test, E2E e build.
- Verifica manuale iOS ancora da eseguire su dispositivo fisico.

## 2.0.2 — 9 dicembre 2026

- 31 scenari, risposte corrette distribuite 10 A / 10 B / 11 C, alternative mescolate senza mutare la banca.
- Correzioni normative a S05 (art. 148, comma 9-bis), S06 (art. 149, comma 2) e S31 (art. 117, comma 2-bis).
- Soglia proporzionale per l’esame personalizzato: 1 errore su 10 domande, 2 su 20, 3 su 30.
- 145 test unitari e suite E2E completata.

## 2.0.1 — 9 dicembre 2026

- Ottimizzazione della Dashboard e della spaziatura mobile.
- Barra superiore senza titoli tagliati.

## 2.0.0 — 8 dicembre 2026

- Scenari di guida, esame personalizzato ed errori ricorrenti.
- Nuove sessioni separate da quiz ed esami ministeriali.
