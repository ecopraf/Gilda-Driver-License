# Gilda Drive License

Webapp statica per prepararsi all’esame di teoria della patente B italiana. Include un manuale completo, l’enciclopedia dei segnali con immagini reali, quiz con spiegazioni, un simulatore d’esame fedele al formato ministeriale e statistiche di apprendimento. Funziona senza backend, senza account e, dopo il primo caricamento, anche offline.

## Provenienza dei contenuti

La banca dati unisce due fonti, sempre indicate nell’interfaccia:

| Fonte | Domande | Etichetta | Spiegazioni |
|---|---:|---|---|
| Listato ufficiale A/B, aggiornato al 17/09/2026 | 3.052 attive nella versione pubblica; 7.011 in archivio | **Ministeriale** | Non presenti nel listato: l’app mostra la risposta corretta e collega il modulo da ripassare |
| Domande didattiche originali | 250 (10 per argomento) | **Didattica originale** | Spiegazione completa e motivo per cui l’alternativa è errata |
| Eventuale listato importato dall’utente | variabile | **Ministeriale** o **Importata** | In base ai campi del file |

Le domande ufficiali sono estratte dal PDF del listato A/B pubblicato dal Ministero delle Infrastrutture e dei Trasporti sul Portale dell’Automobilista. Il PDF è aggiornato al **17/09/2026**.

### Diritti delle figure dei quesiti

Il Portale non dichiara termini di riutilizzo per le figure. Le **744 immagini uniche** (3.959 associazioni) sono quindi conservate in `reference/question-images/`, un archivio di riferimento **locale**, ignorato da Git e **escluso dal deploy** tramite `.vercelignore`. Nella versione pubblica `questionImagesEnabled` è `false`: le domande che dipendono da una figura non entrano nei quiz, così non viene chiesto di rispondere senza l’immagine. Per abilitarle in locale vedi `reference/README.md`; per pubblicarle serve un’autorizzazione o una licenza verificabile.

