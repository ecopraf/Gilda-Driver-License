# Audit 2.6.0 — L04 e L06 verificate integralmente

Data: 19 dicembre 2026
Branch: `main`

## Obiettivo

Continuare la riduzione dello strato sintetico con i due moduli più grandi ancora a confronto automatico: **L04 — Segnali di divieto** (495 quesiti) e **L06 — Segnali di obbligo** (429 quesiti).

## Risultato

| Livello | Domande | Note |
|---|---:|---|
| `verified` | **3.116** | L04 e L06 interamente verificati |
| `synthetic` / `retrieval` | **3.895** | Confronto con affermazioni corrette del listato |
| `synthetic` / `module-link` | **0** | Nessun ripasso guidato |
| **Totale** | **7.011** | Copertura completa |

L04 e L06 passano da 21 e 27 spiegazioni verificate a **495 e 429**: non hanno più voci sintetiche. I moduli interamente verificati sono ora **7**: L02, L04, L06, L09, L14, L17 e L18.

## Copertura per modulo

| Modulo | Domande | Verificate | Sintetiche |
|---|---:|---:|---:|
| L01 | 489 | 34 | 455 |
| L02 | 660 | 660 | 0 |
| L03 | 241 | 7 | 234 |
| L04 | 495 | 495 | 0 |
| L05 | 164 | 8 | 156 |
| L06 | 429 | 429 | 0 |
| L07 | 269 | 8 | 261 |
| L08 | 273 | 4 | 269 |
| L09 | 586 | 586 | 0 |
| L10 | 180 | 6 | 174 |
| L11 | 257 | 2 | 255 |
| L12 | 269 | 10 | 259 |
| L13 | 251 | 12 | 239 |
| L14 | 133 | 133 | 0 |
| L15 | 161 | 7 | 154 |
| L16 | 96 | 1 | 95 |
| L17 | 69 | 69 | 0 |
| L18 | 342 | 342 | 0 |
| L19 | 332 | 88 | 244 |
| L20 | 176 | 12 | 164 |
| L21 | 288 | 72 | 216 |
| L22 | 120 | 43 | 77 |
| L23 | 382 | 42 | 340 |
| L24 | 271 | 31 | 240 |
| L25 | 78 | 15 | 63 |

## Metodo

1. Raggruppare le domande per **immagine ufficiale**.
2. Scegliere il quesito VERO più descrittivo del segnale.
3. Per i gruppi con solo domande FALSO o con descrizioni non letterali, scrivere una descrizione manuale verificata.
4. Generare una spiegazione che dichiari VERO/FALSO, riporti il significato del segnale e valuti la frase specifica del quesito.
5. Applicare le voci in `data/quizzes/explanations-verified-additions.json` e rigenerare la banca.

## Controlli automatici

- `npm test`: 163 test superati, 0 falliti.
- `npm run check:explanations`: 7.011 spiegazioni, 0 scoperte, 0 orfane, 0 `module-link`.
- `npm run test:e2e`: route, quiz, esame, scenari, PWA offline, accessibilità e performance.
- Test: tutti i 25 moduli devono avere almeno una spiegazione verificata.
- Deploy GitHub Pages [50539179790](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/50539179790) completato; produzione `2.6.0` con 3.116 verificate e 0 `module-link`.

## Limiti dichiarati

- Le 3.895 spiegazioni sintetiche restano confronti automatici con affermazioni corrette del listato e sono etichettate **da verificare**.
- Le 3.116 spiegazioni verificate sono editoriali, non ministeriali.
- Le spiegazioni L04/L06 derivano dal significato del segnale ricostruito dai quesiti ufficiali e dalla figura; in caso di contestazione vale il testo del Codice della Strada e la figura ministeriale.
- Alcune domande dello stesso gruppo condividono la descrizione del segnale: la frase specifica del quesito resta comunque riportata e valutata.

## Prossimi passi

1. L01 — Definizioni e classificazione delle strade (455 sintetiche).
2. L23 — Patente, documenti e caratteristiche dei veicoli (340 sintetiche).
3. L07 — Segnaletica orizzontale (261 sintetiche).
4. L12 — Norme generali di circolazione (259 sintetiche).
