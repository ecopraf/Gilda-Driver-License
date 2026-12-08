import json, pathlib
from signs_lib import add_signs

categories = [
 {"id": "pericolo", "label": "Segnali di pericolo"},
 {"id": "precedenza", "label": "Segnali di precedenza"},
 {"id": "divieto", "label": "Segnali di divieto"},
 {"id": "obbligo", "label": "Segnali di obbligo"},
 {"id": "indicazione", "label": "Segnali di indicazione"},
 {"id": "pannelli", "label": "Pannelli integrativi"},
 {"id": "complementari", "label": "Segnali complementari"},
 {"id": "temporanei", "label": "Segnali temporanei e cantieri"},
 {"id": "orizzontale", "label": "Segnaletica orizzontale"},
 {"id": "luminosi", "label": "Segnali luminosi"}
]
path = pathlib.Path(__file__).resolve().parent.parent / "data" / "signs" / "signs.json"
if not path.exists():
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"version": "1.0.0", "updatedAt": "2026-12-08", "categories": categories, "signs": []}, ensure_ascii=False, indent=2) + "\n")

S = []
def add(**kw):
    base = {"code": None, "keywords": [], "lesson": None}
    base.update(kw)
    S.append(base)

add(id="curva-destra", category="pericolo", name="Curva a destra", shape="danger", symbol="curveRight",
    meaning="Avvisa che la strada curva verso destra.", behavior="Rallenta prima della curva e mantieni la corsia.",
    limits="Di norma 150 m prima del punto pericoloso fuori dai centri abitati.",
    example="In extraurbana vedi il triangolo: riduci la velocità prima di entrare, non dentro la curva.",
    mistakes=["Pensare che indichi un divieto: è un avviso di pericolo.", "Frenare solo dentro la curva, rischiando di allargarsi."],
    keywords=["curva", "destra", "pericolo", "triangolo"], lesson="L02")
add(id="curva-sinistra", category="pericolo", name="Curva a sinistra", shape="danger", symbol="curveLeft",
    meaning="Avvisa che la strada curva verso sinistra.", behavior="Rallenta e resta nella tua corsia.",
    limits="Di norma 150 m prima fuori dai centri abitati.", example="Su una strada di montagna la curva è stretta: entra piano e guarda l’uscita.",
    mistakes=["Confondere il senso della curva.", "Sorpassare in curva: è vietato."], keywords=["curva", "sinistra"], lesson="L02")
add(id="doppia-curva", category="pericolo", name="Doppia curva", shape="danger", symbol="doubleCurve",
    meaning="Avvisa due curve vicine; la prima è nel senso indicato.", behavior="Rallenta e non sorpassare.",
    limits="150 m prima fuori dai centri abitati.", example="Curva a destra e poi a sinistra: preparati a correggere lo sterzo due volte.",
    mistakes=["Invertire l’ordine delle curve.", "Considerarlo un divieto di transito."], keywords=["doppia curva", "tornante"], lesson="L02")
add(id="dosso", category="pericolo", name="Dosso", shape="danger", symbol="bump",
    meaning="Avvisa una salita che può nascondere la visuale.", behavior="Rallenta e non sorpassare: non vedi oltre.",
    limits="150 m prima fuori dai centri abitati.", example="Dietro il dosso può esserci una coda: arriva a velocità tale da poterti fermare.",
    mistakes=["Sorpassare sul dosso.", "Pensare che sia una cunetta."], keywords=["dosso", "salita", "visibilità"], lesson="L02")
add(id="cunetta", category="pericolo", name="Cunetta", shape="danger", symbol="dip",
    meaning="Avvisa un avvallamento della strada.", behavior="Riduci la velocità per non perdere aderenza.",
    limits="150 m prima fuori dai centri abitati.", example="Con la pioggia la cunetta può raccogliere acqua: attraversala piano.",
    mistakes=["Confonderla con un dosso.", "Mantenere velocità alta."], keywords=["cunetta", "avvallamento"], lesson="L02")
