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

## Wikimedia Commons — icone delle spie del cruscotto

- Categoria: https://commons.wikimedia.org/wiki/Category:Dashboard_SVG_icons
- Uso: **28 SVG** in `assets/images/spie-cruscotto/`, richiamati da `data/signs/signs.json` per la raccolta **Spie e simboli del cruscotto**.
- Catalogo locale: `data/assets/dashboard-icons.json`; crediti nel formato richiesto: `data/assets/credits-dashboard-icons.json`.
- Licenze: pubblico dominio, CC0, *Copyrighted free use* e CC BY-SA 3.0. Per il file CC BY-SA 3.0 la versione modificata resta distribuita con la stessa licenza.
- Cinque file sono derivati: `temperatura-liquido.svg` (rimossi i riferimenti di stampa e cambiato il colore), `quattro-frecce.svg` (colore cambiato da verde a rosso), `controllo-motore.svg` (colore cambiato da nero ad ambra per la modalità scura), `impianto-frenante.svg` (CC BY-SA 3.0, sfondo nero rimosso) e `freno-stazionamento.svg` (CC BY-SA 3.0, sfondo giallo rimosso e simbolo portato a rosso). La geometria dei simboli non è stata alterata.

| File | Fonte | Autore | Licenza | Modifica |
|---|---|---|---|---|
| `olio-motore.svg` | [Kontrollleuchte Oeldruck.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Oeldruck.svg) | Benutzer:chris828 | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `batteria-alternatore.svg` | [Kontrollleuchte Generator.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Generator.svg) | Chris828 at German Wikipedia | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `impianto-frenante.svg` | [B01 Brake failure.svg](https://commons.wikimedia.org/wiki/File:B01_Brake_failure.svg) | Ehsnils | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | Rimosso lo sfondo nero per uniformare l'icona alle altre spie; geometria del simbolo invariata. |
| `abs.svg` | [Antilock Braking System.svg](https://commons.wikimedia.org/wiki/File:Antilock_Braking_System.svg) | Chris828 | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `airbag.svg` | [Kontrollleuchte Airbag.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Airbag.svg) | de:Benutzer:chris828 | [Copyrighted free use](https://commons.wikimedia.org/wiki/Template:Copyrighted_free_use) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `controllo-motore.svg` | [Motorkontrollleuchte.svg](https://commons.wikimedia.org/wiki/File:Motorkontrollleuchte.svg) | Benutzer:chris828 | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Colore portato da nero ad ambra per la leggibilità anche in modalità scura; geometria del simbolo invariata. |
| `temperatura-liquido.svg` | [ISO 7000 - Ref-No 0246.svg](https://commons.wikimedia.org/wiki/File:ISO_7000_-_Ref-No_0246.svg) | Vectorization: Mrmw | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Rimossi i riferimenti di stampa e cambiato il colore in rosso. Geometria del simbolo invariata. |
| `riserva-carburante.svg` | [Kontrollleuchte Tanken.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Tanken.svg) | de:Benutzer:chris828 | [Copyrighted free use](https://commons.wikimedia.org/wiki/Template:Copyrighted_free_use) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `pressione-pneumatici.svg` | [Warnlampe Druckverlust.svg](https://commons.wikimedia.org/wiki/File:Warnlampe_Druckverlust.svg) | de:Benutzer:chris828 | [Copyrighted free use](https://commons.wikimedia.org/wiki/Template:Copyrighted_free_use) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `cinture-sicurezza.svg` | [Kontrollleuchte Gurtwarnung.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Gurtwarnung.svg) | de:Benutzer:chris828 | [Copyrighted free use](https://commons.wikimedia.org/wiki/Template:Copyrighted_free_use) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `portiere-aperte.svg` | [Kontrollleuchte Tuer offen.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Tuer_offen.svg) | de:Benutzer:chris828 | [Copyrighted free use](https://commons.wikimedia.org/wiki/Template:Copyrighted_free_use) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `abbaglianti.svg` | [Kontrollleuchte Fernlicht.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Fernlicht.svg) | Chris828 at German Wikipedia | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `anabbaglianti.svg` | [Kontrollleuchte Fahrlicht.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Fahrlicht.svg) | Chris828 at German Wikipedia | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `fendinebbia.svg` | [Kontrollleuchte Nebelscheinwerfer.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Nebelscheinwerfer.svg) | de:Benutzer:chris828 | [Copyrighted free use](https://commons.wikimedia.org/wiki/Template:Copyrighted_free_use) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `indicatori-direzione.svg` | [Kontrollleuchte Blinker.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Blinker.svg) | Benutzer:chris828 | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `candelette.svg` | [Kontrollleuchte Vorgluehen.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Vorgluehen.svg) | Chris828 at German Wikipedia | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `filtro-antiparticolato.svg` | [Kontrollleuchte DPF.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_DPF.svg) | Chris828 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `servosterzo.svg` | [Kontrollleuchte Lenkhilfe.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Lenkhilfe.svg) | Chris828 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `esp.svg` | [Kontrollleuchte ESP.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_ESP.svg) | Chris828 at German Wikipedia | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `lavacristalli.svg` | [Kontrollleuchte Waschwasserstand.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Waschwasserstand.svg) | Chris828 at German Wikipedia | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `retronebbia.svg` | [Kontrollleuchte Nebelschlussleuchte.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Nebelschlussleuchte.svg) | Chris828 at German Wikipedia | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `luci-posizione.svg` | [Kontrollleuchte Standlicht.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Standlicht.svg) | Chris828 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `freno-stazionamento.svg` | [B02 Parking brake non-critical warning.svg](https://commons.wikimedia.org/wiki/File:B02_Parking_brake_non-critical_warning.svg) | Ehsnils | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | Rimosso lo sfondo giallo e portato il simbolo a rosso; geometria invariata. Derivato distribuito con la stessa licenza. |
| `quattro-frecce.svg` | [Kontrollleuchte Blinker.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Blinker.svg) | Benutzer:chris828 | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Colore modificato da verde a rosso per distinguere le quattro frecce dagli indicatori di direzione. Geometria invariata. |
| `immobilizzatore.svg` | [Kontrollleuchte Wegfahrsperre.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Wegfahrsperre.svg) | Chris828 at German Wikipedia | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `pastiglie-freno.svg` | [Kontrollleuchte Bremsbelagverschleiss.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_Bremsbelagverschleiss.svg) | Chris828 at German Wikipedia | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `controllo-trazione.svg` | [Kontrollleuchte TC.svg](https://commons.wikimedia.org/wiki/File:Kontrollleuchte_TC.svg) | Chris828 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
| `regolazione-fari.svg` | [Leuchtweitenregulierung.svg](https://commons.wikimedia.org/wiki/File:Leuchtweitenregulierung.svg) | Chris828 | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | Nessuna modifica al disegno; eventuale normalizzazione solo di metadati. |
