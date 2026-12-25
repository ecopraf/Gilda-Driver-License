# Gilda Autoscuole — Implementation Backlog 2.9.0

**Repository:** `ecopraf/Gilda-Driver-License`  
**Baseline:** Gilda Driver License **2.8.2**, HEAD `40b73e2`, release **CLOSED**  
**Target:** Gilda Autoscuole **2.9.0 — Identity and school foundation**  
**Tipo:** backlog di pianificazione; nessuna implementazione in questa fase

**Revisione ADR:** [`docs/GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md`](GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md) — ADR `PROPOSED — REVIEWED`, pending approval

## 1. Come leggere il backlog

### Priorità

- **P0** — bloccante per iniziare o per la sicurezza della 2.9.0.
- **P1** — necessario per una 2.9.0 utilizzabile da una scuola pilota.
- **P2** — utile, rinviabile senza compromettere la fondazione.

### Complessità

- **S** — 0,5–2 giorni.
- **M** — 3–5 giorni.
- **L** — 1–2 settimane.
- **XL** — 2–4 settimane, da dividere in task più piccoli.

Le stime sono **[IPOTESI]** per un solo sviluppatore senior, senza contare la revisione legale.

### Regole

- Ogni task P0 di sicurezza deve avere test negativi, non solo test positivi.
- Nessun task può introdurre una `service_role` nel client.
- Nessun task della 2.9.0 implementa sync progressi, dashboard o assegnazioni.
- La suite individuale 2.8.2 deve restare verde a ogni merge.

---

## 2. Gate P0 prima di scrivere codice

| ID | Attività | Perché è bloccante | Output |
|---|---|---|---|
| G0.1 | Approvare le ADR `PROPOSED — REVIEWED` in `docs/adr/` | Evita decisioni implicite su shell, workspace, auth e sync | ADR `ACCEPTED`; review in `docs/GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md` |
| G0.2 | Riconciliare la documentazione contraddittoria | Evita di pianificare su stato vecchio | PWA/quality/architecture allineati |
| G0.3 | Formalizzare il contratto `LearningRepository` | Un adapter cloud non può divergere in silenzio | Contratto + contract test |
| G0.4 | Approvare lo scope envelope/namespace e le decisioni D7/D8 | La 2.9 deve nascere già compatibile con la 3.0 | Decisioni approvate; specifica in E0-06/E6-01/E6-02 |
| G0.5 | Ottenere parere legale su privacy/minori/DPA | L’onboarding allievi e la retention dipendono da questo | Checklist legale firmata |
| G0.6 | Creare progetto Supabase staging EU e dominio staging | Senza ambiente non si testano auth/RLS | URL, chiavi anon, accesso limitato |
| G0.7 | Definire la matrice ruoli/permessi | RLS e UX dipendono dalla matrice | Matrice approvata |
| G0.8 | Decidere dominio, redirect URL e progetto Vercel | Auth e preview non funzionano senza allowlist | Dominio/redirect decisi |
| G0.9 | Decidere persistenza sessione e CSP | La sicurezza auth dipende da questa scelta | Decisione D6 approvata |

---

## 3. Riepilogo epic

| Epic | Obiettivo | Release |
|---|---|---|
| E0 — Guardrail e contratto | Rendere esplicito ciò che oggi è implicito | 2.9.0 |
| E1 — Auth | Login, recupero, sessione, logout | 2.9.0 |
| E2 — Workspace e membership | Scuola, profilo, appartenenza, workspace attivo | 2.9.0 |
| E3 — Ruoli, RLS e audit | Isolamento e least privilege | 2.9.0 |
| E4 — Classi e onboarding | Classi, inviti, ingresso allievi | 2.9.0 |
| E5 — Shell scuole | Entry point, routing, cache, header | 2.9.0 |
| E6 — Sync readiness | Envelope, namespace, backup v2, conflitti | 2.9.0 (design), 3.0 (implementazione) |
| E7 — Privacy e legale | Dati, retention, minori, DPA | 2.9.0 gate |
| E8 — Test e operations | CI, fixture, staging, osservabilità | 2.9.0 |

---

## 4. Backlog 2.9.0 in ordine di implementazione

