# Audit 2.4.0 — Spiegazioni verificate per L18

Data: 19 dicembre 2026
Branch: `main`

## Obiettivo

Completare la copertura verificata con le **342 domande di L18 — Comportamento agli incroci e nelle rotatorie**. Dopo la 2.3.0 restavano le uniche 342 domande senza una spiegazione specifica: usavano tutte il confronto automatico con il listato.

## Risultato

| Livello | Domande | Note |
|---|---:|---|
| `verified` | **1.018** | 202 L14/L17 + 474 moduli residui + 342 L18 |
| `synthetic` / `retrieval` | **5.993** | Confronto con affermazioni corrette del listato |
| `synthetic` / `module-link` | **0** | Nessun ripasso guidato |
| **Totale** | **7.011** | Copertura completa |

Tutti i **25 moduli** hanno ora almeno una spiegazione verificata. L18 è interamente verificato.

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
| L18 | 342 | 342 | 0 |
| L19 | 332 | 88 | 244 |
| L20 | 176 | 12 | 164 |
| L21 | 288 | 72 | 216 |
| L22 | 120 | 43 | 77 |
| L23 | 382 | 42 | 340 |
| L24 | 271 | 31 | 240 |
| L25 | 78 | 15 | 63 |

## Metodo L18

1. Raggruppare le 342 domande per incrocio e per figura.
2. Ricostruire l'ordine corretto dai quesiti VERO del gruppo e dalle regole del Codice della Strada.
3. Scrivere una spiegazione che:
   - dichiari subito VERO o FALSO;
   - spieghi la regola applicata (precedenza a destra, tram, svolta a sinistra, veicolo di emergenza, destra occupata);
   - indichi l'ordine corretto quando la domanda riguarda una sequenza.
4. Verificare che ogni spiegazione abbia almeno 60 caratteri e riferimenti normativi.
5. Applicare le 342 voci in `data/quizzes/explanations-verified-additions.json` e rigenerare la banca.

## Regole usate

- Precedenza a destra quando mancano segnali, semafori o agenti.
- I veicoli su rotaia (tram) hanno la precedenza sui veicoli ordinari.
- Il filobus non è un tram e non gode della precedenza dei veicoli su rotaia.
- Chi svolta a sinistra deve attendere i veicoli che provengono di fronte.
- Un veicolo di polizia in emergenza con allarme in funzione ha la precedenza.
- Due veicoli passano insieme solo se le traiettorie non si intersecano.
- Anche chi ha la precedenza deve moderare la velocità e usare prudenza.

## Interfaccia

- Le 1.018 voci `verified` mostrano **Spiegazione didattica**, badge **non ministeriale** e riferimenti normativi.
- Le 5.993 voci `synthetic` mostrano **Spiegazione sintetica · da verificare**.
- Il ramo **Ripasso guidato** resta nel codice come fallback tecnico, ma non è raggiunto dai dati 2.4.0.
- **Impostazioni → Banca dati** mostra 1.018 verificate, 5.993 sintetiche e 0 guidate.

## Controlli automatici

- `npm test`: 163 test superati, 0 falliti.
- `npm run check:explanations`: 7.011 spiegazioni, 0 scoperte, 0 orfane, 0 `module-link`.
- `npm run test:e2e`: route, quiz, esame, scenari, PWA offline, accessibilità e performance.
- Deploy GitHub Pages [50469844647](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/50469844647) completato; produzione `2.4.0` con 1.018 verificate e 0 `module-link`.
- Test aggiuntivo: tutti i 25 moduli devono avere almeno una spiegazione verificata.

## Limiti dichiarati

- Le 5.993 spiegazioni sintetiche restano confronti automatici con affermazioni corrette del listato e sono etichettate **da verificare**.
- Le 1.018 spiegazioni verificate sono editoriali, non ministeriali: non sostituiscono il manuale di autoscuola né una revisione normativa professionale.
- Le spiegazioni L18 ricostruiscono l'ordine corretto dalla figura e dai quesiti ufficiali; in caso di contestazione vale sempre il testo del Codice della Strada e la figura ministeriale.

## Prossimi passi

1. Ridurre le 5.993 sintetiche partendo dai moduli con più quesiti: L02, L09, L04, L01 e L06.
2. Dare priorità alle sintetiche con punteggio di corrispondenza più basso.
3. Mantenere `npm run check:explanations` nella pipeline prima del deploy.
