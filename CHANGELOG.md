# Changelog

## 2.0.3 — in preparazione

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

### In attesa di approvazione

- Metriche separate quiz/scenari.
- Legenda e colori per tipologia nel grafico sessioni.
- Eventuali nuovi scenari S32–S34.
- Ripasso programmato degli scenari.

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
