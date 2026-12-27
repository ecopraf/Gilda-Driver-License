# Report qualità — versioni 2.0.3–2.8.2

Data: **10 dicembre 2026**; aggiornamenti 2.0.5 e 2.1.0: **18 dicembre 2026**; aggiornamenti 2.2.0, 2.3.0, 2.4.0, 2.5.0, 2.6.0, 2.7.0 e 2.7.1: **19–20 dicembre 2026**; aggiornamento 2.8.1: **21 dicembre 2026**; aggiornamento 2.8.2: **21 dicembre 2026**.
Branch: `main`.

> **Increment A 2.9.0 — contratti di fondazione.** Aggiunti 20 test per repository contract, event envelope, namespace, backup e isolamento build. La suite passa a **216 test**; E2E 14 controlli verdi, 1.165 risorse, 151 ms DCL, 88 richieste, 6.123 KB. Nessuna modifica a versione, service worker, UI o dati Individual. Dettagli in [`docs/GILDA_INCREMENT_A_2.9.0_IMPLEMENTATION_REPORT.md`](GILDA_INCREMENT_A_2.9.0_IMPLEMENTATION_REPORT.md).
>
> **2.8.2 — tempo lezioni in background.** Il conteggio si ferma con `visibilitychange`/`pagehide` e riprende con `visibilitychange`/`pageshow`; lezioni completate e eventi ripetuti non riaprono sessioni. La suite passa a **196 test**; E2E, accessibilità e PWA/offline restano verdi. Dettagli in [`docs/release-2.8.2-report.md`](release-2.8.2-report.md).
>
> **2.8.1 — consolidamento event ledger, reset e tempi.** Le domande non risposte hanno `answerGiven: null` e `answerCorrect: null`; il reset svuota anche `gdl-events`; il tempo delle lezioni usa `activeMs` e non conta le pause tra aperture. La suite passa a **186 test**; E2E, accessibilità e PWA/offline restano verdi. Dettagli in [`docs/release-2.8.1-report.md`](release-2.8.1-report.md).
>
> **2.8.0 — architettura repository/eventi.** La 2.8.0 introduce `LearningService`, `LocalRepository`, il modello eventi e l’event store IndexedDB, mantenendo invariati quiz, esame, scenari, SRS, statistiche e backup. La suite passa a **182 test**; E2E, accessibilità e PWA/offline restano verdi. Dettagli in [`docs/architecture-2.8.0.md`](architecture-2.8.0.md) e [`docs/release-2.8.0-report.md`](release-2.8.0-report.md).
>
> **2.7.1 — spiegazioni residue rifinite. Tutte le 7.011 domande ufficiali hanno una spiegazione `verified`; 0 `synthetic`, 0 `module-link`, 0 `Regola del modulo` e 0 `non ha il significato indicato`.** La 2.7.1 converte le 390 voci che usavano la sintesi del modulo e le 123 voci di segnaletica con descrizione generica in regole specifiche. Il metodo è documentato in [`docs/audit-2.7.1.md`](audit-2.7.1.md). La 2.7.0 resta il riferimento per la conversione completa dei 25 moduli, descritta in [`docs/audit-2.7.0.md`](audit-2.7.0.md).
>
> **2.5.0 — L02 e L09 interamente verificati. Deploy GitHub Pages [50502048547](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/50502048547) completato con successo sul commit `f512723`; produzione verificata con HTTP 200 e `coverage.moduleLink = 0`.** La 2.5.0 converte in `verified` **660 domande di L02** e **586 di L09**. La banca passa a **2.240 spiegazioni verificate** e **4.771 sintetiche**, con **zero `module-link`**. Dettagli in [`docs/audit-2.5.0.md`](audit-2.5.0.md).
>
> **2.4.0 — copertura verificata di L18.** La 2.4.0 converte in `verified` le **342 domande di L18** su incroci e rotatorie. La banca passa a **1.018 spiegazioni verificate** e **5.993 sintetiche**, con **zero `module-link`** e **tutti i 25 moduli** coperti da almeno una spiegazione verificata. Dettagli in [`docs/audit-2.4.0.md`](audit-2.4.0.md).
>
> **2.3.0 — spiegazioni verificate per i moduli residui.** La 2.3.0 trasforma in `verified` i 474 quesiti che nella 2.2.0 rimandavano al modulo: la banca passa a **676 spiegazioni verificate** e **6.335 sintetiche**, con **zero `module-link`**. L18 resta interamente `retrieval`. Dettagli in [`docs/audit-2.3.0.md`](audit-2.3.0.md).
>
> **2.2.0 — copertura editoriale completa.** La 2.2.0 porta le spiegazioni editoriali da 202 a **7.011** domande ufficiali: 202 `verified`, 6.335 `synthetic` con confronto nel listato e 474 `module-link` con ripasso guidato. Nessuna spiegazione è ministeriale e nessuna modifica la risposta VERO/FALSO. Dettagli in [`docs/audit-2.2.0.md`](audit-2.2.0.md).
>
> **2.1.0 — spiegazioni editoriali.** La 2.1.0 aggiunge 202 spiegazioni didattiche non ministeriali per le domande ufficiali di L14 e L17, con riferimenti normativi, senza modificare risposte, punteggi o timer. Dettagli in [`docs/audit-2.1.0.md`](audit-2.1.0.md).
>
> **2.0.5 — miniature dei segnali.** La 2.0.5 corregge le immagini alte che uscivano dal riquadro nella “Segnaletica del modulo” e aggiunge un controllo E2E su tutti i 25 moduli. Dettagli in [`docs/audit-2.0.5.md`](audit-2.0.5.md).
>
> **2.0.4 — correzione S33.** La 2.0.3 conteneva una formulazione migliorabile: l’obbligo del giubbotto era presentato senza il rinvio ai casi del comma 1 dell’art. 162. La 2.0.4 distingue la condotta prudenziale dall’obbligo giuridico ed è inclusa nella versione online; dettagli in [`docs/audit-s33.md`](audit-s33.md).

