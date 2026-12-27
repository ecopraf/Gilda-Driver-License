# Gilda 2.9.0 — B1-01a Decision Closure

**Status:** chiusura documentale completata.
**Data:** 21 dicembre 2026.
**Base:** `9a27246` — Increment A.
**Specifica consolidata:** [`GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md`](GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md)
**Traceability:** [`GILDA_B1_01_TRACEABILITY_2.9.0.md`](GILDA_B1_01_TRACEABILITY_2.9.0.md)
**Piano:** [`GILDA_B1_01_IMPLEMENTATION_PLAN_2.9.0.md`](GILDA_B1_01_IMPLEMENTATION_PLAN_2.9.0.md)

---

## 1. Esito

B1-01a chiude le dieci decisioni Q-B1-01…Q-B1-10 e le cinque ambiguità del punto 4 della richiesta.

**Giudizio finale: READY FOR B1-02.**

B1-02 può iniziare senza nuove decisioni architetturali fondamentali. Restano rinviati a B3/3.0:

- export amministrativo Autoscuole, autorizzazioni e audit;
- RLS, API, Edge Function e migrazioni Supabase;
- sync multi-device e outbox;
- auth, workspace e membership;
- ricostruzione dettagliata dell'esame dal ledger.

ADR 0004 resta **PROPOSED — REVIEWED**. La chiarificazione B1-01a non è un'approvazione e non autorizza sync, Supabase, auth o Autoscuole.

---

## 2. Decisioni Q-B1-01…Q-B1-10

### Q-B1-01 — Dettagli delle sessioni d'esame

**Decisione:** riepilogo persistente, dettaglio effimero.

- Sessione in corso: `sessionStorage gdl.exam.active`.
- Riepilogo completato: `state.sessions`, incluso nel backup.
- Risposte/errori dettagliati: `sessionStorage gdl.exam.result.<id>`, cache della schermata esito, non nel backup B1.
- Navigazione e ripresa: `sessionStorage`, non nel backup.
- Nessun nuovo store o campo di stato in B1.

**Alternative scartate:**

- dettaglio completo nello stato: aumenta il backup e mescola storico/progresso;
- solo dettaglio in `sessionStorage`: perdita del risultato alla chiusura.

**Conseguenza:** il risultato sintetico non si perde; il dettaglio è ricostruibile dal ledger in futuro, ma non è garantito in B1.

**Implementazione:** B1-06/B1-07 per l'invalidazione.

### Q-B1-02 — Backup degli eventi

**Decisione:** default **solo progressi**; `full` esplicito in un file unico; `events` archivio separato.

| Modalità | `kind` | Contenuto | Default |
|---|---|---|---|
| Solo progressi | `progress` | stato, `events:[]` | Sì |
| Completo | `full` | stato + eventi | Scelta esplicita |
| Archivio eventi | `events` | solo eventi, `state:null` | Diagnostica |
| Legacy v1 | `progress` | solo stato | Import compatibile |

**Alternative scartate:** default full; due file obbligatori; solo eventi.

**Conseguenza:** nessun backup completo dipende da due file; il default resta leggero e compatibile 2.8.2.

**Implementazione:** B1-05/B1-06/B1-07.

### Q-B1-03 — Checksum

**Decisione:** SHA-256 opzionale ma raccomandato; obbligatorio solo con `checksum:'required'`.

| Caso | Comportamento |
|---|---|
| Assente in v2 | Warning; import consentito |
| Assente in legacy v1 | Nessun warning |
| Valido | Import consentito |
| Non valido | `INTEGRITY_ERROR`, nessuna scrittura |
| Algoritmo sconosciuto | `UNSUPPORTED_VERSION` |
| Web Crypto assente in export | Export senza checksum + warning |
| Web Crypto assente in import con checksum | `INTEGRITY_ERROR`; override esplicito `ignore` con warning |

**Motivazione:** compatibilità legacy, costo contenuto, browser diversi. Non si accetta silenziosamente un checksum non verificabile.

**Implementazione:** B1-05/B1-06/B1-07.

### Q-B1-04 — Versionamento e ADR 0004

**Decisione:**

