# Archivio immagini e crediti

## File

- `credits.json` — inventario completo: 103 segnali e spie, 9 schemi, 744 figure di quesiti (3.959 associazioni). Ogni record ha `id`, `name`, `path`, `category`, `source`, `author`, `license`, `licenseUrl`, `sourceUrl`, `acquiredAt`, `figureNumber`, `rightsStatus`, `distribution`.
- `catalog.json` — indice leggero usato dall'app (`#/crediti`): segnali, schemi, riepilogo figure e 123 riferimenti Wikimedia Commons.
- `commons-signs.json` — catalogo dei 123 segnali Wikimedia Commons ricavato dalla mappa dei crediti di [Patente Sprint](https://patentesprint.it/altro/crediti): nome, licenza, autore, URL Commons.
- `sign-map.json` — corrispondenza tra 51 segnali dell'app e il file Commons più vicino.

## Stati dei diritti

| `rightsStatus` | Significato | Deploy |
|---|---|---|
| `verified` | Licenza Commons verificata (PD/CC) | sì |
| `collection-license` | Immagine dalla raccolta QuizPatenteB (MIT); la licenza copre la raccolta, non il disegno normativo | sì |
| `original` | SVG originale del progetto | sì |
| `public-domain` | Figura del listato dichiarata di pubblico dominio dal committente (8 dicembre 2026) | sì |

## Rigenerare

```bash
python3 tools/build_asset_catalog.py
node tools/export_diagrams.mjs
python3 tools/build_sw.py
npm test
```

## Aggiungere un segnale Commons

1. aggiungi il file a `assets/images/signs/`;
2. inserisci `officialImage` in `data/signs/signs.json`;
3. aggiungi la voce in `sign-map.json` con `file`, `license`, `author`, `sourceUrl`;
4. rigenera `credits.json` e `catalog.json`;
5. verifica con `npm test`.

Per i file CC BY-SA conserva autore, licenza e URL; per i file CC0/PD è buona pratica citarli comunque.

## Figure dei quesiti

Le 744 figure sono in `assets/images/official/` e sono incluse nella banca dati pubblica: il committente le ha dichiarate di pubblico dominio l'8 dicembre 2026. La dichiarazione è riportata in `THIRD_PARTY_NOTICES.md` e in `credits.json` (`sourceVersions.publicDomainDeclaration`). Se la dichiarazione cambia, aggiorna `questionImagesEnabled` in `data/config/app.json` e rigenera i crediti.
