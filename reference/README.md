# Archivio di riferimento — figure dei quesiti

Questa cartella contiene le immagini estratte dal PDF del listato ministeriale A/B
(`DomandeB.pdf`, Portale dell'Automobilista, aggiornamento 17/09/2026).

## Stato dei diritti

Il Portale dell'Automobilista non dichiara termini di riutilizzo per le figure.
Le immagini sono conservate **solo come archivio di riferimento locale** e non
vengono distribuite nella versione pubblica dell'app: `reference/` è esclusa dal
deploy tramite `.vercelignore` e la configurazione `questionImagesEnabled` è
`false`, quindi le domande con figura non entrano nei quiz pubblici.

## Abilitazione locale

Per studiarle sul proprio computer:

1. imposta `questionImagesEnabled` a `true` in `data/config/app.json`;
2. avvia il server locale con `python3 -m http.server 12000`;
3. ricarica l'app.

Le domande con figura torneranno disponibili e le immagini saranno lette da
`/reference/question-images/`.

## Pubblicazione

Prima di pubblicare le figure serve un'autorizzazione verificabile del titolare
dei diritti (o una licenza compatibile). In quel caso:

1. sposta le immagini autorizzate in `assets/images/official/`;
2. aggiorna i percorsi in `data/quizzes/official.json`;
3. aggiorna `data/assets/credits.json` con fonte, licenza e autorizzazione;
4. rimuovi `reference/` da `.vercelignore` solo se la licenza lo consente.

Non è sufficiente che un'immagine sia pubblicamente visibile: serve una licenza
o un'autorizzazione esplicita.

## Nota sulla cronologia Git

Le figure erano incluse nella versione 1.1.0 e restano nei commit precedenti a
`3e0f1e8`. Se il repository è pubblico, usa un repository privato oppure riscrivi
la cronologia prima di pubblicarlo: `.gitignore` impedisce solo l'aggiunta di
nuovi file, non rimuove i blob già presenti nella storia.
