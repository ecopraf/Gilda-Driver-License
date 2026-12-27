# Gilda Individual 2.9.0 — Collaudo di accettazione iOS / iPadOS

**Versione in collaudo:** `2.9.0` · **Build:** `dist` del 2026-12-26 · `VERSION` service worker `2.9.0-8f0b41b8cf34`
**Stato: NON ESEGUITO.** Nessuna prova di questo documento è stata eseguita su un dispositivo fisico. Tutti gli esiti sono `—` e vanno compilati dal collaudatore.

> **Regola:** una prova si marca `PASS` solo con evidenza reale sul dispositivo indicato (data, modello, versione OS). `BLOCKED` richiede il motivo (es. funzione non disponibile nella versione OS). Un test non eseguito resta `—` e **non** vale come superato.

## Dispositivi in collaudo

| Sigla | Modello | Versione OS | Data | Collaudatore |
|---|---|---|---|---|
| IPH | iPhone (modello: ______) | iOS ______ | ______ | ______ |
| IPD | iPad (modello: ______) | iPadOS ______ | ______ | ______ |

## A. Installazione e avvio standalone

| ID | Prova | Passi | Atteso | Esito | Note | Dispositivo | OS | Data |
|---|---|---|---|---|---|---|---|---|
| A1 | Aggiunta a Home Screen | Safari → Apri l'app pubblicata → Condividi → "Aggiungi a Home" | Icona Gilda, nome corretto, nessun errore | — | | IPH/IPD | | |
| A2 | Icona e nome | Verifica icona su Home Screen | Icona nitida (maskable), nome "Gilda" | — | | IPH/IPD | | |
| A3 | Avvio standalone | Apri dall'icona | Nessuna barra Safari, `display: standalone`, splash coerente | — | | IPH/IPD | | |
| A4 | Primo caricamento completo | Attendi caricamento dashboard | Dashboard con moduli, nessun 404 in console (se disponibile) | — | | IPH/IPD | | |
| A5 | Manifest e tema | Verifica colore barra di stato e tema | `theme_color` applicato, nessun lampo bianco anomalo | — | | IPH/IPD | | |

## B. Funzionamento offline

| ID | Prova | Passi | Atteso | Esito | Note | Dispositivo | OS | Data |
|---|---|---|---|---|---|---|---|---|
| B1 | Offline dopo primo caricamento | Modalità aereo → apri app dalla Home | App si avvia, dashboard completa | — | | IPH/IPD | | |
| B2 | Navigazione offline | Con rete assente: dashboard → impara → ripassa → allenati | Tutte le viste caricano, nessuna schermata vuota | — | | IPH/IPD | | |
| B3 | Quiz offline | Avvia un quiz in modalità aereo | Domande, risposte e spiegazioni disponibili | — | | IPH/IPD | | |
| B4 | Perdita rete durante quiz | Avvia quiz online → attiva modalità aereo a metà | Nessun blocco, risposte conservate, punteggio coerente | — | | IPH/IPD | | |
| B5 | Asset versionati | Con rete assente, ricarica forzata (chiudi e riapri) | Nessun 404 su `assets-v/`, bundle corretto | — | | IPH/IPD | | |
| B6 | Ritorno online | Disattiva modalità aereo | Nessun errore, dati sincronizzati localmente | — | | IPH/IPD | | |

## C. Persistenza dopo chiusura e riapertura

| ID | Prova | Passi | Atteso | Esito | Note | Dispositivo | OS | Data |
|---|---|---|---|---|---|---|---|---|
| C1 | Persistenza profilo | Imposta nome → chiudi app (swipe up) → riapri | Nome conservato | — | | IPH/IPD | | |
| C2 | Persistenza progressi | Completa 1 lezione e 1 quiz → chiudi → riapri | Progressi e statistiche invariati | — | | IPH/IPD | | |
| C3 | Persistenza preferiti | Aggiungi 2 segnali ai preferiti → chiudi → riapri | Preferiti presenti | — | | IPH/IPD | | |
| C4 | Storico esami | Concludi una simulazione → chiudi → riapri | Esito e dettagli nello storico | — | | IPH/IPD | | |
| C5 | Sessione interrotta | Avvia esame → chiudi app a metà → riapri | Sessione ripristinata o ripresa proposta, nessuna perdita silenziosa | — | | IPH/IPD | | |
| C6 | Eventi | Dopo C2, verifica che le statistiche riflettano gli eventi registrati | Conteggi coerenti tra dashboard e statistiche | — | | IPH/IPD | | |

## D. Backup tramite Files (import/export)

