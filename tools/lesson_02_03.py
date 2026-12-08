from lib_lessons import save, mq

save({
 "id": "L02", "order": 2, "part": 1, "topic": "pericolo",
 "title": "Segnali di pericolo",
 "subtitle": "Il triangolo non dice «vietato»: dice «attenzione, adatta la guida».",
 "minutes": 14, "level": 1, "updatedAt": "2026-12-08",
 "keywords": ["triangolo", "curva", "dosso", "strettoia", "bambini", "lavori", "passaggio a livello", "150 metri"],
 "objectives": [
   "Riconoscere la forma e il significato dei segnali di pericolo.",
   "Sapere a che distanza vengono collocati e cosa impongono.",
   "Distinguere i segnali permanenti da quelli temporanei di cantiere."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Un avviso, non un divieto", "html":
   "<p>I segnali di pericolo sono triangoli con il bordo rosso e il fondo bianco. Servono ad avvisarti che più avanti c’è una situazione che richiede attenzione: una curva, un dosso, dei bambini, un cantiere.</p>"
   "<p>Non ti dicono «non passare». Ti dicono: <strong>rallenta, guarda, preparati</strong>. Il pericolo non è ancora davanti a te: arriverà dopo il segnale.</p>"},
  {"id": "s2", "kind": "concept", "title": "Forma, colore e distanza", "html":
   "<p>Fuori dai centri abitati i segnali di pericolo sono collocati di norma <strong>150 metri prima</strong> del punto pericoloso. Nei centri abitati la distanza può essere ridotta, perché lo spazio è minore e la velocità è più bassa. Se la distanza è diversa, viene indicata con un pannello integrativo.</p>"
   "<p>I segnali <strong>temporanei</strong> hanno il fondo <strong>giallo</strong> e bordo rosso: indicano un pericolo legato a lavori o a una situazione momentanea. Hanno la stessa forza dei segnali permanenti finché il cantiere è attivo.</p>"
   "<p>Cosa devi fare? Ridurre la velocità, aumentare la distanza di sicurezza, tenere le mani sul volante e guardare più avanti possibile. Se il segnale è accompagnato da un divieto di sorpasso o da un limite di velocità, quelle indicazioni vanno rispettate.</p>"},
  {"id": "s3", "kind": "key", "title": "I pericoli più frequenti", "html":
   "<ul>"
   "<li><strong>Curva a destra / a sinistra</strong>: la strada gira. Rallenta prima della curva, non dentro.</li>"
   "<li><strong>Doppia curva</strong>: due curve vicine, la prima nel senso indicato. Non sorpassare.</li>"
   "<li><strong>Dosso</strong> e <strong>cunetta</strong>: la strada sale o scende e nasconde la visuale.</li>"
   "<li><strong>Strettoia</strong>: la carreggiata si restringe, a destra, a sinistra o da entrambi i lati.</li>"
   "<li><strong>Strada sdrucciolevole</strong>: asfalto scivoloso per pioggia, ghiaccio o ghiaia.</li>"
   "<li><strong>Bambini</strong>, <strong>pedoni</strong>, <strong>attraversamento ciclisti</strong>, <strong>animali</strong>: possono attraversare all’improvviso.</li>"
   "<li><strong>Lavori</strong>: operai e mezzi sulla carreggiata.</li>"
   "<li><strong>Passaggio a livello</strong> con o senza barriere: non impegnarlo se non hai spazio oltre.</li>"
   "<li><strong>Caduta massi</strong>, <strong>ponte mobile</strong>, <strong>banchina pericolosa</strong>, <strong>vento laterale</strong>, <strong>neve o ghiaccio</strong>, <strong>galleria</strong>.</li>"
   "</ul>"},
  {"id": "s4", "kind": "example", "title": "Curva a destra: cosa fai davvero", "html":
   "<p>Vedi il triangolo con la curva a destra mentre viaggi a 90 km/h. Il segnale ti avvisa che tra 150 metri la strada girerà. Non aspettare la curva per frenare: riduci la velocità <strong>prima</strong>, entra in curva a velocità costante, con lo sguardo verso l’uscita. Se freni dentro la curva, rischi di perdere aderenza o di allargarti sulla corsia opposta.</p>"},
  {"id": "s5", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Il triangolo significa divieto»: <strong>falso</strong>. È un avviso di pericolo.</li>"
   "<li>«Il segnale di pericolo è posto esattamente nel punto pericoloso»: <strong>falso</strong>. Di norma è 150 m prima.</li>"
   "<li>«I segnali con fondo giallo sono decorativi»: <strong>falso</strong>. Sono temporanei e vanno rispettati.</li>"
   "<li>«Doppia curva a destra» significa che la prima curva è a sinistra: <strong>falso</strong>. La prima curva è nel senso indicato.</li>"
   "</ul>"},
  {"id": "s6", "kind": "trick", "title": "Triangolo = attenzione", "html":
   "<p>Il triangolo ha tre lati e tre punte: ti fa «rizzare le antenne». Il bordo rosso è il campanello d’allarme. Se è giallo, aggiungi «cantiere»: qualcosa di temporaneo sta modificando la strada.</p>"},
  {"id": "s7", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Triangolo con bordo rosso = pericolo; fondo giallo = pericolo temporaneo.</li>"
   "<li>Di norma il segnale è 150 m prima del pericolo fuori dai centri abitati.</li>"
   "<li>Obbligo di rallentare, aumentare la distanza e adattare la guida.</li>"
   "<li>Non è un divieto di transito: è un avviso.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("PER")
})

save({
 "id": "L03", "order": 3, "part": 1, "topic": "precedenza-segnali",
 "title": "Segnali di precedenza",
 "subtitle": "Stop, dare precedenza, diritto di precedenza: chi passa e chi aspetta.",
 "minutes": 12, "level": 1, "updatedAt": "2026-12-08",
 "keywords": ["stop", "dare precedenza", "diritto di precedenza", "intersezione", "passaggio a livello"],
 "objectives": [
   "Riconoscere i segnali di precedenza dalla forma.",
   "Distinguere l’obbligo di arresto dall’obbligo di cedere il passo.",
   "Capire quando hai il diritto di precedenza e quando invece devi cederlo."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Le forme che contano", "html":
   "<p>I segnali di precedenza hanno forme particolari proprio per essere riconoscibili da lontano, anche di notte o con la neve. Sono pochi, ma decidono chi passa per primo a un incrocio.</p>"},
  {"id": "s2", "kind": "concept", "title": "I quattro segnali fondamentali", "html":
   "<ul>"
   "<li><strong>STOP</strong>: ottagono rosso con scritta bianca. Impone di <strong>fermarsi completamente</strong> in corrispondenza della linea di arresto (o del bordo della carreggiata) e di dare la precedenza a chi arriva sulle strade che si incrociano. Non basta rallentare: bisogna fermarsi.</li>"
   "<li><strong>Dare precedenza</strong>: triangolo con la punta rivolta verso il basso. Impone di rallentare e, se necessario, fermarsi per lasciar passare chi ha la precedenza. Non impone l’arresto se la strada è libera.</li>"
   "<li><strong>Diritto di precedenza</strong>: rombo giallo con bordo bianco. Indica che percorri una strada con diritto di precedenza: agli incroci successivi hai la precedenza, salvo diversa segnalazione.</li>"
   "<li><strong>Fine del diritto di precedenza</strong>: rombo giallo barrato. Da quel punto non hai più la precedenza garantita: valgono le regole generali o i segnali successivi.</li>"
   "</ul>"
   "<p>Altri segnali utili: <strong>intersezione con precedenza a destra</strong> (triangolo con una croce), <strong>precedenza nei sensi unici alternati</strong> (freccia rossa e freccia nera), <strong>distanza dal passaggio a livello</strong> (pannelli con barre oblique).</p>"},
  {"id": "s3", "kind": "key", "title": "Stop e dare precedenza non sono uguali", "html":
   "<p>Con il <strong>dare precedenza</strong> puoi passare senza fermarti se non arriva nessuno. Con lo <strong>STOP</strong> devi fermarti sempre, anche se la strada sembra libera. È una differenza che all’esame viene chiesta spesso.</p>"
   "<p>Fermarsi «in corrispondenza del segnale» non basta: bisogna fermarsi alla linea di arresto, se c’è, oppure nel punto da cui si ha la migliore visibilità senza invadere l’incrocio.</p>"},
  {"id": "s4", "kind": "example", "title": "All’incrocio con lo STOP", "html":
   "<p>Arrivi a un incrocio con lo STOP. Ti fermi completamente, guardi a destra e a sinistra, controlli anche i ciclisti e i pedoni. Solo quando hai la certezza che la strada è libera riparti. Se un’auto arriva da sinistra e ha la precedenza, la lasci passare: non importa che tu sia arrivata prima, lo STOP ti obbliga a cedere il passo.</p>"},
  {"id": "s5", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Con lo STOP basta rallentare se non arriva nessuno»: <strong>falso</strong>. Bisogna arrestarsi.</li>"
   "<li>«Il dare precedenza obbliga sempre a fermarsi»: <strong>falso</strong>. Obbliga a cedere il passo, fermandosi solo se serve.</li>"
   "<li>«Il rombo giallo è un segnale di pericolo»: <strong>falso</strong>. Indica il diritto di precedenza.</li>"
   "<li>«Il fine del diritto di precedenza significa che devo fermarmi»: <strong>falso</strong>. Significa che da lì valgono le regole generali.</li>"
   "</ul>"},
  {"id": "s6", "kind": "trick", "title": "Le forme parlano", "html":
   "<p><strong>Ottagono = STOP</strong>: è l’unico segnale a otto lati, non si può confondere. <strong>Triangolo rovesciato = cedi il passo</strong>, perché la punta «cede» verso il basso. <strong>Rombo = hai la precedenza</strong>, il diamante è il premio.</p>"},
  {"id": "s7", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>STOP: arresto completo e precedenza a chi arriva.</li>"
   "<li>Dare precedenza: rallenta e cedi il passo, fermandoti se necessario.</li>"
   "<li>Rombo giallo: diritto di precedenza; rombo barrato: fine.</li>"
   "<li>La forma del segnale è la prima cosa da guardare.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("PSE")
})
print("ok L02 L03")
