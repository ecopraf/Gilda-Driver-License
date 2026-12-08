from lib_lessons import save, mq

save({
 "id": "L18", "order": 18, "part": 3, "topic": "incroci",
 "title": "Incroci e rotatorie",
 "subtitle": "Arrivare, guardare, scegliere la corsia: l’incrocio non si improvvisa.",
 "minutes": 13, "level": 2, "updatedAt": "2026-12-08",
 "keywords": ["incrocio", "rotatoria", "precedenza", "corsia", "uscita", "indicatore"],
 "objectives": [
   "Affrontare un incrocio con il giusto approccio.",
   "Percorrere una rotatoria nel modo corretto.",
   "Scegliere la corsia e segnalare l’uscita."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "L’incrocio è il punto più delicato", "html":
   "<p>Agli incroci si concentrano veicoli, pedoni, ciclisti e manovre diverse. Arrivare troppo veloce o nella corsia sbagliata riduce i tempi di reazione e aumenta il rischio.</p>"},
  {"id": "s2", "kind": "concept", "title": "Come ci si avvicina", "html":
   "<ul>"
   "<li>Rallenta prima dell’incrocio, non dentro.</li>"
   "<li>Guarda la segnaletica, il semaforo e gli agenti.</li>"
   "<li>Controlla pedoni e ciclisti, anche quelli che arrivano dal lato opposto.</li>"
   "<li>Scegli la corsia giusta con anticipo e segnala la svolta.</li>"
   "<li>Non entrare se l’incrocio è bloccato: rischi di fermarti dentro.</li>"
   "<li>Dai precedenza a chi ha la precedenza, ma evita comunque il pericolo.</li>"
   "</ul>"
   "<p>Se svolti a destra, avvicinati al margine destro. Se svolti a sinistra, posizionati verso il centro o nella corsia di sinistra, rispettando la segnaletica. Se vai dritto, mantieni la corsia.</p>"},
  {"id": "s3", "kind": "key", "title": "La rotatoria", "html":
   "<p>La rotatoria è un incrocio circolare a senso unico, che si percorre di norma in senso <strong>antiorario</strong>. All’ingresso:</p>"
   "<ul>"
   "<li>Se c’è il segnale di <strong>dare precedenza</strong>, lascia passare chi è già nell’anello.</li>"
   "<li>Se non ci sono segnali, vale la regola generale della precedenza a destra.</li>"
   "<li>Entra a velocità ridotta e scegli la corsia in base all’uscita.</li>"
   "<li>Segnala con l’indicatore destro prima di uscire.</li>"
   "<li>Non cambiare corsia all’ultimo momento e non tagliare l’isola centrale.</li>"
   "</ul>"
   "<p>Non serve segnalare a sinistra all’ingresso: la rotatoria si percorre in un solo senso. L’indicatore destro è importante per avvisare della tua uscita.</p>"},
  {"id": "s4", "kind": "figure", "diagram": "rotatoria", "caption": "Chi è già nella rotatoria ha la precedenza quando all’ingresso c’è il segnale di dare precedenza."},
  {"id": "s5", "kind": "example", "title": "Terza uscita", "html":
   "<p>Devi prendere la terza uscita di una rotatoria a due corsie. Entri nella corsia di sinistra, resti nell’anello esterno solo se la segnaletica lo consente, e prima della terza uscita ti sposti a destra controllando lo specchietto. Segnali a destra e esci. Se sbagli uscita, non fermarti e non tornare indietro: fai il giro successivo.</p>"},
  {"id": "s6", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Chi entra in rotatoria ha la precedenza»: <strong>falso</strong>. Con il dare precedenza, passa prima chi è già dentro.</li>"
   "<li>«Si percorre in senso orario»: <strong>falso</strong>. In Italia si percorre in senso antiorario.</li>"
   "<li>«Devo segnalare a sinistra per entrare»: <strong>falso</strong>. Serve l’indicatore destro per uscire.</li>"
   "<li>«Posso fermarmi dentro la rotatoria per orientarmi»: <strong>falso</strong>. È pericoloso e intralcia.</li>"
   "</ul>"},
  {"id": "s7", "kind": "trick", "title": "Guarda dentro, esci a destra", "html":
   "<p>Prima di entrare guarda <strong>dentro</strong> l’anello, non solo a sinistra. Dentro hai la precedenza se c’è il segnale di dare precedenza. Poi pensa all’uscita: <strong>freccia destra</strong> prima di lasciare l’anello.</p>"},
  {"id": "s8", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Rallenta prima dell’incrocio e scegli la corsia con anticipo.</li>"
   "<li>Non bloccare l’incrocio se non hai spazio oltre.</li>"
   "<li>In rotatoria dà precedenza chi entra, se c’è il segnale; altrimenti vale la destra.</li>"
   "<li>Percorri in senso antiorario e segnala l’uscita a destra.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("INC")
})

save({
 "id": "L19", "order": 19, "part": 3, "topic": "ingombro",
 "title": "Carico e ingombro della carreggiata",
 "subtitle": "Un carico mal fissato è un pericolo per tutti, anche per chi guida.",
 "minutes": 11, "level": 2, "updatedAt": "2026-12-08",
 "keywords": ["carico", "sporgenza", "3/10", "pannello", "massa", "bagagliaio", "animali"],
 "objectives": [
   "Sapere come si fissa e si distribuisce un carico.",
   "Conoscere i limiti di sporgenza.",
   "Riconoscere i divieti legati al trasporto."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Il carico cambia l’auto", "html":
   "<p>Un carico pesante o sporgente modifica la stabilità, la frenata e la visibilità. Non basta «metterlo nel bagagliaio»: va distribuito e fissato correttamente.</p>"},
  {"id": "s2", "kind": "concept", "title": "Le regole principali", "html":
   "<ul>"
   "<li>Il carico non deve superare la <strong>massa massima</strong> indicata sul libretto.</li>"
   "<li>Deve essere <strong>fissato</strong> e disposto in modo da non compromettere stabilità e frenata.</li>"
   "<li>Non deve <strong>oscurare luci, targa, specchietti</strong> o limitare la visibilità.</li>"
   "<li>Anteriormente non può sporgere oltre la sagoma del veicolo.</li>"
   "<li>Posteriormente può sporgere fino a <strong>3/10 della lunghezza</strong> del veicolo.</li>"
   "<li>Se la sporgenza è rilevante, va segnalata con l’apposito <strong>pannello quadrato a strisce bianche e rosse</strong>.</li>"
   "<li>Non si possono trasportare più persone dei posti indicati.</li>"
   "<li>Gli animali vanno sistemati in modo da non creare pericolo e non ostacolare la guida.</li>"
   "</ul>"},
  {"id": "s3", "kind": "key", "title": "Perché 3/10", "html":
   "<p>Il limite di 3/10 della lunghezza serve a evitare che un carico lungo sbilanci il veicolo o invada pericolosamente la carreggiata. Se il carico sporge posteriormente, deve essere visibile e segnalato, soprattutto di notte.</p>"
   "<p>Attenzione anche all’altezza: un carico alto alza il baricentro e aumenta il rischio di ribaltamento in curva.</p>"},
  {"id": "s4", "kind": "figure", "diagram": "carico", "caption": "La sporgenza posteriore massima è di 3/10 della lunghezza del veicolo; il carico va segnalato se necessario."},
  {"id": "s5", "kind": "example", "title": "Trasportare un divano", "html":
   "<p>Devi portare un divano. Non entra chiuso nel bagagliaio, quindi lo fissi sul tetto con le barre e le cinghie. Controlli che non superi la massa massima, che non copra luci e targa e che sia ben ancorato. Prima di partire, tiri le cinghie e dopo qualche chilometro le ricontrolli. In curva rallenti: il baricentro è più alto.</p>"},
  {"id": "s6", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Il carico può sporgere davanti quanto vuole»: <strong>falso</strong>. Anteriormente non può superare la sagoma.</li>"
   "<li>«Posso caricare quanto voglio se il bagagliaio si chiude»: <strong>falso</strong>. Esiste una massa massima.</li>"
   "<li>«Il pannello serve solo di notte»: <strong>falso</strong>. Serve per rendere visibile la sporgenza.</li>"
   "<li>«Posso mettere un passeggero in più se è piccolo»: <strong>falso</strong>. I posti sono quelli indicati sulla carta di circolazione.</li>"
   "</ul>"},
  {"id": "s7", "kind": "trick", "title": "Fissa, distribuisci, non coprire", "html":
   "<p>Tre controlli: <strong>fissa</strong> il carico, <strong>distribuiscilo</strong> in modo uniforme, <strong>non coprire</strong> luci e targa. Se il carico sporge dietro, pensa al pannello e a chi ti segue.</p>"},
  {"id": "s8", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Rispetta la massa massima e fissa il carico.</li>"
   "<li>Nessuna sporgenza anteriore oltre la sagoma; posteriormente massimo 3/10 della lunghezza.</li>"
   "<li>Non coprire luci, targa e visibilità.</li>"
   "<li>Attenzione al baricentro alto e alla stabilità in curva.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("ING")
})
print("ok L18 L19")
