from signs_lib import add_signs
S = []
def add(**kw):
    base = {"code": None, "keywords": [], "lesson": None}
    base.update(kw)
    S.append(base)

add(id="senso-vietato", category="divieto", name="Senso vietato", shape="no-entry", symbol="text",
    meaning="Vieta l’accesso in quel senso di marcia.", behavior="Non entrare: è l’uscita di una strada a senso unico o un accesso vietato.",
    limits="Vale per tutti i veicoli, salvo diversa indicazione.", example="Lo trovi all’uscita di una strada a senso unico: entrando andresti contromano.",
    mistakes=["Confonderlo con il divieto di transito.", "Entrare pensando che sia a senso unico alternato."], keywords=["senso vietato", "contromano", "no entry"], lesson="L04")
add(id="divieto-transito", category="divieto", name="Divieto di transito", shape="prohibition", symbol="car",
    meaning="Vieta il transito a tutti i veicoli o alla categoria indicata.", behavior="Non proseguire in quel tratto.",
    limits="Vale fino al prossimo incrocio o al segnale di fine, salvo pannelli.", example="Una strada chiusa ai veicoli: devi scegliere un altro percorso.",
    mistakes=["Pensare che valga solo per le auto se il simbolo è generico.", "Ignorare i pannelli sotto il segnale."], keywords=["divieto transito", "chiuso"], lesson="L04")
add(id="divieto-sorpasso", category="divieto", name="Divieto di sorpasso", shape="prohibition", symbol="overtaking",
    meaning="Vieta di superare i veicoli a motore.", behavior="Resta dietro e aspetta la fine del divieto.",
    limits="Vale fino al segnale di fine o al prossimo incrocio.", example="In un tratto con poca visibilità non puoi superare il camion che ti precede.",
    mistakes=["Sorpassare comunque se la strada sembra libera.", "Pensare che valga solo per i camion."], keywords=["sorpasso", "divieto"], lesson="L15")
add(id="divieto-sosta", category="divieto", name="Divieto di sosta", shape="no-parking", symbol="text",
    meaning="Vieta di lasciare il veicolo in sosta.", behavior="Puoi fermarti brevemente, ma non sostare.",
    limits="Vale nel tratto indicato, salvo pannelli.", example="Puoi far scendere un passeggero, ma non lasciare l’auto.",
    mistakes=["Pensare che vieti anche la fermata.", "Parcheggiare con le luci di emergenza."], keywords=["divieto sosta", "parcheggio"], lesson="L05")
add(id="divieto-fermata", category="divieto", name="Divieto di fermata", shape="no-stopping", symbol="text",
    meaning="Vieta sia la fermata sia la sosta.", behavior="Non fermarti nemmeno per far salire o scendere qualcuno.",
    limits="La X rossa distingue questo segnale dal divieto di sosta.", example="Davanti a un passo carrabile non puoi fermarti neppure un attimo.",
    mistakes=["Fermarsi «solo un minuto».", "Confonderlo con il divieto di sosta."], keywords=["divieto fermata"], lesson="L05")
add(id="limite-50", category="divieto", name="Limite di velocità 50 km/h", shape="prohibition", symbol="speed", value=50,
    meaning="Indica la velocità massima consentita: 50 km/h.", behavior="Non superare i 50 km/h.",
    limits="Vale fino al segnale di fine o a un nuovo limite.", example="In un tratto urbano con scuole il limite può essere abbassato a 50 o meno.",
    mistakes=["Considerarlo una velocità consigliata.", "Superarlo durante un sorpasso."], keywords=["limite", "50", "velocità"], lesson="L13")
add(id="limite-30", category="divieto", name="Limite di velocità 30 km/h", shape="prohibition", symbol="speed", value=30,
    meaning="Indica la velocità massima consentita: 30 km/h.", behavior="Riduci a 30 km/h o meno.",
    limits="Tipico nelle zone residenziali o vicino alle scuole.", example="In una zona 30 i pedoni hanno più spazio e tempo.",
    mistakes=["Mantenere i 50 km/h urbani.", "Pensare che sia un limite minimo."], keywords=["limite", "30", "zona 30"], lesson="L13")
