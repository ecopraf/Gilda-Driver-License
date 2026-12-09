# Verifica PWA su iPhone e iPad

Data della verifica automatica: **9 dicembre 2026**.
Produzione: <https://ecopraf.github.io/Gilda-Driver-License/>.

## Cosa è stato verificato automaticamente

La suite `npm run test:e2e` usa Chromium headless con viewport mobile 390×844 e controlla:

- manifest con `lang: it`, `start_url`, `scope`, `display: standalone`, icone 192/512 e maskable;
- service worker attivo con **1.151 risorse** in precache;
- ricaricamento della dashboard con rete disattivata dopo il primo caricamento;
- barra superiore con indicatore **Offline**;
- nessun errore JavaScript durante navigazione, quiz, esame e modalità offline;
- assenza di overflow orizzontale sulle schermate principali;
- accessibilità WCAG 2.1 A/AA senza violazioni gravi o critiche su 13 route, in tema chiaro e scuro.

I progressi sono salvati in `localStorage`; questa verifica copre il comportamento del service worker e del layout mobile in un browser Chromium. **Non sostituisce un test su un iPhone o iPad fisico**, perché Safari iOS ha regole proprie su cache, storage e installazione.

## Checklist manuale su iPhone/iPad

Eseguire una volta su iPhone e una volta su iPad, con iOS/iPadOS aggiornato.

| # | Passo | Risultato atteso | Esito |
|---:|---|---|---|
| 1 | Aprire la produzione con **Safari** | La dashboard si carica e l’onboarding compare al primo avvio | Da eseguire |
| 2 | Toccare **Condividi → Aggiungi alla schermata Home** | Compare l’icona Gilda Drive e il nome “Gilda Drive” | Da eseguire |
| 3 | Aprire l’icona dalla schermata Home | L’app si apre a tutto schermo, senza barra degli indirizzi | Da eseguire |
| 4 | Completare l’onboarding e chiudere l’app | Al riavvio nome, obiettivo e progressi sono ancora presenti | Da eseguire |
| 5 | Aprire un modulo, scorrere e tornare indietro | La posizione di lettura viene ripresa | Da eseguire |
| 6 | Aprire **Allenati**, rispondere a 5 domande e chiudere | Il quiz risulta nello storico e nelle statistiche | Da eseguire |
| 7 | Avviare una simulazione, rispondere e ricaricare la pagina | Il timer riprende dal tempo rimasto, non da 20:00 | Da eseguire |
| 8 | Attivare **Modalità aereo**, chiudere e riaprire l’app | Dashboard, lezioni, segnali e banca dati restano disponibili | Da eseguire |
| 9 | In modalità aereo completare un quiz e un esame | Le risposte vengono salvate e l’esito è calcolato | Da eseguire |
| 10 | **Impostazioni → Esporta progressi** | Viene scaricato un file JSON valido | Da eseguire |
| 11 | Reimportare il backup | Progressi, preferiti e storico tornano disponibili | Da eseguire |
| 12 | Attivare il tema scuro di iOS | L’app in modalità “Automatico” passa al tema scuro | Da eseguire |
| 13 | Ruotare iPad in orizzontale | Nessun contenuto tagliato o overflow orizzontale | Da eseguire |
| 14 | Verificare le aree sicure su iPhone con notch | Tabbar e contenuti non finiscono sotto la home indicator | Da eseguire |

## Limiti noti di Safari iOS

- **Storage evacuabile**: Safari può rimuovere i dati dei siti non usati per molto tempo o in caso di pressione sullo spazio. Il backup JSON in **Impostazioni** è il sistema di recupero; va esportato periodicamente.
- **Installazione solo da Safari**: su iOS non è possibile installare la PWA da Chrome o Firefox. La guida in-app lo spiega già.
- **Nessuna notifica push**: l’app non usa notifiche e non richiede permessi.
- **Cache del service worker**: dopo un aggiornamento può servire chiudere e riaprire l’app, oppure usare **Impostazioni → Aggiorna**.
- **Primo caricamento**: la banca ufficiale pesa circa 4,8 MB non compressi. Su rete lenta il primo avvio può richiedere qualche secondo; dopo il precache l’app funziona offline.

## Come ripetere la verifica automatica

```bash
npm install
npm run test:e2e
```

La suite avvia da sola un server statico sulla porta 4173. Se Chromium non è in un percorso standard, impostare `CHROMIUM_PATH`. Su un computer senza Chromium/Chrome la suite termina con un messaggio esplicito.
