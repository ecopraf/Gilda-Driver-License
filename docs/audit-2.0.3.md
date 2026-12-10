# Audit 2.0.3 — reliability, analytics e copertura

Data: **10 dicembre 2026**.
Baseline: `a7e3cb2` (`main`, versione 2.0.2).
Branch di lavoro: `feature/2.0.3-quality-improvements`.

Questo documento registra le verifiche eseguite, le decisioni approvate e lo stato finale della 2.0.3.

## Esito sintetico

| Area | Stato | Note |
|---|---|---|
| A. Tracciabilità banca ministeriale | **Corretto** | Metadati pagina/PDF/verifica distinti; confronto reale eseguito |
| B. Precisione S31 | **Corretto** | Aggiunta esplicita della categoria M1 e test |
| C. Statistiche quiz/scenari | **Implementato C1** | Etichette chiare, `scenarioSummary`, card separata; `readiness()` invariata |
| D. Grafico sessioni | **Implementato D1** | Punti colorati per quattro tipologie, legenda, tooltip, descrizione accessibile |
| E. Copertura scenari | **Implementato E1** | S32, S33 e S34 aggiunti; 34 scenari totali |
| F. Ripasso scenari | **Rinviato F0** | Nessun SRS o modifica alla pianificazione |
| G. E2E in CI | **Implementato** | Unit + E2E + build prima del deploy |
| H. Checklist iOS | **Aggiornata** | Distingue automatico, manuale e da eseguire |
| I. Audit contenuti | **Eseguito sui 34 scenari** | Verificati anche i tre nuovi scenari |
| L. Documentazione e deploy | **Completati** | Versione 2.0.3 pubblicata su GitHub Pages |

## A. Tracciabilità della banca ministeriale

### Verifica eseguita

La pagina ufficiale <https://www.ilportaledellautomobilista.it/web/portale-automobilista/listati-quiz-patenti> riporta `aggiornamento: 30-10-2026`. Il link italiano A/B corrente punta a `Conseguimento A-B Italiano.pdf`; il PDF ha metadati di creazione/modifica **29/10/2026**, 586 pagine e 7.011 quesiti.

È stato scaricato anche il PDF storico `210926_Conseguimento A-B italiano.pdf`, con metadati **17/09/2026**. I due PDF hanno lo stesso testo normalizzato (SHA-256 del testo estratto: `93dd93bc63b437b181eb5facea8eccf21cf6c076d88a344ef54d79c42512ce96`) e lo stesso numero di pagine.

Confronto con `tools/verify_official_pdf.py`:

| Controllo | PDF corrente 29/10/2026 | PDF storico 210926 |
|---|---:|---:|
| Domande nel JSON | 7.011 | 7.011 |
| Domande lette dal PDF | 7.011 | 7.011 |
| Testi non coincidenti | 0 | 0 |
| Risposte non coincidenti | 0 | 0 |
| Domande mancanti | 0 | 0 |

### Metadati aggiunti a `official.json`

- `sourcePageUpdatedAt`: `2026-10-30`
- `sourceDocument`: `Conseguimento A-B Italiano.pdf`
- `sourceDocumentDate`: `2026-10-29`
- `sourceDocumentUrl`
- `sourceDocumentSha256`
- `sourceDocumentPages`: `586`
- `sourceDocumentQuestions`: `7011`
- `verifiedAt`: `2026-12-10`
- `verification`: conteggi, differenze, PDF precedente e hash

Il numero di 7.011 quesiti è quindi verificato, non dichiarato. La distinzione tra data pagina (30/10/2026), data PDF (29/10/2026) e data verifica (10/12/2026) è esplicita.

## B. S31 — categoria M1

Lo scenario dice:

> Valuti due autovetture ipotetiche di categoria M1...

e la spiegazione parla di “veicoli di categoria M1”. I calcoli restano:

- Auto A: 100 kW / 1,4 t ≈ 71,4 kW/t, 100 kW → ammessa.
- Auto B: 110 kW / 1,5 t ≈ 73,3 kW/t, ma 110 kW > 105 kW → non ammessa.

Aggiunto un test che richiede “categoria M1” nella situazione e nella spiegazione.

## C. Statistiche: C1 implementato

### Prima della modifica

