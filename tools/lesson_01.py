from lib_lessons import save, mq

lesson = {
 "id": "L01", "order": 1, "part": 1, "topic": "strade",
 "title": "Le parole della strada",
 "subtitle": "Strada, carreggiata, corsia, banchina: le definizioni che rendono semplici tutte le altre regole.",
 "minutes": 12, "level": 1, "updatedAt": "2026-12-08",
 "keywords": ["carreggiata", "corsia", "banchina", "autostrada", "centro abitato", "classificazione"],
 "objectives": [
   "Distinguere strada, carreggiata, corsia e banchina.",
   "Riconoscere i tipi di strada e i limiti ordinari di velocità.",
   "Capire perché la corsia di emergenza non è una corsia di marcia."
 ],
 "sections": [
  {"id": "s1", "kind": "intro", "title": "Perché partiamo dalle parole", "html":
   "<p>Il Codice della Strada usa parole precise. Se confondi <strong>strada</strong> e <strong>carreggiata</strong>, sbagli anche le domande che sembrano facili. E soprattutto rischi di non capire dove puoi circolare, dove puoi fermarti e dove invece è vietato.</p>"
   "<p>Immagina di dover spiegare a un’amica dove si trova un’auto: «sulla strada» non basta. È nella corsia di destra? Sulla corsia di emergenza? Sulla banchina? Ogni risposta cambia ciò che è permesso.</p>"},
  {"id": "s2", "kind": "concept", "title": "Le definizioni da conoscere", "html":
   "<ul>"
   "<li><strong>Strada</strong>: l’area a uso pubblico destinata alla circolazione di veicoli, pedoni e animali. Comprende la carreggiata, i marciapiedi, le banchine e le altre parti laterali.</li>"
   "<li><strong>Carreggiata</strong>: la parte della strada destinata allo scorrimento dei veicoli. Può essere divisa in una o più corsie.</li>"
   "<li><strong>Corsia</strong>: una striscia longitudinale della carreggiata, larga abbastanza per una fila di veicoli.</li>"
   "<li><strong>Banchina</strong>: la striscia laterale della strada, fuori dalla carreggiata. Non è destinata alla marcia normale.</li>"
   "<li><strong>Corsia di emergenza</strong>: la corsia laterale delle autostrade e delle strade extraurbane principali, riservata alle soste di emergenza e ai soccorsi. Non è una corsia per sorpassare o per evitare la coda.</li>"
   "<li><strong>Marciapiede</strong>: la parte della strada destinata ai pedoni, separata dalla carreggiata.</li>"
   "<li><strong>Spartitraffico</strong>: la striscia che separa due carreggiate o due sensi di marcia.</li>"
   "<li><strong>Intersezione</strong>: l’area in cui due o più strade si incrociano, si uniscono o si separano.</li>"
   "<li><strong>Centro abitato</strong>: l’insieme di edifici delimitato dai segnali di inizio e fine centro abitato. Al suo interno cambiano limiti, divieti e comportamento.</li>"
   "</ul>"
   "<p>Altre parole utili: <strong>curva</strong> (tratto non rettilineo), <strong>dosso</strong> (sommità di una salita che limita la visibilità), <strong>passaggio a livello</strong> (incrocio con la ferrovia), <strong>isola di traffico</strong> (zona rialzata o delimitata che indirizza i flussi), <strong>salvagente</strong> (piccola isola per i pedoni).</p>"},
  {"id": "s3", "kind": "key", "title": "La gerarchia delle parti della strada", "html":
   "<p>La <strong>strada</strong> è il contenitore. Dentro ci sono la <strong>carreggiata</strong> (dove passano i veicoli) e le parti laterali. La carreggiata è divisa in <strong>corsie</strong>. La <strong>banchina</strong> sta fuori dalla carreggiata. La corsia di emergenza è una corsia speciale, non una corsia di marcia.</p>"
   "<p>Questa distinzione serve per rispondere a domande come: «posso sostare sulla banchina?», «posso usare la corsia di emergenza per superare?», «il marciapiede fa parte della carreggiata?». La risposta cambia a seconda della parola usata.</p>"},
  {"id": "s4", "kind": "figure", "diagram": "tipi-strada", "caption": "I tre ambienti che incontrerai di più: autostrada, strada extraurbana e strada urbana."},
  {"id": "s5", "kind": "concept", "title": "Come si classificano le strade", "html":
   "<p>La classificazione amministrativa non è un dettaglio: da essa dipendono i limiti di velocità ordinari e alcune regole di comportamento.</p>"
   "<table><thead><tr><th>Tipo di strada</th><th>Caratteristiche</th><th>Limite ordinario per auto</th></tr></thead><tbody>"
   "<tr><td><strong>Autostrada</strong></td><td>Carreggiate separate, accessi controllati, corsia di emergenza, nessun incrocio a raso.</td><td>130 km/h</td></tr>"
   "<tr><td><strong>Extraurbana principale</strong></td><td>Carreggiate separate, accessi limitati, corsia di emergenza.</td><td>110 km/h</td></tr>"
   "<tr><td><strong>Extraurbana secondaria</strong></td><td>Una o due carreggiate, accessi non sempre controllati.</td><td>90 km/h</td></tr>"
   "<tr><td><strong>Urbana</strong></td><td>Dentro il centro abitato, con incroci, pedoni e accessi privati.</td><td>50 km/h</td></tr>"
   "</tbody></table>"
   "<p>I limiti possono essere abbassati o, in casi particolari, modificati dalla segnaletica. Con pioggia i limiti in autostrada e sulle extraurbane principali scendono: lo vedremo nel modulo sulla velocità.</p>"},
  {"id": "s6", "kind": "example", "title": "Un caso concreto", "html":
   "<p>Sei in autostrada, in corsia di destra. Davanti a te un camion viaggia piano. Puoi spostarti nella corsia centrale, controllare specchietti e angolo cieco, superarlo e poi rientrare a destra. Non puoi invece infilarti nella <strong>corsia di emergenza</strong> per superare la coda: è riservata alle emergenze e ai soccorsi.</p>"
   "<p>Se invece sei in una strada urbana e il traffico è bloccato, non puoi usare il marciapiede per aggirare le auto: il marciapiede è dei pedoni.</p>"},
  {"id": "s7", "kind": "errors", "title": "Dove si sbaglia di più", "html":
   "<ul>"
   "<li>«La banchina fa parte della carreggiata»: <strong>falso</strong>. La banchina è una striscia laterale, fuori dalla carreggiata.</li>"
   "<li>«La corsia di emergenza si può usare per superare»: <strong>falso</strong>. È vietato, salvo emergenza o indicazione degli agenti.</li>"
   "<li>«Strada e carreggiata sono sinonimi»: <strong>falso</strong>. La strada comprende anche marciapiedi, banchine e spartitraffico.</li>"
   "<li>«La corsia è tutta la strada»: <strong>falso</strong>. La corsia è una singola striscia della carreggiata.</li>"
   "</ul>"},
  {"id": "s8", "kind": "trick", "title": "Il trucco della bottiglia", "html":
   "<p>Immagina una bottiglia piena d’acqua. La <strong>bottiglia</strong> è la strada, l’<strong>acqua</strong> è la carreggiata, le <strong>venature dell’acqua</strong> sono le corsie, il <strong>vetro laterale</strong> è la banchina. Se l’acqua esce dal vetro, sta succedendo qualcosa che non va: allo stesso modo un veicolo che esce dalla carreggiata sta invadendo uno spazio non suo.</p>"},
  {"id": "s9", "kind": "summary", "title": "In sintesi", "html":
   "<ul>"
   "<li>Strada = contenitore; carreggiata = parte per i veicoli; corsia = striscia della carreggiata.</li>"
   "<li>Banchina e marciapiede non sono carreggiata.</li>"
   "<li>La corsia di emergenza serve solo per emergenze e soccorsi.</li>"
   "<li>Autostrada 130, extraurbana principale 110, extraurbana secondaria 90, urbana 50 (salvo segnaletica).</li>"
   "</ul>"}
 ],
 "miniQuiz": mq("STR")
}
save(lesson)
print("ok L01")