### E0 — Guardrail, contratto e documentazione

| ID | Task | Priorità | Dipende da | Risultato atteso | Criteri di accettazione | Complessità |
|---|---|---|---|---|---|---|
| E0-01 | Riconciliare `pwa-ios-verification.md` con la validazione iOS PASSED del release report | P0 | G0.2 | Stato manuale coerente | Nessun “Da eseguire” contraddittorio; link al release report; nessun dato inventato | S |
| E0-02 | Aggiornare `quality-report.md` con E2E 2.8.2 (1.165 risorse, 140 ms DCL, 88 richieste) | P0 | G0.2 | Report qualità attuale | Valori allineati all’E2E corrente | S |
| E0-03 | Correggere il wording “contratto LearningRepository” nell’architettura | P0 | G0.3 | Documento non ambiguo | Distingue contratto implicito da contratto esplicito | S |
| E0-04 | Creare `packages/repository-contract/index.js` con JSDoc e guardrail | P0 | G0.3 | Contratto unico | `LearningService` e adapter usano la stessa forma; test di contratto | M |
| E0-05 | Estrarre una suite di contract test per `LocalRepository` | P0 | E0-04 | Test riusabili dal futuro `SchoolRepository` | Stessa suite passa su locale; fixture comuni | M |
| E0-09 | Aggiungere test di isolamento della build Individual | P0 | E0-07 | Nessun artefatto Autoscuole in `dist/` | Build reale; niente `apps/`, `packages/`, `docs/`, Supabase | S |
| E0-06 | Scrivere la specifica envelope eventi v2 + namespace storage | P0 | G0.4 | Specifica scritta | Campi, versioni, chiavi, migrazione; nessuna implementazione cloud | M |
| E0-07 | Aggiungere un test che impedisca import Supabase nel bundle individuale | P0 | E0-04 | Individuale isolato | Test statico su `assets/js` individuale | S |
| E0-08 | Correggere il copy “spiegazioni sintetiche” in `settings-bank.js` | P2 | E0-02 | UI coerente | Il testo non presuppone sintetiche quando sono 0 | S |

### E1 — Auth foundation

| ID | Task | Priorità | Dipende da | Risultato atteso | Criteri di accettazione | Complessità |
|---|---|---|---|---|---|---|
| E1-01 | Configurare Supabase staging EU e variabili pubbliche | P0 | G0.6 | Ambiente di test | Progetto separato da prod; chiave anon solo client; segreti in CI | M |
| E1-02 | Implementare login email/password | P0 | E1-01, E5-01, G0.9 | Accesso staff | Login, errori, rate limit, redirect; nessun token in URL | L |
| E1-03 | Implementare recupero password e conferma email | P0 | E1-02 | Recupero account | Email inviata; token monouso; scadenza; test | M |
| E1-04 | Implementare sessione, refresh, logout e scadenza | P0 | E1-02 | Sessione sicura | Refresh; logout pulisce stato; route protette | M |
| E1-05 | Aggiungere route guard e redirect | P0 | E1-04 | Nessuna vista protetta senza auth | Utente anonimo → login; utente autenticato → workspace | M |
| E1-06 | Implementare eliminazione account staff | P1 | E1-04 | Diritto di cancellazione | Conferma; export opzionale; cascade; audit | M |
| E1-07 | Valutare MFA TOTP per owner/admin | P2 | E1-04 | Protezione admin | Attivazione e recovery documentati | M |

### E2 — Workspace, profili e membership

| ID | Task | Priorità | Dipende da | Risultato atteso | Criteri di accettazione | Complessità |
|---|---|---|---|---|---|---|
| E2-01 | Creare schema `profiles`, `workspaces`, `workspace_memberships` | P0 | E1-01, G0.7 | Fondamenta tenant | Migrazioni versionate; indici; unique membership | L |
| E2-02 | Implementare onboarding owner e creazione scuola | P0 | E2-01, E1-05 | Una scuola utilizzabile | Owner creato; workspace `school`; slug; audit | L |
| E2-03 | Implementare selettore workspace attivo | P1 | E2-02 | Utente multi-scuola | Cambio workspace senza mescolare cache/outbox | M |
| E2-04 | Implementare workspace personale individuale | P2 | E2-01 | Base per sync 3.0 | Creato solo su opt-in; non visibile nella 2.9 | M |
| E2-05 | Implementare invito e accettazione staff | P0 | E2-02, E3-03 | Owner invita teacher/admin | Token hash; scadenza; email; ruolo; audit | L |
| E2-06 | Implementare rimozione/sospensione membership | P0 | E2-05, E3-02 | Revoca accesso | RLS blocca subito; audit; ultimo owner protetto | M |