| ID | Prova | Passi | Atteso | Esito | Note | Dispositivo | OS | Data |
|---|---|---|---|---|---|---|---|---|
| D1 | Esportazione | Impostazioni → Esporta progressi | File JSON salvato in File/Download, nome con data | — | | IPH/IPD | | |
| D2 | Condivisione | Condividi il file esportato (AirDrop/Mail/File) | File integro e riapribile | — | | IPH/IPD | | |
| D3 | Importazione | Impostazioni → Importa progressi → seleziona il file | Dialog di conferma con nome file, poi import riuscito | — | | IPH/IPD | | |
| D4 | Selezione ripetuta dello stesso file | Importa lo stesso file due volte di seguito | Secondo giro: dialog e import funzionano di nuovo (nessun blocco del file picker) | — | | IPH/IPD | | |
| D5 | File con nome ostile | Rinominare il backup `x<img src=x onerror="window.__pwned=1">.json` in Files → importare | Nome mostrato **come testo**, nessun elemento immagine, nessuno script eseguito | — | | IPH/IPD | | |
| D6 | File non valido | Importare un file non JSON o JSON estraneo | Messaggio di errore, nessuna modifica ai dati | — | | IPH/IPD | | |
| D7 | Backup 2.8.2 | Importare un backup esportato dalla 2.8.2 | Import riuscito, dati compatibili | — | | IPH/IPD | | |

## E. Dialog di conferma e annullamento

| ID | Prova | Passi | Atteso | Esito | Note | Dispositivo | OS | Data |
|---|---|---|---|---|---|---|---|---|
| E1 | Conferma import progressi | Importa un backup valido | Dialog con nome file, testo leggibile, pulsanti "Importa e sostituisci"/"Annulla" | — | | IPH/IPD | | |
| E2 | Annullamento import | Nel dialog premi "Annulla" | Nessuna modifica: profilo, lezioni, statistiche invariati | — | | IPH/IPD | | |
| E3 | Chiusura con sfondo/ESC | Apri il dialog e tocca lo sfondo | Dialog chiuso senza modifiche | — | | IPH/IPD | | |
| E4 | Reset progressi | Impostazioni → Azzera progressi → conferma | Progressi azzerati, profilo e impostazioni conservati | — | | IPH/IPD | | |
| E5 | Annulla reset | Ripeti e annulla | Nessuna modifica | — | | IPH/IPD | | |
| E6 | Rimozione listato banca | Se presente un listato importato, rimuovilo con conferma | Dialog corretto, rimozione effettiva | — | | IPH/IPD | | |

## F. Recupero dopo interruzione

| ID | Prova | Passi | Atteso | Esito | Note | Dispositivo | OS | Data |
|---|---|---|---|---|---|---|---|---|
| F1 | Recovery con dato corrotto | Con backup preventivo, corrompi i dati (o usa la funzione di test prevista) | Schermata di recovery, nessun crash bianco | — | | IPH/IPD | | |
| F2 | Export raw | Dalla schermata di recovery esporta il dato grezzo | File scaricabile e leggibile | — | | IPH/IPD | | |
| F3 | Recovery: annulla | Premi "Annulla" nel dialog di conferma | Dato non toccato, recovery resta disponibile | — | | IPH/IPD | | |
| F4 | Recovery: accetta | Conferma l'accettazione | App riparte con stato valido | — | | IPH/IPD | | |
| F5 | Interruzione forzata | Chiudi l'app durante un import (swipe) → riapri | Stato coerente: import completo o non avvenuto, mai parziale | — | | IPH/IPD | | |

## G. Aggiornamento della PWA e del service worker

| ID | Prova | Passi | Atteso | Esito | Note | Dispositivo | OS | Data |
|---|---|---|---|---|---|---|---|---|
| G1 | Rilevamento aggiornamento | Pubblica una build con `VERSION` diversa → apri l'app | Banner/avviso di aggiornamento disponibile | — | | IPH/IPD | | |
| G2 | Applicazione aggiornamento | Ricarica due volte / accetta il banner | Nuova `VERSION` attiva, banner chiuso | — | | IPH/IPD | | |
| G3 | Pulizia cache | Dopo G2 verifica che la cache vecchia `gdl-*` sia stata rimossa (se ispezionabile) | Una sola cache attiva | — | | IPH/IPD | | |
| G4 | Dati conservati dopo update | Dopo G2 verifica profilo e progressi | Nessuna perdita | — | | IPH/IPD | | |
| G5 | Nessun asset 2.8.2 | Dopo G2, uso normale | Nessun 404, nessun asset vecchio | — | | IPH/IPD | | |

## H. Viewport e orientamento

| ID | Prova | Passi | Atteso | Esito | Note | Dispositivo | OS | Data |
|---|---|---|---|---|---|---|---|---|
| H1 | Ritratto iPhone | Uso completo in verticale | Layout corretto, nessun testo troncato | — | | IPH | | |
| H2 | Orizzontale iPhone | Ruota il dispositivo | Layout adattato, controlli raggiungibili | — | | IPH | | |
| H3 | Ritratto iPad | Uso completo in verticale | Layout a colonne corretto, nessun overflow | — | | IPD | | |
| H4 | Orizzontale iPad | Ruota | Layout adattato, nessun elemento tagliato | — | | IPD | | |
| H5 | Safe area | iPhone con notch/Dynamic Island | Header e tab bar non coperti | — | | IPH | | |
| H6 | Testo grande | Impostazioni iOS → dimensioni testo più grandi | Testo leggibile, nessun taglio critico | — | | IPH/IPD | | |

