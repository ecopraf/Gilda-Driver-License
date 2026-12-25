# Gilda Drive License

Webapp statica per prepararsi all’esame di teoria della patente B italiana. Include un manuale completo, l’enciclopedia dei segnali con immagini reali, quiz con spiegazioni, un simulatore d’esame con formato e soglia della prova ministeriale e statistiche di apprendimento. Funziona senza backend, senza account e, dopo il primo caricamento, anche offline.

## Provenienza dei contenuti

La banca dati unisce due fonti, sempre indicate nell’interfaccia:

| Fonte | Domande | Etichetta | Spiegazioni |
|---|---:|---|---|
| Listato ufficiale A/B, aggiornato al 30/10/2026 | 7.011 domande uniche | **Ministeriale** | Nessuna spiegazione ministeriale. Tutte le 7.011 domande hanno uno strato editoriale non ministeriale: 7.011 spiegazioni verificate, 0 sintetiche e 0 ripassi guidati |
| Domande didattiche originali | 305 (12-13 per argomento) | **Didattica originale** | Spiegazione completa e motivo per cui l’alternativa è errata |
| Eventuale listato importato dall’utente | variabile | **Ministeriale** o **Importata** | In base ai campi del file |

Le spiegazioni editoriali sono raccolte in `data/quizzes/explanations.json`, sono collegate alle domande per ID e non modificano mai la risposta VERO/FALSO ufficiale. Nell’interfaccia sono sempre etichettate **non ministeriali**; il pulsante **Ripassa il modulo** resta visibile come prima. La copertura è ora **integrale**: tutte le **7.011** domande hanno una spiegazione **verificata**. Le spiegazioni sono costruite con regole didattiche per modulo, confronto con il quesito VERO più vicino dello stesso listato e, per i casi residui, con la sintesi del modulo. Non restano spiegazioni sintetiche né ripassi guidati. Il livello è sempre visibile nell’interfaccia e nella sezione **Impostazioni → Banca dati**.

Le domande ufficiali sono estratte dal PDF del listato A/B pubblicato dal Ministero delle Infrastrutture e dei Trasporti sul Portale dell’Automobilista. La pagina dei listati è aggiornata al **30/10/2026**; il PDF italiano attualmente collegato ha metadati del **29/10/2026**. Il testo normalizzato è identico a quello del PDF `210926` (metadati 17/09/2026): l’aggiornamento riguarda la data, non il contenuto. L’audit del manuale esterno dell’Autoscuola Tesan è in [`docs/audit-manuale-tesan.md`](docs/audit-manuale-tesan.md).

### Diritti delle figure dei quesiti

Il committente ha dichiarato che le figure del listato sono **di pubblico dominio** (dichiarazione dell’8 dicembre 2026). Le **744 immagini uniche** (3.959 associazioni) sono quindi incluse in `assets/images/official/` e nella banca dati pubblica; `questionImagesEnabled` è `true`.

La dichiarazione è documentata in `THIRD_PARTY_NOTICES.md`, in `data/assets/credits.json` (`sourceVersions.publicDomainDeclaration`) e nella pagina **Crediti immagini**. Se la dichiarazione dovesse cambiare, le domande con figura possono essere escluse impostando `questionImagesEnabled` a `false` e rigenerando il service worker.

