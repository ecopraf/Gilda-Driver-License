# Verifica PWA su iPhone e iPad

Data della verifica automatica: **10 dicembre 2026**; aggiornamento 2.8.0: **20 dicembre 2026**; aggiornamento 2.8.1: **21 dicembre 2026**; aggiornamento 2.8.2: **21 dicembre 2026**; Increment A 2.9.0: **21 dicembre 2026**.
Versione verificata: **2.8.2**.
Produzione: <https://ecopraf.github.io/Gilda-Driver-License/>.

## Stato delle verifiche

| Tipo | Stato | Note |
|---|---|---|
| Automatica in Chromium headless | Eseguita | `npm test` e `npm run test:e2e` |
| Manuale su iPhone fisico | **PASSED — 7 test lifecycle** | Eseguito sulla PWA iOS installata; dettagli nella sezione 10 di `release-2.8.2-report.md` |
| Manuale su iPad fisico | **Non registrato** | La checklist completa non è stata registrata |

La suite automatica verifica il comportamento della PWA in Chromium. **Non dimostra** che Safari iOS installi, conservi o riprenda l’app allo stesso modo. La validazione manuale 2.8.2 ha superato i 7 test lifecycle registrati nel release report; le altre righe della checklist restano “Da eseguire” perché non esiste un’evidenza equivalente.

## Cosa è stato verificato automaticamente

La suite `npm run test:e2e` usa Chromium headless con viewport mobile 390×844 e controlla:

- manifest con `lang: it`, `start_url`, `scope`, `display: standalone`, icone 192/512 e maskable;
- service worker attivo con **1.165 risorse** in precache;
- ricaricamento della dashboard con rete disattivata dopo il primo caricamento;
- barra superiore con indicatore **Offline**;
- nessun errore JavaScript durante navigazione, quiz, esame, scenari e modalità offline;
- assenza di overflow orizzontale sulle schermate principali;
- pausa e ripresa del tempo lezione con `visibilitychange`, `pagehide` e `pageshow`;
- accessibilità WCAG 2.1 A/AA senza violazioni gravi o critiche su 13 route, in tema chiaro e scuro;
- 216 test unitari e statici superati (196 baseline 2.8.2 + 20 contract test Increment A), inclusi event model, event store, repository, reset, tempo effettivo e pausa in background delle lezioni.

I progressi sono salvati in `localStorage`; gli eventi didattici sono salvati in IndexedDB (`gdl-events`) e non sono necessari per il rendering offline. Questa verifica copre il comportamento del service worker e del layout mobile in Chromium. **Non sostituisce un test su un iPhone o iPad fisico**, perché Safari iOS ha regole proprie su cache, storage e installazione.

## Checklist manuale completa su iPhone/iPad

Eseguire una volta su iPhone e una volta su iPad, con iOS/iPadOS aggiornato. Annotare data, modello e versione del sistema. Le righe non coperte dai 7 test lifecycle restano da eseguire e non vanno considerate superate.

| # | Passo | Risultato atteso | Esito |
|---:|---|---|---|
| 1 | Aprire la produzione con **Safari** | La dashboard si carica e l’onboarding compare al primo avvio | Da eseguire |
| 2 | Toccare **Condividi → Aggiungi alla schermata Home** | Compare l’icona Gilda Drive e il nome “Gilda Drive” | Da eseguire |
| 3 | Aprire l’icona dalla schermata Home | L’app si apre a tutto schermo, senza barra degli indirizzi | Da eseguire |
| 4 | Completare l’onboarding e chiudere completamente l’app | Al riavvio nome, obiettivo e progressi sono ancora presenti | Da eseguire |
| 5 | Aprire un modulo, scorrere e tornare indietro | La posizione di lettura viene ripresa | Da eseguire |
| 6 | Aprire **Allenati**, rispondere a 5 domande e chiudere | Il quiz risulta nello storico e nelle statistiche | Da eseguire |
| 7 | Avviare una simulazione, rispondere e ricaricare la pagina | Il timer riprende dal tempo rimasto, non da 20:00 | Da eseguire |
| 8 | Avviare una simulazione e passare a un’altra app per almeno 30 secondi | Il timer continua a scalare correttamente al ritorno | Da eseguire |
| 9 | Bloccare il dispositivo durante una simulazione e riprenderla | La prova e il tempo residuo sono ancora disponibili | Da eseguire |
| 10 | Attivare **Modalità aereo**, chiudere e riaprire l’app | Dashboard, lezioni, segnali e banca dati restano disponibili | Da eseguire |
| 11 | In modalità aereo completare un quiz e un esame | Le risposte vengono salvate e l’esito è calcolato | Da eseguire |
| 12 | **Impostazioni → Esporta progressi** | Viene scaricato un file JSON valido | Da eseguire |
| 13 | Reimportare il backup | Progressi, preferiti e storico tornano disponibili | Da eseguire |
| 14 | Attivare il tema scuro di iOS | L’app in modalità “Automatico” passa al tema scuro | Da eseguire |
| 15 | Ruotare iPad in orizzontale e verticale | Nessun contenuto tagliato o overflow orizzontale | Da eseguire |
| 16 | Verificare le aree sicure su iPhone con notch | Tabbar e contenuti non finiscono sotto la home indicator | Da eseguire |
| 17 | Aprire la ricerca e digitare con la tastiera virtuale | Il campo resta visibile e il layout non si rompe | Da eseguire |
| 18 | Installare un aggiornamento e riaprire l’app | La nuova versione viene caricata; i progressi restano | Da eseguire |

## Verifiche che la CI non può fare

- Installazione da Safari e comparsa dell’icona nella schermata Home.
- Avvio standalone senza barra degli indirizzi.
- Sospensione dell’app, blocco schermo e passaggio a un’altra app.
- Tastiera virtuale e safe area su iPhone con notch.
- Rotazione e layout su iPad reale.
- Persistenza dopo chiusura forzata e dopo un aggiornamento di iOS.
- Eventuale rimozione dei dati da parte di Safari per inattività o pressione sullo spazio.

## Limiti noti di Safari iOS

- **Storage evacuabile**: Safari può rimuovere i dati dei siti non usati per molto tempo o in caso di pressione sullo spazio. Il backup JSON in **Impostazioni** è il sistema di recupero; va esportato periodicamente.
- **Installazione solo da Safari**: su iOS non è possibile installare la PWA da Chrome o Firefox. La guida in-app lo spiega già.
- **Nessuna notifica push**: l’app non usa notifiche e non richiede permessi.
- **Cache del service worker**: dopo un aggiornamento può servire chiudere e riaprire l’app, oppure usare **Impostazioni → Aggiorna**.
- **Primo caricamento**: la banca ufficiale pesa circa 4,8 MB non compressi. Su rete lenta il primo avvio può richiedere qualche secondo; dopo il precache l’app funziona offline.

## Come ripetere la verifica automatica

```bash
npm ci
npm test
npx playwright-core install --with-deps chromium
npm run test:e2e
```

La suite avvia da sola un server statico sulla porta 4173. Se Chromium non è in un percorso standard, impostare `CHROMIUM_PATH`. Su un computer senza Chromium/Chrome la suite termina con un messaggio esplicito.
