from lib_lessons import save, mq

save({
 "id": "L06", "order": 6, "part": 1, "topic": "obbligo",
 "title": "Segnali di obbligo",
 "subtitle": "Cerchio blu, simbolo bianco: non è un consiglio, è un ordine.",
 "minutes": 11, "level": 1, "updatedAt": "2026-12-08",
 "keywords": ["obbligo", "direzione obbligatoria", "rotatoria", "velocità minima", "pista ciclabile", "catene"],
 "objectives": [
   "Riconoscere i segnali di obbligo.",
   "Distinguere obbligo e divieto.",
   "Sapere cosa impone un obbligo di direzione o di velocità minima."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Il cerchio blu", "html":
   "<p>I segnali di obbligo sono cerchi blu con simboli bianchi. Non ti vietano qualcosa: ti <strong>impongono</strong> un comportamento, una direzione o un percorso.</p>"},
  {"id": "s2", "kind": "concept", "title": "Gli obblighi principali", "html":
   "<ul>"
   "<li><strong>Direzione obbligatoria</strong>: freccia bianca su fondo blu. Puoi andare solo nel senso indicato (dritto, a destra, a sinistra, dritto o a destra…).</li>"
   "<li><strong>Rotatoria</strong>: tre frecce in cerchio. Impone di percorrere la rotatoria nel senso indicato, di norma antiorario.</li>"
   "<li><strong>Tenere la destra</strong> (o la sinistra): impone di passare dal lato indicato di un ostacolo, di un’isola o di uno spartitraffico.</li>"
   "<li><strong>Velocità minima</strong>: numero bianco su cerchio blu. Impone di non scendere sotto quella velocità, salvo condizioni di traffico o sicurezza.</li>"
   "<li><strong>Percorso pedonale</strong>, <strong>pista ciclabile</strong>, <strong>percorso riservato</strong>: indicano dove devono passare pedoni o ciclisti.</li>"
   "<li><strong>Catene per neve obbligatorie</strong>: impone di montare le catene o di avere pneumatici invernali idonei, secondo l’indicazione.</li>"
   "</ul>"
   "<p>Il <strong>fine obbligo</strong> è un cerchio blu con una barra obliqua, spesso nera o rossa: da quel punto l’obbligo non c’è più.</p>"},
  {"id": "s3", "kind": "key", "title": "Obbligo non significa sempre «sempre»", "html":
   "<p>Un obbligo va rispettato, ma non può mai prevalere sulla sicurezza. Se la strada è bloccata, se c’è un incidente o se un agente impartisce un ordine diverso, si segue l’ordine dell’agente o si adotta la soluzione più sicura.</p>"
   "<p>La <strong>velocità minima</strong> non ti autorizza a correre: se il traffico è rallentato o piove forte, devi comunque adattare la velocità.</p>"},
  {"id": "s4", "kind": "example", "title": "All’ingresso della rotatoria", "html":
   "<p>Vedi il segnale blu con le tre frecce circolari. Significa che devi entrare nella rotatoria e percorrerla nel senso indicato, senza contromano e senza tagliare l’isola centrale. Non significa che hai la precedenza: all’ingresso devi comunque dare la precedenza a chi è già dentro, se il segnale lo impone.</p>"},
  {"id": "s5", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«Il cerchio blu è un divieto»: <strong>falso</strong>. È un obbligo.</li>"
   "<li>«La velocità minima è un consiglio»: <strong>falso</strong>. È un obbligo, salvo condizioni che impongano di rallentare.</li>"
   "<li>«La direzione obbligatoria vale solo se c’è traffico»: <strong>falso</strong>. Vale sempre.</li>"
   "<li>«Posso percorrere la rotatoria in senso orario se è libera»: <strong>falso</strong>. Il senso è quello indicato.</li>"
   "</ul>"},
  {"id": "s6", "kind": "trick", "title": "Blu = devi", "html":
   "<p>Rosso = non puoi, blu = devi. Se il simbolo è una <strong>freccia</strong>, segui la freccia. Se è un <strong>numero</strong>, rispettalo come minimo. Se è un <strong>pedone o una bici</strong>, quello spazio è loro.</p>"},
  {"id": "s7", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Cerchio blu con simbolo bianco = obbligo.</li>"
   "<li>Obblighi di direzione, rotatoria, lato di passaggio, velocità minima, percorsi riservati.</li>"
   "<li>L’obbligo non elimina l’obbligo di prudenza.</li>"
   "<li>Il segnale di fine obbligo chiude l’obbligo.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("OBB")
})

save({
 "id": "L07", "order": 7, "part": 2, "topic": "orizzontale",
 "title": "La segnaletica dipinta sull’asfalto",
 "subtitle": "Strisce continue, tratteggiate, frecce e attraversamenti: leggere la strada prima ancora dei cartelli.",
 "minutes": 13, "level": 1, "updatedAt": "2026-12-08",
 "keywords": ["striscia continua", "striscia tratteggiata", "stop line", "attraversamento pedonale", "frecce direzionali", "strisce blu", "strisce gialle"],
 "objectives": [
   "Distinguere linee continue e tratteggiate.",
   "Riconoscere attraversamenti, stop line e frecce direzionali.",
   "Capire la gerarchia tra segnaletica orizzontale e verticale."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Anche l’asfalto parla", "html":
   "<p>La segnaletica orizzontale è l’insieme delle strisce, delle frecce e delle scritte dipinte sulla carreggiata. Non è un disegno decorativo: ha lo stesso valore di un segnale verticale, ma con una priorità inferiore in caso di conflitto.</p>"},
  {"id": "s2", "kind": "concept", "title": "Le linee", "html":
   "<ul>"
   "<li><strong>Linea continua</strong>: non si può attraversare né oltrepassare. Serve a separare sensi di marcia o a vietare il sorpasso in punti pericolosi.</li>"
   "<li><strong>Linea tratteggiata</strong>: si può attraversare, ma solo quando è sicuro e senza creare pericolo. Di norma consente il sorpasso.</li>"
   "<li><strong>Doppia linea continua</strong>: vietato attraversarla in entrambi i sensi.</li>"
   "<li><strong>Linea mista</strong>: vale la linea più vicina al tuo senso di marcia. Se è continua, non puoi superarla.</li>"
   "<li><strong>Linea di arresto</strong>: la striscia trasversale presso lo STOP o il semaforo. Devi fermarti prima di quella linea.</li>"
   "<li><strong>Attraversamento pedonale</strong>: le strisce bianche parallele. Non puoi fermarti o sostare sopra, e devi dare precedenza ai pedoni che stanno attraversando.</li>"
   "<li><strong>Frecce direzionali</strong>: indicano la direzione consentita nella corsia. Se sei in una corsia con freccia a sinistra, non puoi andare dritto.</li>"
   "</ul>"},
  {"id": "s3", "kind": "key", "title": "I colori", "html":
   "<ul>"
   "<li><strong>Bianco</strong>: segnaletica ordinaria di carreggiata.</li>"
   "<li><strong>Giallo</strong>: segnaletica temporanea di cantiere oppure corsie riservate ai mezzi pubblici, a seconda del contesto.</li>"
   "<li><strong>Blu</strong>: delimitazione degli spazi di parcheggio a pagamento.</li>"
   "<li><strong>Strisce bianche</strong> negli spazi di parcheggio: sosta libera, salvo diverse indicazioni.</li>"
   "</ul>"
   "<p>La gerarchia delle segnalazioni è: <strong>agenti del traffico</strong>, poi <strong>semafori</strong>, poi <strong>segnali verticali</strong>, infine <strong>segnaletica orizzontale</strong>. Se un cartello dice una cosa e la striscia un’altra, vince il cartello.</p>"},
  {"id": "s4", "kind": "example", "title": "Sorpasso con linea continua", "html":
   "<p>Sei dietro a un’auto lenta. La linea al centro è continua: non puoi sorpassare, nemmeno se la strada sembra libera. Devi aspettare che la linea diventi tratteggiata e che ci siano visibilità e spazio sufficienti. Se la linea è mista e la parte continua è quella vicina a te, il sorpasso resta vietato.</p>"},
  {"id": "s5", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«La linea continua si può attraversare se non arriva nessuno»: <strong>falso</strong>. È vietato.</li>"
   "<li>«La linea tratteggiata obbliga a sorpassare»: <strong>falso</strong>. Consente il sorpasso, non lo impone.</li>"
   "<li>«La segnaletica orizzontale prevale sui cartelli»: <strong>falso</strong>. I segnali verticali hanno priorità superiore.</li>"
   "<li>«Posso fermarmi sulle strisce pedonali se è un attimo»: <strong>falso</strong>. È vietato.</li>"
   "</ul>"},
  {"id": "s6", "kind": "trick", "title": "Tratteggio = posso, continuo = no", "html":
   "<p>Immagina la linea continua come un muro: non la scavalchi. La linea tratteggiata è una porta: puoi passare, ma solo se è sicuro. Le strisce pedonali sono un ponte per i pedoni: tu non ci parcheggi sopra.</p>"},
  {"id": "s7", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Continua = non attraversare; tratteggiata = attraversabile se sicuro.</li>"
   "<li>Fermati prima della linea di arresto.</li>"
   "<li>Attraversamenti pedonali: precedenza ai pedoni e divieto di sosta.</li>"
   "<li>Gerarchia: agenti > semafori > segnali verticali > segnaletica orizzontale.</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("ORI")
})
print("ok L06 L07")
