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
- Uso: domande e risposte Vero/Falso in `data/quizzes/official.json`; le **744 figure uniche** (3.959 associazioni) sono ritagliate dal PDF e incluse in `assets/images/official/`.
- Stato dei diritti delle figure: **pubblico dominio**, su dichiarazione del committente dell'**8 dicembre 2026**.
- Documentazione della dichiarazione: questo file, `data/assets/credits.json` (`sourceVersions.publicDomainDeclaration`) e la pagina **Crediti immagini** dell'app.
- Nota: la dichiarazione riguarda le figure; il testo delle domande resta attribuito alla fonte ministeriale. Conservare questa documentazione insieme al repository.

## Wikimedia Commons — catalogo dei segnali

- Categoria: https://commons.wikimedia.org/wiki/Category:SVG_road_signs_in_Italy
- Catalogo locale: `data/assets/commons-signs.json` (riferimenti storici con nome, licenza, autore e URL Commons).
- Mappa app → Commons: `data/assets/sign-map.json` (224 voci con file, licenza, autore e URL della fonte).
- Uso: **221 SVG** sono inclusi in `assets/images/signs/` e sostituiscono gli schemi generati per le voci principali. Le licenze sono indicate voce per voce in `sign-map.json` e in `data/assets/credits.json`; prevalgono **CC BY-SA 3.0** e **pubblico dominio**.
- Raccolta di riferimento: https://github.com/albertograva/italian_road_signs (CC BY-SA 3.0), che raccoglie file SVG da Wikimedia Commons.
- Nota: le immagini sono state scaricate da Wikimedia Commons; per ogni file la pagina di origine e la licenza effettiva sono riportate nei crediti dell'app.

### SVG dei limiti di velocità

- File: `Italian traffic signs - limite di velocità 30.svg`, `... 50.svg`, `... 90.svg`
- Autore: F l a n k e r
- Licenza: **pubblico dominio**
- Fonte: https://commons.wikimedia.org/wiki/Category:SVG_road_signs_in_Italy
- Uso: immagini vettoriali dei segnali di limite di velocità in `assets/images/signs/`.

## Dichiarazione di pubblico dominio — figure dei quesiti

Il committente del progetto **Gilda Drive License** ha dichiarato in data **8 dicembre 2026** che le figure dei quesiti del listato A/B sono di **pubblico dominio** e possono essere incluse nell'app e nel repository.

- Autore/fonte: Ministero delle Infrastrutture e dei Trasporti — listato A/B, aggiornamento 17/09/2026.
- Dichiarante: committente del progetto.
- Data: 8 dicembre 2026.
- Ambito: 744 immagini uniche in `assets/images/official/`, associate a 3.959 domande.
- Licenza indicata: **Public domain** (Public Domain Mark 1.0).

Questa dichiarazione è la base per l'uso delle figure nella versione pubblica dell'app. Se vengono aggiunte nuove figure, la dichiarazione va estesa o sostituita con una licenza verificabile.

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
