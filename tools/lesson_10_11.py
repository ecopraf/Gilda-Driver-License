from lib_lessons import save, mq

save({
 "id": "L10", "order": 10, "part": 2, "topic": "cantieri",
 "title": "Cantieri e segnaletica temporanea",
 "subtitle": "Il giallo cambia la strada. Rallenta e leggi i segnali come se fossero definitivi.",
 "minutes": 11, "level": 2, "updatedAt": "2026-12-08",
 "keywords": ["cantieri", "segnaletica temporanea", "fondo giallo", "lavori", "cono", "barriera", "deviazione"],
 "objectives": [
   "Riconoscere la segnaletica temporanea.",
   "Capire perché prevale su quella permanente.",
   "Comportarti in modo sicuro in un cantiere."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Una strada che cambia", "html":
   "<p>Quando ci sono lavori, la strada non è più quella di sempre: corsie chiuse, operai, mezzi, percorsi deviati. La segnaletica temporanea serve a guidarti in questa situazione che cambia.</p>"},
  {"id": "s2", "kind": "concept", "title": "Come si riconosce", "html":
   "<ul>"
   "<li>Fondo <strong>giallo</strong> per i segnali di pericolo e di indicazione temporanei.</li>"
   "<li>Coni, delineatori, barriere, luci gialle lampeggianti e pannelli mobili.</li>"
   "<li>Limiti di velocità temporanei, spesso più bassi di quelli ordinari.</li>"
   "<li>Divieti temporanei di sorpasso o di sosta.</li>"
   "<li>Deviazioni e restringimenti di carreggiata.</li>"
   "</ul>"
   "<p>La segnaletica temporanea <strong>prevale</strong> su quella permanente finché il cantiere è attivo. Se un cartello giallo dice 30 km/h e quello bianco dice 50, vale 30. Quando i lavori finiscono, la segnaletica temporanea viene rimossa.</p>"},
  {"id": "s3", "kind": "key", "title": "Cosa devi fare", "html":
   "<ul>"
   "<li>Rallentare <strong>prima</strong> di arrivare al restringimento.</li>"
   "<li>Aumentare la distanza di sicurezza dal veicolo che precede.</li>"
   "<li>Non sorpassare dove è vietato e non invadere le corsie chiuse.</li>"
   "<li>Prestare attenzione agli operai, che possono essere poco visibili.</li>"
   "<li>Seguire le deviazioni senza improvvisare manovre.</li>"
   "<li>Non spostare coni o barriere.</li>"
   "</ul>"},
  {"id": "s4", "kind": "example", "title": "Corsia chiusa in autostrada", "html":
   "<p>Vedi il segnale giallo «lavori» e più avanti i coni che chiudono la corsia di destra. Inizi a spostarti a sinistra con anticipo, dopo aver controllato specchietti e angolo cieco. Rispetti il limite temporaneo di 60 km/h e non ti infili all’ultimo momento tra i coni. Se il cantiere è lungo, mantieni la distanza: gli operai possono attraversare.</p>"},
  {"id": "s5", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«I segnali gialli sono solo un avviso, non hanno valore»: <strong>falso</strong>. Sono segnali a tutti gli effetti.</li>"
   "<li>«Il limite permanente prevale su quello di cantiere»: <strong>falso</strong>. Prevale quello temporaneo, finché il cantiere è attivo.</li>"
   "<li>«Posso superare la coda usando la corsia chiusa»: <strong>falso</strong>. È pericoloso e vietato.</li>"
   "<li>«I coni si possono spostare se intralciano»: <strong>falso</strong>. Delimitano un’area di lavoro.</li>"
   "</ul>"},
  {"id": "s6", "kind": "trick", "title": "Giallo = temporaneo, ma obbligatorio", "html":
   "<p>Il giallo è il colore del cantiere, non dell’avviso facoltativo. Trattalo come un cartello normale, con una marcia in più: <strong>rallenta prima</strong>, <strong>guarda gli operai</strong>, <strong>non improvvisare</strong>.</p>"},
  {"id": "s7", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Segnaletica temporanea: fondo giallo, coni, barriere, luci.</li>"
   "<li>Prevale sulla segnaletica permanente mentre il cantiere è attivo.</li>"
   "<li>Rallenta, aumenta la distanza, rispetta deviazioni e divieti.</li>"
   "<li>Non spostare coni e barriere.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("CAN")
})

save({
 "id": "L11", "order": 11, "part": 2, "topic": "pannelli",
 "title": "Pannelli integrativi",
 "subtitle": "Il cartello dice cosa. Il pannello sotto dice dove, quando e per chi.",
 "minutes": 10, "level": 2, "updatedAt": "2026-12-08",
 "keywords": ["pannello integrativo", "distanza", "estensione", "eccetto", "disco orario", "zona rimozione"],
 "objectives": [
   "Sapere a cosa serve un pannello integrativo.",
   "Riconoscere i pannelli di distanza, estensione ed eccezione.",
   "Capire come il pannello modifica il segnale principale."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Il dettaglio che cambia tutto", "html":
   "<p>I pannelli integrativi sono rettangoli bianchi con simboli o scritte nere, collocati sotto un segnale. Non hanno significato da soli: completano il segnale sopra.</p>"},
  {"id": "s2", "kind": "concept", "title": "I tipi principali", "html":
   "<ul>"
   "<li><strong>Distanza</strong>: indica a quanti metri inizia la prescrizione («per 200 m», «a 100 m»).</li>"
   "<li><strong>Estensione</strong>: indica per quanto continua la prescrizione.</li>"
   "<li><strong>Inizio</strong> e <strong>fine</strong>: delimitano l’inizio o la fine di un divieto, di una zona o di un’area.</li>"
   "<li><strong>Continuazione</strong>: segnala che il divieto o l’obbligo prosegue anche dopo l’incrocio.</li>"
   "<li><strong>Eccezione</strong>: «eccetto residenti», «eccetto veicoli elettrici», «eccetto disabili». Il divieto non vale per le categorie indicate.</li>"
   "<li><strong>Direzione</strong>: frecce che indicano il lato o la direzione a cui si riferisce il segnale.</li>"
   "<li><strong>Sosta a tempo</strong>: disco orario o tempo massimo consentito.</li>"
   "<li><strong>Zona rimozione</strong>: indica che i veicoli in sosta vietata possono essere rimossi.</li>"
   "</ul>"},
  {"id": "s3", "kind": "key", "title": "Come si legge", "html":
   "<p>Prima leggi il segnale principale, poi il pannello. «Divieto di sosta» + «eccetto residenti» significa che i residenti possono sostare. «Divieto di transito» + «per 200 m» significa che il divieto vale per i prossimi 200 metri.</p>"
   "<p>Se il pannello non c’è, vale il significato standard del segnale. Non inventare eccezioni che non sono scritte.</p>"},
  {"id": "s4", "kind": "example", "title": "Divieto con eccezione", "html":
   "<p>Vedi un divieto di transito con il pannello «eccetto residenti». Tu non sei residente: non puoi passare, anche se conosci qualcuno che abita lì. Se invece sei residente e hai il permesso previsto, puoi passare. Il pannello non annulla il divieto: lo limita a chi non rientra nell’eccezione.</p>"},
  {"id": "s5", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Il pannello ha significato da solo»: <strong>falso</strong>. Completa il segnale sopra.</li>"
   "<li>«Eccetto residenti vale per tutti quelli che conoscono un residente»: <strong>falso</strong>. Vale per i residenti indicati.</li>"
   "<li>«Per 200 m significa che il divieto inizia tra 200 m»: <strong>falso</strong>. Indica l’estensione del divieto.</li>"
   "<li>«Il disco orario è un consiglio»: <strong>falso</strong>. È un obbligo con tempo massimo.</li>"
   "</ul>"},
  {"id": "s6", "kind": "trick", "title": "Leggi sempre sotto", "html":
   "<p>Il cartello è la frase, il pannello è la parentesi. Se non leggi la parentesi, la frase può voler dire il contrario. Prima il segnale, poi il pannello, poi la decisione.</p>"},
  {"id": "s7", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Il pannello integrativo completa il segnale principale.</li>"
   "<li>Può indicare distanza, estensione, inizio/fine, continuazione, eccezioni, direzione, sosta a tempo.</li>"
   "<li>«Eccetto» limita il divieto alle categorie indicate.</li>"
   "<li>Senza pannello vale il significato standard.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("PAN")
})
print("ok L10 L11")
