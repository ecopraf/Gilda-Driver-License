# Audit 2.7.1 — rifinitura delle spiegazioni residue

Data: **20 dicembre 2026**.

## Obiettivo

La 2.7.0 aveva portato tutte le 7.011 domande ufficiali a una spiegazione
`verified`, ma 513 voci usavano ancora formule poco specifiche:

- **390** chiudevano con la sintesi del modulo (`Regola del modulo …`);
- **123** di segnaletica usavano la formula generica `non ha il significato
  indicato`.

La 2.7.1 sostituisce entrambe le categorie con regole o descrizioni concrete.
Non cambia la risposta VERO/FALSO ufficiale e non cambia il numero di domande.

## Risultato

| Indicatore | 2.7.0 | 2.7.1 |
| --- | ---: | ---: |
| Domande ufficiali | 7.011 | 7.011 |
| Spiegazioni `verified` | 7.011 | 7.011 |
| Spiegazioni `synthetic` | 0 | 0 |
| Ripassi guidati (`module-link`) | 0 | 0 |
| Spiegazioni con `Regola del modulo` | 390 | 0 |
| Spiegazioni con `non ha il significato indicato` | 123 | 0 |

## Distribuzione delle 513 voci migliorate

| Modulo | Voci | Tipo prevalente |
| --- | ---: | --- |
| L23 — Patente, documenti e veicoli | 126 | norme su patenti, distrazioni, catena, liquidi |
| L21 — Equipaggiamento e stabilità | 74 | freni, pneumatici, consumi, catena |
| L19 — Ingombro e trasporto | 71 | carichi, traini, triangolo, ciclisti |
| L24 — Guida sicura e primo soccorso | 55 | farmaci, shock, ferite, visibilità |
| L11 — Pannelli integrativi | 33 | segnaletica e pannelli |
| L13 — Limiti di velocità | 29 | passaggi a livello, neopatentati, condizioni |
| L10 — Segnali di indicazione | 27 | segnali e pannelli |
| L15 — Sorpasso | 19 | specchi, manovra, tram, ambulanza |
| L07 — Segnaletica orizzontale | 18 | strisce, corsie, iscrizioni |
| L08 — Semafori e segnali luminosi | 18 | luci, vigile, spie |
| L16 — Cambio di direzione | 12 | corsie, svolte, incroci |
| L20 — Luci e dispositivi acustici | 10 | carichi sporgenti, spie, precedenze |
| L12 — Norme generali | 8 | incroci, clacson, cinture |
| L22 — Cinture e sicurezza | 7 | poggiatesta, abbaglianti, casco |
| L02 — Segnali di pericolo | 3 | pannello integrativo |
| L03 — Segnali di precedenza | 2 | lavori, precedenza |
| L05 — Fermata e sosta | 1 | motore acceso |

## Metodo

1. Le 390 voci normative sono state raggruppate per regola ricorrente
   (per esempio «poggiatesta», «passaggio a livello», «sospensione della
   patente», «catena di trasmissione»).
2. Per ogni gruppo è stata scritta una regola breve e verificabile, con
   l'eccezione o la condizione che il quesito richiede.
3. Le 123 voci di segnaletica sono state raggruppate per immagine. Per ogni
   figura è stata scritta la descrizione del segnale e il motivo per cui le
   alternative sono errate.
4. Le regole sono applicate solo alle voci che nella 2.7.0 contenevano ancora
   le formule generiche. Le altre 6.498 spiegazioni restano invariate.
5. I casi ambigui sono stati corretti con regole più specifiche: per esempio
   il ruotino (80 km/h, non 120), il sorpasso del tram a destra, la patente AM
   fuori dall'Italia, la ferita sporca di terra, lo shock con frasi senza senso.

## File

- `tools/fallback_rules.py`: dizionari `SUMMARY_RULES`, `EXTRA_RULES` e
  `GROUP_DESCRIPTIONS`.
- `tools/improve_fallbacks.py`: applica le regole a
  `data/quizzes/explanations-verified-additions.json`.
- `data/quizzes/explanations.json` e `explanations-meta.json`: rigenerati con
  `tools/generate_explanations.py`.

## Riproduzione

Lo script è pensato per partire dalle aggiunte della 2.7.0:

```bash
git checkout HEAD -- data/quizzes/explanations-verified-additions.json
python3 tools/improve_fallbacks.py
python3 tools/generate_explanations.py
python3 tools/check_explanations.py
```

Se le aggiunte sono già state migliorate, `improve_fallbacks.py` non trova più
le formule generiche e non modifica nulla.

## Verifiche

- `npm run check:explanations`: copertura completa, nessuna voce orfana.
- `npm test`: **163 test superati, 0 falliti**.
- Controllo di coerenza: 0 spiegazioni VERO con formula negativa, 0 spiegazioni
  FALSO con formula positiva.
- `npm run build`: build statica completata.
- `npm run test:e2e`: navigazione, quiz, esame, offline, accessibilità e PWA.
- Deploy GitHub Pages [50547915782](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/50547915782) completato con successo sul commit `d44c624`; produzione verificata con `app.json` 2.7.1 e 0 sintetiche, 0 sintesi di modulo, 0 descrizioni generiche.

## Limiti

- Le spiegazioni sono **editoriali**, non ministeriali. Il listato ufficiale
  contiene le domande e le risposte VERO/FALSO, non le spiegazioni.
- Le regole sono specifiche per gruppo, non necessariamente per ogni singola
  domanda. Dove due quesiti condividono la stessa regola, la spiegazione è
  volutamente simile.
- Restano 305 domande didattiche originali con spiegazioni complete e
  narrative; le 7.011 ufficiali usano lo strato editoriale descritto qui.