Le immagini dei segnali dell’enciclopedia provengono dal listato e dalla raccolta [Ed0ardo/QuizPatenteB](https://github.com/Ed0ardo/QuizPatenteB) (licenza MIT). I tre limiti di velocità 30, 50 e 90 km/h usano SVG vettoriali di Wikimedia Commons in pubblico dominio. Il catalogo completo, con fonte, autore e licenza, è in `data/assets/credits.json` ed è consultabile in **Impostazioni → Crediti immagini e licenze**. I dettagli sono in `THIRD_PARTY_NOTICES.md`.

> Questa app è uno strumento di studio indipendente, non un prodotto ufficiale. Non sostituisce il manuale di scuola guida. In caso di dubbi normativi prevale la fonte ufficiale.

## Funzionalità

- **Dashboard**: saluto, preparazione complessiva, lezioni completate, quiz svolti, precisione, ultimo esame, argomenti deboli, piano di studio giornaliero e accesso rapido.
- **Impara**: 25 moduli con introduzione, regole spiegate, concetti chiave, esempi, schemi, errori tipici, trucchi, riepilogo e mini quiz. Ogni modulo di segnaletica mostra una sezione **“Riconosci i segnali sulla strada”** con immagini reali e schede apribili. Ripresa dal punto interrotto, preferiti, ricerca e avanzamento.
- **Ripassa**: 73 segnali in 10 categorie, con immagine (70 segnali: 67 dal listato e 3 SVG Wikimedia) o schema originale dove l’immagine non è disponibile, significato, comportamento richiesto, limiti, esempio pratico, errori tipici e ricerca.
- **Allenati**: quiz da 5, 10, 20 domande, per argomento, misti, sugli errori, sulle domande mai viste e adattivi. Nessuna ripetizione nella stessa sessione quando le domande bastano. Feedback immediato con spiegazione; per le domande ufficiali, collegamento al modulo da ripassare. Nella versione pubblica le domande con figura sono escluse per diritti non verificati; in locale si possono riabilitare.
- **Esame**: 30 domande, 20 minuti, massimo 3 errori. La simulazione usa **solo domande ufficiali**. Navigazione libera, modifica delle risposte, consegna anticipata, consegna automatica allo scadere, nessun feedback durante la prova. Esito con errori, risposte corrette, spiegazioni e ripasso mirato delle domande sbagliate.
- **Progressi**: completamento del corso, precisione, errori, andamento delle sessioni, miglior esito, argomenti forti e deboli, livello di preparazione, lezioni consigliate, storico esami e classificazione per argomento.
- **Impostazioni**: nome, obiettivo giornaliero, tema chiaro/scuro/automatico, backup JSON, importazione/esportazione progressi, reset con conferma, gestione della banca dati, stato PWA e fonti.
- **Crediti immagini**: pagina `#/crediti` con riepilogo per licenza, tabella dei 73 segnali e link a `credits.json`; 9 schemi didattici originali esportati in SVG.
- **PWA**: manifest, service worker, icone, cache delle risorse, delle lezioni, dei segnali, degli schemi e della banca dati. Installabile su iPhone/iPad tramite Safari e su desktop.

## Contenuti

| Elemento | Quantità |
|---|---:|
| Moduli del corso | 25 |
| Sezioni per modulo | 7–9 |
| Mini quiz per modulo | 5 domande |
| Domande totali in archivio | 7.261 |
| Domande attive nella versione pubblica | 3.302 (3.052 ufficiali + 250 originali) |
| Domande del listato ufficiale in archivio | 7.011 |
| Domande didattiche originali | 250 |
| Figure di quesiti in archivio di riferimento | 744 file, 3.959 associazioni |
| Asset catalogati | 826 |
| Segnali stradali | 73 |
| Segnali con immagine | 70 (67 dal listato + 3 SVG Wikimedia) |
| Schemi didattici originali | 9 SVG CC0 |
| Categorie di segnali | 10 |
| Simulazioni d’esame | illimitate, generate casualmente |

I contenuti normativi sono verificati all’**8 dicembre 2026**; il listato ufficiale è aggiornato al **17 settembre 2026**. Riferimenti principali: Codice della Strada e Regolamento di esecuzione, Ministero delle Infrastrutture e dei Trasporti, Portale dell’Automobilista.

## Architettura

Applicazione statica in HTML, CSS e JavaScript ES6+, senza dipendenze runtime e senza build obbligatoria.

```text
/
├── index.html
├── manifest.json
├── service-worker.js          # generato da tools/build_sw.py
├── vercel.json
├── assets/
│   ├── css/
│   │   ├── base.css           # token, reset, layout
│   │   ├── components.css     # componenti condivisi
│   │   └── views.css          # lettore, segnali, quiz, esame, grafici
│   ├── images/official/       # 67 immagini dei segnali
│   ├── images/signs/          # 3 SVG Wikimedia per i limiti di velocità
│   ├── images/diagrams/       # 9 schemi originali CC0
│   └── js/
│       ├── core/              # logica pura e testabile
│       │   ├── date.js, format.js, rng.js
│       │   ├── storage.js     # stato versionato + localStorage
│       │   ├── stats.js       # statistiche, padronanza, prontezza
│       │   ├── quiz.js        # estrazione domande e modalità
│       │   ├── exam.js        # simulazione, valutazione, timer
│       │   └── import.js      # validazione e merge dei listati
│       ├── data.js            # caricamento contenuti e indice di ricerca
│       ├── db.js              # IndexedDB per la banca importata
│       ├── store.js           # stato applicativo e azioni
│       ├── router.js          # routing hash
│       ├── chrome.js          # sidebar, topbar, tabbar, onboarding
│       ├── ui.js              # DOM helper, modali, toast, grafici
│       ├── icons.js           # set di icone SVG
│       ├── diagrams.js        # schemi didattici
│       ├── signs-render.js    # rendering SVG dei segnali
│       ├── signs-symbols.js   # pittogrammi SVG
│       ├── sign-visual.js     # immagine ufficiale o fallback SVG
│       ├── main.js            # bootstrap
│       └── views/             # dashboard, learn, lesson, signs, practice,
│                              # quiz, exam, progress, settings, credits
├── data/
│   ├── config/app.json        # argomenti, parti, regole d’esame
│   ├── lessons/               # 25 moduli + index.json
│   ├── quizzes/
│   │   ├── bank.json          # 250 domande originali
│   │   └── official.json      # 7.011 domande ufficiali + metadati
│   ├── signs/signs.json       # 73 segnali e 10 categorie
│   └── assets/                # credits.json, catalog.json, mappa Commons
├── reference/                 # archivio locale figure quiz, escluso dal deploy
│   ├── question-images/       # 744 figure, diritti non verificati
│   └── README.md              # procedura di abilitazione/pubblicazione
├── icons/                     # icone PWA e favicon
├── tests/                     # test con node:test
└── tools/                     # generatori di contenuti e service worker
```

### Scelte tecniche

- **Nessun framework**: moduli ES nativi, caricati direttamente dal browser.
- **Stato versionato**: `localStorage` con chiave `gdl.state.v1`; normalizzazione dei dati corrotti e migrazione tollerante.
- **Banca importata**: `IndexedDB` separato, così un listato esterno non viene mai confuso con le domande incluse.
- **Routing hash**: funziona su qualsiasi hosting statico e offline, senza regole di rewrite.
- **Timer**: basato su timestamp di inizio, non su un contatore incrementale; sopravvive a reload e schede in background.
- **Service worker**: precache completo, network-first per le navigazioni, stale-while-revalidate per i dati, cache-first per gli asset.
- **Immagini**: ogni segnale usa `officialImage` se disponibile, altrimenti uno SVG originale coerente. Le figure dei quesiti restano nell’archivio `reference/` e sono escluse dal deploy pubblico; la configurazione filtra le domande con figura.

## Avvio locale

Serve un server statico: i moduli ES e il service worker non funzionano aprendo `index.html` con `file://`.

```bash
# opzione 1
python3 -m http.server 12000

# opzione 2
npm run serve
```

Apri `http://localhost:12000`. Non sono richiesti `npm install`, backend, database o chiavi API.

## Test

```bash
npm test
```

I test usano il test runner nativo di Node (nessuna dipendenza) e coprono:

- estrazione delle domande, modalità, assenza di duplicati, ripasso errori e domande mai viste;
- calcolo di corrette, errate e non risposte;
- valutazione dell’esame con soglia esatta di 3 errori e bilanciamento Vero/Falso;
- timer, tempo residuo, scadenza e ripresa da un inizio salvato;
- salvataggio, normalizzazione, export/import e reset dei progressi;
- validazione e merge dei listati importati;
- integrità della banca ufficiale: 25 argomenti, ID unici, risposte Vero/Falso, immagini esistenti, nessun duplicato testo+immagine;
- integrità dei contenuti: 25 moduli, 250 domande originali, 73 segnali, collegamenti tra mini quiz e banca dati, asset del manifest, precache del service worker;
- catalogo asset: 826 record, percorsi esistenti, 744 figure solo in `reference/`, 3.959 associazioni, coerenza tra `signs.json`, `catalog.json` e `credits.json`, `.vercelignore`.

Risultato attuale: **71 test superati, 0 falliti**.

## Deploy su Vercel

Il progetto è un sito statico puro: non serve una build.

```bash
npm i -g vercel
vercel          # anteprima
vercel --prod   # produzione
```

In alternativa, importa il repository su Vercel e lascia vuoto il comando di build; la directory di output è la radice. `vercel.json` imposta già:

- `cleanUrls` e niente trailing slash;
- `Cache-Control` conservativo per `service-worker.js` e `data/*`;
- `Content-Type` corretto per il manifest;
- header di sicurezza di base.

Il file `.vercelignore` esclude `reference/`, `tools/`, `tests/` e `AGENTS.md`; `reference/question-images/` è anche in `.gitignore`, quindi le figure dei quesiti non vengono pubblicate né versionate. Su un clone pulito l’app funziona con le 3.052 domande ufficiali senza figura; l’archivio locale resta sul computer di chi lo ha scaricato. Le figure erano incluse nella versione 1.1.0: se il repository è pubblico, usa un repository privato o riscrivi la cronologia prima di pubblicarlo. Dopo il deploy, il service worker si registra automaticamente. Per installare su iPhone: Safari → Condividi → **Aggiungi alla schermata Home**.

## Aggiornare o importare la banca dati

La banca ufficiale è già inclusa in `data/quizzes/official.json`. Per sostituirla con una versione più recente:

1. Scarica il PDF del listato A/B dal Portale dell’Automobilista.
2. Rigenera il JSON con lo script di importazione, oppure importa un JSON già pronto da **Impostazioni → Banca dati delle domande**.
3. Mantieni `source: "official"` per le domande ministeriali e `sourceVersion` con la data del listato.
4. Esegui `npm test` e rigenera il precache con `python3 tools/build_sw.py`.

Formato minimo accettato dall’importazione:

```json
{
  "source": "official",
  "sourceVersion": "2026.1",
  "questions": [
    {
      "id": "Q0001",
      "topic": "precedenza",
      "question": "Testo della domanda",
      "answer": true,
      "explanation": "Spiegazione verificabile",
      "whyWrong": "Perché l’altra risposta è errata",
      "difficulty": "easy",
      "source": "official",
      "sourceVersion": "2026.1"
    }
  ]
}
```

Sono accettati anche i campi italiani `domanda`, `risposta`, `spiegazione`, `argomento`, `fonte`. Le domande senza testo o senza risposta Vero/Falso vengono scartate e il numero di righe scartate viene mostrato. Prima di importare un listato, verifica di averne i diritti e che sia la versione aggiornata.

## Limiti dichiarati

- Il listato ufficiale **non contiene spiegazioni didattiche**. Per le domande ministeriali l’app mostra la risposta corretta e un collegamento al modulo; le spiegazioni complete sono disponibili nelle 250 domande originali.
- Le immagini dei segnali sono state ricavate dal listato e dalla raccolta QuizPatenteB. Alcuni segnali molto specifici (per esempio i limiti di velocità 30/50/90 km/h) usano uno schema SVG perché l’immagine ufficiale corrispondente non era univoca.
- Non ci sono account né sincronizzazione: i progressi restano nel browser. Cancellando i dati del sito si perdono, salvo backup esportato.
- Su iOS il salvataggio è legato a Safari e alla schermata Home; se il sito viene rimosso dai dati o l’app viene reinstallata, usa il backup JSON.
- Il timer usa l’orologio del dispositivo. Cambiare l’ora di sistema può alterare il tempo residuo.
- Non sono inclusi aggiornamenti automatici delle norme: la data di verifica è indicata nei contenuti e nelle impostazioni.
- Il progetto non è stato pubblicato automaticamente su Vercel in questa sessione: la configurazione è pronta, ma l’URL di produzione dipende dal deploy dell’utente.

## Accessibilità e responsive

- Layout mobile-first con tabbar su smartphone e sidebar su desktop.
- Skip link, focus visibile, `aria-current`, `aria-pressed`, ruoli e etichette per i controlli.
- Contrasto curato per tema chiaro e scuro; rispetto di `prefers-reduced-motion`.
- Nessun pulsante decorativo: ogni azione ha un effetto o uno stato.
- Tabelle e griglie scrollabili senza overflow orizzontale della pagina.

## Fonti e aggiornamenti

- [Portale dell’Automobilista](https://www.portaleautomobilista.it/)
- [Normattiva — Codice della Strada](https://www.normattiva.it/)
- [Ministero delle Infrastrutture e dei Trasporti](https://www.mit.gov.it/)
- [Ed0ardo/QuizPatenteB](https://github.com/Ed0ardo/QuizPatenteB) — immagini dei segnali, licenza MIT

Per aggiornare i contenuti: modifica i JSON in `data/`, poi rigenera il precache con `python3 tools/build_sw.py` e riesegui `npm test`.
