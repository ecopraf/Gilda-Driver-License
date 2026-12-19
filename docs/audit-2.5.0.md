# Audit 2.5.0 — L02 e L09 verificate integralmente

Data: 19 dicembre 2026
Branch: `main`

## Obiettivo

Ridurre lo strato sintetico partendo dai moduli con più domande: **L02 — Segnali di pericolo** (660 quesiti) e **L09 — Segnali di indicazione** (586 quesiti). Entrambi avevano solo poche spiegazioni verificate e usavano il confronto automatico per quasi tutte le domande.

## Risultato

| Livello | Domande | Note |
|---|---:|---|
| `verified` | **2.240** | L02 e L09 interamente verificati |
| `synthetic` / `retrieval` | **4.771** | Confronto con affermazioni corrette del listato |
| `synthetic` / `module-link` | **0** | Nessun ripasso guidato |
| **Totale** | **7.011** | Copertura completa |

L02 e L09 passano da 14 e 10 spiegazioni verificate a **660 e 586**: non hanno più voci sintetiche.

## Copertura per modulo

| Modulo | Domande | Verificate | Sintetiche |
|---|---:|---:|---:|
| L01 | 489 | 34 | 455 |
| L02 | 660 | 660 | 0 |
| L03 | 241 | 7 | 234 |
| L04 | 495 | 21 | 474 |
| L05 | 164 | 8 | 156 |
| L06 | 429 | 27 | 402 |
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

1. Raggruppare le domande per **immagine ufficiale**: ogni figura corrisponde a un segnale o a un pannello.
2. Scegliere, per ogni gruppo, il quesito VERO più descrittivo (`preannuncia`, `indica`, `preavvisa`, `rappresenta`, `è posto`).
3. Usare quel testo come descrizione del segnale, adattando il soggetto della frase al quesito (`segnale`, `pannello`, `delineatore`, `segnali A/B`).
4. Per i gruppi senza un quesito VERO descrittivo, scrivere una descrizione manuale verificata.
5. Generare una spiegazione per ogni domanda che:
   - dichiari subito VERO o FALSO;
   - riporti il significato del segnale;
   - citi la frase specifica del quesito e spieghi se è corretta o meno.
6. Applicare le voci in `data/quizzes/explanations-verified-additions.json` e rigenerare la banca.

## Controlli automatici

- `npm test`: 163 test superati, 0 falliti.
- `npm run check:explanations`: 7.011 spiegazioni, 0 scoperte, 0 orfane, 0 `module-link`.
- `npm run test:e2e`: route, quiz, esame, scenari, PWA offline, accessibilità e performance.
- Test: tutti i 25 moduli devono avere almeno una spiegazione verificata.
- Deploy GitHub Pages [50502048547](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/50502048547) completato; produzione `2.5.0` con 2.240 verificate e 0 `module-link`.

## Limiti dichiarati

- Le 4.771 spiegazioni sintetiche restano confronti automatici con affermazioni corrette del listato e sono etichettate **da verificare**.
- Le 2.240 spiegazioni verificate sono editoriali, non ministeriali.
- Le spiegazioni L02/L09 derivano dal significato del segnale ricostruito dai quesiti ufficiali e dalla figura; in caso di contestazione vale il testo del Codice della Strada e la figura ministeriale.
- Alcune domande dello stesso gruppo condividono la stessa descrizione del segnale: la frase specifica del quesito resta comunque riportata e valutata.

## Prossimi passi

1. L04 — Segnali di divieto (474 sintetiche).
2. L01 — Definizioni e classificazione delle strade (455 sintetiche).
3. L06 — Segnali di obbligo (402 sintetiche).
4. L23 — Patente, documenti e caratteristiche dei veicoli (340 sintetiche).