add(id="strettoia", category="pericolo", name="Strettoia", shape="danger", symbol="narrowBoth",
    meaning="Avvisa che la carreggiata si restringe.", behavior="Rallenta e, se serve, lascia passare chi ha la precedenza.",
    limits="150 m prima fuori dai centri abitati.", example="In un ponte stretto due auto non passano insieme: rispetta l’eventuale senso unico alternato.",
    mistakes=["Accelerare per passare prima.", "Ignorare il restringimento."], keywords=["strettoia", "restringimento"], lesson="L02")
add(id="sdrucciolevole", category="pericolo", name="Strada sdrucciolevole", shape="danger", symbol="slippery",
    meaning="Avvisa un tratto con aderenza ridotta.", behavior="Riduci la velocità ed evita frenate e sterzate brusche.",
    limits="150 m prima fuori dai centri abitati.", example="Con pioggia o foglie bagnate lo spazio di frenata aumenta.",
    mistakes=["Frenare bruscamente sul tratto scivoloso.", "Pensare che valga solo con la pioggia."], keywords=["sdrucciolevole", "scivoloso", "pioggia"], lesson="L02")
add(id="bambini", category="pericolo", name="Bambini", shape="danger", symbol="children",
    meaning="Avvisa la possibile presenza di bambini.", behavior="Rallenta molto e preparati a fermarti.",
    limits="Spesso vicino a scuole e parchi.", example="Un bambino può sbucare tra le auto parcheggiate.",
    mistakes=["Mantenere la velocità perché non vedi bambini.", "Confonderlo con l’attraversamento pedonale."], keywords=["bambini", "scuola"], lesson="L02")
add(id="pedoni", category="pericolo", name="Attraversamento pedonale (pericolo)", shape="danger", symbol="pedestrian",
    meaning="Avvisa un attraversamento pedonale più avanti.", behavior="Rallenta e dai precedenza ai pedoni.",
    limits="150 m prima fuori dai centri abitati.", example="In prossimità delle strisce, un pedone può iniziare a attraversare.",
    mistakes=["Confonderlo con il segnale di divieto di transito ai pedoni.", "Non rallentare."], keywords=["pedoni", "attraversamento"], lesson="L02")
add(id="ciclisti", category="pericolo", name="Attraversamento ciclisti", shape="danger", symbol="bikes",
    meaning="Avvisa un possibile attraversamento di ciclisti.", behavior="Rallenta e lascia spazio laterale.",
    limits="150 m prima fuori dai centri abitati.", example="Una pista ciclabile attraversa la strada: controlla entrambi i lati.",
    mistakes=["Sottovalutare la velocità di una bici.", "Sorpassare in prossimità dell’attraversamento."], keywords=["bici", "ciclisti", "pista"], lesson="L02")
add(id="animali", category="pericolo", name="Animali", shape="danger", symbol="animals",
    meaning="Avvisa la possibile presenza di animali.", behavior="Rallenta e non usare il clacson in modo brusco.",
    limits="Frequente in zone rurali.", example="Una mucca può attraversare la strada all’improvviso.",
    mistakes=["Accelerare per superare l’animale.", "Pensare che riguardi solo cani e gatti."], keywords=["animali", "bestiame"], lesson="L02")
add(id="lavori", category="pericolo", name="Lavori", shape="danger", symbol="roadworks",
    meaning="Avvisa un cantiere o lavori sulla carreggiata.", behavior="Rallenta, aumenta la distanza e segui le deviazioni.",
    limits="Può essere temporaneo (fondo giallo).", example="Operai e mezzi possono essere presenti sulla strada.",
    mistakes=["Ignorare il segnale se non si vedono operai.", "Spostare coni e barriere."], keywords=["lavori", "cantiere"], lesson="L10")
add(id="passaggio-livello", category="pericolo", name="Passaggio a livello", shape="danger", symbol="levelCrossing",
    meaning="Avvisa un incrocio con la ferrovia.", behavior="Rallenta e non impegnare i binari se non hai spazio oltre.",
    limits="Con o senza barriere; rispetta luci e segnali.", example="Se la coda si ferma oltre i binari, non entrare.",
    mistakes=["Fermarsi sopra i binari.", "Ignorare le barriere abbassate."], keywords=["treno", "binari", "passaggio a livello"], lesson="L02")
