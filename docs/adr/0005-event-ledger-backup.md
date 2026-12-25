# ADR 0005 — Event ledger canonico e backup v2

- **Status:** PROPOSED — REVIEWED (pending approval)
- **Date:** 2026-12-21
- **Review:** 2026-12-21 — reviewed, pending user approval
- **Decision owners:** Engineering + Product
- **Supersedes:** none

## Context

Oggi:

- gli aggregati `questionStats`, `topicStats`, `scenarioStats`, `sessions` sono la fonte UI;
- l’event ledger è supplementare e non è la fonte di verità;
- `LocalRepository.exportData()` esporta solo `store.state`;
- `eventStore.exportAll()` esiste ma non ha import e non è in UI;
- il risultato d’esame dettagliato è in `sessionStorage`;
- il backup ha `version: 1` e nessun campo per eventi;
- gli eventi non hanno tenant/utente.

Per la dashboard insegnante e la sync serve una storia verificabile. Per non perdere dati nella migrazione serve un backup che includa gli eventi senza rompere i backup 2.8.2.

## Options

### A. Mantenere solo gli aggregati

**Pro:** backup piccolo e semplice.

**Contro:** niente storia, niente dashboard affidabile, niente ricostruzione SRS, conflitti last-write-wins.

### B. Event ledger canonico + aggregati derivati

Gli eventi sono la verità storica; gli aggregati sono materializzazioni/derivati.

**Pro:** audit, analytics, sync idempotente, ricostruzione.

**Contro:** più storage, più complessità, migrazione e test.

### C. Event ledger canonico + backup separato obbligatorio

**Pro:** backup aggregati piccolo; eventi in archivio dedicato.

**Contro:** due file da gestire; rischio che l’utente perda l’archivio eventi.

## Decision

**Adottare B, con backup eventi opzionale ma esplicito.**

- `learning_events` è la fonte storica nella 3.0.
- `learning_progress`/`lesson_progress` sono derivati/materializzati.
- Il backup v2 include `state` + `events` + `meta`, con `backupVersion`, `stateVersion`, `eventSchemaVersion`, `appVersion`, `contentVersion`. `version` resta la versione dello stato; `backupVersion` è la versione dell’involucro.
- Gli eventi sono opzionali: l’utente può esportare “solo progressi” o “progressi + storia”.
- L’importatore 3.0 accetta v1 (solo aggregati) e v2.
- Il backup v2 non è supportato dalla 2.8.2. L’importatore 2.8.2 accetterebbe `state` e scarterebbe `events`: non fallisce, ma perde la storia. Documentarlo esplicitamente.
- Il backup scuola non include dati di altri allievi; l’export scuola è amministrativo e auditato.

## Consequences

### Positive

- Storia completa e dashboard spiegabile.
- Migrazione e ripristino più sicuri.
- Compatibilità con i backup 2.8.2.
- Possibilità di ricostruire gli aggregati.

### Negative / trade-off

- Backup più grande (≈353 byte/evento; 10k ≈ 3,37 MB).
- Serve una UI chiara per la scelta eventi.
- Serve un import con validazione e integrità.
- La 2.8.2 non può leggere v2.

### Follow-up

- Task E6-03/E6-06.
- 3.0-06.
- Test v1/v2 e roundtrip.

## Compliance

- Il backup v1 resta importabile.
- Il backup v2 dichiara le versioni.
- Gli eventi non vengono importati in un workspace diverso senza conferma.
- Nessun dato di altri utenti nel backup scuola.

## Review 2026-12-21

**Verdict: ACCEPT WITH CHANGES.** Eventi canonici e backup opzionale sono confermati. Il formato va reso univoco e la compatibilità 2.8.2 va descritta correttamente.

**Required before acceptance**

- Correggere la frase su 2.8.2: importa gli aggregati e scarta gli eventi, non “non può leggere”.
- Distinguere `version` (stato) da `backupVersion` (involucro).
- Scegliere un solo formato canonico per gli eventi; `eventStore.exportAll()` e il backup v2 non devono divergere.
- Mappare la release: specifica in 2.9, implementazione in 3.0; il backup individuale 2.9 resta v1.
- Aggiungere validazione, conteggi, checksum e import cross-workspace con conferma/audit.

**Open questions**

- Eventi inclusi di default o su scelta? Raccomandazione: scelta esplicita, default “solo progressi”.
- Export scuola separato e auditato? Raccomandazione: sì.
- Cifratura del backup? **[VALIDAZIONE LEGALE]**; almeno documentare i dati personali contenuti.

**Review reference:** `docs/GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md`
