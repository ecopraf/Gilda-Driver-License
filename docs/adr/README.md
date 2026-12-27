# Architecture Decision Records — Gilda Autoscuole 2.9.0

Questi ADR registrano le decisioni necessarie per iniziare la 2.9.0. Lo stato **PROPOSED — REVIEWED** significa che la revisione tecnica è stata completata ma la decisione non è ancora approvata e non deve essere trattata come implementata. La revisione completa è in [`docs/GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md`](../GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md).

| ADR | Decisione | Stato |
|---|---|---|
| [0001](0001-shared-learning-engine-separate-shells.md) | Motore condiviso, shell individuale e scuole separate | PROPOSED — REVIEWED |
| [0002](0002-workspace-tenant-model.md) | `workspaces` come confine di tenant, membership multiple | PROPOSED — REVIEWED |
| [0003](0003-supabase-auth-membership.md) | Supabase Auth, membership e ruoli | PROPOSED — REVIEWED |
| [0004](0004-local-first-sync.md) | Local-first con event ledger, outbox e sync nella 3.0 | PROPOSED — REVIEWED |
| [0005](0005-event-ledger-backup.md) | Event ledger canonico e backup v2 compatibile | PROPOSED — REVIEWED |
| [0006](0006-student-identity-onboarding.md) | Onboarding allievi email-first, alternativa a codice | PROPOSED — REVIEWED |
| [0007](0007-deployment-topology.md) | GitHub Pages per Individual, Vercel per Autoscuole | PROPOSED — REVIEWED |

## Regole

- Un ADR accettato non si riscrive: se cambia la decisione, se ne crea uno nuovo che sostituisce il precedente.
- Ogni ADR deve indicare contesto, opzioni, decisione, conseguenze e stato.
- Le decisioni che richiedono validazione legale sono marcate come tali.
- Nessun ADR autorizza da solo l’implementazione: la 2.9.0 parte solo dopo l’approvazione esplicita.

---

## Increment A — nota di stato (21 dicembre 2026)

L’Increment A ha prodotto contratti eseguibili e test in `packages/` e una build Individual esplicita. Gli ADR restano **`PROPOSED — REVIEWED`**: nessuna decisione è stata marcata `ACCEPTED`. L’adozione runtime dei contratti, Supabase, auth, workspace, RLS e sync restano fuori dall’Increment A.

Report: [`../GILDA_INCREMENT_A_2.9.0_IMPLEMENTATION_REPORT.md`](../GILDA_INCREMENT_A_2.9.0_IMPLEMENTATION_REPORT.md).

## B1-01a — nota di stato (21 dicembre 2026)

B1-01a ha chiuso le decisioni tecniche Q-B1-01…Q-B1-10 e ha chiarito in ADR 0004 la distinzione tra `envelopeVersion`, `eventVersion`, `appVersion` e `contentVersion`. **Gli ADR restano `PROPOSED — REVIEWED`**: la chiarificazione non è un'approvazione e non autorizza sync, Supabase, auth o Autoscuole. La specifica consolidata è [`../GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md`](../GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md).