add(id="caduta-massi", category="pericolo", name="Caduta massi", shape="danger", symbol="fallingRocks",
    meaning="Avvisa il rischio di caduta sassi.", behavior="Rallenta e non fermarti sotto versanti instabili.",
    limits="150 m prima fuori dai centri abitati.", example="Dopo forti piogge il rischio aumenta.",
    mistakes=["Sostare ai piedi di una parete rocciosa.", "Mantenere velocità alta."], keywords=["massi", "frana"], lesson="L02")
add(id="vento-laterale", category="pericolo", name="Vento laterale", shape="danger", symbol="wind",
    meaning="Avvisa forti raffiche di vento laterale.", behavior="Riduci la velocità e mantieni saldamente il volante.",
    limits="Tipico su ponti e tratti esposti.", example="Un’auto alta può essere spostata lateralmente.",
    mistakes=["Sottovalutare le raffiche.", "Sorpassare mezzi alti in zona ventosa."], keywords=["vento", "raffica"], lesson="L02")

add(id="stop", category="precedenza", name="STOP", shape="stop", symbol="text",
    meaning="Impone l’arresto completo e di dare la precedenza.", behavior="Fermati alla linea di arresto e riparti solo quando la strada è libera.",
    limits="Obbligo di arresto sempre, anche se non arriva nessuno.", example="All’incrocio ti fermi, guardi a destra e a sinistra, poi parti.",
    mistakes=["Rallentare senza fermarsi.", "Fermarsi dopo la linea, invadendo l’incrocio."], keywords=["stop", "fermarsi", "precedenza"], lesson="L03")
add(id="dare-precedenza", category="precedenza", name="Dare precedenza", shape="giveway", symbol="text",
    meaning="Impone di cedere il passo a chi ha la precedenza.", behavior="Rallenta e fermati se necessario.",
    limits="Non impone l’arresto se la strada è libera.", example="All’ingresso di una rotatoria lasci passare chi è già dentro.",
    mistakes=["Fermarsi sempre come allo STOP.", "Entrare senza guardare."], keywords=["dare precedenza", "cedi il passo"], lesson="L03")
add(id="diritto-precedenza", category="precedenza", name="Diritto di precedenza", shape="priority", symbol="text",
    meaning="Indica una strada con diritto di precedenza.", behavior="Agli incroci successivi hai la precedenza, salvo diversa segnalazione.",
    limits="Non vale dopo il segnale di fine.", example="Su una strada principale hai la precedenza sulle laterali.",
    mistakes=["Pensare che dia precedenza assoluta.", "Ignorare lo STOP successivo."], keywords=["rombo", "precedenza"], lesson="L03")
add(id="fine-diritto", category="precedenza", name="Fine del diritto di precedenza", shape="priority-end", symbol="text",
    meaning="Indica che il diritto di precedenza è terminato.", behavior="Da quel punto valgono le regole generali o i segnali successivi.",
    limits="Il rombo è barrato.", example="Dopo il segnale devi rispettare la precedenza a destra.",
    mistakes=["Continuare a rivendicare la precedenza.", "Confonderlo con un divieto."], keywords=["fine precedenza"], lesson="L03")
add(id="intersezione-destra", category="precedenza", name="Intersezione con precedenza a destra", shape="danger", symbol="crossroad",
    meaning="Avvisa un incrocio in cui vale la precedenza a destra.", behavior="Rallenta e cedi il passo a chi viene da destra.",
    limits="Il segnale è di pericolo, ma richiama una regola di precedenza.", example="Arrivi all’incrocio e vedi un’auto a destra: la lasci passare.",
    mistakes=["Pensare di avere la precedenza.", "Confonderlo con un incrocio con STOP."], keywords=["incrocio", "destra"], lesson="L17")

add_signs(S)
print("ok", len(S))
