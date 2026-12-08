from lib_lessons import save, mq

save({
 "id": "L08", "order": 8, "part": 2, "topic": "semafori",
 "title": "Semafori e segnali luminosi",
 "subtitle": "Rosso, giallo, verde: cosa fare davvero, senza improvvisare.",
 "minutes": 12, "level": 1, "updatedAt": "2026-12-08",
 "keywords": ["semaforo", "rosso", "giallo", "verde", "freccia verde", "giallo lampeggiante", "semaforo pedonale"],
 "objectives": [
   "Interpretare correttamente i tre colori.",
   "Sapere cosa fare con giallo, frecce e lampeggi.",
   "Gestire pedoni e veicoli che stanno ancora attraversando."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Un ordine luminoso", "html":
   "<p>Il semaforo è un segnale luminoso che regola il traffico a turno. Ha priorità superiore ai segnali verticali e alla segnaletica orizzontale, ma inferiore agli ordini degli agenti del traffico.</p>"},
  {"id": "s2", "kind": "concept", "title": "I tre colori", "html":
   "<ul>"
   "<li><strong>Rosso</strong>: vietato proseguire. Devi fermarti prima della linea di arresto, dell’attraversamento pedonale o del semaforo. Non puoi svoltare a destra con il rosso, salvo una freccia verde che lo consenta.</li>"
   "<li><strong>Giallo (ambra)</strong>: il semaforo sta per diventare rosso. Devi fermarti, a meno che tu sia così vicina all’incrocio da non poterti fermare in sicurezza: in quel caso prosegui e sgomberi l’incrocio.</li>"
   "<li><strong>Verde</strong>: puoi proseguire, ma dando precedenza ai pedoni che stanno attraversando e ai veicoli che stanno ancora liberando l’incrocio. Il verde non è una priorità assoluta.</li>"
   "</ul>"
   "<p>La <strong>freccia verde</strong> consente solo la direzione indicata. Il <strong>giallo lampeggiante</strong> segnala prudenza: il semaforo non regola l’incrocio in quel momento, valgono i segnali e le regole di precedenza.</p>"},
  {"id": "s3", "kind": "key", "title": "Pedoni e incroci", "html":
   "<p>Se il semaforo è verde per te ma un pedone sta ancora attraversando, devi lasciarlo passare. Se l’incrocio è bloccato dal traffico, non entrare nemmeno con il verde: rischi di fermarti dentro l’incrocio e bloccare gli altri.</p>"
   "<p>Il semaforo pedonale ha due luci: rosso per i pedoni quando i veicoli hanno verde, verde quando possono attraversare. Anche qui vale la prudenza: un pedone distratto può iniziare l’attraversamento con il rosso.</p>"},
  {"id": "s4", "kind": "example", "title": "Giallo all’ultimo secondo", "html":
   "<p>Sei a 40 km/h e il semaforo diventa giallo quando sei a pochi metri dalla linea. Frenare bruscamente potrebbe farti tamponare o sbandare. In quel caso prosegui con decisione, senza accelerare oltre il limite, e liberi l’incrocio. Se invece sei a 30 metri, freni in sicurezza e ti fermi.</p>"},
  {"id": "s5", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Con il giallo bisogna accelerare»: <strong>falso</strong>. Bisogna fermarsi, salvo impossibilità sicura.</li>"
   "<li>«Con il verde ho sempre la precedenza assoluta»: <strong>falso</strong>. Devi lasciare passare pedoni e veicoli che sgomberano l’incrocio.</li>"
   "<li>«Posso girare a destra con il rosso»: <strong>falso</strong>, salvo freccia verde dedicata.</li>"
   "<li>«Il giallo lampeggiante significa via libera»: <strong>falso</strong>. Significa prudenza e rispetto delle precedenze.</li>"
   "</ul>"},
  {"id": "s6", "kind": "trick", "title": "Rosso-Giallo-Verde", "html":
   "<p><strong>Rosso</strong>: piede sul freno. <strong>Giallo</strong>: decisione rapida ma sicura, mai accelerare. <strong>Verde</strong>: via, ma con gli occhi aperti su pedoni e incrocio. Se il verde è una <strong>freccia</strong>, vale solo per quella direzione.</p>"},
  {"id": "s7", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Rosso = fermarsi prima della linea.</li>"
   "<li>Giallo = fermarsi, salvo impossibilità sicura.</li>"
   "<li>Verde = proseguire dando precedenza a pedoni e veicoli che sgomberano.</li>"
   "<li>Freccia verde = solo la direzione indicata; giallo lampeggiante = prudenza.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("SEM")
})

save({
 "id": "L09", "order": 9, "part": 2, "topic": "indicazione",
 "title": "Segnali di indicazione",
 "subtitle": "Blu, verde, bianco, marrone: il colore ti dice dove sei e dove stai andando.",
 "minutes": 10, "level": 1, "updatedAt": "2026-12-08",
 "keywords": ["segnali di indicazione", "autostrada", "extraurbana", "centro abitato", "preavviso", "servizi", "turismo"],
 "objectives": [
   "Riconoscere i segnali di indicazione dal colore.",
   "Distinguere preavviso, direzione e conferma.",
   "Capire che un’indicazione non è un obbligo."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Le informazioni utili", "html":
   "<p>I segnali di indicazione non impongono comportamenti: <strong>informano</strong>. Ti dicono dove sei, quale strada stai percorrendo, dove porta un’uscita, quali servizi trovi. Ma il loro colore ha un significato preciso.</p>"},
  {"id": "s2", "kind": "concept", "title": "Il codice dei colori", "html":
   "<ul>"
   "<li><strong>Verde</strong>: autostrade e raccordi autostradali.</li>"
   "<li><strong>Blu</strong>: strade extraurbane e itinerari principali non autostradali.</li>"
   "<li><strong>Bianco</strong>: strade urbane e indicazioni locali.</li>"
   "<li><strong>Marrone</strong>: indicazioni turistiche e culturali.</li>"
   "<li><strong>Giallo</strong>: segnaletica temporanea di cantiere.</li>"
   "</ul>"
   "<p>I segnali di indicazione comprendono: <strong>preavvisi</strong> (ti avvisano di un’uscita o di una svolta più avanti), <strong>direzioni</strong> (indicano la strada da prendere), <strong>conferme</strong> (confermano che sei sulla strada giusta), <strong>località</strong> (nome del luogo), <strong>servizi</strong> (area di servizio, ospedale, parcheggio), <strong>identificazione delle strade</strong> (sigle come A1, SS16, SP1).</p>"},
  {"id": "s3", "kind": "key", "title": "Indicazione non è obbligo", "html":
   "<p>Un cartello blu con «Roma» non ti obbliga ad andare a Roma: ti dice che quella direzione porta a Roma. L’obbligo arriva solo se c’è un segnale di obbligo (cerchio blu con freccia) o un divieto.</p>"
   "<p>Attenzione ai <strong>preavvisi</strong>: sono utili per scegliere la corsia giusta in tempo. Se devi uscire, non tagliare all’ultimo momento l’altra corsia.</p>"},
  {"id": "s4", "kind": "example", "title": "Uscita autostradale", "html":
   "<p>Sei in autostrada e vedi un cartello verde con «Uscita 12 · Bologna Centro» e la distanza «500 m». È un preavviso: ti avvisa che l’uscita arriva tra mezzo chilometro. Inizia a spostarti a destra con anticipo, segnalando, senza frenare bruscamente in corsia di sorpasso.</p>"},
  {"id": "s5", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Il verde indica una strada extraurbana»: <strong>falso</strong>. Il verde indica l’autostrada.</li>"
   "<li>«Il blu indica l’autostrada»: <strong>falso</strong>. Il blu indica strade extraurbane e itinerari principali.</li>"
   "<li>«Un cartello di direzione obbliga a seguire quella strada»: <strong>falso</strong>. Informa soltanto.</li>"
   "<li>«Il marrone indica un cantiere»: <strong>falso</strong>. Indica indicazioni turistiche.</li>"
   "</ul>"},
  {"id": "s6", "kind": "trick", "title": "Verde autostrada, blu strada, bianco città", "html":
   "<p>Pensa a un semaforo: <strong>verde</strong> = autostrada (veloce), <strong>blu</strong> = strada extraurbana, <strong>bianco</strong> = città. Il <strong>marrone</strong> è la valigia del turista, il <strong>giallo</strong> è il cantiere.</p>"},
  {"id": "s7", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Verde = autostrada; blu = extraurbana; bianco = urbana; marrone = turismo; giallo = temporaneo.</li>"
   "<li>Preavviso, direzione, conferma, località, servizi, identificazione.</li>"
   "<li>Le indicazioni informano, non obbligano.</li>"
   "<li>Usa i preavvisi per scegliere la corsia con anticipo.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("IND")
})
print("ok L08 L09")