| Versione | Campo | Responsabilità |
|---|---|---|
| Envelope | `envelopeVersion` | Struttura dell'involucro; corrente 2 |
| Tipo evento | `eventVersion` | Schema payload; corrente 1 |
| Applicazione | `appVersion` | Build |
| Contenuti | `contentVersion` | Dati didattici |

- `schemaVersion` resta solo alias legacy di `eventVersion` negli eventi flat.
- `envelopeVersion` futura: rifiuto.
- `eventVersion` futura: conservazione, non proiezione, warning.
- ADR 0004 aggiornato nella formulazione, ma resta **PROPOSED — REVIEWED**.

**Implementazione:** B1-04; modifica ADR solo documentale.

### Q-B1-05 — Device ID in Individual

**Decisione:** `deviceId` opzionale in Individual.

- ID opaco casuale in `gdl.device.v1`; nessun hardware/account/email/fingerprint.
- Se assente, `deviceId` e `clientSeq` possono essere `null`.
- Reinstallazione/cancellazione dati: nuovo ID; gli eventi vecchi restano.
- Browser diversi: ID diversi; nessuna correlazione.
- Dispositivi condivisi: identifica l'installazione, non la persona.
- Per sync Individual è richiesto; per Autoscuole è obbligatorio.

**Implementazione:** B1-04/B1-08; sync 3.0.

### Q-B1-06 — Semantica del reset

**Decisione:** tre scope espliciti, tutti con `confirm:true`.

| Dato | `learning` | `events` | `all` |
|---|---|---|---|
| Progresso didattico | azzerato | invariato | azzerato |
| Storico esami in `state.sessions` | azzerato | invariato | azzerato |
| Event ledger | invariato | cancellato | cancellato |
| Profilo/settings/flags | preservati | preservati | azzerati |
| Preferiti | azzerati | invariati | azzerati |
| `createdAt`/`meta` | preservati | preservati | azzerati |
| `gdl.device.v1` | preservato | preservato | rimosso |
| `gdl-db` contenuti | preservato | preservato | preservato |
| `sessionStorage` | svuotato dalla UI | svuotato dalla UI | svuotato dalla UI |

- `learning` non cancella il ledger; la divergenza è nota.
- `all` non cancella la banca contenuti.
- La UI deve elencare i dati eliminati.

**Implementazione:** B1-02/B1-03/B1-07.

### Q-B1-07 — Backup amministrativo Autoscuole

**Decisione:** principi, nessuna implementazione B1.

- Export separato dal backup Individual.
- Solo owner/admin autorizzati, per il proprio workspace.
- Auditato: chi, quando, scope, filtro, esito.
- Nessun dato di altri workspace, token o segreto.
- Dati allievi minimizzati, retention/privacy.
- Un export amministrativo non è importabile in Individual.
- RLS, API, Edge Function, migrazioni e formato dettagliato: **B3**.

### Q-B1-08 — Namespace Autoscuole

**Decisione:** confermato.

- DB eventi fisico per workspace.
- Stato per utente.
- Banca contenuti per workspace.
- Più utenti nello stesso workspace condividono il DB fisico ma hanno `stateKey` e `userId` distinti.
- `deviceId` è attributo eventi, non partizione dello stato.
- `assertProductIsolation`/`assertWorkspaceIsolation`/`assertUserIsolation`.
- Individual completamente separato.
- IndexedDB locale non è confine di sicurezza; logout scuola pulisce cache/outbox; RLS in B3.

### Q-B1-09 — Import e sessionStorage

**Decisione:** l'import invalida i dati effimeri.

- Se `gdl.exam.active` esiste, la UI avvisa; senza conferma l'import non parte.
- Dopo conferma rimuove `gdl.exam.active`, `gdl.retry.ids`, `gdl.retry.scenarios`, `gdl.exam.result.*` prima della scrittura.
- Se l'import fallisce, la sessione è già abbandonata per scelta esplicita.
- I riepiloghi importati vivono in `state.sessions`.
- Il repository non conosce `sessionStorage`; l'invalidazione è UI (B1-07).
- Anche un import `events` invalida la sessione attiva.

### Q-B1-10 — Checksum asincrono e Web Crypto

**Decisione:** asincronia confinata a storage/backup/eventi.