- `overallAccuracy(state)` usava `questionStats`, alimentato da quiz, mini quiz dei moduli ed esami. **Non includeva gli scenari.**
- Gli scenari aggiornavano `scenarioStats` e `topicStats` tramite `recordScenarioAnswer`; partecipavano agli argomenti, ma non alla precisione delle domande.
- `readiness()` usava moduli completati (40%), precisione delle domande (40%) e simulazioni recenti (20%).
- La Dashboard mostrava “Risposte corrette” con hint “Media complessiva”: ambiguo, perché non includeva gli scenari.
- Progressi mostrava “Precisione” con `${answered} risposte`, senza chiarire l’universo di riferimento.
- La card “Scenari” mostrava il numero di sessioni, non gli scenari distinti completati.

### Dopo la modifica

1. Etichette rinominate in **“Precisione sulle domande”** con hint **“Quiz, mini quiz ed esami · scenari esclusi”**.
2. `overallAccuracy` è invariata: nessuno scenario nella precisione delle domande.
3. Aggiunta la funzione pura `scenarioSummary(state, totalScenarios)`:
   - `seen`: risposte date;
   - `correct`, `wrong`;
   - `accuracy`: `correct / seen`, `null` se `seen === 0`;
   - `completed`: scenari distinti con `seen > 0`;
   - `remaining`: `totalScenarios - completed`.
4. I valori sono mostrati nella card Scenari di Dashboard e in una card dedicata di Progressi.
5. Il numero di sessioni non è più usato come numero di scenari completati.
6. Test aggiunti per: nessuna sessione, storico misto, denominatori zero e dati incompleti.

`readiness()` non è stata modificata. Non ci sono migrazioni né modifiche al formato dello storage.

## D. Grafico sessioni: D1 implementato

Il grafico in `assets/js/views/progress.js` usa `sessionTrend(state, 12)`, che include quiz, esami, esami personalizzati e scenari.

Modifiche:

- una sola sequenza cronologica e una sola linea complessiva;
- punti colorati per tipologia: Quiz, Esame ministeriale, Esame personalizzato, Scenari;
- legenda accessibile con gli stessi colori;
- tipologia nel `<title>` del punto e nell’`aria-label` dell’SVG;
- `<desc>` che spiega il significato del grafico;
- etichette data ogni due punti quando le sessioni sono più di otto;
- nessuna libreria grafica aggiunta.

I colori sono token CSS (`--chart-quiz`, `--chart-exam`, `--chart-custom`, `--chart-scenario`) con varianti per il tema scuro.

## E. Copertura scenari: E1 implementato

### Matrice attuale

34 scenari su 25 argomenti:

| Scenario per argomento | Argomenti | Totale |
|---|---|---:|
| 5 | guida-sicura (S08, S17, S23, S33, S34) | 1 |
| 2 | distanza (S06, S16), incroci (S02, S15), sicurezza (S09, S10), documenti (S18, S31), luci (S13, S32) | 5 |
| 1 | strade, pericolo, precedenza-segnali, divieto, sosta, obbligo, orizzontale, semafori, indicazione, cantieri, pannelli, norme, velocita, sorpasso, direzione, precedenza, ingombro, equipaggiamento, ambiente | 19 |

### Nuovi scenari

| ID | Argomento / modulo | Titolo | Risposta corretta |
|---|---|---|---|
| S32 | luci / L20 | Nebbia fitta in autostrada | A |
| S33 | guida-sicura / L24 | Avaria in corsia di emergenza | B |
| S34 | guida-sicura / L24 | Motociclista a terra | C |

La distribuzione passa da **10 A / 10 B / 11 C** a **11 A / 11 B / 12 C**.

### Verifica normativa

- **S32**: art. 153, commi 1 e 8, CdS. Anabbaglianti in caso di nebbia; luce posteriore per nebbia con visibilità inferiore a 50 m, se presente. Gli abbaglianti riflettono sulla nebbia. Il testo non introduce limiti numerici di velocità non previsti.
  - <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art153>
- **S33**: art. 162, comma 4-ter, CdS per giubbotto o bretelle nei casi del comma 1, esteso alle corsie di emergenza e alle piazzole; art. 176, comma 8, per il triangolo a 100 m nei casi previsti. Nella situazione descritta — giorno, visibilità buona, corsia di emergenza, luci di posizione funzionanti — il triangolo non è richiesto. La formulazione pubblicata nella 2.0.3 è stata precisata sul branch `hotfix/s33-normative-correction`.
  - <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art162>
  - <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art176>
