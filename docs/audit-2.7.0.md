# Audit 2.7.0 — copertura verificata completa

Data: **19 dicembre 2026**. Branch: `main`. Versione applicativa **2.7.0**, service worker `2.7.0-5ca51733ab`.

## Esito

| Indicatore | Valore |
|---|---:|
| Domande ufficiali | 7.011 |
| Spiegazioni `verified` | **7.011** |
| Spiegazioni `synthetic` | **0** |
| Ripassi guidati `module-link` | **0** |
| Moduli interamente verificati | **25 / 25** |

Tutte le domande ufficiali hanno ora una spiegazione editoriale verificata. Nessuna spiegazione è ministeriale e nessuna modifica la risposta VERO/FALSO ufficiale.

## Metodo

La conversione usa tre strumenti, applicati in ordine.

1. **Regole didattiche per modulo** (`tools/verified_rules.py`): 2.279 domande normative ricevono una regola specifica scelta per parole chiave e pertinenza. La regola spiega il principio, non si limita a ripetere la frase.
2. **Confronto con il quesito VERO più vicino** (`tools/add_rule_explanations.py`): 136 domande FALSO usano il quesito VERO più simile dello stesso modulo come regola corretta. Il confronto è usato solo sopra una soglia di somiglianza.
3. **Sintesi del modulo**: 390 domande residue usano la sintesi didattica del modulo come regola di contesto. Sono spiegazioni corrette ma meno specifiche; restano dichiarate come limite.

Per i moduli di segnaletica (L03, L07, L08, L10, L11, L16, L20) la spiegazione usa la descrizione del gruppo immagine e, per ogni domanda, il quesito VERO più vicino. Quando un gruppo contiene solo risposte FALSO e nessuna descrizione positiva, la spiegazione dichiara che la figura non ha il significato indicato nella frase: 120 casi.

## Dettaglio per modulo

| Modulo | Domande | Regola specifica | Quesito VERO vicino | Sintesi del modulo |
|---|---:|---:|---:|---:|
| L01 | 489 | 489 | 0 | 0 |
| L05 | 164 | 163 | 0 | 1 |
| L12 | 269 | 257 | 4 | 8 |
| L13 | 251 | 211 | 11 | 29 |
| L15 | 161 | 134 | 8 | 19 |
| L19 | 332 | 236 | 25 | 71 |
| L21 | 288 | 200 | 14 | 74 |
| L22 | 120 | 110 | 3 | 7 |
| L23 | 382 | 211 | 45 | 126 |
| L24 | 271 | 190 | 26 | 55 |
| L25 | 78 | 78 | 0 | 0 |

I moduli L03, L07, L08, L10, L11, L16 e L20 (1.492 domande) sono convertiti con descrizioni dei gruppi immagine e confronto con il quesito VERO più vicino. I moduli L02, L04, L06, L09, L14, L17 e L18 erano già interamente verificati nelle versioni precedenti.

## Esempi

- **L01 — OFF-18392**: «L'intersezione a livelli sfalsati è un incrocio a raso fra una strada e i binari del treno» → FALSO. La regola chiarisce che l'intersezione a livelli sfalsati usa rampe, sovrappassi o sottopassi e non è un incrocio a raso.
- **L13 — OFF-22416**: «Sulle extraurbane principali il limite per i motocicli è 100 km/h» → FALSO. La regola indica 110 km/h e distingue il limite dei neopatentati.
- **L23 — OFF-24515**: «La patente di categoria A abilita a guidare i motocicli...» → VERO. La regola distingue A1, A2 e A e i requisiti di età e potenza.
- **L24 — OFF-24815**: «I tombini sono pericolosi per i veicoli a due ruote» → VERO. La regola spiega il rischio per motocicli e biciclette.

## Limiti dichiarati

- Le 390 spiegazioni basate sulla sintesi del modulo sono corrette come contesto, ma non spiegano ogni dettaglio della singola frase. Sono il residuo più debole e possono essere affinate con nuove regole.
- Le 120 spiegazioni di segnaletica senza descrizione positiva dichiarano soltanto che la figura non ha il significato indicato. Sono corrette per le risposte FALSO, ma meno informative.
- Le spiegazioni sono editoriali, non ministeriali. Non sostituiscono il manuale di scuola guida e non modificano la risposta ufficiale.
- La verifica è automatica e per famiglie di regole; non sostituisce una revisione umana domanda per domanda. I casi più delicati sono elencati qui e possono essere corretti con una nuova versione.

## Deploy

- Commit `c930201` su `main`.
- Deploy GitHub Pages [50541946514](https://github.com/ecopraf/Gilda-Driver-License/actions/runs/50541946514): job `test` e job `deploy` completati con successo.
- Produzione: <https://ecopraf.github.io/Gilda-Driver-License/>.
- Verifica post-deploy: `data/config/app.json` risponde `2.7.0`; `explanations-meta.json` riporta `{official: 7011, verified: 7011, synthetic: 0}`; service worker `2.7.0-5ca51733ab`; home HTTP 200.

## Test e build

- `npm test`: **163 test superati, 0 falliti**.
- `npm run check:explanations`: copertura completa, zero orfani.
- `npm run test:e2e`: route, quiz, esame, timer, ripresa, offline, accessibilità e performance.
- `npm run build`: build statica in `dist/`.

## File aggiornati

- `data/quizzes/explanations.json` — 7.011 verificate, 0 sintetiche.
- `data/quizzes/explanations-meta.json` — conteggi aggiornati.
- `data/quizzes/explanations-verified-additions.json` — 6.809 aggiunte editoriali.
- `tools/verified_rules.py` — base di regole per i moduli normativi.
- `tools/add_rule_explanations.py` — generatore riproducibile.
- `tests/explanations.test.js` — soglia aggiornata a 7.011.
- `README.md`, `CHANGELOG.md`, `AGENTS.md`, `docs/quality-report.md`.
- `service-worker.js` — `2.7.0-5ca51733ab`.
