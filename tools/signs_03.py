from signs_lib import add_signs
S = []
def add(**kw):
    base = {"code": None, "keywords": [], "lesson": None}
    base.update(kw)
    S.append(base)

add(id="parcheggio", category="indicazione", name="Parcheggio", shape="parking", symbol="text",
    meaning="Indica un’area di parcheggio.", behavior="Puoi sostare nell’area indicata, rispettando le regole locali.",
    limits="Può essere gratuito o a pagamento, secondo le strisce e i pannelli.", example="Il segnale blu con la P indica il parcheggio più vicino.",
    mistakes=["Pensare che sia sempre gratuito.", "Sostare fuori dagli spazi delimitati."], keywords=["parcheggio", "sosta", "P"], lesson="L05")
add(id="ospedale", category="indicazione", name="Ospedale", shape="indication", symbol="hospital",
    meaning="Indica la presenza di un ospedale o un pronto soccorso.", behavior="Prosegui nella direzione indicata; evita rumori inutili.",
    limits="Spesso accompagnato dal divieto di segnalazioni acustiche.", example="Segui il cartello con la H per raggiungere il pronto soccorso.",
    mistakes=["Confonderlo con un’area di servizio.", "Usare il clacson nelle vicinanze."], keywords=["ospedale", "pronto soccorso", "H"], lesson="L09")
add(id="autostrada", category="indicazione", name="Autostrada", shape="motorway", symbol="text", text=["A1", "Autostrada"], textSize=17,
    meaning="Indica l’inizio o l’itinerario di un’autostrada.", behavior="Prosegui secondo le indicazioni; in autostrada valgono regole specifiche.",
    limits="Limite ordinario 130 km/h per le auto, salvo segnaletica.", example="Il cartello verde con A1 conferma che sei in autostrada.",
    mistakes=["Confonderlo con una strada extraurbana (blu).", "Pensare che il limite sia sempre 130."], keywords=["autostrada", "A1", "verde"], lesson="L09")
add(id="una-direzione", category="indicazione", name="Senso unico", shape="indication", symbol="oneWay",
    meaning="Indica che la strada è a senso unico.", behavior="Prosegui nel senso indicato dalla freccia.",
    limits="Vale per tutto il tratto indicato.", example="La freccia bianca su fondo blu ti dice che non arriverà traffico opposto.",
    mistakes=["Entrare contromano.", "Pensare che sia un obbligo di svolta."], keywords=["senso unico", "freccia"], lesson="L09")
add(id="strada-senza-uscita", category="indicazione", name="Strada senza uscita", shape="indication", symbol="deadEnd",
    meaning="Indica che la strada non prosegue oltre.", behavior="Puoi entrare solo se devi raggiungere un luogo lungo la strada.",
    limits="Non è un divieto di transito.", example="Un vicolo chiuso: entri solo se abiti lì o devi andare in un’attività.",
    mistakes=["Pensare che sia vietata.", "Aspettarti una via d’uscita dall’altro lato."], keywords=["senza uscita", "vicolo cieco"], lesson="L09")
add(id="attraversamento-ind", category="indicazione", name="Attraversamento pedonale (indicazione)", shape="indication", symbol="crosswalk",
    meaning="Indica un attraversamento pedonale.", behavior="Rallenta e lascia passare i pedoni.",
    limits="Può essere accompagnato da strisce bianche.", example="Il cartello blu segnala l’attraversamento più avanti.",
    mistakes=["Confonderlo con un divieto per i pedoni.", "Non rallentare."], keywords=["attraversamento", "pedoni"], lesson="L09")
add(id="distributore", category="indicazione", name="Distributore di carburante", shape="indication", symbol="fuel",
    meaning="Indica un distributore di carburante.", behavior="Prosegui nella direzione indicata per rifornirti.",
    limits="Può indicare la distanza dal distributore.", example="In autostrada il cartello indica il prossimo distributore.",
    mistakes=["Pensare che indichi un’officina.", "Ignorare la distanza indicata."], keywords=["carburante", "benzina", "distributore"], lesson="L09")
