import json, pathlib

topics = [
 ("strade","Definizioni stradali e classificazione delle strade","Strade e definizioni","road",1),
 ("pericolo","Segnali di pericolo","Segnali di pericolo","alert",1),
 ("precedenza-segnali","Segnali di precedenza","Segnali di precedenza","signs",1),
 ("divieto","Segnali di divieto","Segnali di divieto","x",1),
 ("sosta","Fermata, sosta e arresto","Fermata e sosta","clock",1),
 ("obbligo","Segnali di obbligo","Segnali di obbligo","arrow-right",1),
 ("orizzontale","Segnaletica orizzontale","Segnaletica orizzontale","layers",2),
 ("semafori","Semafori e segnali luminosi","Semafori","eye",2),
 ("indicazione","Segnali di indicazione","Segnali di indicazione","list",2),
 ("cantieri","Segnali temporanei e cantieri stradali","Cantieri e segnaletica temporanea","alert",2),
 ("pannelli","Pannelli integrativi","Pannelli integrativi","layers",2),
 ("norme","Norme generali di circolazione","Norme generali","book",3),
 ("velocita","Limiti di velocità","Velocità","chart",3),
 ("distanza","Distanza di sicurezza","Distanza di sicurezza","road",3),
 ("sorpasso","Sorpasso","Sorpasso","arrow-right",3),
 ("direzione","Cambio di direzione e di corsia","Cambio direzione","refresh",3),
 ("precedenza","Norme sulla precedenza","Precedenza","target",3),
 ("incroci","Incroci e rotatorie","Incroci e rotatorie","plus",3),
 ("ingombro","Ingombro della carreggiata e trasporto","Carico e ingombro","car",3),
 ("luci","Luci e dispositivi acustici","Luci e clacson","sun",4),
 ("equipaggiamento","Equipaggiamento e stabilità del veicolo","Equipaggiamento","settings",4),
 ("sicurezza","Cinture di sicurezza, seggiolini e casco","Cinture e sicurezza","shield",4),
 ("documenti","Patente, documenti e caratteristiche dei veicoli","Patente e documenti","book-open",4),
 ("guida-sicura","Guida sicura, alcol, sostanze e primo soccorso","Guida sicura","shield",4),
 ("ambiente","Ambiente, consumi e responsabilità del conducente","Ambiente e consumi","sparkles",4),
]

config = {
 "version": "1.0.0",
 "contentUpdated": "2026-12-08",
 "exam": {"questions": 30, "minutes": 20, "maxErrors": 3},
 "parts": [
   {"id": 1, "title": "Fondamenti e segnaletica essenziale"},
   {"id": 2, "title": "Segnaletica e contesto stradale"},
   {"id": 3, "title": "Norme di circolazione"},
   {"id": 4, "title": "Sicurezza, persone e responsabilità"}
 ],
 "topics": [{"id": i, "label": l, "short": s, "icon": ic, "part": p} for i,l,s,ic,p in topics],
 "levels": [
   {"id": 1, "name": "Principiante", "description": "Lezioni brevi, quiz da 5 e spiegazioni dettagliate."},
   {"id": 2, "name": "Intermedio", "description": "Domande più articolate e situazioni pratiche."},
   {"id": 3, "name": "Avanzato", "description": "Domande simili a quelle dell’esame ufficiale."},
   {"id": 4, "name": "Preparazione all’esame", "description": "Simulazioni complete e valutazione delle performance."}
 ],
 "motivational": [
   "Non serve sapere tutto oggi: serve capire una regola in più rispetto a ieri.",
   "La teoria si impara meglio sbagliando e leggendo il perché.",
   "Meglio dieci minuti concentrati che un’ora con il telefono in mano.",
   "Ogni domanda sbagliata è una domanda che non sbaglierai all’esame.",
   "La patente non si conquista con la fretta, ma con la costanza.",
   "Rileggi la regola, poi raccontala con parole tue: se ci riesci, l’hai capita.",
   "Anche oggi un piccolo passo: una lezione, un quiz, un errore in meno.",
   "La sicurezza non è una formalità: è la tua libertà di muoverti.",
   "Se sei stanca, fermati. Riprendere domani è meglio che studiare male oggi.",
   "All’esame arriverai preparata perché oggi hai scelto di iniziare."
 ]
}
pathlib.Path('data/config').mkdir(parents=True, exist_ok=True)
pathlib.Path('data/config/app.json').write_text(json.dumps(config, ensure_ascii=False, indent=2) + "\n")

files = []
for n in range(1, 26):
    files.append(f"{n:02d}.json")
pathlib.Path('data/lessons/index.json').write_text(json.dumps({"files": files}, ensure_ascii=False, indent=2) + "\n")
print("config ok", len(topics))
