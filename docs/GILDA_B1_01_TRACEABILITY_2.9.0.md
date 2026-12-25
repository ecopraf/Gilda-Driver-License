# Gilda 2.9.0 — B1-01 Traceability Matrix

**Status:** specifica B1-01 consolidata con chiusura B1-01a. Nessuna implementazione.
**Specifica di riferimento:** [`GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md`](GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md)
**Audit di riferimento:** [`GILDA_POST_INCREMENT_A_AUDIT_2.9.0.md`](GILDA_POST_INCREMENT_A_AUDIT_2.9.0.md)

---

## 1. Scopo

Questa matrice collega ogni problema dell'audit a:

- sezione della specifica;
- decisione architetturale;
- test necessario;
- task successivo.

I problemi già chiusi o non applicabili sono indicati come tali. Non tutte le righe sono B1: alcune sono B2/B3 e restano tracciate per non perdere il filo.

---

## 2. Catalogo test

| Test ID | Cosa verifica | Tipo | Task |
|---|---|---|---|
| T-RC-01 | `LocalRepository` e fake adapter implementano tutti i metodi e i metadati | Unit | B1-02 |
| T-RC-02 | Un repository incompleto fallisce con `ValidationError`/messaggio chiaro | Unit | B1-02 |
| T-RC-03 | `update` applica o fallisce atomicamente; il mutator che lancia non corrompe lo stato | Unit | B1-02 |
| T-RC-04 | `load` con storage corrotto restituisce fallback e imposta `lastError` | Unit | B1-02 |
| T-RC-05 | `saveEvent` con stesso `eventId` e stesso payload restituisce `duplicate` | Unit | B1-02/B1-04 |
| T-RC-06 | `saveEvent` con stesso `eventId` e payload diverso restituisce `CONFLICT` | Unit | B1-02/B1-04 |
| T-RC-07 | Storage non disponibile produce `status:'memory'`, `durable:false`, `lastError` | Unit | B1-02 |
| T-RC-08 | `listEvents` filtra per tipo/sessione/date/cursore/limite e ordina correttamente | Unit | B1-02 |
| T-RC-09 | `reset` distingue `learning`, `events`, `all`, richiede conferma e riporta i due esiti | Unit | B1-02 |
| T-EV-01 | Envelope con campi obbligatori e `envelopeVersion` valido | Unit | B1-04 |
| T-EV-02 | Payload con chiavi riservate viene rifiutato | Unit | B1-04 |
| T-EV-03 | `receivedAt` non è impostabile dalla funzione client; il server receipt è separato | Unit | B1-04 |
| T-EV-04 | Retry conserva il `receivedAt` originale | Unit | B1-04 |
| T-EV-05 | Conversione inversa non lascia che il payload sovrascriva `id`/`type`/`schemaVersion` | Unit | B1-04 |
| T-EV-06 | `eventVersion` futura viene conservata e non proiettata; warning | Unit | B1-04 |
| T-EV-07 | `eventType` sconosciuto viene conservato, non proiettato, warning | Unit | B1-04 |
| T-EV-08 | `clientSeq` per device e gestione lacune/reset | Unit | B1-04/B3 |
| T-EV-09 | Idempotenza e conflitto con payload diverso | Unit | B1-04 |
| T-EV-10 | `deviceId`/`clientSeq` opzionali in Individual e assenti senza storage | Unit | B1-04 |
| T-NS-01 | Encode/decode di ID con `.`, `/`, spazi, Unicode e roundtrip | Unit | B1-08 |
| T-NS-02 | Isolamento prodotto Individual/Autoscuole | Unit | B1-08 |
| T-NS-03 | Due utenti stesso workspace: stessa events DB, state key diverse | Unit | B1-08/B3 |
| T-NS-04 | Chiavi legacy Individual invariate | Unit | B1-08 |
| T-BK-01 | Formato canonico v2 `progress`/`full`/`events` con campi e tipi corretti; nessun formato alternativo | Unit | B1-05 |
| T-BK-02 | Backup v1 legacy importabile | Unit | B1-05 |
| T-BK-03 | Backup `product:'autoscuole'` rifiutato in Individual | Unit | B1-05 |
| T-BK-04 | `backupVersion`/`stateVersion`/`envelopeVersion` future rifiutate; `eventVersion` futura preservata | Unit | B1-05 |
| T-BK-05 | `events` malformati, `kind` sconosciuto e `eventCount` errato producono errore/warning | Unit | B1-05 |
| T-BK-06 | Campi sconosciuti di stato: default rifiuto; opt-in preservazione in `extensions` | Unit | B1-05 |
| T-BK-07 | Checksum SHA-256 verificato se presente | Unit | B1-05 |
| T-BK-08 | Import: journal, eventi prima, stato dopo, compensazione e recovery all’avvio | Unit/integration | B1-06 |
| T-BK-09 | Import v2 reale: `eventStore.count()` riflette gli eventi importati | Integration | B1-06 |
| T-BK-10 | Import non fa replay e non duplica statistiche | Integration | B1-06 |
| T-UI-01 | Export v1/v2 dalla UI; import v2 con eventi; reload | E2E | B1-07 |
| T-UI-02 | Warning di import visibili e non bloccanti | E2E | B1-07 |
| T-UI-03 | Import invalida `gdl.exam.active`, `retry` e `gdl.exam.result.*` | E2E | B1-07 |
| T-BL-01 | Build Individual non contiene `assets/js/schools` o percorsi scuola | Static | B2-02 |
| T-BL-02 | File legali e required output presenti | Static | B2-02 |
| T-BL-03 | Service worker rigenerato con i moduli runtime | Static | B1-12 |
| T-BL-04 | Regressione build/Individual invariata | E2E | B1-14/B2-07 |