## Stato della versione

La 2.0.3 è stata unita a `main` e pubblicata su GitHub Pages il 10 dicembre 2026. Include:

- **C1**: statistiche delle domande separate da quelle degli scenari, senza modificare `readiness()` e senza reinterpretare i dati storici;
- **D1**: un solo grafico cronologico con punti colorati per Quiz, Esame ministeriale, Esame personalizzato e Scenari, legenda, tooltip e descrizione accessibile;
- **E1**: scenari S32 (nebbia in autostrada), S33 (avaria in corsia di emergenza) e S34 (primo soccorso a un motociclista), per un totale di 34;
- **F0**: nessun sistema SRS o modifica alla pianificazione del ripasso degli scenari.

La 2.0.3 usava **2.0.3** in `package.json`, `package-lock.json`, `data/config/app.json` e nel service worker generato. La 2.0.4 usa **2.0.4** e il service worker `2.0.4-61caa65327`. La 2.0.5 usa **2.0.5** e il service worker `2.0.5-c29f31f09d`. La 2.1.0 usa **2.1.0** e il service worker `2.1.0-ac795d832b`. La 2.2.0 usa **2.2.0** e il service worker `2.2.0-db6e0c9086`; la 2.3.0 usa **2.3.0** e il service worker `2.3.0-7a695c0394`; la 2.4.0 usa **2.4.0** e il service worker `2.4.0-46c8abede4`; la 2.5.0 usa **2.5.0** e il service worker `2.5.0-61a537e434`; la 2.6.0 usa **2.6.0** e il service worker `2.6.0-0e3ab67545`; la 2.7.0 usa **2.7.0** e il service worker `2.7.0-5ca51733ab`; la 2.7.1 usa **2.7.1** e il service worker `2.7.1-237702d154`; la 2.8.0 usa **2.8.0** e il service worker `2.8.0-699d58733d`; la 2.8.1 usa **2.8.1** e il service worker `2.8.1-f9177ecfa0`; la 2.8.2 usa **2.8.2** e il service worker `2.8.2-ebea8064f2`.

## Comandi

```bash
npm test          # test logici e statici con node:test
npm run test:e2e  # browser end-to-end, accessibilità e performance
npm run build     # artefatto statico in dist/
```

## Test automatici

`npm test` copre logica dei quiz, estrazione senza duplicati, valutazione dell’esame, timer, storage, import/export, ripasso programmato, fragilità, scenari, errori ricorrenti, esame personalizzato, integrità dei contenuti, manifest, service worker e budget di performance.

Risultato locale: **216 test superati, 0 falliti** (196 baseline 2.8.2 + 20 contract test Increment A).

Aggiunti o aggiornati nella 2.0.3:

- `scenarioSummary(state, totalScenarios)` con risposte, corrette, errate, accuratezza, scenari distinti completati e rimanenti;
- test per nessuna sessione, storico misto, denominatori zero e dati incompleti;
- etichette “Precisione sulle domande” e “scenari esclusi” verificate nella UI;
- quattro tipologie di sessione riconosciute e ordine cronologico del grafico;
- 34 scenari, identificativi `a/b/c` coerenti, tre alternative per scenario e nessun ID duplicato;
- distribuzione delle risposte corrette: **11 A, 11 B, 12 C**;
- test specifici su S32, S33 e S34, inclusa la protezione da comportamenti pericolosi in S34;
- coerenza tra `package.json`, `data/config/app.json` e service worker.