## I. Differenze di IndexedDB

| ID | Prova | Passi | Atteso | Esito | Note | Dispositivo | OS | Data |
|---|---|---|---|---|---|---|---|---|
| I1 | Creazione database eventi | Prima apertura app | Nessun errore di apertura IndexedDB in console | — | | IPH/IPD | | |
| I2 | Scrittura batch | Completa un quiz (più risposte) | Eventi scritti, statistiche aggiornate | — | | IPH/IPD | | |
| I3 | Conflitto di chiave | Importa due volte gli stessi eventi (se previsto dalla UI) | Conflitto gestito, nessuna duplicazione, nessuna scrittura parziale | — | | IPH/IPD | | |
| I4 | Modalità privata | Apri l'app in Navigazione privata | Comportamento dichiarato (fallback in memoria o avviso), nessun crash | — | | IPH/IPD | | |
| I5 | Spazio esaurito | Riempire lo spazio (facoltativo, distruttivo su profilo di test) | Messaggio chiaro, nessun falso successo | — | | IPH/IPD | | |
| I6 | Due schede | Apri l'app in due schede e modifica in entrambe | Nessuna sovrascrittura silenziosa; conflitto rilevato | — | | IPH/IPD | | |

## J. Funzionale di base

| ID | Prova | Passi | Atteso | Esito | Note | Dispositivo | OS | Data |
|---|---|---|---|---|---|---|---|---|
| J1 | Navigazione | Tutte le voci di menu | Ogni vista carica, nessun errore | — | | IPH/IPD | | |
| J2 | Quiz | Avvia, rispondi corretto/errato, leggi spiegazione | Feedback corretto, avanzamento | — | | IPH/IPD | | |
| J3 | Simulazione esame | Avvia esame, timer, sospendi/riprendi, concludi | Timer corretto, esito coerente | — | | IPH/IPD | | |
| J4 | Statistiche e progressi | Confronta dashboard, statistiche, dettaglio | Numeri coerenti | — | | IPH/IPD | | |
| J5 | Preferiti | Aggiungi/rimuovi un segnale | Stato persistente e coerente | — | | IPH/IPD | | |
| J6 | Ripasso errori | Sbaglia una domanda, poi ripassa | Domanda presente nel ripasso | — | | IPH/IPD | | |
| J7 | Continuità/obiettivi | Raggiungi l'obiettivo giornaliero | Streak e obiettivo aggiornati | — | | IPH/IPD | | |

## K. Accessibilità e prestazioni

| ID | Prova | Passi | Atteso | Esito | Note | Dispositivo | OS | Data |
|---|---|---|---|---|---|---|---|---|
| K1 | VoiceOver dashboard | Attiva VoiceOver, esplora | Etichette sensate, ordine logico | — | | IPH/IPD | | |
| K2 | VoiceOver quiz | Attiva VoiceOver su una domanda | Domanda, opzioni e stato leggibili | — | | IPH/IPD | | |
| K3 | Aree di tocco | Verifica pulsanti principali | ≥ 44 px, nessun tocco ambiguo | — | | IPH/IPD | | |
| K4 | Tema | Passa auto/chiaro/scuro | Contrasto adeguato, nessun elemento invisibile | — | | IPH/IPD | | |
| K5 | Prestazioni | Cronometra apertura e navigazione | Apertura < 2 s, scorrimento fluido | — | | IPH/IPD | | |
| K6 | Nessun crash | Uso continuativo 10 minuti | Nessun crash, nessun freeze | — | | IPH/IPD | | |

## Riepilogo

| Blocco | Prove | PASS | FAIL | BLOCKED | Non eseguite |
|---|---|---|---|---|---|
| A Installazione | 5 | 0 | 0 | 0 | 5 |
| B Offline | 6 | 0 | 0 | 0 | 6 |
| C Persistenza | 6 | 0 | 0 | 0 | 6 |
| D Backup/Files | 7 | 0 | 0 | 0 | 7 |
| E Conferma/annulla | 6 | 0 | 0 | 0 | 6 |
| F Recovery | 5 | 0 | 0 | 0 | 5 |
| G Aggiornamento PWA | 5 | 0 | 0 | 0 | 5 |
| H Viewport | 6 | 0 | 0 | 0 | 6 |
| I IndexedDB | 6 | 0 | 0 | 0 | 6 |
| J Funzionale | 7 | 0 | 0 | 0 | 7 |
| K Accessibilità | 6 | 0 | 0 | 0 | 6 |
| **Totale** | **65** | **0** | **0** | **0** | **65** |

## Esito del collaudo

- [ ] Collaudo completato su iPhone
- [ ] Collaudo completato su iPad
- [ ] Nessun `FAIL` bloccante
- [ ] `BLOCKED` motivati e accettati dall'owner

**La release 2.9.0 non è pubblicabile finché questa sezione non è compilata con prove reali.**
