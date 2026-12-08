from lib_lessons import save, mq

save({
 "id": "L04", "order": 4, "part": 1, "topic": "divieto",
 "title": "Segnali di divieto",
 "subtitle": "Il cerchio rosso dice no. Ma a cosa, e fino a quando?",
 "minutes": 14, "level": 1, "updatedAt": "2026-12-08",
 "keywords": ["divieto di transito", "senso vietato", "divieto di sosta", "divieto di sorpasso", "limite di velocità", "pannello integrativo"],
 "objectives": [
   "Riconoscere i segnali di divieto e la loro validità.",
   "Distinguere divieto di transito e senso vietato.",
   "Capire come i pannelli integrativi modificano un divieto."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Il cerchio rosso", "html":
   "<p>I segnali di divieto sono cerchi con il bordo rosso e il fondo bianco. Il simbolo dentro dice <strong>cosa è vietato</strong>. Sono ordini: non sono consigli e non si possono ignorare.</p>"},
  {"id": "s2", "kind": "concept", "title": "Le famiglie di divieti", "html":
   "<ul>"
   "<li><strong>Divieto di transito</strong>: vieta il passaggio a tutti i veicoli, o alla categoria indicata dal simbolo.</li>"
   "<li><strong>Senso vietato</strong>: cerchio rosso con una barra bianca orizzontale. Vieta l’accesso in quel senso di marcia: è il segnale che vedi all’uscita di una strada a senso unico.</li>"
   "<li><strong>Divieto di sorpasso</strong>: vieta di superare i veicoli a motore, salvo quelli a due ruote senza carrozzetta.</li>"
   "<li><strong>Divieto di sosta</strong> e <strong>divieto di fermata</strong>: vietano la sosta (ma consentono la fermata) oppure sia la fermata sia la sosta.</li>"
   "<li><strong>Limite di velocità</strong>: il numero nel cerchio è il massimo consentito, non un obiettivo da raggiungere.</li>"
   "<li><strong>Divieto di segnalazioni acustiche</strong>: vieta l’uso del clacson, salvo pericolo immediato.</li>"
   "<li><strong>Limiti di massa, altezza, larghezza, lunghezza</strong>: vietano il transito ai veicoli che superano il valore indicato.</li>"
   "<li><strong>Distanza minima obbligatoria</strong>: impone di mantenere almeno la distanza indicata dal veicolo che precede.</li>"
   "</ul>"},
  {"id": "s3", "kind": "key", "title": "Fino a quando vale un divieto?", "html":
   "<p>Un divieto vale dal segnale fino al prossimo incrocio, salvo che un pannello integrativo indichi una distanza («per 200 m») o che un altro segnale lo revochi. Il <strong>fine divieto</strong> è un cerchio bianco con una barra nera obliqua.</p>"
   "<p>I pannelli integrativi possono limitare il divieto a certe categorie («eccetto residenti»), a certi orari o a certi giorni. Non sono decorazioni: cambiano il significato del segnale.</p>"},
  {"id": "s4", "kind": "example", "title": "Divieto di sosta, non di fermata", "html":
   "<p>Vedi il cerchio blu con bordo rosso e una sola barra diagonale rossa: è il <strong>divieto di sosta</strong>. Puoi fermarti il tempo necessario a far salire o scendere qualcuno, restando al volante e senza intralciare, ma non puoi lasciare l’auto parcheggiata. Se il segnale ha una <strong>X</strong> rossa (due barre), è divieto di fermata: non puoi nemmeno sostare un attimo.</p>"},
  {"id": "s5", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Divieto di sosta vieta anche la fermata»: <strong>falso</strong>. La fermata breve è consentita, salvo diversa indicazione.</li>"
   "<li>«Senso vietato e divieto di transito sono la stessa cosa»: <strong>falso</strong>. Il primo vieta l’accesso in un senso, il secondo vieta il transito a certe categorie o a tutti.</li>"
   "<li>«Il limite di velocità è la velocità consigliata»: <strong>falso</strong>. È il massimo consentito.</li>"
   "<li>«Un divieto vale per sempre»: <strong>falso</strong>. Vale fino al prossimo incrocio o al segnale di fine, salvo pannelli.</li>"
   "</ul>"},
  {"id": "s6", "kind": "trick", "title": "Rosso = stop, numero = limite", "html":
   "<p>Il bordo rosso è un muro: non passare. Se dentro c’è un <strong>numero</strong>, quel numero è un tetto massimo. Se dentro c’è un <strong>simbolo</strong>, è vietata quella categoria o quel comportamento. Se sotto c’è un <strong>pannello</strong>, leggilo sempre: può cambiare tutto.</p>"},
  {"id": "s7", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Cerchio con bordo rosso = divieto.</li>"
   "<li>Sosta vietata ≠ fermata vietata: la X indica il divieto di fermata.</li>"
   "<li>I divieti valgono fino al prossimo incrocio o al segnale di fine.</li>"
   "<li>I pannelli integrativi possono limitare il divieto a orari, categorie o distanze.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("DIV")
})

save({
 "id": "L05", "order": 5, "part": 1, "topic": "sosta",
 "title": "Arresto, fermata e sosta",
 "subtitle": "Tre parole diverse per tre situazioni diverse. E molte zone dove non puoi fermarti affatto.",
 "minutes": 13, "level": 1, "updatedAt": "2026-12-08",
 "keywords": ["arresto", "fermata", "sosta", "divieto di sosta", "cinque metri", "quindici metri", "disco orario"],
 "objectives": [
   "Distinguere arresto, fermata e sosta.",
   "Sapere dove la sosta e la fermata sono vietate.",
   "Parcheggiare in modo corretto e sicuro."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "La differenza che cambia la sanzione", "html":
   "<p>«Mi sono fermata un attimo» e «ho parcheggiato» non sono la stessa cosa. Il Codice distingue <strong>arresto</strong>, <strong>fermata</strong> e <strong>sosta</strong>, e a ogni parola associa divieti e permessi diversi.</p>"},
  {"id": "s2", "kind": "concept", "title": "Le tre definizioni", "html":
   "<ul>"
   "<li><strong>Arresto</strong>: interruzione della marcia dovuta a esigenze della circolazione o a un obbligo. Non lo scegli tu: è il semaforo rosso, la coda, lo STOP, un incidente.</li>"
   "<li><strong>Fermata</strong>: sospensione temporanea della marcia per far salire o scendere persone o per caricare e scaricare cose. Il conducente resta presente e pronto a ripartire.</li>"
   "<li><strong>Sosta</strong>: sospensione prolungata della marcia, con la possibilità di allontanarsi dal veicolo.</li>"
   "</ul>"
   "<p>La sosta va fatta sul margine destro della carreggiata, parallelamente al bordo e il più vicino possibile. Nelle strade a senso unico si può sostare anche a sinistra. Non si sosta sulla carreggiata in modo da intralciare, né in seconda fila.</p>"},
  {"id": "s3", "kind": "key", "title": "Dove non puoi fermarti né sostare", "html":
   "<ul>"
   "<li>In corrispondenza e in prossimità di segnali stradali, semafori e attraversamenti pedonali.</li>"
   "<li>A meno di <strong>5 metri</strong> da incroci, attraversamenti pedonali, curve e dossi.</li>"
   "<li>A meno di <strong>15 metri</strong> dalle fermate dei mezzi pubblici.</li>"
   "<li>Su marciapiedi, corsie riservate, piste ciclabili, spazi per disabili e passi carrabili.</li>"
   "<li>In gallerie, sottopassi, passaggi a livello e sui binari.</li>"
   "<li>In seconda fila, davanti a un altro veicolo o in modo da bloccare l’uscita.</li>"
   "<li>Dove la segnaletica lo vieta espressamente.</li>"
   "</ul>"
   "<p>In caso di sosta in pendenza, sterza le ruote verso il marciapiede e inserisci il freno di stazionamento. Non lasciare mai l’auto incustodita con il motore acceso.</p>"},
  {"id": "s4", "kind": "figure", "diagram": "fermata", "caption": "Le distanze minime da ricordare: 5 metri da incroci e attraversamenti, 15 metri dalle fermate dei bus."},
  {"id": "s5", "kind": "example", "title": "Davanti a scuola", "html":
   "<p>È mattina e accompagni un’amica davanti a scuola. Ti fermi, lei scende, riparti: è una <strong>fermata</strong>, consentita se non crei intralcio e non sei su un attraversamento o in curva. Se invece lasci l’auto e vai a prendere un caffè, diventa <strong>sosta</strong>: devi cercare un posto regolare, fuori dalle zone vietate e con il disco orario se richiesto.</p>"},
  {"id": "s6", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Arresto e fermata sono la stessa cosa»: <strong>falso</strong>. L’arresto è imposto dalla circolazione, la fermata è volontaria e breve.</li>"
   "<li>«Posso sostare a 3 metri da un incrocio»: <strong>falso</strong>. Servono almeno 5 metri.</li>"
   "<li>«Posso fermarmi davanti a un passo carrabile»: <strong>falso</strong>. È vietato anche il semplice stazionamento.</li>"
   "<li>«Su un marciapiede posso parcheggiare se c’è spazio»: <strong>falso</strong>. Il marciapiede è dei pedoni.</li>"
   "</ul>"},
  {"id": "s7", "kind": "trick", "title": "A-F-S", "html":
   "<p><strong>A</strong> come <strong>Arresto</strong>: mi fermano gli altri. <strong>F</strong> come <strong>Fermata</strong>: breve, resto in auto. <strong>S</strong> come <strong>Sosta</strong>: lunga, posso scendere. Poi ricorda i numeri: <strong>5</strong> metri da incroci e strisce, <strong>15</strong> metri dalla fermata del bus.</p>"},
  {"id": "s8", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Arresto = imposto dalla circolazione; fermata = breve e con conducente presente; sosta = prolungata.</li>"
   "<li>Sosta a destra, parallela al bordo; a sinistra solo nelle strade a senso unico.</li>"
   "<li>Vietato fermarsi e sostare a meno di 5 m da incroci e attraversamenti, a meno di 15 m dalle fermate bus.</li>"
   "<li>Mai su marciapiedi, corsie riservate, passi carrabili, seconda fila.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("SOS")
})
print("ok L04 L05")