- **S34**: art. 189 CdS per l’obbligo di fermarsi e prestare assistenza; indicazioni di primo soccorso per mettere in sicurezza la scena, chiamare il 112, non spostare l’infortunato senza necessità, non somministrare bevande e non togliere il casco salvo necessità indispensabile per le vie aeree e secondo le istruzioni dell’operatore. Il testo evita la rimozione indiscriminata del casco e lo spostamento non necessario.
  - <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art189>
  - <https://www.salute.gov.it/new/it/tema/112-118-e-pronto-soccorso/il-numero-118-e-il-numero-di-emergenza-unico-europeo-112>

## F. Ripasso scenari: F0

`scenarioStats` conserva `seen`, `correct`, `wrong`, `lastSeen`, `lastCorrect` e `lastChoice`, ma non un intervallo di ripasso. Il ripasso attuale degli scenari resta manuale: il riepilogo permette di ripetere solo gli scenari sbagliati nella sessione appena conclusa.

Per la 2.0.3 non viene introdotto alcun campo `dueAt`/`nextReviewAt`, nessuna migrazione e nessuna modifica a export/import. Un eventuale ripasso programmato degli scenari resta una proposta per una versione successiva.

## G. E2E nella pipeline

Prima della modifica, `.github/workflows/pages.yml` eseguiva solo `npm test`; `npm run test:e2e` era presente nel repository ma non nella CI.

Modifiche implementate:

- `npm ci`;
- `npm test`;
- `npx playwright-core install --with-deps chromium`;
- `npm run test:e2e`;
- `npm run build` per creare `dist/`;
- deploy con `needs: test` e condizione `github.ref == 'refs/heads/main'`, così un `workflow_dispatch` su un branch esegue i test ma non pubblica.

Il runner E2E usa anche `chromium.executablePath()` come fallback, oltre ai percorsi di sistema. La build statica è in `tools/build_site.mjs` e produce `dist/` escludendo test e strumenti.

La suite E2E include ora il controllo dei progressi con quattro tipologie di sessione, legenda e accessibilità del grafico. Il deploy non può partire se il job `test` fallisce.

Verifica reale: run GitHub Actions [48530025747](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/48530025747) del 10/12/2026, commit `1c5b359`. Il job `test` è passato con **154 test**, E2E completo e performance CI a 120 ms DCL. Il job `deploy` è stato saltato correttamente perché il branch non è `main`.

## G-bis. Merge e deploy

- PR [#11](https://github.com/ecopraf/Gilda-Driver-License/pull/11) unita con squash commit `0ef8881`.
- Run `main` [48533406117](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/48533406117): job `test` superato, job `deploy` superato.
- Produzione: <https://ecopraf.github.io/Gilda-Driver-License/>.
- Verifica post-deploy: versione `2.0.3`, service worker `2.0.3-369040c27c`, dashboard con “v2.0.3” e “0/34 completati”.

## H. Checklist iPhone/iPad

Aggiornata `docs/pwa-ios-verification.md`:

- separazione tra verifiche automatiche, manuali e “Da eseguire”;
- 18 controlli manuali, inclusi sospensione, blocco schermo, tastiera virtuale, rotazione, safe area, aggiornamento service worker e backup;
- conteggio precache corretto a 1.156 risorse;
- nessun controllo manuale dichiarato superato senza dispositivo fisico.

## I. Audit contenuti

Revisione dei 34 scenari, delle alternative, delle spiegazioni, dei collegamenti ai moduli e dei riferimenti normativi. S05 e S06 restano corretti secondo la 2.0.2; S31 è corretto per la categoria M1; S32, S33 e S34 sono stati aggiunti con verifica normativa dedicata. I nuovi test controllano anche che S34 non suggerisca la rimozione del casco o lo spostamento non necessario.

## L. Documentazione e versione

Aggiornati README, quality report, checklist iOS, CHANGELOG e questo audit. La versione applicativa è **2.0.3** in `package.json`, `package-lock.json`, `data/config/app.json` e `service-worker.js`.

## Controlli finali

1. `npm test`: 154 test superati, 0 falliti.
2. `npm run test:e2e`: tutte le suite superate, inclusa la nuova verifica Progressi.
3. `npm run build`: artefatto statico creato in `dist/`.
4. GitHub Actions run `48530025747`: job `test` superato; `deploy` saltato perché il branch non è `main`.
5. Merge PR #11 e run `main` `48533406117`: test e deploy superati; produzione verificata alla 2.0.3.
6. Verifica manuale iOS: ancora da eseguire su dispositivo fisico.
