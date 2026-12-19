# Audit 2.2.0 — copertura editoriale completa

Data: 19 dicembre 2026

## Obiettivo

Portare da 202 a 7.011 le domande ufficiali con uno strato editoriale, senza modificare mai la risposta VERO/FALSO del listato ministeriale e senza presentare contenuti generati come spiegazioni ministeriali.

## Risultato

| Livello | Voci | Cosa contiene |
|---|---:|---|
| `verified` | 202 | Spiegazioni L14 e L17 riviste manualmente nella 2.1.0 |
| `synthetic` / `retrieval` | 6.335 | Confronto con affermazioni corrette dello stesso listato |
| `synthetic` / `module-link` | 474 | Ripasso guidato con rimando al modulo |
| **Totale** | **7.011** | Copertura completa, nessuna voce orfana |

Le 202 voci verificate restano invariate. Le altre 6.809 sono state generate da `tools/generate_explanations.py` e sono marcate `status: "synthetic"`.

## Metodo

1. Il generatore indicizza tutte le domande ufficiali con risposta VERO.
2. Per ogni domanda scoperta cerca le affermazioni corrette più simili:
   - prima nella stessa figura, se la domanda ha un’immagine;
   - poi nello stesso modulo;
   - infine in tutto il listato.
3. Se la corrispondenza raggiunge la soglia minima (0,20), costruisce una spiegazione che cita una o due affermazioni corrette e invita a confrontarle con la frase.
4. Se non raggiunge la soglia, produce un **ripasso guidato**: dichiara che la spiegazione specifica non è ancora disponibile e rimanda al modulo.
5. Le voci `verified` vengono preservate e non vengono mai rigenerate.

La soglia e il confronto sono volutamente conservativi: il testo sintetico non inventa una regola nuova, ma collega la frase a contenuti già presenti nel listato ufficiale.

## Copertura per modulo

| Modulo | Domande | Verificate | Sintetiche | Ripasso guidato |
|---|---:|---:|---:|---:|
| L01 | 489 | 0 | 455 | 34 |
| L02 | 660 | 0 | 646 | 14 |
| L03 | 241 | 0 | 234 | 7 |
| L04 | 495 | 0 | 474 | 21 |
| L05 | 164 | 0 | 156 | 8 |
| L06 | 429 | 0 | 402 | 27 |
| L07 | 269 | 0 | 261 | 8 |
| L08 | 273 | 0 | 269 | 4 |
| L09 | 586 | 0 | 576 | 10 |
| L10 | 180 | 0 | 174 | 6 |
| L11 | 257 | 0 | 255 | 2 |
| L12 | 269 | 0 | 259 | 10 |
| L13 | 251 | 0 | 239 | 12 |
| L14 | 133 | 133 | 0 | 0 |
| L15 | 161 | 0 | 154 | 7 |
| L16 | 96 | 0 | 95 | 1 |
| L17 | 69 | 69 | 0 | 0 |
| L18 | 342 | 0 | 342 | 0 |
| L19 | 332 | 0 | 244 | 88 |
| L20 | 176 | 0 | 164 | 12 |
| L21 | 288 | 0 | 216 | 72 |
| L22 | 120 | 0 | 77 | 43 |
| L23 | 382 | 0 | 340 | 42 |
| L24 | 271 | 0 | 240 | 31 |
| L25 | 78 | 0 | 63 | 15 |

I moduli con più ripassi guidati sono L19 (carico e ingombro), L21 (equipaggiamento e stabilità) e L22 (cinture, seggiolini e casco). Sono i candidati naturali per il prossimo passaggio di spiegazioni verificate manualmente.

## Interfaccia

- **Spiegazione didattica** → voce `verified`, bordo primario, badge “non ministeriale”.
- **Spiegazione sintetica · da verificare** → voce `synthetic` con metodo `retrieval`, bordo giallo, badge “non ministeriale · da verificare”.
- **Ripasso guidato** → voce `synthetic` con metodo `module-link`, bordo neutro, badge “non ministeriale · apri il modulo”.

In tutti i casi resta visibile il pulsante **Ripassa il modulo** e la risposta VERO/FALSO è quella ufficiale.

## Prestazioni e caricamento differito

La banca completa delle spiegazioni pesa circa 4,4 MB. Per non sommarla al caricamento iniziale della dashboard, la 2.2.0 separa i metadati (`data/quizzes/explanations-meta.json`, pochi KB) dalla banca completa (`data/quizzes/explanations.json`). Il caricamento iniziale legge solo i metadati; `loadExplanations()` scarica la banca completa quando si apre un quiz, un esame o una lezione. Il service worker precarica comunque entrambi i file, quindi dopo il primo caricamento l’app resta offline.

Risultato E2E locale: **143 ms DCL, 81 richieste, 6.097 KB** di payload iniziale, **1.158 risorse** in precache. Senza caricamento differito il payload superava i 10 MB e il budget E2E falliva.

## Controlli automatici

- `npm test`: copertura completa, nessun orfano, schema, metadati, riferimenti, integrità delle risposte e rendering UI dei tre livelli.
- `npm run check:explanations`: report per modulo, conteggi, scoperte e orfane; esce con errore se la copertura non è completa.
- `npm run test:e2e`: verifica una spiegazione sintetica, un ripasso guidato e i link ai moduli.

## Limiti

- Le spiegazioni sintetiche sono confronti automatici, non spiegazioni ministeriali né testi verificati da un istruttore.
- La soglia di similarità riduce i falsi positivi, ma non li elimina: prima di un uso estensivo è consigliata una revisione umana, soprattutto per i moduli con molti ripassi guidati.
- I 474 ripassi guidati non contengono una spiegazione specifica: rimandano alla lezione. Sono dichiarati come tali nell’interfaccia.
- Le risposte ufficiali non vengono ricalcolate: la spiegazione non contiene mai un campo `answer`.

## Prossimi passi

1. Sostituire i ripassi guidati di L19, L21 e L22 con spiegazioni verificate.
2. Aggiungere un report di qualità per campionare le sintetiche con punteggio di corrispondenza più basso.
3. Trasformare in `verified` le sintetiche più solide, modulo per modulo.