### E3 — Ruoli, RLS e audit

| ID | Task | Priorità | Dipende da | Risultato atteso | Criteri di accettazione | Complessità |
|---|---|---|---|---|---|---|
| E3-01 | Definire enum ruoli e matrice permessi | P0 | G0.7 | Autorizzazione esplicita | Owner/admin/teacher/student; capability testate | S |
| E3-02 | Implementare helper RLS per membership | P0 | E2-01 | Policy riusabile | `auth.uid()`; stato attivo; ruoli; indici | L |
| E3-03 | Applicare RLS a workspace/membership/inviti | P0 | E3-02 | Isolamento base | Anonimo nega; membro legge solo il proprio workspace | XL |
| E3-04 | Applicare RLS a classi e appartenenze | P0 | E3-03, E4-01 | Teacher limitato alle classi | Test cross-classe e cross-tenant | XL |
| E3-05 | Creare Edge Function per inviti/ruoli/cancellazione | P0 | E3-03 | Operazioni privilegiate | Service role solo server; audit; input validation | L |
| E3-06 | Implementare `audit_logs` append-only | P0 | E3-05 | Tracciabilità | Inviti, ruoli, sospensioni, cancellazioni | M |
| E3-07 | Test negativi cross-tenant per ogni tabella | P0 | E3-03/E3-04 | Nessun leak | Due workspace, ruoli diversi, accessi negati | XL |
| E3-08 | Protezione ultimo owner e cambio ruolo | P0 | E3-05 | Nessuna scuola orfana | Trasferimento owner; audit; test | M |
| E3-09 | Aggiungere CSP/HSTS/frame-ancestors su Vercel | P0 | E5-01 | Shell più sicura | Header verificati in staging | M |

### E4 — Classi e onboarding allievi

| ID | Task | Priorità | Dipende da | Risultato atteso | Criteri di accettazione | Complessità |
|---|---|---|---|---|---|---|
| E4-01 | Creare schema classi e appartenenze | P0 | E2-01 | Classi/gruppi | `classes`, `class_memberships`, `class_teachers`; indici | L |
| E4-02 | Implementare invito allievo email-first | P0 | E2-05, E3-05 | Allievo entra | Email/guardian; ruolo student; scadenza; audit | L |
| E4-03 | Implementare onboarding allievo e accettazione invito | P0 | E4-02 | Primo accesso | Nome; password; workspace; nessun dato extra | M |
| E4-04 | Spike codice di attivazione senza email | P1 | E4-03, G0.5 | Opzione per minori | Fattibilità, sicurezza, UX e costi documentati | M |
| E4-05 | Implementare visibilità teacher per classe | P0 | E3-04, E4-01 | Least privilege | Teacher vede solo classi assegnate | M |
| E4-06 | Implementare rimozione allievo e conservazione dati | P1 | E2-06, E7-01 | Revoca e retention | Accesso bloccato; dati secondo policy | M |

### E5 — Shell Gilda Autoscuole

| ID | Task | Priorità | Dipende da | Risultato atteso | Criteri di accettazione | Complessità |
|---|---|---|---|---|---|---|
| E5-01 | Creare seconda shell/entry point scuole | P0 | G0.1, G0.8 | Prodotto separato | Build separata; origine separata; individuale invariata | L |
| E5-02 | Implementare login/onboarding UI | P0 | E1-05, E2-02 | UX scuola | Accessibile; responsive; stati vuoti/errore; workspace switch in E2-03 | L |
| E5-03 | Implementare routing e navigazione per ruolo | P1 | E5-02, E3-01 | Ogni ruolo vede il suo | Guardie; 404; nessun link morto | M |
| E5-04 | Separare service worker/cache scuole | P0 | E5-01 | Nessun dato auth in cache | `/api`/`/auth` bypass; test offline | M |
| E5-05 | Implementare branding runtime di base | P2 | E5-02 | Nome/colori scuola | Token CSS; fallback Gilda; nessun manifest per tenant | M |
| E5-06 | Implementare logout sicuro e cambio utente | P0 | E5-02 | Cambio utente pulito | Flush/warning; pulizia cache/outbox; workspace switch in E2-03 | M |

