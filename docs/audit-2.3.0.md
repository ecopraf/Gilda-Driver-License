# Audit 2.3.0 — Spiegazioni verificate per i moduli residui

Data: 19 dicembre 2026
Branch: `main`

## Obiettivo

Eliminare i 474 ripassi guidati della 2.2.0, cioè i quesiti ufficiali che non avevano ancora una spiegazione specifica e rimandavano al modulo. La 2.3.0 li sostituisce con spiegazioni editoriali verificate, senza modificare la risposta VERO/FALSO ufficiale e senza presentarle come contenuti ministeriali.

## Risultato

| Livello | Domande | Note |
|---|---:|---|
| `verified` | 676 | 202 storiche L14/L17 + 474 nuove |
| `synthetic` / `retrieval` | 6.335 | Confronto con affermazioni corrette del listato |
| `synthetic` / `module-link` | 0 | Nessun ripasso guidato residuo |
| **Totale** | **7.011** | Copertura completa |

Le 474 nuove spiegazioni sono conservate in `data/quizzes/explanations-verified-additions.json` e vengono applicate dal generatore `tools/generate_explanations.py`. In questo modo le aggiunte sono riproducibili e non vengono sovrascritte alla rigenerazione dello strato sintetico.

## Copertura per modulo

| Modulo | Domande | Verificate | Sintetiche |
|---|---:|---:|---:|
| L01 | 489 | 34 | 455 |
| L02 | 660 | 14 | 646 |
| L03 | 241 | 7 | 234 |
| L04 | 495 | 21 | 474 |
| L05 | 164 | 8 | 156 |
| L06 | 429 | 27 | 402 |
| L07 | 269 | 8 | 261 |
| L08 | 273 | 4 | 269 |
| L09 | 586 | 10 | 576 |
| L10 | 180 | 6 | 174 |
| L11 | 257 | 2 | 255 |
| L12 | 269 | 10 | 259 |
| L13 | 251 | 12 | 239 |
| L14 | 133 | 133 | 0 |
| L15 | 161 | 7 | 154 |
| L16 | 96 | 1 | 95 |
| L17 | 69 | 69 | 0 |
| L18 | 342 | 0 | 342 |
| L19 | 332 | 88 | 244 |
| L20 | 176 | 12 | 164 |
| L21 | 288 | 72 | 216 |
| L22 | 120 | 43 | 77 |
| L23 | 382 | 42 | 340 |
| L24 | 271 | 31 | 240 |
| L25 | 78 | 15 | 63 |

L18 resta interamente sul confronto con il listato: non aveva voci `module-link` e non è stato incluso in questo lotto. È il candidato naturale per il prossimo passaggio a `verified`.

## Metodo editoriale

1. Estrarre i 474 quesiti con metodo `module-link`.
2. Leggere testo, risposta ufficiale, modulo e riferimenti normativi.
3. Scrivere una spiegazione specifica che motivi il VERO/FALSO, senza introdurre nuove risposte.
4. Usare i riferimenti del modulo (`Codice della Strada`, D.P.R. 495/1992 e fonti istituzionali).
5. Applicare le aggiunte nel generatore, preservando le 202 voci storiche.
6. Verificare copertura, orfani, lunghezza minima, presenza dei riferimenti e integrità della risposta.

## Interfaccia

- Le 676 voci `verified` mostrano **Spiegazione didattica** con badge **non ministeriale** e riferimenti normativi.
- Le 6.335 voci `synthetic` mostrano **Spiegazione sintetica · da verificare**.
- Il ramo **Ripasso guidato** resta nel codice come fallback tecnico, ma non è più raggiunto dai dati 2.3.0.
- La sezione **Impostazioni → Banca dati** mostra i nuovi conteggi e zero ripassi guidati.

## Controlli automatici

- `npm test`: 163 test superati, 0 falliti.
- `npm run check:explanations`: 7.011 spiegazioni, 0 scoperte, 0 orfane, 0 `module-link`.
- `npm run test:e2e`: route, quiz, esame, scenari, PWA offline, accessibilità e performance.
- Deploy GitHub Pages [50467815165](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/50467815165) completato; produzione `2.3.0` con 676 verificate e 0 `module-link`.
- Il test E2E sulle spiegazioni usa ora una voce sintetica e una voce verificata di L06.

## Limiti dichiarati

- Le 6.335 spiegazioni sintetiche restano confronti automatici con affermazioni corrette del listato e sono etichettate **da verificare**.
- Le 676 spiegazioni verificate sono editoriali, non ministeriali: non sostituiscono il manuale di autoscuola né una revisione normativa professionale.
- L18 non ha ancora spiegazioni verificate specifiche; i suoi 342 quesiti usano il confronto con il listato.
- I riferimenti normativi sono quelli del modulo; per i casi più specifici resta valido il rinvio al Codice della Strada e al Regolamento.

## Prossimi passi

1. Portare a `verified` le 342 domande di L18.
2. Ridurre progressivamente le 6.335 sintetiche, partendo dai moduli con più quesiti e dai punteggi di corrispondenza più bassi.
3. Mantenere il controllo `npm run check:explanations` nella pipeline prima del deploy.