add(id="limite-90", category="divieto", name="Limite di velocità 90 km/h", shape="prohibition", symbol="speed", value=90,
    meaning="Indica la velocità massima consentita: 90 km/h.", behavior="Non superare i 90 km/h.",
    limits="Può essere inferiore al limite ordinario della strada.", example="Su un’extraurbana con curve il limite scende a 90.",
    mistakes=["Ignorare il cartello perché il limite ordinario è più alto.", "Superarlo in discesa."], keywords=["limite", "90"], lesson="L13")
add(id="divieto-clacson", category="divieto", name="Divieto di segnalazioni acustiche", shape="prohibition", symbol="horn",
    meaning="Vieta l’uso del clacson.", behavior="Non usare il clacson, salvo pericolo immediato.",
    limits="Tipico vicino a ospedali e zone residenziali.", example="In città non usi il clacson per far spostare chi ti precede.",
    mistakes=["Usarlo per protestare.", "Pensare che valga solo di notte."], keywords=["clacson", "rumore"], lesson="L20")
add(id="divieto-bici", category="divieto", name="Divieto di transito ai velocipedi", shape="prohibition", symbol="bike",
    meaning="Vieta il transito alle biciclette.", behavior="I ciclisti devono seguire un percorso alternativo.",
    limits="Vale per i velocipedi, non per tutti i veicoli.", example="In una galleria vietata alle bici, il ciclista deve deviare.",
    mistakes=["Pensare che valga per tutti i veicoli.", "Ignorare il divieto con la bici."], keywords=["bici", "divieto"], lesson="L04")
add(id="divieto-pedoni", category="divieto", name="Divieto di transito ai pedoni", shape="prohibition", symbol="person",
    meaning="Vieta il transito ai pedoni.", behavior="I pedoni non devono passare in quel tratto.",
    limits="Tipico su strade veloci o in galleria.", example="In autostrada i pedoni non possono circolare.",
    mistakes=["Pensare che i pedoni possano sempre passare.", "Confonderlo con il percorso pedonale."], keywords=["pedoni", "divieto"], lesson="L04")
add(id="divieto-mezzi-pesanti", category="divieto", name="Divieto di transito ai mezzi pesanti", shape="prohibition", symbol="truck",
    meaning="Vieta il transito ai veicoli pesanti.", behavior="I mezzi oltre la massa indicata devono deviare.",
    limits="Può essere accompagnato da un limite di massa.", example="Un camion non può entrare nel centro storico.",
    mistakes=["Pensare che valga per tutti i veicoli.", "Ignorare il pannello con la massa."], keywords=["camion", "mezzi pesanti"], lesson="L04")
add(id="limite-altezza", category="divieto", name="Limite di altezza", shape="prohibition", symbol="text", text=["3,5 m"], textSize=18,
    meaning="Vieta il transito ai veicoli più alti del valore indicato.", behavior="Verifica l’altezza del tuo veicolo prima di passare.",
    limits="Il valore è indicato nel segnale.", example="Un furgone alto 3,8 m non può passare sotto un ponte con limite 3,5 m.",
    mistakes=["Sottovalutare il carico sul tetto.", "Pensare che il limite riguardi la larghezza."], keywords=["altezza", "ponte"], lesson="L19")

add(id="direzione-dritto", category="obbligo", name="Direzione obbligatoria: dritto", shape="obligation", symbol="arrowStraight",
    meaning="Impone di proseguire dritto.", behavior="Non svoltare a destra o a sinistra.",
    limits="Vale fino al segnale di fine o all’incrocio successivo.", example="In una corsia con freccia dritto puoi solo andare avanti.",
    mistakes=["Svoltare lo stesso.", "Confonderlo con un’indicazione."], keywords=["obbligo", "dritto"], lesson="L06")
add(id="direzione-destra", category="obbligo", name="Direzione obbligatoria: destra", shape="obligation", symbol="arrowRight",
    meaning="Impone di svoltare a destra.", behavior="Segnala e svolta a destra.",
    limits="Vale per quel punto della viabilità.", example="Un’isola di traffico ti obbliga a girare a destra.",
    mistakes=["Andare dritto ignorando il segnale.", "Svoltare a sinistra."], keywords=["obbligo", "destra"], lesson="L06")