### E6 — Sync readiness (solo design/specifica nella 2.9)

| ID | Task | Priorità | Dipende da | Risultato atteso | Criteri di accettazione | Complessità |
|---|---|---|---|---|---|---|
| E6-01 | Definire event envelope v2 | P0 | E0-06 | Schema condiviso | Campi, versioni, esempi, validazione | M |
| E6-02 | Definire namespace storage per workspace/utente | P0 | E0-06 | Nessun mescolamento | Chiavi, DB, migrazione, logout | M |
| E6-03 | Definire backup v2 e compatibilità v1 | P0 | E6-01 | Migrazione sicura | Formato, import, eventi opzionali, test | M |
| E6-04 | Definire policy di conflitto | P0 | E6-01 | Merge deterministico | Eventi, lesson progress, settings, SRS | S |
| E6-05 | Definire outbox/inbox e ack | P1 | E6-01 | Base per 3.0 | Stati, retry, idempotenza, limiti | M |
| E6-06 | Definire export eventi separato | P1 | E6-03 | Backup storico | Formato, dimensione, integrità | M |

### E7 — Privacy, legale e dati

| ID | Task | Priorità | Dipende da | Risultato atteso | Criteri di accettazione | Complessità |
|---|---|---|---|---|---|---|
| E7-01 | Redigere data inventory e retention | P0 | G0.5 | Privacy by design | Dati, finalità, base, retention, ruoli | M |
| E7-02 | Avviare DPIA/minori | P0 | E7-01 | Rischio valutato | DPIA draft e decisioni | M |
| E7-03 | Definire DPA/subresponsabili/regione | P0 | G0.6 | Compliance tecnica | Supabase EU, Vercel, backup, log | M |
| E7-04 | Definire export/cancellazione account | P0 | E7-01 | Diritti esercitabili | Export, delete, audit, tempi | M |
| E7-05 | Definire policy note insegnante | P1 | E7-01 | Minimo rischio | Campi, accessi, retention | S |

### E8 — Test, CI e operations

| ID | Task | Priorità | Dipende da | Risultato atteso | Criteri di accettazione | Complessità |
|---|---|---|---|---|---|---|
| E8-01 | Creare harness Supabase locale | P0 | E1-01 | Test ripetibili | `supabase start`; fixture; reset | L |
| E8-02 | Creare fixture due workspace e ruoli | P0 | E8-01 | Test isolamento | Owner/admin/teacher/student in A/B | M |
| E8-03 | Aggiungere auth/RLS test alla CI | P0 | E8-02, E3-07 | Blocco regressioni | CI fallisce su leak | L |
| E8-04 | Aggiungere test contract repository | P0 | E0-05 | Adapter coerenti | Locale + fake cloud passano la stessa suite | M |
| E8-05 | Aggiungere test backup/migrazione | P0 | E6-03 | Nessuna perdita dati | v1/v2, eventi, roundtrip | M |
| E8-06 | Aggiungere PWA/a11y regression per scuole | P1 | E5-04 | UX stabile | axe 0 gravi/critici; offline | M |
| E8-07 | Aggiungere performance budget scuola | P1 | E5-01 | Dashboard futura sostenibile | Query/liste entro soglie | M |
| E8-08 | Aggiungere osservabilità/error logging | P1 | E5-01 | Diagnosi produzione | Errori senza PII; alert | M |
| E8-09 | Introdurre tag release e staging/prod | P1 | E5-01 | Rilascio tracciabile | Tag, changelog, ambienti | S |

---

## 5. Backlog successivo (non 2.9.0)

