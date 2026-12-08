from signs_lib import add_signs
S = []
def add(**kw):
    base = {"code": None, "keywords": [], "lesson": None}
    base.update(kw)
    S.append(base)

add(id="pannello-distanza", category="pannelli", name="Pannello di distanza", shape="plate", symbol="text", text=["100 m"], textSize=20,
    meaning="Indica a quanti metri inizia la prescrizione del segnale sopra.", behavior="Preparati: il divieto o l’obbligo inizia tra 100 metri.",
    limits="Il valore è espresso in metri.", example="«Divieto di sosta» + «100 m» significa che il divieto inizia 100 m più avanti.",
    mistakes=["Pensare che indichi l’estensione.", "Ignorare il pannello e applicare subito il divieto."], keywords=["pannello", "distanza", "100 m"], lesson="L11")
add(id="pannello-estensione", category="pannelli", name="Pannello di estensione", shape="plate", symbol="text", text=["per 200 m"], textSize=17,
    meaning="Indica per quanti metri continua la prescrizione.", behavior="Rispetta il divieto o l’obbligo per tutto il tratto indicato.",
    limits="Il valore è espresso in metri.", example="«Divieto di sorpasso» + «per 200 m» vale per i prossimi 200 metri.",
    mistakes=["Confonderlo con la distanza dall’inizio.", "Interrompere il divieto prima del termine."], keywords=["pannello", "estensione"], lesson="L11")
add(id="pannello-inizio", category="pannelli", name="Pannello di inizio", shape="plate", symbol="text", text=["inizio"], textSize=18,
    meaning="Indica l’inizio di una zona o di una prescrizione.", behavior="Da quel punto la regola è attiva.",
    limits="Spesso usato per le zone a sosta regolamentata.", example="«Zona rimozione» + «inizio» segna dove comincia la zona.",
    mistakes=["Pensare che indichi la fine.", "Ignorare il punto di partenza."], keywords=["pannello", "inizio"], lesson="L11")
add(id="pannello-fine", category="pannelli", name="Pannello di fine", shape="plate", symbol="text", text=["fine"], textSize=18,
    meaning="Indica la fine di una zona o di una prescrizione.", behavior="Da quel punto la regola non è più attiva.",
    limits="Chiude la prescrizione indicata.", example="«Zona rimozione» + «fine» segna il termine della zona.",
    mistakes=["Pensare che il divieto continui.", "Confonderlo con il segnale di fine divieto."], keywords=["pannello", "fine"], lesson="L11")
add(id="pannello-continuazione", category="pannelli", name="Pannello di continuazione", shape="plate", symbol="text", text=["continua"], textSize=17,
    meaning="Indica che la prescrizione prosegue dopo l’incrocio.", behavior="Anche dopo l’intersezione il divieto o l’obbligo resta valido.",
    limits="Serve a evitare che il divieto decada all’incrocio.", example="Dopo l’incrocio il divieto di sosta continua: il pannello lo specifica.",
    mistakes=["Pensare che il divieto finisca all’incrocio.", "Ignorare il pannello."], keywords=["pannello", "continuazione"], lesson="L11")

add(id="zona-rimozione", category="complementari", name="Zona rimozione", shape="plate", symbol="text", text=["Zona", "rimozione"], textSize=15,
    meaning="Avverte che i veicoli in sosta vietata possono essere rimossi.", behavior="Non sostare nelle aree vietate: rischi la rimozione forzata.",
    limits="Vale nella zona indicata.", example="In una zona rimozione, l’auto in divieto può essere portata via.",
    mistakes=["Pensare che sia solo un avviso senza conseguenze.", "Sostare «per poco»."], keywords=["rimozione", "carro attrezzi"], lesson="L05")
add(id="sosta-tempo", category="complementari", name="Sosta a tempo", shape="plate", symbol="text", text=["Sosta", "1 ora"], textSize=16,
    meaning="Indica la durata massima consentita per la sosta.", behavior="Esponi il disco orario e rispetta il tempo indicato.",
    limits="Il tempo massimo è quello riportato.", example="Con «Sosta 1 ora» devi lasciare l’auto per non più di un’ora.",
    mistakes=["Pensare che il tempo sia minimo.", "Non esporre il disco orario."], keywords=["sosta", "disco orario", "tempo"], lesson="L05")
add(id="eccetto-residenti", category="complementari", name="Eccetto residenti", shape="plate", symbol="text", text=["Eccetto", "residenti"], textSize=15,
    meaning="Limita un divieto ai non residenti.", behavior="Se sei residente puoi accedere o sostare, secondo le regole locali; altrimenti no.",
    limits="L’eccezione vale solo per i residenti indicati.", example="Un divieto di transito con «eccetto residenti» non vale per chi abita lì.",
    mistakes=["Pensare che valga per tutti.", "Entrare senza essere residente."], keywords=["residenti", "eccezione"], lesson="L11")