add(id="area-servizio", category="indicazione", name="Area di servizio", shape="motorway", symbol="text", text=["Area di", "servizio"], textSize=16,
    meaning="Indica un’area di servizio autostradale.", behavior="Segui l’uscita indicata per fermarti.",
    limits="Può indicare la distanza.", example="Dopo molti chilometri, l’area di servizio è il punto per una pausa.",
    mistakes=["Confonderla con un’uscita.", "Fermarsi in corsia di emergenza invece che nell’area."], keywords=["area servizio", "autostrada"], lesson="L09")
add(id="uscita", category="indicazione", name="Uscita autostradale", shape="motorway", symbol="text", text=["Uscita 12"], textSize=16,
    meaning="Indica un’uscita dall’autostrada.", behavior="Spostati a destra con anticipo e segnala.",
    limits="Il preavviso indica la distanza dall’uscita.", example="Il cartello «Uscita 12 · 500 m» ti avvisa di prepararti.",
    mistakes=["Tagliare all’ultimo momento.", "Frenare in corsia di sorpasso."], keywords=["uscita", "autostrada"], lesson="L09")
add(id="centro-abitato", category="indicazione", name="Inizio centro abitato", shape="plate", symbol="text", text=["Nome del", "comune"], textSize=17,
    meaning="Indica l’inizio di un centro abitato.", behavior="Da qui valgono i limiti e le regole urbane, di norma 50 km/h.",
    limits="Il limite può essere inferiore se segnalato.", example="Entrando in paese, il limite scende a 50 km/h.",
    mistakes=["Mantenere il limite extraurbano.", "Pensare che il segnale sia solo informativo."], keywords=["centro abitato", "paese", "50"], lesson="L01")

add(id="lavori-temp", category="temporanei", name="Lavori in corso", shape="temporary", symbol="roadworks",
    meaning="Avvisa lavori sulla carreggiata.", behavior="Rallenta, aumenta la distanza e segui le indicazioni del cantiere.",
    limits="Segnale temporaneo: prevale su quello permanente finché il cantiere è attivo.", example="Coni e operai delimitano la zona di lavoro.",
    mistakes=["Ignorare il segnale se non si vedono operai.", "Superare la coda nella corsia chiusa."], keywords=["lavori", "cantiere", "giallo"], lesson="L10")
add(id="strettoia-temp", category="temporanei", name="Strettoia temporanea", shape="temporary", symbol="narrowBoth",
    meaning="Avvisa un restringimento temporaneo della carreggiata.", behavior="Rallenta e rispetta l’eventuale senso unico alternato.",
    limits="Vale per la durata del cantiere.", example="Una corsia è chiusa per lavori: il traffico passa a senso alternato.",
    mistakes=["Accelerare per passare prima.", "Non rispettare il semaforo di cantiere."], keywords=["strettoia", "cantiere"], lesson="L10")
add(id="deviazione", category="temporanei", name="Deviazione", shape="temporary", symbol="text", text=["Deviazione"], textSize=13,
    meaning="Indica un percorso alternativo per lavori.", behavior="Segui la deviazione indicata.",
    limits="Vale finché il cantiere è attivo.", example="La strada è chiusa: il cartello giallo indica come aggirare il cantiere.",
    mistakes=["Ignorare la deviazione.", "Tornare indietro contromano."], keywords=["deviazione", "cantiere"], lesson="L10")
add(id="cantiere-mobile", category="temporanei", name="Cantiere mobile", shape="temporary", symbol="text", text=["Cantiere", "mobile"], textSize=14,
    meaning="Avvisa un cantiere che si sposta lentamente.", behavior="Rallenta e mantieni la distanza dai mezzi operativi.",
    limits="Tipico per manutenzione di strade.", example="Un mezzo rallenta per lavori: non sorpassare se non è sicuro.",
    mistakes=["Sorpassare il mezzo di lavoro.", "Mantenere la velocità normale."], keywords=["cantiere mobile", "manutenzione"], lesson="L10")

add_signs(S)
print("ok", len(S))
