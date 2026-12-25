# ADR 0003 — Supabase Auth, membership e ruoli

- **Status:** PROPOSED — REVIEWED (pending approval)
- **Date:** 2026-12-21
- **Review:** 2026-12-21 — reviewed, pending user approval
- **Decision owners:** Product + Engineering + Privacy
- **Supersedes:** none

## Context

La 2.8.2 non ha autenticazione, sessioni, ruoli o membership. `main.js` espone route hash senza guardie e `store.js` usa sempre `INDIVIDUAL_IDENTITY`. Gilda Autoscuole richiede:

- login staff;
- recupero password;
- inviti;
- ruoli owner/admin/teacher/student;
- isolamento per workspace;
- eliminazione account;
- sessioni sicure su web e PWA.

Il vincolo è non costruire autenticazione custom e non mettere mai la `service_role` nel browser.

## Options

### A. Auth custom su Postgres

**Pro:** controllo totale.

**Contro:** password reset, token, rate limit, email, sessioni, MFA e sicurezza diventano responsabilità nostre; rischio alto per un solo sviluppatore.

### B. Supabase Auth

**Pro:** email/password, conferma email, recupero password, sessioni JWT, MFA, integrazione con RLS, SDK ufficiale.

**Contro:** dipendenza dal fornitore; gestione inviti e onboarding minori richiede Edge Function; email e deliverability da configurare.

### C. Auth0/altro IdP

**Pro:** funzionalità mature.

**Contro:** un fornitore in più, costi e integrazione RLS meno diretta; non necessario per la scala iniziale.

## Decision

**Adottare Supabase Auth per Gilda Autoscuole.**

- Email/password per staff.
- Conferma email e recupero password gestiti da Supabase Auth.
- Inviti tramite Edge Function; token monouso salvato come hash.
- Ruoli in `workspace_memberships` (`owner`, `admin`, `teacher`, `student`), non in un campo libero del client.
- RLS verifica `auth.uid()` + membership attiva.
- `service_role` solo su Edge Function/server.
- MFA TOTP per owner/admin come P2, non bloccante per il primo pilota.
- Eliminazione account tramite Edge Function con audit.

## Consequences

### Positive

- Meno codice di sicurezza critico.
- RLS e Auth condividono lo stesso `auth.uid()`.
- Recupero password e conferma email standard.
- Possibilità di MFA senza costruirla.

### Negative / trade-off

- Supabase diventa un subresponsabile: DPA e regione EU da verificare.
- Gli inviti e l’onboarding minori richiedono Edge Function e decisioni legali.
- L’email è un dato personale e un requisito di onboarding da valutare.

### Follow-up

- ADR 0006 per l’onboarding allievi.
- Task E1-01…E1-06, E2-05, E3-05, E3-06.
- Test auth/RLS in CI.

## Compliance

- Nessuna `service_role` nel bundle client.
- Nessuna route protetta senza guardia.
- Nessun ruolo scritto dal client senza Edge Function.
- Test negativi per anonimo, studente, teacher, admin e altro workspace.

## Review 2026-12-21

**Verdict: ACCEPT WITH CHANGES.** Supabase Auth è confermato. Mancano regole di invito, sessione e cancellazione.

**Required before acceptance**

- Se l’email esiste già: aggiungere membership, non creare un duplicato; se non esiste: creare account.
- Definire inviti: TTL, single-use, revoca, rate limit, enumerazione, email di consegna.
- Definire limiti: owner gestisce owner/admin; admin gestisce teacher/student; teacher non invita.
- Definire status membership e revoca immediata.
- Definire persistenza sessione (storage browser Supabase) e CSP; niente cookie custom nella 2.9.
- Definire cancellazione account staff/allievi/minori con audit.

**Open questions**

- MFA obbligatoria per owner/admin o solo disponibile? Raccomandazione: disponibile in 2.9.
- Email di invito riutilizzabile dopo revoca? Raccomandazione: no.
- Cambio email: gestito da Supabase Auth con UX e audit.

**Review reference:** `docs/GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md`