### 3.0.0 — Cloud persistence and sync core

| ID | Task | Priorità | Dipende da | Risultato atteso | Complessità |
|---|---|---|---|---|---|
| 3.0-01 | Implementare tabelle `learning_events`, `learning_progress`, `lesson_progress` | P0 | 2.9, E6 | Dati cloud | XL |
| 3.0-02 | Implementare outbox IndexedDB e SyncManager | P0 | 3.0-01 | Sync offline | XL |
| 3.0-03 | Implementare idempotenza e ack server | P0 | 3.0-02 | Nessun duplicato | L |
| 3.0-04 | Implementare merge/conflitti | P0 | 3.0-03 | Dati coerenti | L |
| 3.0-05 | Implementare migrazione 2.8.2 → cloud | P0 | 3.0-04 | Nessuna perdita | L |
| 3.0-06 | Implementare backup v2 e import eventi | P0 | 3.0-05 | Ripristino completo | M |
| 3.0-07 | Test multi-device/offline/retry | P0 | 3.0-04 | Affidabilità | XL |

### 3.1.0 — Teacher dashboard

| ID | Task | Priorità | Dipende da | Risultato atteso | Complessità |
|---|---|---|---|---|---|
| 3.1-01 | Read model/aggregati per studente | P0 | 3.0 | Metriche veloci | L |
| 3.1-02 | Elenco allievi e filtri classe | P0 | 3.1-01 | Vista insegnante | M |
| 3.1-03 | Scheda allievo e trend | P1 | 3.1-02 | Monitoraggio | L |
| 3.1-04 | Errori ricorrenti/domande fragili | P1 | 3.1-01 | Supporto didattico | M |
| 3.1-05 | A11y e performance dashboard | P1 | 3.1-02 | UX | M |

### 3.2.0 — Assignments

| ID | Task | Priorità | Dipende da | Risultato atteso | Complessità |
|---|---|---|---|---|---|
| 3.2-01 | Schema assignments/targets/progress | P0 | 3.1 | Compiti | L |
| 3.2-02 | UI creazione assegnazione | P0 | 3.2-01 | Teacher assegna | L |
| 3.2-03 | UI allievo e stato | P0 | 3.2-01 | Student vede | M |
| 3.2-04 | Scadenze e risultati | P1 | 3.2-02 | Ciclo completo | M |
| 3.2-05 | Test offline/RLS assegnazioni | P0 | 3.2-03 | Sicurezza | L |

### 3.3.0+ — Commercial

| ID | Task | Priorità | Dipende da | Risultato atteso | Complessità |
|---|---|---|---|---|---|
| 3.3-01 | Branding runtime completo | P2 | 3.1 | White label | L |
| 3.3-02 | Manifest/icone premium per tenant | P2 | 3.3-01 | PWA brandizzata | L |
| 3.3-03 | Piani, posti, scadenze | P2 | 2.9 | Gestione commerciale | XL |
| 3.3-04 | Sospensione e audit | P2 | 3.3-03 | Controllo licenze | L |
| 3.3-05 | Report avanzati | P2 | 3.1 | Valore scuola | L |

---

## 6. Sequenza P0 validata

La sequenza è a fasi, non a epic. Ogni fase deve chiudere il proprio gate prima della successiva.

| Fase | Obiettivo | Task | Gate di uscita |
|---|---|---|---|
| **A. Contract & boundary** | Contratto, envelope, namespace, backup spec | E0-01…E0-07, E6-01…E6-04, E8-04 | 216/216 + contract test; nessun import Supabase; docs riconciliati |
| **B. Staging & shell** | Ambiente e casa del prodotto | G0.6, G0.8, G0.9, E1-01, E5-01, E5-04, E3-09, E8-01 | Shell scuole; header; staging; nessun dato reale |
| **C. Auth vertical** | Login/logout/recupero | E1-02…E1-05 | Staff accede; route protette; sessione |
| **D. Workspace owner** | Una scuola esiste | E2-01, E2-02, E3-01, E3-02, E3-05, E3-06, E3-08 | Owner crea scuola; audit; nessun accesso cross-workspace |
| **E. Invite & class** | Teacher e student entrano | E2-05, E2-06, E4-01, E4-02, E4-03, E4-05, E3-03, E3-04, E3-07 | Teacher solo classi; student solo sé; test negativi |
| **F. Hardening** | Privacy, PWA, ops | E1-06, E5-02, E5-03, E5-05, E5-06, E7-01…E7-05, E8-02, E8-03, E8-05…E8-09 | Checklist 2.9.0 completa |

