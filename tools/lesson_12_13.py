from lib_lessons import save, mq

save({
 "id": "L12", "order": 12, "part": 3, "topic": "norme",
 "title": "Le regole d’oro della circolazione",
 "subtitle": "Prudenza, diligenza e rispetto: la cornice dentro cui vivono tutte le altre regole.",
 "minutes": 12, "level": 2, "updatedAt": "2026-12-08",
 "keywords": ["prudenza", "diligenza", "norme generali", "incidente", "pedoni", "utenti deboli", "telefono"],
 "objectives": [
   "Capire il principio di prudenza e diligenza.",
   "Sapere cosa fare in caso di incidente.",
   "Riconoscere i comportamenti vietati anche senza un cartello specifico."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "La regola che contiene tutte le altre", "html":
   "<p>Il Codice della Strada non prevede ogni singola situazione. Per questo esiste una regola generale: chi guida deve comportarsi in modo da <strong>non creare pericolo</strong> e da <strong>non intralciare</strong> la circolazione, adattando la velocità e la condotta alle condizioni della strada, del traffico e del veicolo.</p>"},
  {"id": "s2", "kind": "concept", "title": "Cosa significa concretamente", "html":
   "<ul>"
   "<li>Circolare sulla parte destra della carreggiata, usando le corsie secondo le regole.</li>"
   "<li>Rispettare la segnaletica e gli ordini degli agenti.</li>"
   "<li>Mantenere il controllo del veicolo in ogni momento.</li>"
   "<li>Non usare il telefono o altri dispositivi che distolgono l’attenzione.</li>"
   "<li>Dare precedenza ai pedoni, ai ciclisti e agli utenti più vulnerabili, anche quando hai formalmente ragione.</li>"
   "<li>Non lasciare il veicolo in una posizione che crei pericolo o intralcio.</li>"
   "<li>In caso di incidente, fermarsi, prestare soccorso e segnalare la situazione.</li>"
   "</ul>"
   "<p>La <strong>prudenza</strong> non è una virtù facoltativa: è un obbligo giuridico. Se un incidente è evitabile con una condotta diligente, non basta avere la precedenza per essere senza responsabilità.</p>"},
  {"id": "s3", "kind": "key", "title": "In caso di incidente", "html":
   "<ul>"
   "<li><strong>Fermarsi</strong> e mettere in sicurezza il luogo: luci di emergenza, triangolo, giubbotto.</li>"
   "<li><strong>Chiamare il 112</strong> se ci sono feriti o pericoli.</li>"
   "<li><strong>Prestare soccorso</strong> secondo le proprie possibilità, senza spostare i feriti se non c’è pericolo imminente.</li>"
   "<li><strong>Scambiare i dati</strong> con gli altri coinvolti: nomi, targhe, assicurazione.</li>"
   "<li><strong>Compilare la constatazione amichevole</strong> se le parti sono d’accordo.</li>"
   "<li>Non allontanarsi: la fuga è un reato.</li>"
   "</ul>"},
  {"id": "s4", "kind": "example", "title": "Hai ragione, ma eviti lo stesso", "html":
   "<p>Sei in un incrocio con precedenza a destra e arrivi da sinistra. Un’auto sbuca veloce da destra senza rispettare nulla. Formalmente la precedenza è tua? No: in quell’incrocio la precedenza è di chi viene da destra. Anche se fosse tua, la prudenza ti impone di rallentare e evitare l’urto. La precedenza non è un diritto a scontrarsi.</p>"},
  {"id": "s5", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Se ho la precedenza non devo rallentare»: <strong>falso</strong>. La prudenza resta obbligatoria.</li>"
   "<li>«Posso usare il telefono in coda»: <strong>falso</strong>. È vietato anche con il traffico fermo, salvo dispositivi a viva voce.</li>"
   "<li>«In caso di incidente posso andarmene se non ho colpa»: <strong>falso</strong>. Bisogna fermarsi e prestare soccorso.</li>"
   "<li>«Il marciapiede è una scorciatoia quando c’è coda»: <strong>falso</strong>. È vietato.</li>"
   "</ul>"},
  {"id": "s6", "kind": "trick", "title": "Non creare pericolo, non intralciare", "html":
   "<p>Se hai un dubbio su una situazione che non conosci, chiediti: <strong>sto creando pericolo?</strong> <strong>Sto bloccando qualcuno?</strong> Se la risposta è sì, cambia comportamento. Questa regola copre tutto ciò che i cartelli non dicono.</p>"},
  {"id": "s7", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Prudenza e diligenza sono obblighi, non consigli.</li>"
   "<li>Adatta velocità e condotta a strada, traffico e condizioni.</li>"
   "<li>In caso di incidente: fermati, soccorri, segnala, scambia i dati.</li>"
   "<li>La precedenza non elimina l’obbligo di evitare il pericolo.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("NOR")
})

save({
 "id": "L13", "order": 13, "part": 3, "topic": "velocita",
 "title": "Limiti di velocità",
 "subtitle": "130, 110, 90, 50: i numeri da sapere, più le eccezioni per neopatentati e pioggia.",
 "minutes": 14, "level": 2, "updatedAt": "2026-12-08",
 "keywords": ["velocità", "130", "110", "90", "50", "neopatentati", "pioggia", "limite", "punti"],
 "objectives": [
   "Memorizzare i limiti ordinari per le autovetture.",
   "Applicare i limiti ridotti con pioggia e per i neopatentati.",
   "Capire che il limite è un massimo, non una velocità da tenere sempre."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Il limite è un tetto, non un obiettivo", "html":
   "<p>Il limite di velocità indica la velocità massima consentita in condizioni normali. Non significa che devi andare a quella velocità: se piove, c’è nebbia, traffico o strada dissestata, devi andare più piano.</p>"},
  {"id": "s2", "kind": "concept", "title": "I limiti ordinari per le auto", "html":
   "<table><thead><tr><th>Strada</th><th>Limite</th><th>Con pioggia</th></tr></thead><tbody>"
   "<tr><td>Autostrada</td><td>130 km/h</td><td>110 km/h</td></tr>"
   "<tr><td>Extraurbana principale</td><td>110 km/h</td><td>90 km/h</td></tr>"
   "<tr><td>Extraurbana secondaria</td><td>90 km/h</td><td>90 km/h</td></tr>"
   "<tr><td>Urbana</td><td>50 km/h</td><td>50 km/h</td></tr>"
   "</tbody></table>"
   "<p>I limiti possono essere abbassati dalla segnaletica. Nei tratti con limite inferiore, vale il cartello. In autostrada, in caso di nebbia fitta o condizioni particolari, possono essere imposti limiti più bassi e obblighi di uscita.</p>"},
  {"id": "s3", "kind": "key", "title": "Neopatentati: le regole aggiornate", "html":
   "<p>Per i primi <strong>tre anni</strong> dal conseguimento della patente B valgono limiti di velocità più bassi: <strong>100 km/h in autostrada</strong> e <strong>90 km/h sulle strade extraurbane principali</strong>.</p>"
   "<p>Per gli stessi tre anni non si possono guidare autoveicoli con potenza specifica superiore a <strong>75 kW/t</strong> e, per le autovetture (categoria M1), con potenza massima superiore a <strong>105 kW</strong>. Le regole sono state aggiornate dal nuovo Codice della Strada entrato in vigore nel dicembre 2024.</p>"
   "<p>Per i neopatentati e per gli under 21 vige inoltre il <strong>tasso alcolemico zero</strong>. La decurtazione dei punti per molte infrazioni è raddoppiata nei primi anni.</p>"},
  {"id": "s4", "kind": "example", "title": "Autostrada sotto la pioggia", "html":
   "<p>Sei in autostrada, il limite è 130 km/h, ma sta piovendo. Il limite scende a <strong>110 km/h</strong>. Se sei neopatentata, il tuo limite resta <strong>100 km/h</strong>, e con la pioggia devi comunque ridurre ulteriormente in base alle condizioni. Il cartello non cambia, ma la regola sì.</p>"},
  {"id": "s5", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Con la pioggia il limite in autostrada resta 130»: <strong>falso</strong>. Scende a 110.</li>"
   "<li>«I neopatentati hanno gli stessi limiti di tutti»: <strong>falso</strong>. 100 in autostrada e 90 sulle extraurbane principali per tre anni.</li>"
   "<li>«Il limite di velocità è la velocità da mantenere»: <strong>falso</strong>. È il massimo, e va ridotto se le condizioni lo richiedono.</li>"
   "<li>«In città il limite è sempre 50»: <strong>falso</strong>. Può essere più basso, se segnalato.</li>"
   "</ul>"},
  {"id": "s6", "kind": "trick", "title": "130-110-90-50", "html":
   "<p>Ricorda la scala: <strong>130</strong> autostrada, <strong>110</strong> extraurbana principale, <strong>90</strong> extraurbana secondaria, <strong>50</strong> urbana. Con la pioggia togli 20 ai primi due. Neopatentata? 100 e 90 per tre anni.</p>"},
  {"id": "s7", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>130 / 110 / 90 / 50 km/h per le autovetture, salvo segnaletica.</li>"
   "<li>Con pioggia: 110 in autostrada, 90 sulle extraurbane principali.</li>"
   "<li>Neopatentati per tre anni: 100 in autostrada, 90 sulle extraurbane principali; limiti di potenza 75 kW/t e 105 kW.</li>"
   "<li>Il limite è un massimo: adatta sempre la velocità alle condizioni.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("VEL")
})
print("ok L12 L13")