add(id="direzione-sinistra", category="obbligo", name="Direzione obbligatoria: sinistra", shape="obligation", symbol="arrowLeft",
    meaning="Impone di svoltare a sinistra.", behavior="Segnala e svolta a sinistra.",
    limits="Vale per quel punto della viabilità.", example="All’uscita di un’area di servizio puoi solo girare a sinistra.",
    mistakes=["Andare dritto.", "Svoltare a destra."], keywords=["obbligo", "sinistra"], lesson="L06")
add(id="rotatoria-obbligo", category="obbligo", name="Rotatoria", shape="obligation", symbol="roundaboutMandatory",
    meaning="Impone di percorrere la rotatoria nel senso indicato.", behavior="Entra nell’anello e percorrilo in senso antiorario.",
    limits="Non dà la precedenza: all’ingresso vale la segnaletica.", example="All’ingresso di una rotatoria segui le frecce circolari.",
    mistakes=["Percorrerla in senso orario.", "Pensare che dia la precedenza."], keywords=["rotatoria", "obbligo"], lesson="L18")
add(id="tenere-destra", category="obbligo", name="Tenere la destra", shape="obligation", symbol="keepRight",
    meaning="Impone di passare a destra di un ostacolo o di un’isola.", behavior="Spostati a destra e prosegui.",
    limits="Vale per il punto indicato.", example="Un’isola di traffico va lasciata sulla sinistra: passi a destra.",
    mistakes=["Passare a sinistra.", "Ignorare l’ostacolo."], keywords=["tenere destra", "isola"], lesson="L06")
add(id="velocita-minima", category="obbligo", name="Velocità minima 30 km/h", shape="obligation", symbol="minSpeed", value=30,
    meaning="Impone di non scendere sotto i 30 km/h.", behavior="Mantieni una velocità almeno pari a 30 km/h, salvo condizioni che impongano di rallentare.",
    limits="Non è un limite massimo.", example="In una corsia riservata ai veicoli lenti puoi trovare una velocità minima.",
    mistakes=["Pensare che sia un limite massimo.", "Rallentare senza motivo sotto il minimo."], keywords=["velocità minima"], lesson="L06")
add(id="pista-ciclabile", category="obbligo", name="Pista ciclabile", shape="obligation", symbol="bike",
    meaning="Indica un percorso riservato ai ciclisti.", behavior="I ciclisti devono usarla; gli altri veicoli non devono occuparla.",
    limits="Può essere esclusiva o promiscua, secondo la segnaletica.", example="Un’auto non può parcheggiare sulla pista ciclabile.",
    mistakes=["Pensare che sia un semplice consiglio.", "Occuparla con l’auto."], keywords=["pista ciclabile", "bici"], lesson="L06")
add(id="percorso-pedonale", category="obbligo", name="Percorso pedonale", shape="obligation", symbol="person",
    meaning="Indica un percorso riservato ai pedoni.", behavior="I pedoni devono usarlo; i veicoli non devono occuparlo.",
    limits="Può essere separato dalla carreggiata.", example="In un parco o lungo un viale, i pedoni seguono il percorso indicato.",
    mistakes=["Percorrerlo in auto.", "Confonderlo con un attraversamento."], keywords=["pedoni", "percorso"], lesson="L06")
add(id="catene-neve", category="obbligo", name="Catene per neve obbligatorie", shape="obligation", symbol="snow",
    meaning="Impone l’uso di catene o pneumatici invernali idonei.", behavior="Monta le catene o assicurati di avere pneumatici adatti prima di proseguire.",
    limits="Obbligo legato alle condizioni della strada.", example="In montagna, con neve, il segnale impone le catene.",
    mistakes=["Proseguire senza catene.", "Pensare che gli pneumatici estivi siano sufficienti."], keywords=["catene", "neve", "inverno"], lesson="L21")

add_signs(S)
print("ok", len(S))
