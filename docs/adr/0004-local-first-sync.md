# ADR 0004 — Local-first, event ledger e sync

- **Status:** PROPOSED — REVIEWED (pending approval)
- **Date:** 2026-12-21
- **Review:** 2026-12-21 — reviewed, pending user approval
- **Decision owners:** Engineering
- **Supersedes:** none

## Context

L’individuale è local-first e funziona offline. Gli eventi sono già salvati in IndexedDB `gdl-events`, ma:

- non hanno `workspaceId`, `userId`, `deviceId`;
- non hanno una sequenza per dispositivo;
- non hanno un’idempotency key esplicita;
- non hanno outbox, retry o ack server;
- non sono inclusi nel backup;
- `eventStore.all()` carica tutto;
- il fallback in memoria non sopravvive alla chiusura.

Gilda Autoscuole richiede studio offline e sincronizzazione affidabile, ma la 2.9.0 non deve ancora sincronizzare i progressi.

## Options

### A. Cloud-first

L’app scrive solo su Supabase; offline non è supportato.

**Pro:** semplicità di sync.

**Contro:** inaccettabile per l’uso in aula/mobile; perdita di funzionalità offline; dipendenza dalla rete.

### B. Local-first con event ledger e outbox

Scrittura locale immediata, eventi append-only, outbox IndexedDB, sync batch in background.

**Pro:** offline reale; eventi affidabili; il server può deduplicare; analytics ricostruibili.

**Contro:** complessità di outbox, idempotenza, conflitti e migrazione.

### C. Local-first con solo aggregati

Sincronizzare `questionStats`/`sessions` senza eventi.

**Pro:** più semplice.

**Contro:** conflitti last-write-wins, perdita di storia, dashboard insegnante non spiegabile, impossibile ricostruire.

## Decision

**Adottare l’opzione B, implementata nella 3.0.0.**

La 2.9.0 prepara solo le decisioni:

- event envelope v2 con `envelopeVersion`, `eventId`, `eventType`, `eventVersion`, `workspaceId`, `userId`, `deviceId`, `clientSeq`, `occurredAt`, `receivedAt`, `assignmentId`, `appVersion`, `contentVersion`; `receivedAt` è generato dal server, non dal client;
- namespace storage per workspace/utente;
- backup v2 compatibile;
- policy di conflitto;
- outbox/inbox e ack definiti, non implementati: stati `pending`, `sending`, `synced`, `failed`, `dead`, retry/backoff e limite tentativi.

### Regole

- Eventi append-only; nessun update del passato.
- `eventId` UUID client = idempotency key.
- `clientSeq` monotona per dispositivo; non è un ordine globale.
- Sync batch piccola, retry con backoff.
- Flush su online, apertura, visibility e fine sessione.
- Background Sync non è la strategia principale (iOS).
- Logout con flush o warning; pulizia cache/outbox.
- SRS ricalcolato o locale derivato, non verità cloud.
- Lesson progress: completed vince, scroll massimo, updatedAt più recente.
- Assignment: server autoritativo.

## Consequences

### Positive

- Offline reale e storia completa.
- Dashboard insegnante ricostruibile.
- Deduplicazione server-side.
- Migrazione futura senza riscrivere il motore.

### Negative / trade-off

- Outbox e merge sono complessi.
- Lo storage locale cresce; serve retention/pulizia.
- Il backup eventi è grande (≈353 byte/evento; 10k ≈ 3,37 MB).
- Test multi-device e clock skew sono obbligatori.

### Follow-up

- Task E6-01…E6-06.
- 3.0-01…3.0-07.
- ADR 0005 per backup.

## Compliance

- Nessun evento senza `eventId` e `workspaceId` nella 3.0.
- Nessun upload senza membership attiva.
- Nessun duplicato dopo retry.
- Nessun dato di un workspace nella cache di un altro.

## Review 2026-12-21

**Verdict: ACCEPT WITH CHANGES.** Local-first e outbox sono confermati. L’envelope e la state machine vanno completati.

**Required before acceptance**

- Envelope completo: `envelopeVersion`, `eventId`, `eventType`, `eventVersion`, `workspaceId`, `userId`, `deviceId`, `clientSeq`, `occurredAt`, `receivedAt`, `assignmentId`, `appVersion`, `contentVersion`; `receivedAt` è server-only.
- Outbox: `pending`, `sending`, `synced`, `failed`, `dead`; retry/backoff, batch, limite tentativi.
- Versioning eventi: upcast/migrazione esplicita.
- Clock skew: `occurredAt` client, `receivedAt` server; `clientSeq` per dispositivo.
- Decidere `sign_attempt` per il quiz visivo e lo snapshot del risultato d’esame.
- Retention locale e limite di crescita.

**Open questions**

- Ledger canonico anche per l’individuale in 3.0? Raccomandazione: sì, opt-in.
- Dashboard insegnante include i segnali? Se sì, aggiungere `sign_attempt`.
- Risultato esame ricostruito o snapshot? Raccomandazione: ricostruito.
- **B1-01a (proposta, non approvata):** riepilogo d'esame persistente in `state.sessions`; dettaglio risposte in `sessionStorage` come cache, non nel backup Individual B1; ricostruzione dal ledger rinviata a 3.0.

**Review reference:** `docs/GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md`

## B1-01a clarification — 2026-12-21

**Status:** still **PROPOSED — REVIEWED**, not accepted.

B1-01a clarifies the envelope naming for implementation:

- `envelopeVersion` describes the envelope structure; current value 2.
- `eventVersion` describes the payload schema for the event type; current value 1.
- `schemaVersion` remains only a legacy flat-event alias; it is not a canonical envelope field.
- `appVersion` is the build; `contentVersion` is the didactic content version.

This clarification does not approve the ADR, outbox, sync, Supabase or Autoscuole implementation. Those remain pending explicit human approval and B3/3.0 work.
