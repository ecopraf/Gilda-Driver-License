# Third-party notices

## QuizPatenteB

- Repository: https://github.com/Ed0ardo/QuizPatenteB
- Commit usato: `512dd5d`
- Licenza: MIT (testo in `licenses/QuizPatenteB-LICENSE.txt`)
- Uso: immagini dei segnali dell’enciclopedia (`assets/images/official/*.png`) e riferimento per il confronto delle domande.

## Listato ufficiale patente A/B

- Fonte: Portale dell’Automobilista — listati quiz patenti A/B
- URL: https://www.ilportaledellautomobilista.it/web/portale-automobilista/listati-quiz-patenti
- Versione del PDF: aggiornamento 17/09/2026
- Uso: domande e risposte Vero/Falso in `data/quizzes/official.json`; le figure dei quesiti sono ritagliate dal PDF e conservate **solo** in `reference/question-images/` come archivio di riferimento locale.
- Stato dei diritti delle figure: **non verificato**. Il Portale non dichiara termini di riutilizzo. `reference/` è escluso dal deploy (`.vercelignore`), `reference/question-images/` è ignorato da Git e la configurazione pubblica esclude le domande con figura.
- Nota: prima di pubblicare le figure serve un'autorizzazione o una licenza verificabile. La semplice visibilità pubblica non è un'autorizzazione.

## Wikimedia Commons — catalogo dei segnali

- Categoria: https://commons.wikimedia.org/wiki/Category:SVG_road_signs_in_Italy
- Catalogo locale: `data/assets/commons-signs.json` (123 segnali con nome, licenza, autore e URL Commons).
- Mappa app → Commons: `data/assets/sign-map.json` (51 segnali dell'app hanno un riferimento Commons catalogato).
- Uso: solo i tre limiti di velocità sono attualmente inclusi come SVG; gli altri riferimenti sono catalogati per una futura sostituzione verificata.

### SVG dei limiti di velocità

- File: `Italian traffic signs - limite di velocità 30.svg`, `... 50.svg`, `... 90.svg`
- Autore: F l a n k e r
- Licenza: **pubblico dominio**
- Fonte: https://commons.wikimedia.org/wiki/Category:SVG_road_signs_in_Italy
- Uso: immagini vettoriali dei segnali di limite di velocità in `assets/images/signs/`.

## Patente Sprint — mappa delle licenze

- Fonte: https://patentesprint.it/altro/crediti
- Uso: la pagina è stata consultata come **mappa di riferimento** per nomi, autori e licenze dei segnali Wikimedia Commons. Nessuna immagine è stata copiata dal sito: i file usati provengono da Wikimedia Commons o dalla raccolta QuizPatenteB.
- I crediti sono riportati anche in `data/assets/credits.json`.

## Schemi didattici originali

- File: `assets/images/diagrams/*.svg` e SVG inline in `assets/js/diagrams.js`
- Autore: Gilda Drive License
- Licenza: **CC0 1.0** (pubblico dominio)
- Uso: incroci, precedenze, rotatorie, distanze, sorpassi, carico, luci, cinture e fermata.

## Immagini e marchi

Le immagini dei segnali stradali riproducono la segnaletica prevista dal Codice della Strada italiano. I marchi e i simboli appartengono ai rispettivi titolari. L’app non è affiliata al Ministero delle Infrastrutture e dei Trasporti né al Portale dell’Automobilista.
