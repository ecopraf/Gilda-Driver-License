# Architecture Decision Records — Gilda Autoscuole 2.9.0

Questi ADR registrano le decisioni necessarie per iniziare la 2.9.0. Lo stato **PROPOSED** significa che la decisione non è ancora approvata e non deve essere trattata come implementata.

| ADR | Decisione | Stato |
|---|---|---|
| [0001](0001-shared-learning-engine-separate-shells.md) | Motore condiviso, shell individuale e scuole separate | PROPOSED |
| [0002](0002-workspace-tenant-model.md) | `workspaces` come confine di tenant, membership multiple | PROPOSED |
| [0003](0003-supabase-auth-membership.md) | Supabase Auth, membership e ruoli | PROPOSED |
| [0004](0004-local-first-sync.md) | Local-first con event ledger, outbox e sync nella 3.0 | PROPOSED |
| [0005](0005-event-ledger-backup.md) | Event ledger canonico e backup v2 compatibile | PROPOSED |
| [0006](0006-student-identity-onboarding.md) | Onboarding allievi email-first, alternativa a codice | PROPOSED |
| [0007](0007-deployment-topology.md) | GitHub Pages per Individual, Vercel per Autoscuole | PROPOSED |

## Regole

- Un ADR accettato non si riscrive: se cambia la decisione, se ne crea uno nuovo che sostituisce il precedente.
- Ogni ADR deve indicare contesto, opzioni, decisione, conseguenze e stato.
- Le decisioni che richiedono validazione legale sono marcate come tali.
- Nessun ADR autorizza da solo l’implementazione: la 2.9.0 parte solo dopo l’approvazione esplicita.
