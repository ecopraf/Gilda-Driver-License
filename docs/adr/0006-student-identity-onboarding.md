# ADR 0006 — Identità e onboarding degli allievi

- **Status:** PROPOSED — REVIEWED (pending approval)
- **Date:** 2026-12-21
- **Review:** 2026-12-21 — reviewed, pending user approval
- **Decision owners:** Product + Privacy + Engineering
- **Supersedes:** none

## Context

Gilda Individual non richiede account. Gilda Autoscuole richiede account per allievi, ma:

- molti allievi possono essere minorenni;
- non tutti hanno un’email personale;
- la scuola è il soggetto che intrattiene il rapporto con l’allievo;
- Supabase Auth standard è email/password;
- non vogliamo raccogliere data di nascita o altri dati non necessari;
- non vogliamo account anonimi o email sintetiche come scorciatoia non documentata.

La decisione influisce su inviti, recupero password, privacy, supporto e UX.

## Options

### A. Email obbligatoria per tutti

**Pro:** flusso Supabase standard, recupero password semplice, meno codice.

**Contro:** esclude allievi senza email; per minori l’email può essere del genitore; richiede consenso/accordo.

### B. Email del genitore/tutore per i minori

**Pro:** recupero account e comunicazioni; il genitore è contattabile.

**Contro:** più dati personali; serve base giuridica; il genitore può non voler usare l’app.

### C. Codice di attivazione emesso dalla scuola

La scuola crea l’account o emette un codice monouso; l’allievo imposta una password al primo accesso.

**Pro:** nessuna email obbligatoria; onboarding in aula; controllo scuola.

**Contro:** serve Edge Function con service role; recupero password più complesso; rischio di condivisione codice; UX e supporto maggiori.

### D. Account anonimi Supabase

**Pro:** nessuna email.

**Contro:** non adatto a un account scolastico persistente e recuperabile; rischio di perdita account; non consigliato.

## Decision

**Adottare un approccio progressivo:**

1. **MVP 2.9.0:** onboarding **email-first** per staff e allievi; per i minori è ammessa l’email del genitore/tutore, con informativa e base giuridica da validare.
2. **Alternativa 3.0 (o 2.9.1 esplicito):** codice di attivazione emesso dalla scuola, implementato tramite Edge Function, solo dopo una decisione esplicita su privacy, sicurezza e supporto. Non fa parte della 2.9.0.
3. **Non raccogliere data di nascita.** Se serve una policy minori, usare un flag `is_minor` attestato dalla scuola o una fascia d’età, con validazione legale.
4. **Nessuna email sintetica o account anonimo** come scorciatoia non documentata.

## Consequences

### Positive

- Flusso standard e recuperabile.
- Nessun dato non necessario.
- Possibilità di aggiungere il codice in seguito senza cambiare il modello dati.
- Allineamento con Supabase Auth.

### Negative / trade-off

- Alcuni allievi senza email non possono entrare nella prima versione.
- L’email del genitore è un dato personale in più.
- Il codice di attivazione richiede una Edge Function privilegiata e test di sicurezza.
- La decisione legale su minori è un blocco, non un dettaglio.

### Follow-up

- Task E4-02/E4-03/E4-04.
- E7-01/E7-02.
- Validazione legale su consenso e DPIA.

## Compliance

- Nessuna data di nascita nel modello.
- Nessun account anonimo in produzione.
- Nessuna email sintetica senza decisione documentata.
- Il codice di attivazione, se introdotto, è monouso, con scadenza e audit.

## Review 2026-12-21

**Verdict: ACCEPT WITH CHANGES / OPEN QUESTIONS.** Email-first è confermato per la 2.9. Il codice di attivazione non è pronto per la 2.9.

**Required before acceptance**

- Email-first è l’unica modalità 2.9; il codice passa a 3.0 o a un 2.9.1 esplicito.
- Definire recupero password per allievi con email del genitore/tutore.
- Non introdurre `is_minor` nella 2.9 senza obbligo legale; se serve, definire chi lo attesta e chi lo vede.
- Definire cancellazione account allievo/minore con richiesta tracciata.
- Allineare le etichette di release.

**Open questions**

- Email del genitore/tutore ammessa? Raccomandazione: sì, con consenso/informativa.
- Codice di attivazione necessario per il primo pilota? Se sì, diventa P0 e richiede Edge Function dedicata.
- Chi approva la cancellazione di un minore? Scuola + tutore, con audit.

**Review reference:** `docs/GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md`
