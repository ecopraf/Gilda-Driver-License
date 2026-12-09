# Report qualità — versione 2.0.0

Data: **9 dicembre 2026**.

## Comandi

```bash
npm test          # test logici e statici con node:test
npm run test:e2e  # browser end-to-end, accessibilità e performance
```

## Test automatici

`npm test` copre logica dei quiz, estrazione senza duplicati, valutazione dell’esame, timer, storage, import/export, ripasso programmato, fragilità, scenari, errori ricorrenti, esame personalizzato, integrità dei contenuti, manifest, service worker e budget di performance. Risultato: **136 test superati, 0 falliti**.

`npm run test:e2e` avvia un server statico e usa Chromium headless per verificare:

- tutte le route principali su viewport mobile, con controllo di overflow e schermate vuote;
- layout desktop con sidebar e senza tabbar;
- quiz rapido completo: 5 domande, feedback, provenienza, spiegazione, riepilogo e salvataggio;
- esame completo: 30 domande, timer che avanza, ripresa dopo reload, consegna, esito e salvataggio;
- scenari: cinque situazioni, feedback, spiegazione e salvataggio;
- esame personalizzato: 10 domande, timer, esito e salvataggio separato;
- modalità offline dopo il precache del service worker;
- performance del primo caricamento e assenza di richieste esterne;
- accessibilità WCAG 2.1 A/AA con axe-core su 13 route, in tema chiaro e scuro.

## Esito accessibilità

Violazioni **serious** o **critical**: **0** su tutte le route testate.

Correzioni applicate in questa versione:

- contrasto del feedback degli scenari e delle alternative non scelte;
- contrasto dei badge, dei toast, dei callout, dei pulsanti di pericolo e delle etichette attive;
- nomi accessibili per le barre di avanzamento;
- nome accessibile del brand e delle card dei segnali, senza mismatch tra testo visibile e nome calcolato;
- etichetta accessibile per gli schemi SVG;
- tabelle scorrevoli raggiungibili da tastiera;
- immagini dell’esame caricate in modo lazy e decodificate in modo asincrono.

## Esito performance

Misura locale su Chromium headless, viewport mobile, server Python senza compressione:

| Metrica | Valore |
|---|---:|
| DOMContentLoaded | 136 ms |
| Richieste iniziali | 80 |
| Payload iniziale | 6.068 KB |
| Richieste esterne | 0 |
| Immagini senza `alt` | 0 |

La voce più pesante è `data/quizzes/official.json` (circa 4,8 MB non compressi). Su GitHub Pages/Vercel la compressione HTTP riduce il trasferimento; dopo il primo caricamento la banca è nel precache e l’app funziona offline.

## Limiti

- La suite E2E usa Chromium, non Safari iOS. La verifica su iPhone/iPad fisico è descritta in [`pwa-ios-verification.md`](pwa-ios-verification.md).
- I tempi misurati sono locali e non sostituiscono i dati reali di rete o Lighthouse su dispositivo.
- La banca ufficiale viene caricata all’avvio: un caricamento differito è un possibile miglioramento futuro, ma richiede di separare i metadati dalle 7.011 domande.