Le immagini dei segnali dell’enciclopedia provengono dal listato e dalla raccolta [Ed0ardo/QuizPatenteB](https://github.com/Ed0ardo/QuizPatenteB) (licenza MIT). I tre limiti di velocità 30, 50 e 90 km/h e le 28 spie del cruscotto usano SVG vettoriali di Wikimedia Commons, con licenze e attribuzioni tracciate nel catalogo. Il catalogo completo, con fonte, autore e licenza, è in `data/assets/credits.json` ed è consultabile in **Impostazioni → Crediti immagini e licenze**. I dettagli sono in `THIRD_PARTY_NOTICES.md`.

> Questa app è uno strumento di studio indipendente, non un prodotto ufficiale. Non sostituisce il manuale di scuola guida. In caso di dubbi normativi prevale la fonte ufficiale.

## Funzionalità

- **Dashboard**: saluto, preparazione complessiva, lezioni completate, quiz svolti, precisione, ultimo esame, argomenti deboli, **errori ricorrenti**, **ripasso programmato**, piano di studio giornaliero e accesso rapido.
- **Impara**: 25 moduli con introduzione, regole spiegate, concetti chiave, esempi, schemi, errori tipici, trucchi, riepilogo e mini quiz. Ogni modulo di segnaletica mostra una sezione **“Riconosci i segnali sulla strada”** con immagini reali e schede apribili. Ogni modulo dichiara **fonti e data di verifica**, con stato “Verificato” o “Fonti mappate · verifica in corso”. Ripresa dal punto interrotto, preferiti, ricerca e avanzamento.
- **Scenari**: 34 situazioni reali in 25 argomenti. Ogni scenario propone una scena, tre scelte e una spiegazione immediata del perché la risposta corretta è sicura; il modulo collegato permette di ripassare la regola. Le alternative vengono mescolate a ogni sessione, mantenendo invariata la risposta corretta. Le sessioni da cinque scenari alimentano le metriche degli scenari e gli argomenti; la precisione sulle domande resta separata.
- **Ripassa**: 271 segnali e spie in 12 categorie, con immagine ufficiale o scaricata da Wikimedia Commons dove disponibile (266 voci illustrate: 249 SVG scaricati e 17 figure del listato), significato, comportamento richiesto, limiti, esempio pratico, errori tipici e ricerca. Include la raccolta **Spie e simboli del cruscotto** e la categoria **Incroci e precedenze**. Le schede sono più grandi e leggibili; ogni segnale mostra i **segnali simili**, permette il **confronto visivo fino a tre segnali** e il collegamento diretto a lezione e quiz sull’argomento.
- **Allenati**: quiz da 5, 10, 20 domande, per argomento, misti, sugli errori, sulle domande mai viste, adattivi e **ripasso programmato**. Nessuna ripetizione nella stessa sessione quando le domande bastano. Feedback immediato con spiegazione completa per le domande originali e uno strato editoriale non ministeriale per tutte le domande ufficiali: **Spiegazione didattica** per tutte le 7.011 domande. Il collegamento al modulo da ripassare resta sempre presente. Dopo una risposta corretta puoi indicare **quanto ti sentivi sicura**: il ripasso si accorcia o si allontana di conseguenza. Sono incluse anche le domande con figura.
- **Quiz visivo**: dentro **Ripassa**, dieci segnali da riconoscere con quattro opzioni, feedback immediato, significato e comportamento. Il risultato viene registrato tra i quiz completati.
- **Esame**: 30 domande, 20 minuti, massimo 3 errori. La simulazione usa **solo domande ufficiali**. Navigazione libera, modifica delle risposte, consegna anticipata, consegna automatica allo scadere, nessun feedback durante la prova. Esito con errori, risposte corrette e spiegazione editoriale non ministeriale quando disponibile (**verificata**, **sintetica** o **ripasso guidato**); il modulo da ripassare resta sempre collegato. Ripasso mirato delle domande sbagliate.
- **Esame personalizzato**: scegli argomento, numero di domande (10, 20 o 30), durata (10, 15, 20 o 30 minuti) ed eventualmente le domande didattiche. La soglia è proporzionale: 1 errore su 10 domande, 2 su 20, 3 su 30. Il timer e il riepilogo sono gli stessi, ma la prova non sostituisce la simulazione ministeriale.
- **Progressi**: completamento del corso, precisione sulle domande, metriche separate degli scenari, errori, andamento delle sessioni, miglior esito storico, media ponderata delle simulazioni recenti, argomenti forti e deboli, livello di preparazione, **affidabilità della stima**, **errori ricorrenti**, **piano di ripasso programmato**, lezioni consigliate, storico esami e classificazione per argomento.
- **Impostazioni**: nome, obiettivo giornaliero, tema chiaro/scuro/automatico, backup JSON, importazione/esportazione progressi, reset con conferma, gestione della banca dati, stato PWA, versione in esecuzione e fonti.
- **Crediti immagini**: pagina `#/crediti` con riepilogo per licenza, tabella dei 271 segnali e spie e link a `credits.json`; 9 schemi didattici originali esportati in SVG.
- **PWA**: manifest, service worker, icone, cache delle risorse, delle lezioni, dei segnali, delle spie, degli schemi, degli scenari e della banca dati. Installabile su iPhone/iPad tramite Safari e su desktop. Gli aggiornamenti del service worker vengono applicati con un ricaricamento automatico, tranne durante quiz, esame o scenari in corso.

## Contenuti

### Aggiornamenti dalla 1.6 alla 2.0.3

La 1.6 ha aggiunto 11 sezioni di approfondimento nei moduli esistenti: corsie di accelerazione e decelerazione, sorpasso di utenti a due ruote e tram, incroci a raso e a livelli, carico sul tetto e massa massima, ABS/ESP e pneumatici invernali, gruppi dei seggiolini, rimorchio e patente B96/BE, distrazione e omissione di soccorso, movieri e pannelli integrativi con freccia o sagoma. La banca didattica è passata da 250 a 275 domande originali.

La 1.6.1 corregge tre punti normativi: il limite neopatentati di 105 kW per le M1 (tre anni, patenti dal 14/12/2024), la perdita totale dei punti (revisione della patente, non revoca automatica) e i divieti di fermata e sosta dell’art. 158 (5 metri solo per le intersezioni urbane; nessuna distanza generale di 5 metri dalle strisce; 15 metri per la sosta alle fermate bus non delimitate). Sono state aggiunte 8 sezioni su passaggi a livello, autostrada, agenti e segnali manuali, utenti vulnerabili, gallerie, guasti e meccanica, condizioni atmosferiche e responsabilità civile/penale/amministrativa. Le domande originali passano a 305, 12-13 per argomento.

La 1.6.2 è un aggiornamento di precisione normativa e didattica: recepisce la sentenza della Corte costituzionale n. 10/2026 sull’art. 187 CdS (non basta una positività qualsiasi: serve una quantità di sostanza generalmente idonea ad alterare le capacità di guida in un arco temporale vicino alla guida), corregge la spiegazione di `Q-VEL-05` sui 105 kW per tre anni, precisa le condizioni della deroga a 4.250 kg nel modulo 23 e separa nell’interfaccia la **Risposta ufficiale** dalla spiegazione didattica. Chiarito anche che il simulatore riproduce formato e soglia, ma non il generatore ministeriale.

La 1.6.3 rende visibile la versione in esecuzione nella barra superiore, nel footer della sidebar e nella testata di **Impostazioni**, oltre alla scheda **App e modalità offline**. Aggiunto un test che verifica la coerenza tra `package.json`, `data/config/app.json` e service worker.

La 1.6.4 collega tutte le **305 domande originali** al modulo del loro argomento tramite `lessonId`, così il pulsante **Ripassa il modulo** compare sempre dopo una risposta sbagliata. Il collegamento viene ricostruito automaticamente anche per le domande importate che non lo dichiarano. Aggiunti test su tutte le 305 associazioni.

La 1.7.0 introduce il **ripasso programmato a intervalli**. Ogni domanda ha ora un piano `srs` salvato dentro `questionStats`: una risposta sbagliata torna dopo 10 minuti; una corretta passa a 1 giorno, poi 3 giorni e poi a intervalli crescenti. Una risposta veloce allunga l’intervallo, una lenta o difficile lo accorcia. Il piano viene salvato, esportato e importato insieme ai progressi; i vecchi progressi vengono migrati automaticamente. Nuova modalità **Ripasso programmato**, card dedicata in Dashboard, Allenati e Progressi, e indicazione **Prossima revisione** dopo ogni risposta.

La 1.8.0 aggiunge l’**indicatore esplicito di sicurezza**. Dopo una risposta corretta puoi scegliere **Poco**, **Abbastanza** o **Molto**: la scelta calibra la prossima revisione senza ricontare la risposta. “Poco” accorcia l’intervallo e abbassa leggermente la facilità, “Molto” lo allunga e la alza. La sicurezza viene salvata nel piano `srs`, resta disponibile nei backup e viene azzerata alla risposta successiva; la precedente resta in `lastConfidence`. Per le risposte sbagliate il ripasso resta a 10 minuti.

La 1.8.1 rende più attendibile la **preparazione all’esame**. Il 20% del punteggio non usa più il miglior esame storico, ma una media ponderata delle ultime 5 simulazioni, con più peso alle più recenti, insieme alla percentuale di esami superati. Con meno di 3 simulazioni la stima è dichiarata provvisoria e il livello massimo non viene assegnato: servono almeno 3 simulazioni recenti, 2 superate e una media recente di almeno 27/30. Il miglior risultato storico resta visibile come record personale, separato dalla preparazione attuale.

La 1.8.2 allinea la banca ufficiale al PDF A/B `210926` (metadati **17/09/2026**), verificato il 09/12/2026 contro la pagina dei listati aggiornata al 30/10/2026. Tutti i **7.011** testi e le risposte del JSON coincidono con il PDF: non ci sono domande mancanti, testi diversi o risposte invertite. L’aggiornamento è quindi di tracciabilità, non di contenuto. Il nuovo strumento `tools/verify_official_pdf.py` ripete il confronto e restituisce errore se il JSON e il PDF divergono.

La 1.9.0 introduce l’**apprendimento consapevole**. Ogni domanda conserva ora i conteggi delle valutazioni **Poco / Abbastanza / Molto**, uno storico compatto delle ultime 8 valutazioni, il numero di risposte corrette ma lente e i tempi di risposta. La sicurezza può essere indicata anche dopo una risposta sbagliata: non cambia il ripasso a 10 minuti, ma aiuta a distinguere un errore di distrazione da una regola non capita. Nuovo motore `insights.js` che calcola una priorità di fragilità per ogni domanda, nuova sezione **Domande fragili** in Progressi, due modalità **Domande fragili** e **Ripasso intelligente** in Allenati, e collegamento al ripasso intelligente anche in Dashboard. Il ripasso intelligente mette in testa scadenze, errori, insicurezze e domande lente, poi completa la sessione con domande adattive.

La 1.9.1 verifica la banca ufficiale contro il PDF italiano corrente, pubblicato con la pagina aggiornata al **30/10/2026** e con metadati del **29/10/2026**: 7.011 domande lette, 0 testi diversi, 0 risposte diverse, 0 mancanti. Il testo è identico a quello del PDF `210926` (metadati 17/09/2026), quindi non cambiano le domande. Aggiunge l’audit del manuale esterno dell’Autoscuola Tesan in [`docs/audit-manuale-tesan.md`](docs/audit-manuale-tesan.md) e integra nel modulo 23 la parte sull’assicurazione RC: massimale, minimi di legge, certificato dematerializzato e chiarimento sul quiz ufficiale che chiede di esibire il certificato. Il manuale Tesan è datato 2017 e non viene usato come fonte normativa.

La 1.10.0 introduce la verifica end-to-end e porta l’accessibilità a **zero violazioni gravi o critiche** WCAG 2.1 A/AA sulle route principali, in tema chiaro e scuro. Corregge il contrasto di badge, toast, callout e pulsanti di pericolo; aggiunge nomi accessibili a barre di avanzamento, schemi SVG e card dei segnali; rende le tabelle scorrevoli raggiungibili da tastiera. Aggiunge `npm run test:e2e` con Chromium/Playwright per navigazione, quiz, esame, timer, ripresa dopo reload, modalità offline, performance e controllo axe. La verifica PWA su iPhone/iPad è documentata in [`docs/pwa-ios-verification.md`](docs/pwa-ios-verification.md); il report qualità in [`docs/quality-report.md`](docs/quality-report.md).

La 2.0.0 aggiunge tre strumenti per trasformare la regola in una scelta. **Scenari** propone 30 situazioni reali (31 dalla 2.0.2, 34 dalla 2.0.3), con tre alternative e una spiegazione immediata; ogni scenario è collegato al modulo che spiega la regola. **Esame personalizzato** permette di scegliere argomento, 10/20/30 domande e 10/15/20/30 minuti, mantenendo la soglia dei 3 errori (oggi proporzionale) e il timer dell’esame. **Errori ricorrenti** aggrega gli sbagli per argomento in Dashboard e Progressi, così le lacune diventano un piano di ripasso concreto. Le nuove sessioni sono salvate separatamente da quiz ed esami, non alterano il conteggio delle simulazioni ministeriali e partecipano a precisione e argomenti. Aggiunti test unitari per scenari, errori ricorrenti ed esame personalizzato, test E2E per entrambi i flussi e controllo axe sulle nuove route.

La 2.0.1 ottimizza la **Dashboard**: le card sono raggruppate in righe bilanciate, senza colonne vuote tra le sezioni; su mobile il piano di oggi va a capo correttamente e la barra superiore non taglia più il titolo.

La 2.0.3 separa le statistiche delle domande da quelle degli scenari, distingue nel grafico quiz, esami ministeriali, esami personalizzati e scenari con legenda accessibile, aggiunge gli scenari S32 (nebbia in autostrada), S33 (avaria in corsia di emergenza) e S34 (primo soccorso a un motociclista) e mantiene invariato il ripasso programmato delle domande. La preparazione resta calcolata solo su moduli, precisione delle domande ed esami.

La 2.0.4 corregge la formulazione di S33: distingue la scelta prudente di indossare il giubbotto dall’obbligo giuridico dell’art. 162, comma 4-ter, che richiama i casi del comma 1. Nessuna modifica a statistiche, storage, SRS o banca quiz.

La 2.0.5 corregge le miniature dei segnali nei moduli: le immagini più alte che larghe restano dentro il riquadro e non coprono più il nome. Il controllo E2E visita tutti i 25 moduli e verifica le dimensioni di ogni miniatura.

La 2.8.2 completa il conteggio del tempo delle lezioni: quando la scheda passa in background il conteggio si ferma e riprende solo al ritorno visibile. `lesson.js` gestisce `visibilitychange`, `pagehide` e `pageshow`; la sessione resta nel `LearningService`, che ignora eventi ripetuti, non riavvia lezioni completate e salva il tempo una sola volta. Il debounce dello scroll non può estendere il conteggio mentre la pagina è nascosta. Dettagli in [`docs/release-2.8.2-report.md`](docs/release-2.8.2-report.md).

La 2.8.1 consolida l’event ledger della 2.8.0. Le domande lasciate senza risposta negli esami vengono registrate con `answerGiven: null` e `answerCorrect: null`, senza inventare una risposta, mentre il risultato dell’esame continua a conteggiarle come errori. Il reset dei progressi ora svuota anche l’archivio IndexedDB `gdl-events` e segnala all’utente un eventuale errore di cancellazione. Il tempo delle lezioni è calcolato come tempo effettivo di apertura: `activeMs` accumula le sessioni e non include le pause tra un’apertura e l’altra. Dettagli in [`docs/release-2.8.1-report.md`](docs/release-2.8.1-report.md).

La 2.8.0 separa il motore didattico dalla persistenza. `LearningService` orchestra quiz, esami, scenari e lezioni tramite `LearningRepository`; `LocalRepository` mantiene la chiave `gdl.state.v1` e i backup esistenti. Vengono introdotti gli eventi `QuestionAttempt`, `LearningSession`, `ScenarioAttempt` e `LessonProgressEvent`, salvati in IndexedDB con fallback in memoria, senza sostituire gli aggregati. Il reset dei progressi ora preserva profilo e impostazioni. Non vengono introdotti Supabase, login, tenant o ruoli: la 2.8.0 prepara soltanto l’architettura per la 2.9.0. Dettagli in [`docs/architecture-2.8.0.md`](docs/architecture-2.8.0.md) e [`docs/release-2.8.0-report.md`](docs/release-2.8.0-report.md).

La 2.7.1 rifinisce la qualità delle spiegazioni: converte le **390 voci che usavano ancora la sintesi del modulo** e le **123 voci di segnaletica con descrizione generica** in regole specifiche. Restano **7.011 spiegazioni verificate**, **0 sintetiche**, **0 ripassi guidati**, ma senza più formule generiche. Le regole sono in `tools/fallback_rules.py` e lo script riproducibile è `tools/improve_fallbacks.py`. Dettagli in [`docs/audit-2.7.1.md`](docs/audit-2.7.1.md).

La 2.7.0 completa la conversione di **tutti i moduli**: le 2.805 domande normative di L01, L05, L12, L13, L15, L19, L21, L22, L23, L24 e L25 ricevono spiegazioni verificate; le 1.492 domande dei moduli di segnaletica erano già state convertite nella stessa release. La banca passa a **7.011 spiegazioni verificate**, **0 sintetiche** e **0 ripassi guidati**. Dettagli e limiti del metodo in [`docs/audit-2.7.0.md`](docs/audit-2.7.0.md).

La 2.6.0 converte integralmente **L04 — Segnali di divieto** (495 domande) e **L06 — Segnali di obbligo** (429 domande). La banca passa a **3.116 spiegazioni verificate** e **3.895 sintetiche**, con **zero ripassi guidati**. L04, L06, L02 e L09 non hanno più voci sintetiche. Dettagli in [`docs/audit-2.6.0.md`](docs/audit-2.6.0.md).

La 2.5.0 converte integralmente **L02 — Segnali di pericolo** (660 domande) e **L09 — Segnali di indicazione** (586 domande). La banca passa a **2.240 spiegazioni verificate** e **4.771 sintetiche**, con **zero ripassi guidati**. Le aggiunte sono in `data/quizzes/explanations-verified-additions.json`; L02 e L09 non hanno più voci sintetiche. Dettagli in [`docs/audit-2.5.0.md`](docs/audit-2.5.0.md).

La 2.4.0 completa la copertura verificata con le **342 domande di L18** su incroci e rotatorie. La banca passa a **1.018 spiegazioni verificate** e **5.993 sintetiche**, con **zero ripassi guidati** e **tutti i 25 moduli** coperti da almeno una spiegazione specifica. Le 816 aggiunte editoriali complessive sono conservate in `data/quizzes/explanations-verified-additions.json`. Dettagli in [`docs/audit-2.4.0.md`](docs/audit-2.4.0.md).

La 2.3.0 trasforma in **spiegazioni verificate** i 474 quesiti che nella 2.2.0 rimandavano ancora al modulo. Le 202 voci storiche di L14/L17 restano invariate; le nuove 474 coprono L01–L13, L15–L16 e L19–L25. La banca passa a **676 spiegazioni verificate** e **6.335 sintetiche**, con **zero ripassi guidati** residui. Le aggiunte sono conservate in `data/quizzes/explanations-verified-additions.json` e rigenerate in modo riproducibile. Dettagli in [`docs/audit-2.3.0.md`](docs/audit-2.3.0.md).

La 2.2.0 completa la **copertura editoriale** delle 7.011 domande ufficiali. Le 202 spiegazioni verificate restano invariate; le altre 6.809 ricevono uno strato sintetico: 6.335 confronti con affermazioni corrette dello stesso listato e 474 ripassi guidati con rimando al modulo. Nessuna spiegazione è ministeriale e nessuna modifica la risposta VERO/FALSO. L’interfaccia distingue **Spiegazione didattica**, **Spiegazione sintetica · da verificare** e **Ripasso guidato**. Aggiunti il generatore `tools/generate_explanations.py`, il controllo `tools/check_explanations.py` e i test su copertura, orfani, metodi e qualità minima. Dettagli in [`docs/audit-2.2.0.md`](docs/audit-2.2.0.md).

La 2.1.0 avvia le **spiegazioni didattiche editoriali** per il listato ufficiale, senza modificare le risposte VERO/FALSO. Il pilota copre **202 domande** dei moduli 14 (distanza di sicurezza) e 17 (precedenze), con testo specifico e riferimenti al Codice della Strada. La banca delle spiegazioni è separata (`data/quizzes/explanations.json`), collegata per ID e caricata in modo opzionale: se il file manca, l’app continua a funzionare e mostra il comportamento precedente. Nell’interfaccia compare il badge **non ministeriale** e resta il pulsante **Ripassa il modulo**. Aggiunti test di copertura, schema, integrità delle risposte e un controllo E2E su L14 e L17.

La 2.0.2 è un aggiornamento di correttezza e affidabilità. Ribilancia le risposte corrette degli scenari tra A, B e C, mescola le alternative a ogni sessione senza mutare la banca né le statistiche e corregge due contenuti normativi: il sorpasso dei ciclisti (art. 148, comma 9-bis, L. 177/2024, su tutte le strade) e la distanza di sicurezza (i 100 m dell’art. 149, comma 2, non sono un minimo generale per tutte le auto). Aggiunge lo scenario sui limiti di potenza dei neopatentati B dal 14/12/2024 (75 kW/t e 105 kW per le M1), aggiorna i moduli 14, 15 e 23 e rende proporzionale la soglia dell’esame personalizzato: 1 errore su 10 domande, 2 su 20, 3 su 30. Il simulatore ministeriale resta 30 domande, 20 minuti e massimo 3 errori.

| Elemento | Quantità |
|---|---:|
| Moduli del corso | 25 |
| Sezioni per modulo | 7–10 |
| Mini quiz per modulo | 5 domande |
| Domande totali | 7.316 |
| Domande del listato ufficiale | 7.011 |
| Spiegazioni editoriali del listato | 7.011 (7.011 verificate, 0 sintetiche, 0 ripassi guidati) |
| Domande didattiche originali | 305 |
| Figure dei quesiti incluse | 744 file, 3.959 associazioni |
| Asset catalogati | 1.024 |
| Segnali e spie | 271 |
| Voci con immagine | 266 (249 SVG Wikimedia + 17 figure del listato) |
| Voci con schema originale | 5 (simboli senza file separato) |
| Schemi didattici originali | 9 SVG CC0 |
| Categorie | 12 |
| Scenari di guida | 34 |
| Simulazioni d’esame | illimitate, generate casualmente |

Il catalogo è stato esteso a **271 voci**. Le immagini delle voci principali sono state scaricate da **Wikimedia Commons** (in prevalenza CC BY-SA 3.0 e pubblico dominio) e sono tracciate in `data/assets/sign-map.json`; tutte le **28 spie del cruscotto** hanno ora un SVG tecnico dedicato in `assets/images/spie-cruscotto/`, con crediti in `data/assets/credits-dashboard-icons.json`. Restano 5 simboli con schema SVG originale. Le spie sono spiegate con colore, comportamento, esempi ed errori tipici.

I contenuti normativi sono verificati al **18 dicembre 2026**; la pagina del listato ufficiale è aggiornata al **30 ottobre 2026** e il PDF corrente ha metadati del **29 ottobre 2026**. Riferimenti principali: Codice della Strada e Regolamento di esecuzione, Ministero delle Infrastrutture e dei Trasporti, Portale dell’Automobilista.

## Architettura

Applicazione statica in HTML, CSS e JavaScript ES6+, senza dipendenze runtime e senza build obbligatoria.

```text
/
├── index.html
├── manifest.json
├── service-worker.js          # generato da tools/build_sw.py
├── vercel.json
├── assets/
│   ├── css/
│   │   ├── base.css           # token, reset, layout
│   │   ├── components.css     # componenti condivisi
│   │   └── views.css          # lettore, segnali, quiz, esame, grafici
│   ├── images/official/       # 744 figure dei quiz + 67 immagini dei segnali
│   ├── images/signs/          # 3 SVG Wikimedia per i limiti di velocità
│   ├── images/spie-cruscotto/ # 28 SVG Wikimedia per le spie del cruscotto
│   ├── images/diagrams/       # 9 schemi originali CC0
│   └── js/
│       ├── core/              # logica pura e testabile
│       │   ├── date.js, format.js, rng.js
│       │   ├── storage.js     # stato locale normalizzato + localStorage
│       │   ├── app-meta.js    # versione app e schema eventi
│       │   ├── learning-service.js # orchestrazione didattica su repository
│       │   ├── stats.js       # statistiche, padronanza, prontezza
│       │   ├── quiz.js        # estrazione domande e modalità
│       │   ├── srs.js         # ripasso programmato e sicurezza percepita
│       │   ├── insights.js    # fragilità, sicurezza aggregata, priorità di ripasso
│       │   ├── exam.js        # simulazione, valutazione, timer
│       │   ├── scenarios.js   # risposte e statistiche degli scenari
│       │   ├── mistakes.js    # errori ricorrenti per argomento
│       │   └── import.js      # validazione e merge dei listati
│       ├── events/
│       │   ├── model.js       # QuestionAttempt, LearningSession, ...
│       │   └── event-store.js # ledger IndexedDB con fallback memoria
│       ├── storage/
│       │   ├── identity.js    # identità individuale / futura scuola
│       │   ├── local-repository.js # adapter locale
│       │   └── repository-factory.js # selezione adapter
│       ├── data.js            # caricamento contenuti e indice di ricerca
│       ├── db.js              # IndexedDB per la banca importata
│       ├── store.js           # composition root e azioni dell’app
│       ├── router.js          # routing hash
│       ├── chrome.js          # sidebar, topbar, tabbar, onboarding
│       ├── ui.js              # DOM helper, modali, toast, grafici
│       ├── icons.js           # set di icone SVG
│       ├── diagrams.js        # schemi didattici
│       ├── signs-render.js    # rendering SVG dei segnali
│       ├── signs-symbols.js   # pittogrammi SVG
│       ├── sign-visual.js     # immagine ufficiale o fallback SVG
│       ├── main.js            # bootstrap
│       └── views/             # dashboard, learn, lesson, signs, scenarios,
│                              # practice, quiz, exam, custom-exam, progress,
│                              # settings, credits
├── data/
│   ├── config/app.json        # argomenti, parti, regole d’esame
│   ├── lessons/               # 25 moduli + index.json
│   ├── quizzes/
│   │   ├── bank.json          # 305 domande originali
│   │   ├── official.json      # 7.011 domande ufficiali + metadati
│   │   ├── explanations.json  # 7.011 spiegazioni editoriali collegate per ID
│   │   ├── explanations-meta.json # conteggi per il caricamento differito
│   │   └── explanations-verified-additions.json # 6.809 spiegazioni verificate 2.3.0–2.7.1
│   ├── signs/signs.json       # 271 segnali e spie, 12 categorie
│   ├── scenarios/scenarios.json # 34 scenari in 25 argomenti
│   └── assets/                # credits.json, catalog.json, mappe Commons e spie
├── icons/                     # icone PWA e favicon
├── tests/                     # test con node:test
├── docs/                      # audit, verifica PWA iOS e report qualità
└── tools/                     # generatori, check spiegazioni, service worker e suite E2E
```

### Scelte tecniche

- **Nessun framework**: moduli ES nativi, caricati direttamente dal browser.
- **Stato versionato**: `localStorage` con chiave `gdl.state.v1`; normalizzazione dei dati corrotti e migrazione tollerante.
- **Persistenza tramite adapter**: `LocalRepository` mantiene lo stato e il backup esistenti; il motore didattico usa un contratto sostituibile in vista della 2.9.0.
- **Event ledger**: `QuestionAttempt`, `LearningSession`, `ScenarioAttempt` e `LessonProgressEvent` sono salvati in IndexedDB `gdl-events`, con fallback in memoria; gli aggregati restano la fonte dell’interfaccia.
- **Banca importata**: `IndexedDB` separato, così un listato esterno non viene mai confuso con le domande incluse.
- **Routing hash**: funziona su qualsiasi hosting statico e offline, senza regole di rewrite.
- **Timer**: basato su timestamp di inizio, non su un contatore incrementale; sopravvive a reload e schede in background.
- **Service worker**: precache completo, network-first per le navigazioni, stale-while-revalidate per i dati, cache-first per gli asset.
- **Immagini**: ogni segnale usa `officialImage` se disponibile, altrimenti uno SVG originale coerente. Le 744 figure dei quesiti sono incluse in `assets/images/official/` e dichiarate di pubblico dominio dal committente.

## Avvio locale

Serve un server statico: i moduli ES e il service worker non funzionano aprendo `index.html` con `file://`.

```bash
# opzione 1
python3 -m http.server 12000

# opzione 2
npm run serve
```

Apri `http://localhost:12000`. Per usare l’app non sono richiesti `npm install`, backend, database o chiavi API. `npm install` serve solo per la suite E2E di sviluppo.

## Test

```bash
npm test
```

I test usano il test runner nativo di Node (nessuna dipendenza) e coprono:

- estrazione delle domande, modalità, assenza di duplicati, ripasso errori, domande mai viste e ripasso programmato;
- calcolo di corrette, errate e non risposte;
- valutazione dell’esame con soglia esatta di 3 errori e bilanciamento Vero/Falso;
- timer, tempo residuo, scadenza e ripresa da un inizio salvato;
- salvataggio, normalizzazione, export/import e reset dei progressi;
- pianificazione a intervalli: risposta sbagliata, risposta corretta, risposta veloce/lenta, sicurezza esplicita, migrazione dei vecchi dati, domande scadute e prossima revisione;
- apprendimento consapevole: conteggi e storico della sicurezza, risposte corrette lente, classificazione delle domande fragili, priorità del ripasso intelligente e selezione senza duplicati;
- validazione e merge dei listati importati;
- integrità della banca ufficiale: 25 argomenti, ID unici, risposte Vero/Falso, immagini esistenti, nessun duplicato testo+immagine;
- verifica ripetibile del listato ufficiale: `tools/verify_official_pdf.py` confronta tutti i 7.011 testi e le risposte con il PDF A/B;
- integrità dei contenuti: 25 moduli, 305 domande originali, 271 segnali e spie, collegamenti tra mini quiz, domande originali e moduli, asset del manifest, precache del service worker;
- audit dei contenuti: ogni modulo ha fonti HTTPS e stato di verifica; i 25 moduli risultano riletti; le correzioni su luci, rotatorie, deroga 4,25 t, neopatentati 105 kW, punti, sosta, art. 187 e sentenza 10/2026 sono coperte da test;
- separazione tra risposta ufficiale e spiegazione didattica: le domande ministeriali non mostrano una falsa spiegazione;
- apprendimento visivo: similarità tra segnali, generazione di quiz visivi con quattro opzioni uniche e gestione del pool ridotto;
- scenari: 34 situazioni complete, distribuzione delle risposte A/B/C, copertura dei 25 argomenti, estrazione senza duplicati, mescolamento delle alternative, filtro per argomento, registrazione delle risposte e riepilogo;
- errori ricorrenti: aggregazione per argomento, ordinamento e suggerimento di ripasso;
- esame personalizzato: conteggi, durate, soglia proporzionale (1/2/3 errori), valutazione e salvataggio separato;
- catalogo asset: 1.024 record, percorsi esistenti, 744 figure in `assets/images/official/`, 3.959 associazioni, coerenza tra `signs.json`, `catalog.json` e `credits.json`;
- qualità statica: manifest PWA, requisiti di accessibilità di `index.html`, precache completa di moduli/CSS/dati, budget di dimensione e presenza della verifica PWA iOS.

Risultato attuale: **196 test superati, 0 falliti**. La 2.0.3 è stata verificata anche nella CI GitHub Actions ([run 48530025747](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/48530025747)); la 2.0.4 è verificata sul branch `hotfix/s33-normative-correction`; la 2.0.5 è verificata dal nuovo test E2E sulle miniature; la 2.1.0 aggiunge 5 test unitari sulle spiegazioni e un controllo E2E su L14 e L17; la 2.2.0 aggiunge la copertura completa, il controllo orfani e i test sui tre livelli editoriali; la 2.3.0 converte i 474 ripassi guidati in spiegazioni verificate e porta la copertura a 676 verificate e 0 guidate; la 2.4.0 converte le 342 domande di L18 e porta la copertura a 1.018 verificate, con tutti i 25 moduli coperti; la 2.5.0 converte integralmente L02 e L09 e porta la copertura a 2.240 verificate; la 2.6.0 converte integralmente L04 e L06 e porta la copertura a 3.116 verificate; la 2.7.0 completa tutti i moduli e porta la copertura a 7.011 verificate, con zero sintetiche; la 2.7.1 elimina le 390 sintesi di modulo e le 123 descrizioni generiche residue, mantenendo 7.011 verificate e 163 test superati; la 2.8.0 aggiunge 19 test su eventi, repository e learning service e porta il totale a 182; la 2.8.1 aggiunge 4 test su domande non risposte, reset degli eventi e tempo effettivo delle lezioni e porta il totale a 186; la 2.8.2 aggiunge 10 test su pausa/ripresa in background, lifecycle, completamento idempotente e scroll nascosto, e porta il totale a 196.

### Test end-to-end, accessibilità e performance

```bash
npm install       # solo per gli strumenti di sviluppo
npm run test:e2e
```

La suite `tools/e2e.mjs` avvia un server statico, usa Chromium headless e verifica:

- tutte le route principali su viewport mobile e desktop, senza overflow o schermate vuote;
- navigazione, quiz rapido completo, feedback, provenienza e riepilogo;
- spiegazioni editoriali su una domanda L14 e una L17: badge non ministeriale, riferimenti normativi e pulsante del modulo;
- spiegazione sintetica e ripasso guidato: badge, testo, modulo collegato e assenza di errori JavaScript;
- esame da 30 domande, timer che avanza, ripresa dopo reload, consegna, esito e semantica delle domande non risposte;
- reset dei progressi: cancellazione degli eventi, conservazione del profilo e ricaricamento dell’app;
- tempo lezione: pausa con scheda nascosta, ripresa al ritorno visibile, `pagehide`/`pageshow` e navigazione;
- scenari: cinque situazioni, feedback, spiegazione e salvataggio;
- esame personalizzato: 10 domande, timer, esito e salvataggio separato;
- progressi: metriche degli scenari separate, grafico con quattro tipologie e legenda accessibile;
- salvataggio di quiz, esame, scenari e progressi in `localStorage`;
- funzionamento offline dopo il precache del service worker;
- assenza di errori JavaScript e di richieste esterne;
- accessibilità WCAG 2.1 A/AA con axe-core su 13 route, in tema chiaro e scuro;
- budget di performance del primo caricamento.

Se Chromium non è in un percorso standard, impostare `CHROMIUM_PATH`. I risultati sono nel [`docs/quality-report.md`](docs/quality-report.md).

## Pubblicazione su GitHub Pages

La versione **2.8.2** è online dal 21 dicembre 2026. L'app usa percorsi relativi, quindi funziona anche nella sottocartella GitHub Pages:

```text
https://ecopraf.github.io/Gilda-Driver-License/
```

Il repository include il workflow `.github/workflows/pages.yml`.

Configurazione consigliata:

1. GitHub → repository → **Settings → Pages**;
2. **Source**: *GitHub Actions*;
3. apri **Actions → Deploy GitHub Pages → Run workflow** (oppure fai un push su `main`).

Il workflow esegue `npm run build`, prepara una cartella `dist`, carica l'artefatto e pubblica il sito. La build copia i moduli JavaScript in `assets-v/<fingerprint>/` e riscrive `index.html` e il precache del service worker: in questo modo un vecchio client non può riutilizzare un vecchio `assets/js/main.js` dalla cache. `.nojekyll` evita l'elaborazione Jekyll.

Se GitHub Pages non è disponibile per il repository privato, rendi il repository pubblico (le figure sono dichiarate di pubblico dominio) oppure usa un piano GitHub che includa Pages per repository privati.

Il service worker usa lo scope della propria posizione, quindi cache e modalità offline funzionano anche sotto `/Gilda-Driver-License/`.

Nota sul safe upgrade: la build impedisce la combinazione pericolosa “HTML nuovo + `assets/js/main.js` vecchio in cache” e il nuovo service worker elimina le cache `gdl-*` precedenti. Un client che apre per la prima volta **offline** con un `index.html` già in cache del vecchio service worker può ancora eseguire il vecchio bootstrap: il codice già installato offline non è sostituibile senza una connessione. Dopo un caricamento online il nuovo service worker viene installato e le cache vecchie vengono rimosse.

Per ottenere l'URL senza trattini `https://ecopraf.github.io/GildaDriverLicense/` bisogna rinominare il repository in `GildaDriverLicense`.

## Deploy su Vercel

Il progetto è un sito statico puro, ma la pubblicazione usa `npm run build` per creare l’artefatto `dist/` con i moduli JavaScript versionati. La build è necessaria per il safe upgrade della PWA: non pubblicare la radice senza build, perché `index.html` e il service worker devono puntare alla stessa fingerprint JavaScript.

```bash
npm i -g vercel
vercel          # anteprima
vercel --prod   # produzione
```

In alternativa, importa il repository su Vercel: `vercel.json` imposta già `buildCommand: npm run build` e `outputDirectory: dist`. La configurazione include:

- `cleanUrls` e niente trailing slash;
- `Cache-Control` conservativo per `service-worker.js`, `/` e `index.html`;
- cache immutabile per `assets-v/*`, che contiene solo file con fingerprint;
- `Cache-Control` conservativo per `data/*`;
- `Content-Type` corretto per il manifest;
- header di sicurezza di base.

Il file `.vercelignore` esclude `tests/` e `AGENTS.md`, ma include `tools/` perché servono alla build. Dopo il deploy, il service worker si registra automaticamente. Per installare su iPhone: Safari → Condividi → **Aggiungi alla schermata Home**.

## Aggiornare o importare la banca dati

La banca ufficiale è già inclusa in `data/quizzes/official.json`. Per sostituirla con una versione più recente:

1. Scarica il PDF del listato A/B dal Portale dell’Automobilista.
2. Confronta il JSON esistente con il PDF:

```bash
python3 -m pip install pypdf
python3 tools/verify_official_pdf.py /percorso/Conseguimento+A-B+italiano.pdf
```

3. Se il confronto segnala differenze, rigenera il JSON con lo script di importazione, oppure importa un JSON già pronto da **Impostazioni → Banca dati delle domande**.
4. Mantieni `source: "official"` per le domande ministeriali e `sourceVersion` con la data del listato. Aggiorna anche `sourcePageUpdatedAt`, `sourceDocument`, `sourceDocumentDate`, `sourceDocumentUrl`, `sourceDocumentSha256` e i conteggi in `verification`.
5. Rigenera lo strato editoriale con `npm run explanations` e controlla che non ci siano domande scoperte o spiegazioni orfane con `npm run check:explanations`. Le 3.116 voci verificate vengono preservate; le nuove aggiunte editoriali sono in `data/quizzes/explanations-verified-additions.json`; le altre vengono rigenerate dal confronto con il listato.
6. Esegui `npm test`, `npm run test:e2e` e rigenera il precache con `python3 tools/build_sw.py`.

Formato minimo accettato dall’importazione:

```json
{
  "source": "official",
  "sourceVersion": "2026.3",
  "questions": [
    {
      "id": "Q0001",
      "topic": "precedenza",
      "question": "Testo della domanda",
      "answer": true,
      "explanation": "Spiegazione verificabile",
      "whyWrong": "Perché l’altra risposta è errata",
      "difficulty": "easy",
      "source": "official",
      "sourceVersion": "2026.3"
    }
  ]
}
```

Sono accettati anche i campi italiani `domanda`, `risposta`, `spiegazione`, `argomento`, `fonte`. Le domande senza testo o senza risposta Vero/Falso vengono scartate e il numero di righe scartate viene mostrato. Prima di importare un listato, verifica di averne i diritti e che sia la versione aggiornata.

## Limiti dichiarati

- Il listato ufficiale **non contiene spiegazioni ministeriali**. La 2.7.1 completa lo strato editoriale: tutte le 7.011 domande hanno una spiegazione verificata, senza sintetiche, ripassi guidati, sintesi di modulo o descrizioni generiche. Le spiegazioni sono regole didattiche specifiche per modulo o per gruppo di segnali; restano spiegazioni editoriali, non ministeriali. Le spiegazioni complete e originali restano le 305 domande didattiche.
- Le immagini dei segnali sono state ricavate dal listato e dalla raccolta QuizPatenteB. Alcuni segnali molto specifici (per esempio i limiti di velocità 30/50/90 km/h) usano uno schema SVG perché l’immagine ufficiale corrispondente non era univoca.
- Non ci sono account né sincronizzazione: i progressi restano nel browser. Cancellando i dati del sito si perdono, salvo backup esportato.
- Su iOS il salvataggio è legato a Safari e alla schermata Home; se il sito viene rimosso dai dati o l’app viene reinstallata, usa il backup JSON.
- Il timer usa l’orologio del dispositivo. Cambiare l’ora di sistema può alterare il tempo residuo.
- La 1.8.0 chiede la sicurezza percepita solo dopo una risposta corretta. Per le risposte sbagliate il piano resta volutamente a 10 minuti e il selettore non compare.
- La 1.8.1 calcola la preparazione sulle simulazioni recenti, non sul record storico. Con meno di 3 simulazioni il punteggio è una stima provvisoria: non basta un singolo esame perfetto per raggiungere il livello massimo.
- La 1.8.2 verifica testi e risposte contro il PDF ufficiale, ma non rifà automaticamente il ritaglio delle immagini: le figure restano quelle già incluse e catalogate.
- La 1.9.0 usa una euristica trasparente per la fragilità: non è una misura clinica né una previsione dell’esame. Serve a ordinare il ripasso, non a sostituire la lettura delle lezioni.
- Il simulatore riproduce **30 domande, 20 minuti, 3 errori massimi** e il bilanciamento didattico Vero/Falso, ma non è una copia certificata del generatore ministeriale. L’integrità della banca è verificata sui dati, non domanda per domanda contro il PDF.
- Non sono inclusi aggiornamenti automatici delle norme: la data di verifica è indicata nei contenuti e nelle impostazioni.
- Il progetto non è stato pubblicato automaticamente su Vercel in questa sessione: la configurazione è pronta, ma l’URL di produzione dipende dal deploy dell’utente.

## Accessibilità e responsive

- Layout mobile-first con tabbar su smartphone e sidebar su desktop.
- Skip link, focus visibile, `aria-current`, `aria-pressed`, ruoli e etichette per i controlli.
- Contrasto curato per tema chiaro e scuro; rispetto di `prefers-reduced-motion`.
- Nessun pulsante decorativo: ogni azione ha un effetto o uno stato.
- Tabelle e griglie scrollabili senza overflow orizzontale della pagina.

## Fonti e aggiornamenti

- [Portale dell’Automobilista](https://www.portaleautomobilista.it/)
- [Normattiva — Codice della Strada](https://www.normattiva.it/)
- [Ministero delle Infrastrutture e dei Trasporti](https://www.mit.gov.it/)
- [Ed0ardo/QuizPatenteB](https://github.com/Ed0ardo/QuizPatenteB) — immagini dei segnali, licenza MIT

Per aggiornare i contenuti: modifica i JSON in `data/`, poi rigenera il precache con `python3 tools/build_sw.py` e riesegui `npm test`.
