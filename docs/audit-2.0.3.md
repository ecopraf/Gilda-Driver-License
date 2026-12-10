# Audit 2.0.3 — reliability, analytics e copertura

Data: **10 dicembre 2026**.
Baseline: `a7e3cb2` (`main`, versione 2.0.2).
Branch di lavoro: `feature/2.0.3-quality-improvements`.

Questo documento separa ciò che è stato verificato e corretto da ciò che richiede una decisione prima di modificare statistiche o banca scenari.

## Esito sintetico

| Area | Stato | Note |
|---|---|---|
| A. Tracciabilità banca ministeriale | **Corretto** | Metadati pagina/PDF/verifica distinti; confronto reale eseguito |
| B. Precisione S31 | **Corretto** | Aggiunta esplicita della categoria M1 e test |
| C. Statistiche quiz/scenari | **Proposta, non implementata** | Richiede approvazione: cambia etichette e aggiunge metriche |
| D. Grafico sessioni | **Proposta, non implementato** | Richiede approvazione: cambia resa visiva |
| E. Copertura scenari | **Analisi, nessun nuovo scenario** | 3 candidati motivati, da approvare |
| F. Ripasso scenari | **Proposta, non implementata** | Rischio regressione; richiede approvazione |
| G. E2E in CI | **Implementato nel workflow** | Unit + E2E + build prima del deploy |
| H. Checklist iOS | **Aggiornata** | Distingue automatico, manuale e da eseguire |
| I. Audit contenuti | **Eseguito sui 31 scenari** | Nessuna nuova criticità oltre a S31/M1 |
| L. Documentazione | **Aggiornata come bozza 2.0.3** | Versione applicativa non ancora dichiarata 2.0.3 |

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

Il numero di 7.011 quesiti è quindi verificato, non dichiarato. La distinzione tra data pagina (30/10/2026), data PDF (29/10/2026) e data verifica (10/12/2026) è ora esplicita.

## B. S31 — categoria M1

Lo scenario ora dice:

> Valuti due autovetture ipotetiche di categoria M1...

e la spiegazione parla di “veicoli di categoria M1”. I calcoli restano:

- Auto A: 100 kW / 1,4 t ≈ 71,4 kW/t, 100 kW → ammessa.
- Auto B: 110 kW / 1,5 t ≈ 73,3 kW/t, ma 110 kW > 105 kW → non ammessa.

Aggiunto un test che richiede “categoria M1” nella situazione e nella spiegazione.

## C. Statistiche: proposta da approvare

### Situazione attuale verificata

- `overallAccuracy(state)` usa `questionStats`, alimentato da quiz, mini quiz dei moduli ed esami. **Non include gli scenari.**
- Gli scenari aggiornano `scenarioStats` e `topicStats` tramite `recordScenarioAnswer`; partecipano quindi agli argomenti, ma non alla precisione delle domande.
- `readiness()` usa: moduli completati (40%), precisione delle domande (40%), simulazioni recenti (20%). Gli scenari non entrano nella precisione quiz.
- La Dashboard mostra “Risposte corrette” con hint “Media complessiva”: è ambiguo, perché non include gli scenari.
- Progressi mostra “Precisione” con `${answered} risposte`: anche qui non è chiaro l’universo di riferimento.
- La card “Scenari” mostra il numero di sessioni, non il numero di scenari distinti completati.

### Proposta minima, senza cambiare la logica didattica

1. Rinominare le etichette in **“Precisione sulle domande”** con hint **“Quiz, mini quiz ed esami · scenari esclusi”**.
2. Mantenere `overallAccuracy` invariata: nessun scenario nella precisione delle domande.
3. Aggiungere una funzione pura `scenarioSummary(state, totalScenarios)`:
   - `seen`: risposte date;
   - `correct`, `wrong`;
   - `accuracy`: `correct / seen`, `null` se `seen === 0`;
   - `completed`: scenari distinti con `seen > 0`;
   - `remaining`: `totalScenarios - completed`.
4. Mostrare questi valori nella card Scenari di Dashboard e in una card dedicata di Progressi.
5. Non usare il numero di sessioni come numero di scenari completati.
6. Aggiungere test per: nessuna sessione, solo quiz, solo scenari, storico misto, dati incompleti, denominatori zero.

Questa proposta non cancella dati, non cambia il formato dello storage e non modifica `readiness()`.

## D. Grafico sessioni: proposta da approvare

Il grafico in `assets/js/views/progress.js` usa `sessionTrend(state, 12)`, che include quiz, esami, esami personalizzati e scenari, ma disegna una sola linea e una sola area. Le tipologie non sono riconoscibili.

Proposta conservativa:

- mantenere una sola sequenza cronologica e la linea complessiva;
- colorare i punti per tipologia (Quiz, Esame ministeriale, Esame personalizzato, Scenari);
- aggiungere legenda accessibile con gli stessi colori;
- includere la tipologia nel `<title>` del punto e nell’`aria-label`;
- su mobile, mantenere la legenda in due righe e le etichette data ogni due punti;
- non introdurre librerie grafiche.

In alternativa, se la legenda rende il grafico troppo denso, aggiungere filtri per tipologia. Non è stata implementata nessuna delle due varianti.

## E. Copertura scenari: analisi e candidati

### Matrice attuale

31 scenari su 25 argomenti:

| Scenario per argomento | Argomenti | Totale |
|---|---|---:|
| 3 | guida-sicura (S08, S17, S23) | 1 |
| 2 | distanza (S06, S16), incroci (S02, S15), sicurezza (S09, S10), documenti (S18, S31) | 4 |
| 1 | strade, pericolo, precedenza-segnali, divieto, sosta, obbligo, orizzontale, semafori, indicazione, cantieri, pannelli, norme, velocita, sorpasso, direzione, precedenza, ingombro, luci, equipaggiamento, ambiente | 20 |

### Lacune prioritarie

- **Luci/visibilità**: S13 copre la galleria, non la nebbia o il retronebbia.
- **Primo soccorso**: S17 copre il comportamento dopo un incidente, non gli interventi immediati.
- **Emergenza in autostrada**: nessuno scenario su avaria, corsia di emergenza, triangolo e giubbotto.
- **Sorpasso**: S05 copre il ciclista; S28 copre la linea continua, ma non esiste uno scenario che unisca linea continua e distanza laterale.
- **Velocità**: S07 copre i limiti dei neopatentati; manca un caso di velocità ridotta con pioggia o scarsa visibilità.

### Candidati proposti (non implementati)

| ID | Argomento / modulo | Titolo | Valore didattico | Risposta corretta proposta |
|---|---|---|---|---|
| S32 | luci / L20 | Nebbia fitta in autostrada | Anabbaglianti, retronebbia solo con visibilità < 50 m, divieto di abbaglianti, velocità e distanza | A |
| S33 | guida-sicura / L24 | Avaria in corsia di emergenza | Quattro frecce, giubbotto prima di scendere, triangolo a 100 m quando richiesto, chiamata al 112 | B |
| S34 | guida-sicura / L24 | Motociclista a terra | Chiamare il 112, mettere in sicurezza, non togliere il casco se non indispensabile, non somministrare bevande | C |

Le tre risposte corrette proposte porterebbero la distribuzione da 10/10/11 a 11/11/12, mantenendo l’equilibrio. Prima di implementarle vanno verificati i dettagli normativi e il testo delle alternative.

## F. Ripasso scenari: proposta da approvare

`scenarioStats` conserva `seen`, `correct`, `wrong`, `lastSeen`, `lastCorrect` e `lastChoice`, ma non un intervallo di ripasso. Il ripasso attuale degli scenari è manuale: il riepilogo permette di ripetere solo gli scenari sbagliati nella sessione appena conclusa.

Proposta semplice, se approvata:

- aggiungere a `scenarioStats` un campo `dueAt` o `nextReviewAt`, con migrazione retrocompatibile;
- risposta errata: prossima revisione a breve (per esempio 10 minuti);
- risposta corretta dopo errore: intervallo crescente (1 giorno, 3 giorni, 7 giorni);
- risposta corretta ripetuta: intervallo più lungo;
- scenario mai affrontato: resta nella lista di apprendimento;
- nessuna duplicazione nella stessa sessione.

Non è un sistema SRS completo e non va implementato senza test di migrazione e senza verificare l’impatto su esportazione/importazione. Per questo resta **rinviato**.

## G. E2E nella pipeline

Prima della modifica, `.github/workflows/pages.yml` eseguiva solo `npm test`; `npm run test:e2e` era presente nel repository ma non nella CI.

Modifiche implementate:

- `npm ci`;
- `npm test`;
- `npx playwright-core install --with-deps chromium`;
- `npm run test:e2e`;
- `npm run build` per creare `dist/`;
- deploy con `needs: test` e condizione `github.ref == 'refs/heads/main'`, così un `workflow_dispatch` su un branch esegue i test ma non pubblica.

Il runner E2E ora usa anche `chromium.executablePath()` come fallback, oltre ai percorsi di sistema. La build statica è in `tools/build_site.mjs` e produce `dist/` escludendo test e strumenti.

Verifica reale: run GitHub Actions [48511179918](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/48511179918) del 10/12/2026. Il job `test` è passato in 1m42s (installazione dipendenze, 146 test, installazione Chromium, E2E completo). Il job `deploy` è stato saltato correttamente perché il branch non è `main`.

## H. Checklist iPhone/iPad

Aggiornata `docs/pwa-ios-verification.md`:

- separazione tra verifiche automatiche, manuali e “Da eseguire”;
- 18 controlli manuali, inclusi sospensione, blocco schermo, tastiera virtuale, rotazione, safe area, aggiornamento service worker e backup;
- conteggio precache corretto a 1.156 risorse;
- nessun controllo manuale dichiarato superato senza dispositivo fisico.

## I. Audit contenuti

Revisione dei 31 scenari, delle alternative, delle spiegazioni, dei collegamenti ai moduli e dei riferimenti normativi. Non sono emerse nuove contraddizioni oltre a S31/M1. S05 e S06 restano corretti secondo la 2.0.2. I candidati E non sono stati inseriti, quindi non ci sono nuovi testi da validare.

## L. Documentazione e versione

Aggiornati README, quality report, checklist iOS e questo audit. La versione applicativa resta **2.0.2** finché C, D, E e F non vengono approvati e implementati: dichiarare 2.0.3 ora sarebbe prematuro. La bozza di changelog è in `CHANGELOG.md`.

## Decisioni richieste prima del merge

1. Approvare o modificare le etichette e le metriche separate della sezione C.
2. Scegliere tra punti colorati con legenda e filtri per il grafico della sezione D.
3. Approvare i tre candidati S32–S34 o indicare quali implementare.
4. Decidere se il ripasso scenari della sezione F entra nella 2.0.3 o resta rinviato.

Nessun merge su `main`, nessun deploy e nessun bump a 2.0.3 sono stati eseguiti.