add(id="eccetto-elettrici", category="complementari", name="Eccetto veicoli elettrici", shape="plate", symbol="text", text=["Eccetto", "elettrici"], textSize=14,
    meaning="Esclude i veicoli elettrici da un divieto.", behavior="Se guidi un veicolo elettrico puoi accedere o sostare, secondo le regole locali.",
    limits="L’eccezione riguarda solo i veicoli elettrici.", example="In una zona a traffico limitato, il pannello può ammettere le auto elettriche.",
    mistakes=["Pensare che valga per le ibride non plug-in.", "Ignorare le altre condizioni del divieto."], keywords=["elettrico", "eccezione"], lesson="L11")

add(id="linea-continua", category="orizzontale", name="Linea continua", shape="horizontal", symbol="continuous",
    meaning="Linea bianca continua che non può essere attraversata.", behavior="Resta nella tua corsia e non sorpassare.",
    limits="Può separare sensi di marcia o delimitare una corsia.", example="Al centro di una strada di montagna, la linea continua vieta il sorpasso.",
    mistakes=["Attraversarla per sorpassare.", "Pensare che sia solo un suggerimento."], keywords=["linea continua", "striscia", "sorpasso"], lesson="L07")
add(id="linea-tratteggiata", category="orizzontale", name="Linea tratteggiata", shape="horizontal", symbol="dashed",
    meaning="Linea bianca discontinua che può essere attraversata.", behavior="Puoi attraversarla se la manovra è sicura.",
    limits="Non obbliga a sorpassare: consente la manovra.", example="In un rettilineo con linea tratteggiata puoi superare, se c’è visibilità.",
    mistakes=["Pensare che il sorpasso sia obbligatorio.", "Attraversarla senza controllare."], keywords=["linea tratteggiata", "sorpasso"], lesson="L07")
add(id="strisce-pedonali", category="orizzontale", name="Attraversamento pedonale", shape="horizontal", symbol="stripes",
    meaning="Strisce bianche che indicano l’attraversamento dei pedoni.", behavior="Dai precedenza ai pedoni e non fermarti sopra le strisce.",
    limits="La sosta e la fermata sopra le strisce sono vietate.", example="Se un pedone è sulle strisce, ti fermi e lo lasci passare.",
    mistakes=["Parcheggiare sulle strisce.", "Superare un veicolo fermo davanti alle strisce."], keywords=["strisce", "pedoni", "zebra"], lesson="L07")
add(id="linea-arresto", category="orizzontale", name="Linea di arresto", shape="horizontal", symbol="stopLine",
    meaning="Striscia trasversale presso STOP o semaforo.", behavior="Fermati prima della linea, senza superarla.",
    limits="Indica il punto di arresto.", example="Con il rosso ti fermi prima della linea di arresto.",
    mistakes=["Fermarsi oltre la linea.", "Occupare l’attraversamento pedonale."], keywords=["linea arresto", "stop", "semaforo"], lesson="L07")
add(id="stalli-blu", category="orizzontale", name="Stalli di sosta a pagamento", shape="horizontal", symbol="parkingBays",
    meaning="Strisce blu che delimitano parcheggi a pagamento.", behavior="Sosta solo pagando e rispettando gli orari indicati.",
    limits="Le regole sono indicate dalla segnaletica e dal gestore.", example="Parcheggi nelle strisce blu e paghi alla colonnina o con l’app.",
    mistakes=["Parcheggiare gratis nelle strisce blu.", "Occupare due stalli."], keywords=["strisce blu", "parcheggio", "pagamento"], lesson="L07")
add(id="freccia-dritto", category="orizzontale", name="Freccia direzionale", shape="horizontal", symbol="arrowStraight",
    meaning="Indica la direzione consentita nella corsia.", behavior="Segui la direzione della freccia.",
    limits="Vale per la corsia in cui ti trovi.", example="In una corsia con freccia dritto non puoi svoltare.",
    mistakes=["Svoltare dalla corsia sbagliata.", "Cambiare corsia all’ultimo momento."], keywords=["freccia", "corsia", "direzione"], lesson="L07")

add(id="semaforo-veicolare", category="luminosi", name="Semaforo veicolare", shape="traffic-light", symbol="text",
    meaning="Regola il traffico con luci rossa, gialla e verde.", behavior="Rosso: fermati. Giallo: fermati se sicuro. Verde: prosegui con prudenza.",
    limits="Prevale sui segnali verticali e sulla segnaletica orizzontale.", example="Con il rosso ti fermi prima della linea; con il verde controlli pedoni e incrocio.",
    mistakes=["Accelerare con il giallo.", "Entrare nell’incrocio bloccato con il verde."], keywords=["semaforo", "rosso", "verde", "giallo"], lesson="L08")
add(id="semaforo-pedonale", category="luminosi", name="Semaforo pedonale", shape="traffic-light", symbol="text",
    meaning="Regola l’attraversamento dei pedoni.", behavior="I pedoni attraversano con il verde pedonale; i veicoli rispettano il loro semaforo.",
    limits="Può essere a chiamata o sincronizzato con il semaforo veicolare.", example="Il pedone aspetta il verde pedonale prima di attraversare.",
    mistakes=["Attraversare con il rosso pedonale.", "I veicoli passare con il rosso."], keywords=["semaforo pedonale", "pedoni"], lesson="L08")

add_signs(S)
print("ok", len(S))
