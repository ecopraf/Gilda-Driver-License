# ADR 0007 — Topologia di deployment

- **Status:** PROPOSED
- **Date:** 2026-12-21
- **Decision owners:** Engineering
- **Supersedes:** none

## Context

Oggi:

- l’individuale è pubblicato su GitHub Pages (`https://ecopraf.github.io/Gilda-Driver-License/`);
- `vercel.json` esiste, ma nel repository non è documentata una pipeline Vercel attiva; la produzione verificata è GitHub Pages;
- il service worker è registrato nella stessa origine;
- il manifest è statico;
- non ci sono ambienti staging/produzione formalizzati.

Gilda Autoscuole richiede auth, API, Supabase, header di sicurezza, cache separata e potenzialmente domini per scuola.

## Options

### A. Stessa origine per entrambi

**Pro:** un solo deploy.

**Contro:** service worker scope condiviso, cache auth/pubblica mescolata, manifest ambiguo, header di sicurezza limitati da GitHub Pages, rischio di leak.

### B. Origini separate

- Individuale: GitHub Pages.
- Scuole: Vercel `app.gilda.it` (o dominio dedicato).
- Supabase EU separato staging/prod.

**Pro:** isolamento PWA/cache, header Vercel, release indipendenti, rollback separati.

**Contro:** due pipeline e due domini.

### C. Sottodominio per scuola

**Pro:** branding e installazione per tenant.

**Contro:** DNS/certificati per scuola; complessità; solo premium.

## Decision

**Adottare B.**

- Gilda Individual resta su GitHub Pages.
- Gilda Autoscuole su Vercel, origine separata.
- Supabase staging/prod separati, regione EU da validare.
- Manifest standard “Gilda Autoscuole” nella 2.9; manifest per tenant solo premium (3.3+).
- Service worker scuole con scope separato e bypass `/api`/`/auth`.
- Domini personalizzati per scuola solo in premium, con mapping in `workspaces`/branding.

## Consequences

### Positive

- Cache e PWA isolate.
- Header di sicurezza Vercel.
- Deploy e rollback indipendenti.
- L’individuale resta a basso rischio.

### Negative / trade-off

- Due pipeline e due ambienti.
- Serve gestione DNS/domini.
- Il branding installato non è personalizzato per scuola nella 2.9.

### Follow-up

- Task E5-01/E5-04/E3-09.
- E8-09.
- ADR 0001.

## Compliance

- Nessun service worker individuale serve route scuole.
- Nessun service worker scuole cachea auth/API.
- Staging e produzione Supabase separati.
- Nessuna chiave service role in Vercel client.
