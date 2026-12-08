from lib_lessons import save, mq

save({
 "id": "L14", "order": 14, "part": 3, "topic": "distanza",
 "title": "Distanza di sicurezza",
 "subtitle": "Quanto spazio serve davvero per fermarsi, e perché non è un numero fisso.",
 "minutes": 12, "level": 2, "updatedAt": "2026-12-08",
 "keywords": ["distanza di sicurezza", "spazio di reazione", "spazio di frenata", "aquaplaning", "100 metri", "secondi"],
 "objectives": [
   "Comporre lo spazio di arresto.",
   "Sapere da cosa dipende la distanza di sicurezza.",
   "Applicare la regola dei secondi e i limiti per i veicoli pesanti."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Non è solo «un po’ di spazio»", "html":
   "<p>La distanza di sicurezza è lo spazio che ti permette di fermarti se il veicolo davanti frena all’improvviso. Non è un numero fisso: dipende dalla velocità, dal fondo, dai pneumatici, dal carico e dai tuoi riflessi.</p>"},
  {"id": "s2", "kind": "concept", "title": "Come si compone lo spazio di arresto", "html":
   "<p>Lo <strong>spazio di arresto</strong> è la somma di due parti:</p>"
   "<ul>"
   "<li><strong>Spazio di reazione</strong>: lo spazio percorso nel tempo che impieghi a capire il pericolo e a premere il freno. In condizioni normali si considera circa <strong>1 secondo</strong>.</li>"
   "<li><strong>Spazio di frenata</strong>: lo spazio percorso da quando freni fino all’arresto. Cresce con il quadrato della velocità: raddoppiare la velocità non raddoppia lo spazio, lo quadruplica.</li>"
   "</ul>"
   "<p>Indicativamente, su asfalto asciutto: a <strong>50 km/h</strong> servono circa <strong>30 metri</strong>, a <strong>90 km/h</strong> circa <strong>80 metri</strong>, a <strong>130 km/h</strong> circa <strong>170 metri</strong>. Sono valori didattici arrotondati, non una garanzia.</p>"
   "<p>Fuori dai centri abitati, i veicoli con massa superiore a 3,5 t devono mantenere almeno <strong>100 metri</strong> dal veicolo che precede. In galleria e con fondo bagnato la distanza va aumentata.</p>"},
  {"id": "s3", "kind": "key", "title": "La regola dei secondi", "html":
   "<p>Un metodo pratico: quando il veicolo davanti passa davanti a un riferimento (un cartello, un albero), conta «milleuno, milledue». Se arrivi al riferimento prima di aver finito, sei troppo vicina. Con almeno <strong>due secondi</strong> hai un margine ragionevole; con pioggia, buio o stanchezza, aumenta.</p>"
   "<p>La distanza va aumentata anche con carico pesante, pneumatici usurati, freni non efficienti, strada in discesa e visibilità ridotta.</p>"},
  {"id": "s4", "kind": "figure", "diagram": "distanza", "caption": "La distanza di sicurezza è lo spazio che ti serve per fermarti, non la distanza che ti sembra comoda."},
  {"id": "s5", "kind": "example", "title": "In coda in autostrada", "html":
   "<p>Sei in autostrada a 130 km/h e il traffico rallenta. Se sei a 20 metri dall’auto davanti, non hai spazio per fermarti: a quella velocità ti servono circa 170 metri. Mantieni almeno due secondi di distanza e, se qualcuno si inserisce, ricostruisci lo spazio invece di arrabbiarti. La distanza è la tua unica possibilità di evitare il tamponamento.</p>"},
  {"id": "s6", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«La distanza di sicurezza è sempre di 10 metri»: <strong>falso</strong>. Dipende dalla velocità e dalle condizioni.</li>"
   "<li>«Con l’ABS posso stare più vicino»: <strong>falso</strong>. L’ABS aiuta a non bloccare le ruote, non riduce lo spazio di reazione.</li>"
   "<li>«La pioggia non cambia la distanza»: <strong>falso</strong>. Aumenta lo spazio di frenata.</li>"
   "<li>«I 100 metri valgono per tutte le auto fuori città»: <strong>falso</strong>. Valgono per i veicoli oltre 3,5 t.</li>"
   "</ul>"},
  {"id": "s7", "kind": "trick", "title": "1 + 1 = spazio", "html":
   "<p>Un secondo per reagire, più lo spazio per fermarti. Se non ricordi i metri, usa i secondi: <strong>due secondi</strong> sono un buon margine, <strong>quattro</strong> con pioggia o buio. E se sei in autostrada a 130, pensa a un campo da calcio e mezzo: è lo spazio che ti serve.</p>"},
  {"id": "s8", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Spazio di arresto = spazio di reazione + spazio di frenata.</li>"
   "<li>Cresce con la velocità, il fondo bagnato, il carico e la stanchezza.</li>"
   "<li>Regola pratica: almeno 2 secondi dal veicolo davanti.</li>"
   "<li>Veicoli oltre 3,5 t fuori città: almeno 100 m.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("DIS")
})

save({
 "id": "L15", "order": 15, "part": 3, "topic": "sorpasso",
 "title": "Il sorpasso",
 "subtitle": "Quando si può, quando è vietato e come si rientra senza spaventare nessuno.",
 "minutes": 14, "level": 2, "updatedAt": "2026-12-08",
 "keywords": ["sorpasso", "sorpasso a sinistra", "divieto di sorpasso", "curva", "dosso", "incrocio", "specchietti"],
 "objectives": [
   "Sapere da che lato si sorpassa e con quali eccezioni.",
   "Riconoscere i luoghi in cui il sorpasso è vietato.",
   "Eseguire un sorpasso in sicurezza e rientrare correttamente."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Una manovra che richiede tutto", "html":
   "<p>Il sorpasso è una delle manovre più rischiose. Richiede visibilità, spazio, velocità adeguata e la certezza che nessuno stia già sorpassando. Non è un diritto: è una manovra consentita solo quando è sicura.</p>"},
  {"id": "s2", "kind": "concept", "title": "Da che lato si sorpassa", "html":
   "<p>In Italia il sorpasso si effettua normalmente a <strong>sinistra</strong>. Si può superare a destra un veicolo che ha segnalato l’intenzione di svoltare a sinistra e ha lasciato spazio sufficiente. In una strada a senso unico con più corsie, il semplice procedere più velocemente in una corsia libera non è un sorpasso: è un cambio di corsia, che va fatto con prudenza.</p>"
   "<p>Prima di sorpassare: controlla gli specchietti, l’angolo cieco, la segnaletica e la linea. Segnala con l’indicatore, accelera con decisione senza superare i limiti, mantieni una distanza laterale sufficiente e rientra solo quando vedi il veicolo superato nello specchietto retrovisore.</p>"},
  {"id": "s3", "kind": "key", "title": "Dove il sorpasso è vietato", "html":
   "<ul>"
   "<li>In curva e sui dossi, quando la visibilità è limitata.</li>"
   "<li>In prossimità di incroci, salvo che tu percorra una strada con diritto di precedenza e la manovra sia sicura.</li>"
   "<li>In prossimità di passaggi a livello e di attraversamenti pedonali.</li>"
   "<li>Quando il veicolo che precede è fermo per far attraversare i pedoni.</li>"
   "<li>In prossimità di cantieri o restringimenti, se la manovra non è sicura.</li>"
   "<li>Quando un segnale di divieto di sorpasso lo vieta, fino al segnale di fine o al prossimo incrocio.</li>"
   "<li>Quando il veicolo davanti sta già sorpassando.</li>"
   "<li>Se non hai spazio sufficiente per rientrare.</li>"
   "</ul>"},
  {"id": "s4", "kind": "figure", "diagram": "sorpasso", "caption": "Sorpasso a sinistra: segnala, controlla, supera e rientra quando vedi l’altro veicolo nello specchietto."},
  {"id": "s5", "kind": "example", "title": "Il rientro", "html":
   "<p>Hai superato un camion. Non rientrare appena la tua auto supera la sua cabina: aspetta di vedere il camion nello specchietto retrovisore e di avere spazio davanti a te. Segnala il rientro, spostati gradualmente e mantieni la velocità. Chi ti segue non deve frenare bruscamente per colpa tua.</p>"},
  {"id": "s6", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Il sorpasso si fa a destra»: <strong>falso</strong>. Di norma a sinistra, con l’eccezione del veicolo che svolta a sinistra.</li>"
   "<li>«Posso sorpassare in curva se non arriva nessuno»: <strong>falso</strong>. È vietato quando la visibilità è limitata.</li>"
   "<li>«Posso superare chi è fermo sulle strisce pedonali»: <strong>falso</strong>. È vietato e pericoloso.</li>"
   "<li>«Rientro appena supero la cabina»: <strong>falso</strong>. Bisogna vedere il veicolo nello specchietto.</li>"
   "</ul>"},
  {"id": "s7", "kind": "trick", "title": "S.S.S.R.", "html":
   "<p><strong>S</strong>pecchietti, <strong>S</strong>egnale, <strong>S</strong>pazio, <strong>R</strong>ientro. Quattro parole per ricordare la sequenza. Se manca una di queste, il sorpasso non si fa.</p>"},
  {"id": "s8", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Sorpasso a sinistra; a destra solo se il veicolo davanti svolta a sinistra e c’è spazio.</li>"
   "<li>Vietato in curva, dossi, incroci non protetti, passaggi a livello, attraversamenti e dove segnalato.</li>"
   "<li>Controlla specchietti e angolo cieco, segnala, supera e rientra quando vedi l’altro veicolo.</li>"
   "<li>Non superare i limiti di velocità e non costringere gli altri a frenare.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("SOR")
})
print("ok L14 L15")
