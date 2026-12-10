# Report qualità — versione 2.0.2 e audit 2.0.3

Data: **10 dicembre 2026**.

## Stato 2.0.3 (bozza, non pubblicata)

La 2.0.3 è in preparazione sul branch `feature/2.0.3-quality-improvements`. Sono già stati eseguiti:

- verifica della pagina ministeriale e dei due PDF A/B (corrente 29/10/2026 e storico `210926` 17/09/2026);
- confronto completo con `tools/verify_official_pdf.py`: 7.011 domande, 0 differenze;
- metadati distinti in `data/quizzes/official.json`;
- precisazione della categoria M1 nello scenario S31 e test dedicato;
- E2E, accessibilità e build nella pipeline GitHub Actions (run 48510773604, job test superato);
- checklist iOS aggiornata e audit in `docs/audit-2.0.3.md`.

Restano in attesa di approvazione: metriche separate quiz/scenari, legenda del grafico sessioni, eventuali scenari S32–S34 e ripasso programmato degli scenari. La versione applicativa non è ancora stata portata a 2.0.3.

## Comandi

```bash
npm test          # test logici e statici con node:test
npm run test:e2e  # browser end-to-end, accessibilità e performance
```

## Test automatici

`npm test` copre logica dei quiz, estrazione senza duplicati, valutazione dell’esame, timer, storage, import/export, ripasso programmato, fragilità, scenari, errori ricorrenti, esame personalizzato, integrità dei contenuti, manifest, service worker e budget di performance.

Risultato: **146 test superati, 0 falliti**.

Aggiunti o aggiornati nella 2.0.2:

- 31 scenari, identificativi `a/b/c` coerenti, tre alternative per scenario e nessun ID duplicato;
- distribuzione delle risposte corrette: 10 A, 10 B, 11 C;
- mescolamento delle alternative senza mutare la banca né la risposta corretta;
- regressioni su S05 (ciclisti, 1,5 m su tutte le strade), S06 (100 m non generali, spazio di arresto) e S31 (75 kW/t e 105 kW);
- coerenza dei moduli 14, 15 e 23 con le correzioni normative;
- soglia personalizzata 1/2/3 errori per 10/20/30 domande, più casi adattati;
- verifica che 10 domande con 1 errore siano superate e con 2 errori no.

`npm run test:e2e` avvia un server statico e usa Chromium headless per verificare:

- tutte le route principali su viewport mobile, con controllo di overflow e schermate vuote;
- layout desktop con sidebar e senza tabbar;
- quiz rapido completo: 5 domande, feedback, provenienza, spiegazione, riepilogo e salvataggio;
- esame completo: 30 domande, timer che avanza, ripresa dopo reload, consegna, esito e salvataggio;
- scenari: cinque situazioni, una risposta corretta e una errata, spiegazione, riepilogo, ripetizione degli scenari sbagliati e salvataggio delle due sessioni;
- esame personalizzato: soglie mostrate per 10/20/30 domande, 10 domande, timer, esito e salvataggio separato;
- modalità offline dopo il precache del service worker;
- performance del primo caricamento e assenza di richieste esterne;
- accessibilità WCAG 2.1 A/AA con axe-core su 13 route, in tema chiaro e scuro.

Esito E2E locale del 10 dicembre 2026: **tutti i controlli superati**, con 1.156 risorse in precache.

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

Verifica effettuata il **9 dicembre 2026** sulle fonti istituzionali:

- **Art. 148, comma 9-bis, Codice della Strada**, come sostituito dalla **Legge 25 novembre 2024, n. 177**: il sorpasso dei velocipedi richiede un adeguato distanziamento laterale e, ove le condizioni della strada lo consentano, almeno 1,5 metri. La formulazione non limita la regola alle strade extraurbane.
  - Normattiva: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art148>
- **Art. 149, commi 1 e 2, Codice della Strada**: la distanza di sicurezza deve garantire l’arresto tempestivo; i 100 m valgono fuori dai centri abitati quando il divieto di sorpasso riguarda solo alcune categorie di veicoli, tra quei veicoli, e non sulle strade con due o più corsie per senso di marcia. Non sono un minimo generale per tutte le autovetture.
  - Normattiva: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art149>