### Test end-to-end

`npm run test:e2e` avvia un server statico e usa Chromium headless per verificare:

- tutte le route principali su viewport mobile, con controllo di overflow e schermate vuote;
- layout desktop con sidebar e senza tabbar;
- quiz rapido completo: 5 domande, feedback, provenienza, spiegazione, riepilogo e salvataggio;
- esame completo: 30 domande, timer che avanza, ripresa dopo reload, consegna, esito e salvataggio;
- scenari: cinque situazioni, una risposta corretta e una errata, spiegazione, riepilogo, ripetizione degli scenari sbagliati e salvataggio delle due sessioni;
- esame personalizzato: soglie mostrate per 10/20/30 domande, 10 domande, timer, esito e salvataggio separato;
- progressi: metriche degli scenari separate, quattro punti colorati nel grafico, legenda con le quattro tipologie e `aria-label` verificato;
- modalità offline dopo il precache del service worker;
- performance del primo caricamento e assenza di richieste esterne;
- accessibilità WCAG 2.1 A/AA con axe-core su 13 route, in tema chiaro e scuro;
- spiegazioni editoriali: verificate L14/L17, sintetiche e ripasso guidato, con badge, riferimenti e modulo collegato.

Esito E2E locale del 21 dicembre 2026: **tutti i 14 controlli superati**, con **1.165 risorse** in precache. Performance locale 2.8.2: **151 ms DCL, 88 richieste, 6.123 KB**.

### Verifica CI

Run GitHub Actions [48530025747](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/48530025747), commit `1c5b359`, del 10 dicembre 2026:

- job `test`: **success**;
- `npm test`: **154 test superati, 0 falliti**;
- E2E completo: tutte le suite superate, inclusa la verifica del grafico a quattro tipologie;
- performance CI: 120 ms DCL, 80 richieste, 6.088 KB;
- job `deploy`: **skipped** perché il branch non è `main`.

### Merge e deploy