| Operazione | Sync/Async |
|---|---|
| `state`, `update`, `replace`, `subscribe`, `exportText` | Sync |
| `load`, `save*`, `listEvents`, `countEvents`, `exportData`, `validateBackup`, `importData`, `flush`, `reset` | Async |

- `update`/`replace` non diventano async.
- `exportText` resta sync, solo `progress`, senza checksum.
- Checksum via `crypto.subtle.digest('SHA-256', ...)`.
- Web Crypto assente: export senza checksum + warning; import con checksum fallisce chiuso di default.
- Nuove API additive.

---

## 3. Ambiguità 4.1–4.5 risolte

### 4.1 Atomicità di update

Distinzione esplicita:

1. **Memoria:** se mutator o normalizzazione falliscono, lo stato precedente resta invariato.
2. **Persistenza:** `localStorage` può fallire; la mutazione resta in memoria, ma `lastError` è valorizzato e `lastPersistedAt` non avanza.
3. **Cross-store:** `update` non scrive eventi e non è transazionale con IndexedDB.
4. **Errore:** nessuna falsa indicazione di “salvato”; la UI deve controllare `lastError`.

### 4.2 Import e compensazione

- Validazione completa prima di scrivere.
- Journal IndexedDB `import_journal` con stato precedente, ID nuovi, digest e fasi `prepared`, `events_written`, `state_written`, `completed`.
- Eventi e journal nella stessa transazione.
- Stato dopo gli eventi.
- Se lo stato fallisce: cancellazione eventi nuovi + journal.
- Se anche la compensazione fallisce: `INTEGRITY_ERROR` con `rollback.attempted=true, succeeded=false`.
- Recovery all'avvio per fase.
- Nessun `ok:true` con dati parziali.
- Il journal è obbligatorio per tutti gli import; per `kind:'progress'` non ci sono eventi da cancellare, ma lo stato precedente è recuperabile.

### 4.3 Backup canonico

Un solo formato:

- `kind:'progress'`: solo stato, `events:[]`.
- `kind:'full'`: stato + eventi, un solo file.
- `kind:'events'`: solo eventi, `state:null`.
- `backupFormat`, `backupVersion`, `product`, `kind`, `state`, `events`, `meta`, `integrity` sono coerenti.
- `eventCount` = `events.length`.
- `eventsIncluded` coerente con `kind`.
- Nessun backup completo dipende da due file.

### 4.4 Compatibilità e dati sconosciuti

| Caso | Comportamento |
|---|---|
| Top-level sconosciuto | Warning, `unknownKeys`, preservato in `raw`, non applicato |
| Campo obbligatorio mancante | `IMPORT_ERROR` |
| Versione futura | `UNSUPPORTED_VERSION`, nessuna scrittura |
| Legacy v1 | Import compatibile |
| Prodotto sconosciuto | `UNSUPPORTED_VERSION`/`IMPORT_ERROR` |
| Payload invalido | `IMPORT_ERROR` |
| Evento invalido in `full`/`events` | `IMPORT_ERROR` |
| Stato con campi sconosciuti | Rifiuto default; opt-in in `state.extensions` con warning |

`normalizeState()` non deve eliminare silenziosamente dati: il controllo avviene prima.

### 4.5 Separazione Individual/Autoscuole

- Individual: local-first, offline, no auth, no Supabase, no workspace, no sync.
- Autoscuole: shell autonoma, auth/workspace/RLS in B3.
- Core: package puri, nessun DOM/storage/Supabase.
- `deviceId` Individual è opaco e non personale.
- Un backup Autoscuole non è importabile in Individual e viceversa.

---

## 4. Questioni rinviate

| ID | Questione | Rinvio | Blocca B1-02? |
|---|---|---|---|
| R-B1-01 | Export amministrativo, autorizzazioni, audit | B3 | No |
| R-B1-02 | RLS, API, Edge Function, migrazioni Supabase | B3 | No |
| R-B1-03 | Sync multi-device, outbox, ack, conflitti | 3.0 | No |
| R-B1-04 | Auth, workspace, membership, ruoli | B3 | No |
| R-B1-05 | Ricostruzione dettagliata esame dal ledger | 3.0 | No |
| R-B1-06 | Branding/tenant e deploy scuola | B2/B3 | No |
| R-B1-07 | Approvazione umana ADR 0004 | Processo | No per B1-02 locale; sì per 3.0 |