---

## 3. Matrice completa A-01…A-49

| Audit | Problema | Specifica | Decisione | Test | Task |
|---|---|---|---|---|---|
| A-01 | Contratto non applicato al runtime | A.1, A.3, A.4 | D-B1-01/D-B1-02 | T-RC-01, T-RC-02 | B1-02 |
| A-02 | Contratto senza semantica/errori/async | A.4, A.5, A.6 | D-B1-03 | T-RC-01, T-RC-03 | B1-02 |
| A-03 | Nuovi eventi non rappresentabili | A.4.2 (`saveEvent`) | D-B1-04 | T-RC-01, T-EV-07 | B1-02/B3 |
| A-04 | `exportText` sincrono limita adapter cloud | A.4.4 | D-B1-02 | T-RC-01, T-UI-01 | B1-03/B3 |
| A-05 | Contratto non dichiara proprietà/hydration | A.2, A.3, A.6 | D-B1-01/D-B1-02 | T-RC-01 | B1-02 |
| A-06 | `receivedAt` client-settable | B.3 | D-B1-05 | T-EV-03, T-EV-04 | B1-04 |
| A-07 | Payload può sovrascrivere `id` | B.2.3 | D-B1-04/D-B1-05 | T-EV-02, T-EV-05 | B1-04 |
| A-08 | Envelope senza versione involucro | B.1, B.6 | D-B1-04 | T-EV-01, T-EV-06 | B1-04 |
| A-09 | `EVENT_SCHEMA_VERSION` duplicato | B.6 | D-B1-04 | T-EV-01 | B1-04 |
| A-10 | `clientSeq` non monotono/device | B.4 | D-B1-06 | T-EV-08 | B3 |
| A-11 | Duplicati/out-of-order non gestiti | B.4, B.5 | D-B1-06 | T-EV-08, T-EV-09 | B1-04/B3 |
| A-12 | Fallback eventi non durevole | A.6.3 | D-B1-02 | T-RC-07 | B1-02 |
| A-13 | Ordinamento solo `occurredAt` | B.4 | D-B1-06 | T-EV-08 | B3 |
| A-14 | Payload con chiavi riservate | B.2.3 | D-B1-04 | T-EV-02 | B1-04 |
| A-15 | Evento misto payload/flat perde campi | B.2.3 | D-B1-04 | T-EV-05 | B1-04 |
| A-16 | Namespace collision con `.` | C.1, C.5 | D-B1-07 | T-NS-01, T-NS-03 | B1-08/B3 |
| A-17 | `assertNamespaceIsolation` ambigua | C.3 | D-B1-07 | T-NS-03 | B1-08/B3 |
| A-18 | Namespace senza device | C.1, C.3 | D-B1-07 | T-NS-03 | B3 |
| A-19 | Nessuna migrazione namespace | C.4 | D-B1-07 | T-NS-04 | B3 |
| A-20 | Namespace duplicato nel runtime | C.2 | D-B1-07 | T-NS-04 | B1-08 |
| A-21 | `tenantId`/`workspaceId` disallineati | C.2, A.3 | D-B1-11 | T-NS-04 | B3 |
| A-22 | Backup Autoscuole importabile in Individual | D.2 | D-B1-08 | T-BK-03 | B1-05 |
| A-23 | Import v2 perde eventi | D.5 | D-B1-09 | T-BK-08, T-BK-09 | B1-06 |
| A-24 | `createBackup` perde warning eventi invalidi | D.4 | D-B1-08 | T-BK-05 | B1-05 |
| A-25 | Backup futuro accettato | D.3 | D-B1-08 | T-BK-04 | B1-05 |
| A-26 | `events` malformati silenziosi | D.2 | D-B1-08 | T-BK-05 | B1-05 |
| A-27 | Campi stato sconosciuti persi | D.4 | D-B1-08 | T-BK-06 | B1-05 |
| A-28 | Nessun checksum | D.1, D.2 | D-B1-08 | T-BK-07 | B1-05 |
| A-29 | Backup condivide lo stato per riferimento | D.1 | D-B1-08 | T-BK-01 | B1-05 |
| A-30 | `stateVersion` futuro accettato | D.3 | D-B1-08 | T-BK-04 | B1-05 |
| A-31 | `warnings` fuori formato canonico | D.1 | D-B1-08 | T-BK-01 | B1-05 |
| A-32 | `kind` sconosciuto accettato | D.2 | D-B1-08 | T-BK-05 | B1-05 |
| A-33 | `assets/js/schools` incluso in build | F.4 (confine build) | D-B1-12 | T-BL-01 | B2-02 |
| A-34 | `INDIVIDUAL_BUILD_EXCLUDE` non applicata | F.4 | D-B1-12 | T-BL-01 | B2-02 |
| A-35 | Test build solo top-level | F.4 | D-B1-12 | T-BL-01 | B2-02 |
| A-36 | Scansione sorgenti parziale | F.4 | D-B1-12 | T-BL-01 | B2-02 |
| A-37 | File legali non required | F.4 | D-B1-12 | T-BL-02 | B2-02 |
| A-38 | SW non rigenerato dalla build | A.6/F.4 | D-B1-02 | T-BL-03 | B1-12 |
| A-39 | Vercel senza output/build | F.4 | D-B1-12 | T-BL-01 | B2-06 |
| A-40 | `copyEntry` non crea parent per file annidati | F.4 | D-B1-12 | T-BL-01 | B2-02 |
| A-41 | Test contratto solo strutturale | A.4, A.5 | D-B1-03 | T-RC-01, T-RC-03 | B1-02/B1-03 |
| A-42 | Nessun test import v2 reale | D.5 | D-B1-09 | T-BK-08, T-BK-09 | B1-06 |
| A-43 | Nessun test product/version/malformed | D.2, D.3 | D-B1-08 | T-BK-03, T-BK-04, T-BK-05 | B1-05 |
| A-44 | Nessun test reserved payload/receivedAt | B.2, B.3 | D-B1-05 | T-EV-02, T-EV-03 | B1-04 |
| A-45 | Nessun test collisioni namespace | C.1, C.5 | D-B1-07 | T-NS-01 | B3 |
| A-46 | Test build non cerca percorsi annidati/legali | F.4 | D-B1-12 | T-BL-01, T-BL-02 | B2-02 |
| A-47 | Package non coperti da E2E | A.6/E.1 | D-B1-01 | T-UI-01 | B1-14 |
| A-48 | Test `receivedAt` dal nome fuorviante | B.3 | D-B1-05 | T-EV-03 | B1-04 |
| A-49 | Due formati eventi (`exportAll` vs archivio) | D.1 | D-B1-08 | T-BK-01 | B1-05/B1-06 |

