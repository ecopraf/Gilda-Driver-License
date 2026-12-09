# Audit del manuale Autoscuola Tesan

## Oggetto e metodo

- File: `libro patente.pdf`, 177 pagine, Autoscuola Tesan (Gian Luca Tesan).
- Metadati PDF: creazione 27/07/2017, ultima modifica 28/07/2017.
- Confronto con: 25 moduli Gilda, 271 schede segnali, 7.011 quiz ufficiali e 305 domande originali.
- Non è stata importata nessuna frase del manuale. Il documento è stato usato solo come fonte di confronto didattico.

## Esito in una frase

Il manuale è utile per capire come vengono costruiti i trabocchetti dei quiz, ma è **datato 2017** e non può essere usato come fonte normativa. La copertura dei 25 argomenti è già completa; non serve riscrivere i moduli. Le integrazioni utili sono poche e mirate.

## Verifica del listato ministeriale

- Pagina ufficiale: <https://www.ilportaledellautomobilista.it/web/portale-automobilista/listati-quiz-patenti>, aggiornamento **30/10/2026**.
- PDF scaricato: `Conseguimento A-B Italiano.pdf`, 586 pagine, metadato di modifica 29/10/2026.
- Domande lette: **7.011**.
- Confronto con `data/quizzes/official.json`: 0 testi diversi, 0 risposte diverse, 0 domande mancanti.
- Il testo estratto del PDF 30/10/2026 è identico a quello del PDF 21/09/2026 (stesso hash SHA-256). L’aggiornamento è quindi di data e tracciabilità, non di contenuto.
- La banca è stata riallineata alla versione **30/10/2026**; i quiz restano 7.011.

## Matrice dei 25 moduli

| Modulo | Manuale Tesan | Cosa offre | Decisione |
|---|---|---|---|
| L01 Strade e definizioni | pagg. 1-3 | Definizioni, corsie, classificazione | Già coperto; nessuna riscrittura |
| L02 Segnali di pericolo | pagg. 4-13 | Descrizione segnale per segnale | Enciclopedia segnali + errori; nessuna riscrittura |
| L03 Segnali di precedenza | pagg. 14-17 | Forme e significati | Enciclopedia segnali; nessuna riscrittura |
| L04 Segnali di divieto | pagg. 18-27 | Divieti e pannelli | Enciclopedia segnali; nessuna riscrittura |
| L05 Fermata, sosta, arresto | pagg. 26-27, 130-133 | Distinzioni e divieti | Già coperto; nessuna riscrittura |
| L06 Segnali di obbligo | pagg. 28-36 | Obblighi e direzioni | Enciclopedia segnali; nessuna riscrittura |
| L07 Segnaletica orizzontale | pagg. 90-100 | Strisce, frecce, iscrizioni | Già coperto; nessuna riscrittura |
| L08 Semafori | pagg. 82-89 | Lanterne e segnali luminosi | Già coperto; nessuna riscrittura |
| L09 Segnali di indicazione | pagg. 37-62 | Categorie e localizzazioni | Enciclopedia segnali; nessuna riscrittura |
| L10 Cantieri | pagg. 63-81 | Segnaletica temporanea | Già coperto; nessuna riscrittura |
| L11 Pannelli integrativi | pagg. 72-81 | Distanze, validità, eccezioni | Già coperto; nessuna riscrittura |
| L12 Norme generali | pagg. 101-106 | Comportamento e ordine di circolazione | Già coperto; nessuna riscrittura |
| L13 Velocità | pagg. 101-103 | Limiti e neopatentati | **Manuale superato**: mancano i limiti 75 kW/t e 105 kW. Gilda è già aggiornata; non importare |
| L14 Distanza di sicurezza | pagg. 101-103, 132 | Spazio di frenata e reazione | Già coperto; nessuna riscrittura |
| L15 Sorpasso | pagg. 127-129 | Manovra e rientro | Già coperto; nessuna riscrittura |
| L16 Cambio direzione | pagg. 104-105, 130 | Svolte e corsie | Già coperto; nessuna riscrittura |
| L17 Precedenza | pagg. 107-126 | Schemi e ordine di passaggio | Già coperto; eventuali esempi in 1.10 |
| L18 Incroci e rotatorie | pagg. 32, 41, 107-126 | Incroci, rotatorie, precedenze | Già coperto; eventuali esempi in 1.10 |
| L19 Carico e ingombro | pagg. 150-153 | Carichi, sporgenze, masse | Già coperto; nessuna riscrittura |
| L20 Luci e clacson | pagg. 135-147 | Uso e simboli | Già coperto; nessuna riscrittura |
| L21 Equipaggiamento | pagg. 140-153, 171-177 | Pneumatici, freni, stabilità | Già coperto; nessuna riscrittura |
| L22 Cinture e sicurezza | pagg. 148-153 | Sistemi protettivi | Già coperto; nessuna riscrittura |
| L23 Patente e documenti | pagg. 155-157, 163-165 | Patente, RCA, documenti | **Manuale superato** su RCA e contrassegno. Integrata una sezione mirata |
| L24 Guida sicura e soccorso | pagg. 158-169 | Alcol, droghe, primo soccorso | Già aggiornato; nessuna riscrittura |
| L25 Ambiente e consumi | pagg. 170-177 | Inquinamento e manutenzione | Già coperto; nessuna riscrittura |

## Punti normativi superati nel manuale

1. **Neopatentati**: il manuale riporta solo i limiti 90/100 km/h. Non riporta i limiti di potenza introdotti dal 14/12/2024: 75 kW/t e 105 kW per le M1.
2. **RCA**: il manuale indica un massimale di 774.685,35 €. I minimi attuali sono 6.450.000 € per i danni alle persone e 1.300.000 € per i danni alle cose.
3. **Contrassegno assicurativo**: il manuale lo descrive ancora come documento da esporre. Dal 2015 il contrassegno cartaceo non è più previsto.
4. **Documenti assicurativi**: il manuale parla di polizza e certificato cartacei; oggi la copertura è dematerializzata e verificabile elettronicamente.

## Cosa è stato modificato in Gilda

- L23: aggiunta la sezione **“Assicurazione RC: massimale e certificato”**, con massimale, minimi di legge, certificato dematerializzato e chiarimento sul quiz ufficiale che chiede di esibire il certificato.
- L23: aggiunti tre errori tipici su contrassegno, massimale e prova della copertura.
- Metadati della banca ufficiale aggiornati al **30/10/2026**.
- Nessuna lezione riscritta in blocco; nessuna domanda modificata.

## Cosa non è stato importato

- Le 238 frasi “È sbagliato dire che…” del manuale non sono state copiate: sono riferite a singoli segnali e molte sono già coperte dalle schede. Un eventuale arricchimento delle schede segnali è un lavoro separato, da fare solo dopo un controllo puntuale.
- Non sono stati importati schemi, immagini o testi del manuale.
- Non è stata usata la data 2017 come riferimento normativo.
