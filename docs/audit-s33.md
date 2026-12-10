# Correzione normativa S33 — avaria in corsia di emergenza

Data della verifica: **10 dicembre 2026**.
Branch: `hotfix/s33-normative-correction`.
Stato: **in verifica, non rilasciato**.

## Perché serve la correzione

La 2.0.3 spiega S33 con questa frase:

> Prima di scendere devi indossare il giubbotto o le bretelle retroriflettenti (art. 162).

La frase presenta l’obbligo come assoluto. L’art. 162, comma 4-ter, però lo collega ai casi del comma 1 e solo in quei casi lo estende alle corsie di emergenza e alle piazzole. Nella scena di S33 la visibilità è buona, è giorno e le luci di posizione funzionano: l’obbligo giuridico può quindi non ricorrere. Indossare il giubbotto resta comunque la condotta prudente e la risposta corretta.

## Testo vigente verificato su Normattiva

### Art. 162, comma 1

> Fatti salvi gli obblighi di cui all’art. 152, fuori dei centri abitati i veicoli, esclusi i velocipedi, i ciclomotori a due ruote e i motocicli, che per qualsiasi motivo siano fermi sulla carreggiata, di notte quando manchino o siano inefficienti le luci posteriori di posizione o di emergenza e, in ogni caso, anche di giorno, quando non possono essere scorti a sufficiente distanza da coloro che sopraggiungono da tergo, devono essere presegnalati con il segnale mobile di pericolo, di cui i veicoli devono essere dotati. Il segnale deve essere collocato alla distanza prevista dal regolamento.

### Art. 162, comma 4-ter

> A decorrere dal 1° aprile 2004, nei casi indicati al comma 1 è fatto divieto al conducente di scendere dal veicolo e circolare sulla strada senza avere indossato giubbotto o bretelle retroriflettenti ad alta visibilità. Tale obbligo sussiste anche se il veicolo si trova sulle corsie di emergenza o sulle piazzole di sosta.

### Art. 176, comma 8

> Qualora la natura del guasto renda impossibile spostare il veicolo sulla corsia per la sosta di emergenza o sulla piazzola d’emergenza, oppure allorché il veicolo sia costretto a fermarsi su tratti privi di tali appositi spazi, deve essere collocato, posteriormente al veicolo e alla distanza di almeno 100 m dallo stesso, l’apposito segnale mobile. Lo stesso obbligo incombe al conducente durante la sosta sulla banchina di emergenza, di notte o in ogni altro caso di limitata visibilità, qualora siano inefficienti le luci di posizione.

Fonti:

- Art. 162: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art162>
- Art. 176: <https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art176>

## Interpretazione didattica

1. Il comma 1 riguarda i veicoli fermi fuori dai centri abitati. Di notte richiede il presegnalamento quando mancano o sono inefficienti le luci posteriori di posizione o di emergenza; di giorno quando il veicolo non può essere scorto a sufficiente distanza.
2. Il comma 4-ter vieta di scendere e circolare senza giubbotto o bretelle **nei casi del comma 1**. Lo stesso obbligo vale anche sulle corsie di emergenza e sulle piazzole, ma non diventa un obbligo indistinto per ogni avaria.
3. Nella scena S33 la giornata è limpida, il veicolo si vede a distanza, è giorno e le luci di posizione funzionano. L’obbligo del comma 4-ter può quindi non ricorrere; indossare il giubbotto resta la scelta prudente, perché in autostrada la visibilità può cambiare rapidamente.
4. Il triangolo non è richiesto in corsia di emergenza, di giorno, con luci di posizione funzionanti. Serve a 100 m se il veicolo resta in carreggiata, se non è possibile spostarlo in corsia o piazzola, oppure sulla banchina di notte o con visibilità limitata quando le luci di posizione sono inefficienti.

## Modifica applicata

### Situazione

Prima:

> In autostrada il motore si spegne e riesci a fermarti nella corsia di emergenza. È giorno e le luci di posizione funzionano. Cosa fai?

Dopo:

> In autostrada il motore si spegne e riesci a fermarti nella corsia di emergenza. È giorno, la giornata è limpida, il veicolo si vede a distanza e le luci di posizione funzionano. Cosa fai?

### Spiegazione

Prima:

> Prima di scendere devi indossare il giubbotto o le bretelle retroriflettenti (art. 162). Accendi le luci di emergenza e, se puoi farlo in sicurezza, fai scendere i passeggeri e portali dietro la barriera, lontano dalle corsie. Chiama il 112. Di giorno, con luci di posizione funzionanti, il triangolo non è richiesto sulla corsia di emergenza; serve invece a 100 metri se il veicolo resta in carreggiata o se di notte o con scarsa visibilità le luci di posizione non funzionano (art. 176, comma 8). Non sostare tra le corsie.

Dopo:

> Indossare il giubbotto prima di scendere è la scelta prudente e la risposta corretta. L’obbligo giuridico dell’art. 162, comma 4-ter, vale nei casi del comma 1: fuori dai centri abitati, di notte con luci posteriori mancanti o inefficienti, oppure di giorno quando il veicolo non può essere scorto a sufficiente distanza. Vale anche se il veicolo si trova sulle corsie di emergenza o sulle piazzole di sosta. Qui la giornata è limpida e il veicolo si vede a distanza: il giubbotto può non essere obbligatorio per legge, ma indossarlo resta la condotta sicura, perché in autostrada basta poco per diventare meno visibili. Accendi le luci di emergenza e, se puoi farlo in sicurezza, fai scendere i passeggeri e portali dietro la barriera, lontano dalle corsie. Chiama il 112. Di giorno, con luci di posizione funzionanti, il triangolo non è richiesto sulla corsia di emergenza; serve invece a 100 metri se il veicolo resta in carreggiata o se di notte o con scarsa visibilità le luci di posizione non funzionano (art. 176, comma 8). Non sostare tra le corsie.

### Alternativa A

Prima:

> Senza giubbotto sei poco visibile; in questa situazione il triangolo non è richiesto e restare tra le corsie è pericoloso.

Dopo:

> Senza giubbotto aumenti il rischio di non essere visto; in questa situazione il triangolo non è richiesto e restare tra le corsie è pericoloso.

## Test di regressione

Il test `S33 distingue la scelta prudente dall’obbligo giuridico del giubbotto` verifica:

- identificativo `S33`, argomento `guida-sicura`, modulo `L24` e risposta `b`;
- presenza della visibilità buona nella situazione;
- richiamo all’art. 162, comma 4-ter, e ai casi del comma 1;
- riferimento alla distanza di avvistamento;
- distinzione esplicita tra “può non essere obbligatorio per legge” e “condotta sicura”;
- conferma del triangolo secondo l’art. 176, comma 8;
- assenza della vecchia formulazione “Prima di scendere devi indossare il giubbotto”.

## Strategia di versionamento proposta

La correzione non è inclusa nella 2.0.3 già pubblicata. Dopo approvazione propongo una patch **2.0.4**, con:

- bump di `package.json`, `package-lock.json`, `data/config/app.json` e service worker generato;
- voce `2.0.4` nel changelog;
- nuova build e deploy GitHub Pages;
- nessuna modifica a storage, statistiche, `readiness()`, SRS, altri scenari o banca quiz.

Fino a quella approvazione il branch resta separato e la versione online resta la 2.0.3.