---

## 3.1 Chiusura Q-B1-01…Q-B1-10

| Decisione | Esito | Specifica | Test | Task |
|---|---|---|---|---|
| Q-B1-01 | Riepilogo esame persistente; dettaglio `sessionStorage` non nel backup B1 | E.2, Q-B1-01 | T-UI-03 | B1-07 |
| Q-B1-02 | Default `progress`; `full` esplicito in un file; `events` archivio separato | D.1, Q-B1-02 | T-BK-01, T-UI-01 | B1-05/B1-07 |
| Q-B1-03 | SHA-256 opzionale/raccomandato; verificato se presente | D.1.1, Q-B1-03 | T-BK-07 | B1-05 |
| Q-B1-04 | `envelopeVersion` + `eventVersion`; ADR 0004 ancora PROPOSED | B.6, Q-B1-04 | T-EV-01 | B1-04 |
| Q-B1-05 | `deviceId` opzionale in Individual, opaco | B.1, B.4, Q-B1-05 | T-EV-10 | B1-04 |
| Q-B1-06 | Reset `learning`/`events`/`all` con conferma e confini espliciti | A.4.5, Q-B1-06 | T-RC-09 | B1-02/B1-03 |
| Q-B1-07 | Export amministrativo separato, autorizzato e auditato; B3 | Q-B1-07 | nessun test B1 | B3 |
| Q-B1-08 | DB eventi per workspace, stato per utente, Individual separato | C.1–C.5, Q-B1-08 | T-NS-01…T-NS-04 | B1-08/B3 |
| Q-B1-09 | Import invalida sessione attiva e risultati `sessionStorage` | Q-B1-09 | T-UI-03 | B1-07 |
| Q-B1-10 | `update`/`replace` sync; backup/import async; checksum Web Crypto | A.4, D.1.2, Q-B1-10 | T-BK-07, T-BK-08 | B1-05/B1-06 |

---

## 4. Copertura

| Area | Finding coperti | Note |
|---|---|---|
| Repository contract | A-01…A-05, A-41 | B1-02/B1-03 |
| Envelope | A-06…A-15, A-44, A-48 | B1-04 |
| Namespace | A-16…A-21, A-45 | B1-08/B3 |
| Backup/import | A-22…A-32, A-42, A-43, A-49 | B1-05/B1-06 |
| Build | A-33…A-40, A-46 | B2-02/B2-06; A-38 B1-12 |
| E2E/regressione | A-47 | B1-14 |

**Totale:** 49 finding su 49 tracciati. I finding A-10, A-13, A-18, A-19, A-21, A-45 restano parzialmente B3 perché richiedono sync/multi-device o migrazione scuola; la specifica li copre, l'implementazione no. Q-B1-07 resta B3 per autorizzazioni/audit/RLS.

---

## 5. Regole di aggiornamento

- Ogni nuovo finding dell'audit MUST aggiungere una riga.
- Ogni test MUST essere collegato a un finding o a una decisione.
- Un finding non può essere chiuso senza test o evidenza documentale.
- B1-02/B1-03 non devono implementare test B2/B3 per anticipo.
- Se un test cambia ID, la matrice deve essere aggiornata nello stesso commit.