---

## 5. Impatti su B1-02 e incrementi successivi

### B1-02

- Contratto runtime, error model, metadati, `lastError`, `lastPersistedAt`.
- `update`/`replace` sync.
- `reset` con tre scope e conferma.
- Nessun cambio a `gdl.state.v1`, eventi, SW o versione.

### B1-03

- Test T-RC-01…T-RC-09.
- Test specifici per reset, storage non disponibile, duplicate/conflict.

### B1-04

- `envelopeVersion` + `eventVersion`.
- `receivedAt` server-only.
- payload riservato.
- `deviceId` opzionale Individual.
- Test T-EV-01…T-EV-10.

### B1-05

- `kind:'progress'|'full'|'events'`.
- Checksum opzionale/async.
- Unknown state → `extensions`.
- Legacy v1.

### B1-06

- `exportData` v2.
- Import con journal e recovery.
- Compensazione.

### B1-07

- Default progress; full esplicito.
- Invalidazione `sessionStorage`.
- Warning checksum/unknown.
- Recovery backup.

---

## 6. File aggiornati da B1-01a

| File | Modifica |
|---|---|
| `docs/GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md` | Chiusura Q-B1-01…Q-B1-10; `kind:full`; checksum; journal; reset; device; unknown; async |
| `docs/GILDA_B1_01_TRACEABILITY_2.9.0.md` | Nuova sezione 3.1; test T-EV-10/T-UI-03; aggiornamenti T-BK/T-RC |
| `docs/GILDA_B1_01_IMPLEMENTATION_PLAN_2.9.0.md` | Impatti B1-01a; B1-02…B1-07 aggiornati; accettazione |
| `docs/adr/0004-local-first-sync.md` | `envelopeVersion`/`eventVersion`; chiarificazione B1-01a; status invariato |
| `docs/adr/README.md` | Nota B1-01a; ADR restano PROPOSED — REVIEWED |
| `docs/GILDA_B1_01A_DECISION_CLOSURE_2.9.0.md` | Nuovo documento di chiusura |

### Lavoro preesistente preservato

Il working tree conteneva già, prima di B1-01a:

- modifiche a `docs/GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md`, `docs/GILDA_AUTOSCUOLE_ARCHITECTURE_READINESS_2.9.0.md`, `docs/GILDA_AUTOSCUOLE_BACKLOG_2.9.0.md`, `docs/adr/0001-shared-learning-engine-separate-shells.md`, `docs/pwa-ios-verification.md`;
- documenti non tracciati `docs/GILDA_INCREMENT_B_ROADMAP_2.9.0.md`, `docs/GILDA_POST_INCREMENT_A_AUDIT_2.9.0.md`, `docs/GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md`, `docs/GILDA_B1_01_TRACEABILITY_2.9.0.md`, `docs/GILDA_B1_01_IMPLEMENTATION_PLAN_2.9.0.md`.

B1-01a non ha eliminato né sovrascritto quel lavoro; ha aggiornato solo i tre documenti B1-01, ADR 0004/README e creato questo documento.

Non sono stati modificati codice, test, manifest, service worker, versioni, configurazioni, dipendenze, workflow, migrazioni o Supabase.

---

## 7. Coerenza e verifiche

- Q-B1-01…Q-B1-10: tutte chiuse.
- Ambiguità 4.1–4.5: risolte.
- A-01…A-49: tutti tracciati.
- ADR 0004: ancora PROPOSED — REVIEWED.
- Individual: local-first, offline, no auth, no Supabase, no workspace, no sync.
- Autoscuole: principi B3, nessuna implementazione anticipata.
- B1-02: realizzabile senza nuove decisioni fondamentali.

---

## 8. Giudizio finale

**READY FOR B1-02.**

B1-02 può implementare il contratto runtime, sapendo che:

- lo stato è canonico;
- il ledger è ausiliario;
- `update`/`replace` sono sincroni;
- il backup default è `progress`;
- `full` è un file unico;
- il checksum è opzionale;
- l'import usa journal e compensazione;
- `deviceId` è opzionale in Individual;
- ADR 0004 non è approvato e la sync non è autorizzata.