**Correzioni applicate:** E4-01 è P0; E5-02 dipende da E2-02; E1-02 dipende da E5-01; E0-06 non duplica E6-01/E6-02; G0.8/G0.9 coprono dominio/redirect/sessione.

---

## 7. Checklist di accettazione 2.9.0

- [ ] 2.8.2 individuale invariata: 216 test + 14 E2E verdi.
- [ ] Login/logout/recupero password funzionanti.
- [ ] Owner crea scuola e invita admin/teacher/student.
- [ ] Un utente può appartenere a più workspace.
- [ ] RLS impedisce accesso cross-tenant e cross-classe.
- [ ] Ultimo owner protetto.
- [ ] Membership revocata perde accesso immediato.
- [ ] Audit log per inviti, ruoli, sospensioni, cancellazioni.
- [ ] Service worker scuole non cachea auth/API.
- [ ] Header di sicurezza attivi su Vercel.
- [ ] Backup v1 2.8.2 importabile; backup v2 specificato.
- [ ] Privacy/DPIA/DPA avviati e documentati.
- [ ] Nessuna sync progressi, dashboard o assegnazione nella 2.9.0.

## 8. Fuori scope 2.9.0

- Sincronizzazione dei progressi.
- Dashboard insegnante.
- Assegnazioni e scadenze.
- Pagamenti, piani e posti.
- Branding premium e domini personalizzati.
- Modifica della banca domande o dei contenuti didattici.
- Riscrittura dell’app individuale.

---

## 9. Primo incremento di implementazione

### Incremento A — Contract & boundary hardening

Primo incremento eseguibile, **senza Supabase, auth, dominio o dati reali**.

**Scope:** E0-01…E0-07, E6-01…E6-04, E8-04.

**Deliverable:** contratto `packages/repository-contract/index.js`; contract test; specifica envelope v2; specifica namespace/backup v2; test isolamento Supabase; docs riconciliati.

**Acceptance:** 216/216 + E2E verdi; contract test su locale e fake adapter; nessun import Supabase; nessun cambio versione/SW/dati.

### Incremento B — Auth/workspace vertical slice

Dopo G0.1, G0.5, G0.6, G0.7, G0.8, G0.9: staging, shell scuole, login/logout, owner crea scuola, una membership teacher, RLS base e test cross-workspace. Nessun progresso, dashboard o assegnazione.

---

## 10. Stato Increment A (21 dicembre 2026)

| Task | Stato | Evidenza |
|---|---|---|
| E0-01 | **Completato con limite** | PWA iOS: 7 test lifecycle PASSED; checklist completa non registrata e non dichiarata superata |
| E0-02 | **Completato** | `quality-report.md` aggiornato: 216 test, 1.165 risorse, 151 ms DCL |
| E0-03 | **Completato** | `architecture-2.8.0.md` distingue contratto implicito e package esplicito |
| E0-04 | **Completato** | `packages/repository-contract/index.js` |
| E0-05 | **Completato** | `tests/repository-contract.test.js` |
| E0-06 | **Completato** | `docs/GILDA_2.9.0_CONTRACTS.md` |
| E0-07 | **Completato** | `tests/build-isolation.test.js` |
| E0-09 | **Completato** | Build reale senza `apps/`, `packages/`, `docs/`, `tests/`, `tools/` |
| E0-08 | **Non eseguito** | P2, fuori Increment A |
| E1–E8 | **Non avviati** | Increment B, bloccati dai gate |

**Limite esplicito:** i package di fondazione non sono ancora importati dalla shell Individual. L’adozione runtime richiede una rigenerazione del service worker e una modifica di versione, vietate in Increment A. La compatibilità è dimostrata dai test, non dall’uso runtime.
