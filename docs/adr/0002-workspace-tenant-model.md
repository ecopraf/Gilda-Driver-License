# ADR 0002 — Modello workspace/tenant

- **Status:** PROPOSED — REVIEWED (pending approval)
- **Date:** 2026-12-21
- **Review:** 2026-12-21 — reviewed, pending user approval
- **Decision owners:** Product + Engineering
- **Supersedes:** none

## Context

Oggi `assets/js/storage/identity.js` definisce solo:

```js
{ kind: 'individual' | 'school', userId, tenantId, key }
```

`createLearningRepository()` supporta solo `individual` e lancia un errore per `school` (`assets/js/storage/repository-factory.js:4-8`). Non esistono ruoli, membership o tenant persistenti. Lo stato è globale nella chiave `gdl.state.v1`; gli eventi sono nel database globale `gdl-events`.

Gilda Autoscuole richiede:

- una scuola come confine di dati;
- più utenti per scuola;
- utenti che possono appartenere a più scuole;
- classi/gruppi;
- isolamento RLS;
- un percorso individuale che non dipenda da una scuola.

## Options

### A. `tenant_id` nullable su tutte le tabelle

Un utente individuale ha `tenant_id = null`; uno scuola ha un tenant.

**Pro:** meno entità iniziali.

**Contro:** RLS con `NULL` e casi speciali ovunque; un utente multi-scuola non è rappresentabile senza membership; il confine individuale/scuola resta ambiguo.

### B. `workspaces` con `kind`, membership per tutti

Un workspace è il confine di tenant. `kind` distingue `individual` e `school`. Ogni utente accede tramite `workspace_memberships`.

**Pro:** un solo modello di autorizzazione; supporta più scuole; il workspace personale prepara la sync individuale; RLS uniforme su `workspace_id`.

**Contro:** una riga workspace anche per l’individuale; più join nelle policy.

### C. Tabelle separate per individuale e scuola

**Pro:** semplicità concettuale per l’individuale.

**Contro:** duplicazione di eventi, progressi, analytics e policy; scelta peggiore per un solo sviluppatore.

## Decision

**Adottare l’opzione B.**

- `workspaces` è il confine di tenant.
- `workspace_memberships` collega utenti e workspace con ruolo/stato.
- `workspace_id` è presente su tutti i dati di apprendimento (3.0).
- L’individuale può avere un workspace personale creato solo quando attiva la sync (3.0), non nella 2.9.
- Un utente può avere membership in più workspace scuola.

## Consequences

### Positive

- RLS uniforme: `workspace_id` + membership.
- Supporto multi-scuola senza casi speciali.
- Separazione netta tra dati individuali e scuola.
- Possibilità di ruoli diversi per workspace.

### Negative / trade-off

- Serve un workspace personale o una gestione esplicita dell’individuale.
- Le policy RLS devono sempre verificare la membership.
- Il client deve gestire il “workspace attivo” e non mescolare cache/outbox.

### Follow-up

- Task E2-01/E2-02/E2-03.
- ADR 0003 per auth/membership.
- Task E6-02 per il namespace storage.

## Compliance

- Nessuna tabella di apprendimento senza `workspace_id`.
- Nessuna query che accetti `workspace_id` dal client senza membership.
- Test cross-workspace per ogni tabella.

## Review 2026-12-21

**Verdict: ACCEPT WITH CHANGES.** Il confine `workspace_id` è confermato. Mancano regole necessarie per schema e RLS.

**Required before acceptance**

- `workspaces.status`: `active`, `suspended`, `archived`.
- `workspace_memberships.status`: `invited`, `active`, `suspended`, `revoked`.
- Almeno un owner per workspace; più owner ammessi; trasferimento esplicito e audit.
- `workspace_id` mai nullable; l’individuale resta locale finché non crea un workspace personale in 3.0.
- Definire `classes`, `class_memberships`, `class_teachers` o rinviarli esplicitamente.
- Definire cancellazione/archiviazione e slug unico.

**Open questions**

- Più owner per scuola? Raccomandazione: sì.
- Cancellazione scuola immediata o solo archiviazione? **[VALIDAZIONE LEGALE/PRODUCT]**
- Allievo in più classi? Raccomandazione: sì.

**Review reference:** `docs/GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md`