- PR [#11](https://github.com/ecopraf/Gilda-Driver-License/pull/11) unita con squash commit `0ef8881`.
- Run `main` [48533406117](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/48533406117): job `test` **success**, job `deploy` **success**.
- Produzione: <https://ecopraf.github.io/Gilda-Driver-License/>.
- Verifica post-deploy 2.0.3: `data/config/app.json` risponde `2.0.3`; service worker `2.0.3-369040c27c`; la dashboard mostra “v2.0.3” e “0/34 completati” per gli scenari.
- Verifica 2.0.4: stessa pipeline, versione `2.0.4`, service worker `2.0.4-61caa65327`, S33 con la nuova formulazione.
- Verifica 2.0.5: versione `2.0.5`, service worker `2.0.5-c29f31f09d`, miniature dei 25 moduli senza overflow.
- Verifica 2.1.0: versione `2.1.0`, service worker `2.1.0-ac795d832b`, 202 spiegazioni editoriali su L14/L17, 159 test unitari e nuovo controllo E2E.
- Verifica 2.2.0: versione `2.2.0`, service worker `2.2.0-db6e0c9086`, 7.011 spiegazioni editoriali (202 verificate, 6.335 sintetiche, 474 ripassi guidati), 163 test unitari e controllo orfani.
- Verifica 2.3.0: versione `2.3.0`, service worker `2.3.0-7a695c0394`, 7.011 spiegazioni editoriali (676 verificate, 6.335 sintetiche, 0 ripassi guidati), 163 test unitari e controllo orfani. Deploy GitHub Pages [50467815165](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/50467815165) completato con successo sul commit `9ae4257`; produzione verificata con HTTP 200 e `coverage.moduleLink = 0`.
- Verifica 2.6.0: versione `2.6.0`, service worker `2.6.0-0e3ab67545`, 7.011 spiegazioni editoriali (3.116 verificate, 3.895 sintetiche, 0 ripassi guidati), 163 test unitari, L04 e L06 interamente verificati. Deploy GitHub Pages [50539179790](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/50539179790) completato con successo sul commit `bf616ca`; produzione verificata con HTTP 200 e `coverage.moduleLink = 0`.
- Verifica 2.7.1: versione `2.7.1`, service worker `2.7.1-237702d154`, 7.011 spiegazioni editoriali (7.011 verificate, 0 sintetiche, 0 ripassi guidati, 0 sintesi di modulo, 0 descrizioni generiche), 163 test unitari. Deploy GitHub Pages [50547915782](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/50547915782) completato con successo sul commit `d44c624`; produzione verificata con HTTP 200, `app.json` 2.7.1 e conteggi senza sintetiche, sintesi di modulo o descrizioni generiche.
- Verifica 2.5.0: versione `2.5.0`, service worker `2.5.0-61a537e434`, 7.011 spiegazioni editoriali (2.240 verificate, 4.771 sintetiche, 0 ripassi guidati), 163 test unitari, L02 e L09 interamente verificati.
- Verifica 2.4.0: versione `2.4.0`, service worker `2.4.0-46c8abede4`, 7.011 spiegazioni editoriali (1.018 verificate, 5.993 sintetiche, 0 ripassi guidati), 163 test unitari, tutti i 25 moduli coperti da almeno una spiegazione verificata. Deploy GitHub Pages [50469844647](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/50469844647) completato con successo sul commit `edf3be9`; produzione verificata con HTTP 200 e `coverage.moduleLink = 0`.

## Provenienza della banca ufficiale

Verifica del **10 dicembre 2026**:

| Elemento | Valore |
|---|---|
| Pagina listati | aggiornata al 30/10/2026 |
| PDF corrente | `Conseguimento A-B Italiano.pdf`, metadati 29/10/2026, 586 pagine |
| PDF storico | `210926_Conseguimento A-B italiano.pdf`, metadati 17/09/2026 |
| Quesiti nel JSON | 7.011 |
| Quesiti letti dal PDF corrente | 7.011 |
| Testi/risposte/mancanti | 0 / 0 / 0 |
| Testo normalizzato dei due PDF | identico |

I metadati completi sono in `data/quizzes/official.json`; il confronto è ripetibile con `python3 tools/verify_official_pdf.py <pdf>`.

## Controlli normativi

### Banca ministeriale e correzioni già verificate

Verifica effettuata il **9–10 dicembre 2026** sulle fonti istituzionali:

- **Art. 148, comma 9-bis, Codice della Strada**, come sostituito dalla **Legge 25 novembre 2024, n. 177**: il sorpasso dei velocipedi richiede un adeguato distanziamento laterale e, ove le condizioni della strada lo consentano, almeno 1,5 metri. La formulazione non limita la regola alle strade extraurbane.
  - Normattiva: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art148>
- **Art. 149, commi 1 e 2, Codice della Strada**: la distanza di sicurezza deve garantire l’arresto tempestivo; i 100 m valgono fuori dai centri abitati quando il divieto di sorpasso riguarda solo alcune categorie di veicoli, tra quei veicoli, e non sulle strade con due o più corsie per senso di marcia. Non sono un minimo generale per tutte le autovetture.
  - Normattiva: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art149>
- **Art. 117, comma 2-bis, Codice della Strada**, modificato dall’**art. 7 della Legge 177/2024**: per le patenti B conseguite dal **14 dicembre 2024**, nei primi tre anni, limite di **75 kW/t** di potenza specifica e, per i veicoli **M1** anche elettrici o ibridi plug-in, limite massimo di **105 kW**. Restano i limiti di velocità di 100 km/h in autostrada e 90 km/h sulle extraurbane principali. Sono previste le eccezioni per i veicoli al servizio di persone invalide e per l’istruttore a fianco.
  - Gazzetta Ufficiale, Legge 177/2024, art. 7: <https://www.gazzettaufficiale.it/atto/serie_generale/caricaArticolo?art.codiceRedazionale=24G00199&art.dataPubblicazioneGazzetta=2024-11-29&art.flagTipoArticolo=0&art.idArticolo=7&art.idGruppo=3&art.idSottoArticolo=1&art.idSottoArticolo1=10&art.progressivo=0&art.versione=1>
  - Normattiva, art. 117: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art117>
- Comunicato MIT del 14 dicembre 2024 sull’entrata in vigore della Legge 177/2024: <https://www.mit.gov.it/comunicazione/news/sicurezza-stradale-e-vigore-il-decreto-con-modifiche-al-codice-della-strada>

### Nuovi scenari 2.0.3

- **S32 — nebbia in autostrada.** Art. 153, commi 1 e 8, CdS: anabbaglianti accesi in caso di nebbia; luce posteriore per nebbia con visibilità inferiore a 50 m, se il veicolo ne è dotato. Gli abbaglianti riflettono sulla nebbia e peggiorano la visibilità. Il testo non introduce limiti numerici di velocità non previsti.
  - Normattiva: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art153>
- **S33 — avaria in corsia di emergenza.** Art. 162, comma 4-ter, CdS: l’obbligo di indossare giubbotto o bretelle retroriflettenti vale nei casi del comma 1 — fuori dai centri abitati, di notte con luci posteriori mancanti o inefficienti, oppure di giorno quando il veicolo non può essere scorto a sufficiente distanza — ed è esteso alle corsie di emergenza e alle piazzole. Art. 176, comma 8: il triangolo a 100 m serve se il veicolo non può essere spostato sulla corsia di emergenza, se si ferma in tratti privi di tali spazi, oppure sulla banchina di notte o con visibilità limitata quando le luci di posizione sono inefficienti. Nella situazione descritta — giorno, visibilità buona, corsia di emergenza, luci di posizione funzionanti — il triangolo non è richiesto; il giubbotto resta la scelta prudente.
  - Normattiva art. 162: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art162>
  - Normattiva art. 176: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art176>
- **S34 — primo soccorso a un motociclista.** Art. 189 CdS: obbligo di fermarsi e prestare assistenza in caso di incidente. Indicazioni di primo soccorso: mettere in sicurezza la scena, chiamare il 112, non spostare l’infortunato senza necessità, non somministrare bevande, non togliere il casco salvo necessità indispensabile per le vie aeree e secondo le istruzioni dell’operatore. Il testo evita sia la rimozione indiscriminata del casco sia lo spostamento non necessario.
  - Normattiva art. 189: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art189>
  - Ministero della Salute, 112/118 e primo soccorso: <https://www.salute.gov.it/new/it/tema/112-118-e-pronto-soccorso/il-numero-118-e-il-numero-di-emergenza-unico-europeo-112>

## Compatibilità e persistenza

- Nessuna modifica allo schema di `gdl.state.v1`, a `questionStats`, `scenarioStats`, `topicStats`, `sessions`, export o import.
- `scenarioSummary` è una funzione derivata: i vecchi salvataggi senza `scenarioStats` restituiscono zeri e `accuracy: null`.
- `readiness()` non è stata modificata: continua a usare moduli, precisione delle domande ed esami.
- Gli scenari continuano ad aggiornare `scenarioStats` e `topicStats`; la precisione generale delle domande resta separata.
- I nuovi scenari non richiedono migrazioni: chi ha già progressi conserva tutto.
- F0 non aggiunge campi di pianificazione agli scenari.

## Esito accessibilità

Violazioni **serious** o **critical**: **0** su tutte le route testate, in tema chiaro e scuro, inclusa la nuova vista Progressi con il grafico a quattro tipologie.

Restano attive le correzioni delle versioni precedenti: contrasto di feedback, badge, toast e callout; nomi accessibili per barre di avanzamento, brand, card dei segnali e schemi SVG; tabelle scorrevoli raggiungibili da tastiera; immagini dell’esame caricate in modo lazy.

## Esito performance

Misura locale su Chromium headless, viewport mobile, server Python senza compressione:

| Metrica | Valore |
|---|---:|
| DOMContentLoaded | 123 ms locale · 120 ms CI |
| Richieste iniziali | 81 |
| Payload iniziale | 6.097 KB |
| Richieste esterne | 0 |
| Immagini senza `alt` | 0 |

La voce più pesante è `data/quizzes/official.json` (circa 4,8 MB non compressi). Su GitHub Pages/Vercel la compressione HTTP riduce il trasferimento; dopo il primo caricamento la banca è nel precache e l’app funziona offline.

## File principali modificati nella 2.0.3

- `assets/js/core/stats.js`
- `assets/js/views/dashboard.js`
- `assets/js/views/progress.js`
- `assets/css/base.css`
- `assets/css/views.css`
- `data/scenarios/scenarios.json`
- `tests/stats.test.js`
- `tests/scenarios.test.js`
- `tools/e2e.mjs`
- `README.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/quality-report.md`, `docs/audit-2.0.3.md`, `docs/pwa-ios-verification.md`
- `.github/workflows/pages.yml`, `tools/build_site.mjs`, `.gitignore`
- `package.json`, `package-lock.json`, `data/config/app.json`, `service-worker.js`

## Problemi aperti e limiti

- La suite E2E usa Chromium, non Safari iOS. La verifica su iPhone/iPad fisico resta descritta in [`pwa-ios-verification.md`](pwa-ios-verification.md) e **non è dichiarata superata**.
- I tempi misurati sono locali e non sostituiscono Lighthouse o dati reali di rete su dispositivo.
- La banca ufficiale viene caricata all’avvio: un caricamento differito resta un possibile miglioramento futuro.
- F0 è una scelta deliberata: il ripasso degli scenari resta manuale, senza SRS.
- I 34 scenari sono didattici e non sostituiscono il listato ministeriale.