- **Art. 117, comma 2-bis, Codice della Strada**, modificato dall’**art. 7 della Legge 177/2024**: per le patenti B conseguite dal **14 dicembre 2024**, nei primi tre anni, limite di **75 kW/t** di potenza specifica e, per i veicoli **M1** anche elettrici o ibridi plug-in, limite massimo di **105 kW**. Restano i limiti di velocità di 100 km/h in autostrada e 90 km/h sulle extraurbane principali. Sono previste le eccezioni per i veicoli al servizio di persone invalide e per l’istruttore a fianco.
  - Gazzetta Ufficiale, Legge 177/2024, art. 7: <https://www.gazzettaufficiale.it/atto/serie_generale/caricaArticolo?art.codiceRedazionale=24G00199&art.dataPubblicazioneGazzetta=2024-11-29&art.flagTipoArticolo=0&art.idArticolo=7&art.idGruppo=3&art.idSottoArticolo=1&art.idSottoArticolo1=10&art.progressivo=0&art.versione=1>
  - Normattiva, art. 117: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art117>
- Comunicato MIT del 14 dicembre 2024 sull’entrata in vigore della Legge 177/2024: <https://www.mit.gov.it/comunicazione/news/sicurezza-stradale-e-vigore-il-decreto-con-modifiche-al-codice-della-strada>

## Modifiche della 2.0.2

- **Scenari**: 31 situazioni; risposte corrette distribuite 10 A, 10 B, 11 C; alternative mescolate a ogni sessione con identificativi originali conservati per risposta, spiegazione e statistiche.
- **S05**: regola dei 1,5 m applicata a tutte le strade, non solo alle extraurbane.
- **S06**: eliminata l’affermazione dei 100 m come minimo generale; spiegati distanza di sicurezza, spazio di frenata, spazio di arresto e regola pratica dei secondi.
- **S31**: nuovo scenario sui limiti di potenza dei neopatentati B dal 14/12/2024, con due auto ipotetiche e calcolo del rapporto kW/t.
- **Moduli 14, 15 e 23**: corretti o integrati per non contraddire gli scenari e le norme vigenti.
- **Esame personalizzato**: soglia centralizzata `customExamMaxErrors`; 1 errore su 10 domande, 2 su 20, 3 su 30; interfaccia, runner e riepilogo mostrano la soglia applicata. La simulazione ministeriale resta invariata: 30 domande, 20 minuti, massimo 3 errori.
- **Compatibilità**: nessuna modifica alla banca ministeriale, al formato dei dati salvati o al conteggio delle simulazioni ministeriali; le prove personalizzate restano `custom-exam`.

## Esito accessibilità

Violazioni **serious** o **critical**: **0** su tutte le route testate, in tema chiaro e scuro.

Restano attive le correzioni delle versioni precedenti: contrasto di feedback, badge, toast e callout; nomi accessibili per barre di avanzamento, brand, card dei segnali e schemi SVG; tabelle scorrevoli raggiungibili da tastiera; immagini dell’esame caricate in modo lazy.

## Esito performance

Misura locale su Chromium headless, viewport mobile, server Python senza compressione:

| Metrica | Valore |
|---|---:|
| DOMContentLoaded | 141 ms |
| Richieste iniziali | 80 |
| Payload iniziale | 6.078 KB |
| Richieste esterne | 0 |
| Immagini senza `alt` | 0 |

La voce più pesante è `data/quizzes/official.json` (circa 4,8 MB non compressi). Su GitHub Pages/Vercel la compressione HTTP riduce il trasferimento; dopo il primo caricamento la banca è nel precache e l’app funziona offline.

## File principali modificati

- `data/scenarios/scenarios.json`
- `assets/js/core/scenarios.js`
- `assets/js/views/scenarios.js`
- `assets/js/core/exam.js`
- `assets/js/views/custom-exam.js`
- `assets/js/views/exam-runner.js`
- `assets/js/views/exam.js`
- `data/lessons/14.json`, `data/lessons/15.json`, `data/lessons/23.json`
- `tests/scenarios.test.js`, `tests/custom-exam.test.js`
- `tools/e2e.mjs`
- `README.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/quality-report.md`, `docs/audit-2.0.3.md`, `docs/pwa-ios-verification.md`
- `.github/workflows/pages.yml`, `tools/build_site.mjs`, `tools/e2e.mjs`, `.gitignore`
- `package.json`, `package-lock.json`, `data/config/app.json`, `service-worker.js`

## Problemi aperti e limiti

- La suite E2E usa Chromium, non Safari iOS. La verifica su iPhone/iPad fisico resta descritta in [`pwa-ios-verification.md`](pwa-ios-verification.md).
- I tempi misurati sono locali e non sostituiscono Lighthouse o dati reali di rete su dispositivo.
- La banca ufficiale viene caricata all’avvio: un caricamento differito resta un possibile miglioramento futuro.
- Non sono state trovate altre contraddizioni normative nei 31 scenari; i contenuti restano didattici e non sostituiscono il listato ministeriale.
- Le proposte C–F dell’audit 2.0.3 non sono state implementate: attendono approvazione prima di modificare statistiche, grafico o banca scenari.
