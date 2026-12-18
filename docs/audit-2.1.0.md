# Audit 2.1.0 — spiegazioni didattiche editoriali

Data: **18 dicembre 2026**.
Ambito: **202 domande ufficiali** dei moduli **L14 — Distanza di sicurezza** e **L17 — Norme sulla precedenza**.

## Perché un archivio separato

Il listato ministeriale A/B contiene domande e risposte VERO/FALSO, ma non spiegazioni didattiche. La 2.1.0 non modifica il listato e non inventa una spiegazione “ministeriale”: aggiunge un archivio editoriale separato, collegato per ID.

`data/quizzes/explanations.json`:

```json
{
  "version": "1.0.0",
  "updatedAt": "2026-12-18",
  "scope": ["L14", "L17"],
  "source": "editorial",
  "notice": "Spiegazioni didattiche ... non ministeriali ...",
  "explanations": {
    "OFF-22527": {
      "text": "La distanza di sicurezza serve ...",
      "normRefs": ["art. 149, comma 1 CdS"],
      "status": "verified",
      "source": "editorial",
      "reviewedAt": "2026-12-18"
    }
  }
}
```

Regole:

- la chiave è l’ID della domanda ufficiale;
- `answer` non è mai presente nell’archivio: la risposta resta solo in `official.json`;
- se un ID non esiste più, la spiegazione non viene mostrata e il test di copertura fallisce;
- se il file manca o non è raggiungibile, l’app usa il comportamento precedente (badge **Risposta ufficiale** e modulo da ripassare).

## Copertura

| Modulo | Domande coperte | Riferimenti principali |
|---|---:|---|
| L14 — Distanza di sicurezza | 133 | art. 149, commi 1–3 CdS; art. 140 e 173 per distrazione e cellulare |
| L17 — Norme sulla precedenza | 69 | art. 145, commi 2–3 CdS; art. 176 per la corsia di emergenza; art. 39 e Regolamento per il segnale di area autocaravan |
| **Totale** | **202** | |

Le spiegazioni L17 sono state scritte dopo aver controllato le figure delle scene: in particolare il tram ha precedenza (art. 145, comma 3), il filobus non è un tram, e nelle svolte a sinistra si cede al veicolo che proviene dal senso opposto. Le spiegazioni L14 distinguono:

- **spazio di reazione** (percorso prima di iniziare a frenare);
- **spazio di frenatura** (da quando si frena fino all’arresto);
- **spazio totale di arresto** (reazione + frenatura);
- valori indicativi del quiz (30 km/h ≈ 9 m, 50 ≈ 14 m, 100 ≈ 28 m, 130 ≈ 36 m, 150 ≈ 42 m), che corrispondono a circa un secondo di marcia e non vanno presentati come garanzia di arresto.

## Integrazione

- `assets/js/data.js` carica l’archivio con `fetchOptionalJSON`, unisce i campi `editorialExplanation`, `normRefs`, `explanationStatus` e `explanationReviewedAt` alle domande ufficiali e espone `explanationMeta`.
- `assets/js/ui.js` mostra la spiegazione solo se `editorialExplanation` è presente. Il blocco contiene il badge **non ministeriale**, i riferimenti e la nota che la risposta VERO/FALSO è quella ufficiale.
- `reviewLessonLink()` non è stato modificato: il pulsante **Ripassa il modulo** resta visibile come prima.
- `assets/js/views/settings-bank.js` mostra il conteggio delle spiegazioni e i moduli coperti.

## Test

- `npm test`: **159 test superati, 0 falliti**.
- `tests/explanations.test.js`: 4 test su copertura, schema, integrità della risposta e riferimenti.
- `tests/ui.test.js`: rendering del badge, dei riferimenti e della nota ufficiale.
- `npm run test:e2e`: route, accessibilità, quiz, esame, scenari, PWA offline e un nuovo controllo su una domanda L14 e una L17.
- Verifica E2E: badge **non ministeriale**, riferimenti `art. 149` / `art. 145`, pulsante `#/lezione/L14` e `#/lezione/L17`, nessun errore JavaScript.

## Limiti dichiarati

- Le spiegazioni **non sono ministeriali** e non sostituiscono il manuale di scuola guida.
- La copertura è **202 su 7.011** domande: è un pilota, non l’intero listato.
- Le spiegazioni sono testi didattici editoriali; non è stata richiesta una consulenza legale esterna.
- Non sono state cambiate le immagini, le risposte, i punteggi, il timer, le statistiche o il formato d’esame.
- Prima di estendere il corpus, ogni nuovo blocco va verificato sui riferimenti normativi e aggiunto ai test di copertura.

## Prossimi passi consigliati

1. Estendere il corpus per argomento, partendo da quelli con più errori ricorrenti.
2. Aggiungere un controllo automatico che segnali spiegazioni orfane dopo un aggiornamento del listato.
3. Mantenere separati i badge **Ministeriale**, **Didattica originale** e **Spiegazione non ministeriale**.
