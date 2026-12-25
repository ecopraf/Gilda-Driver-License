# Gilda Autoscuole — ADR Review 2.9.0

**Repository:** `ecopraf/Gilda-Driver-License`  
**Branch:** `main`  
**HEAD di partenza:** `562712a` — `docs: add 2.9.0 architecture audit, backlog and ADRs`  
**Produzione corrente:** 2.8.2  
**Tipo:** revisione architetturale, sola documentazione  
**Data:** 21 dicembre 2026

> Questa revisione non implementa la 2.9.0. Non introduce Supabase, auth, tenant, RLS, sync, migrazioni o codice applicativo. Gli ADR restano **PROPOSED** finché l’utente non li approva.

## 1. Metodo

Ho verificato:

- branch, HEAD e working tree;
- commit locale `562712a` e i dieci documenti introdotti;
- i sette ADR e il backlog;
- il codice corrente dove gli ADR fanno assunzioni: `store.js`, `core/storage.js`, `storage/local-repository.js`, `storage/repository-factory.js`, `storage/identity.js`, `events/model.js`, `events/event-store.js`, `core/learning-service.js`, `main.js`, `manifest.json`, `service-worker.js`, `tools/build_site.mjs`, `vercel.json`, `data/config/app.json`.

Non ho modificato codice, contenuti, versione o service worker.

## 2. Verifica repository

| Elemento | Esito |
|---|---|
| Branch | `main` |
| HEAD | `562712a` |
| HEAD remoto | `40b73e2`; il commit audit è **locale e non pushato** |
| Working tree | pulito all’inizio della revisione |
| Documenti audit | presenti: readiness, backlog, 7 ADR, indice ADR |
| Versione applicativa | 2.8.2 |
| Test correnti | 216/216 unitari/statici (196 baseline + 20 Increment A); E2E 2.8.2 verde |
| Produzione | HTTP 200, 2.8.2, SW `2.8.2-ebea8064f2` |

**Conclusione preliminare:** il commit `562712a` è la base corretta per la revisione, ma non è ancora sul remoto. La revisione e le modifiche documentali devono restare locali finché l’utente non chiede il push.

## 3. Verdetto sintetico

Gli ADR sono una buona base, ma **non sono ancora implementation-ready**. Le decisioni principali sono coerenti; mancano dettagli che, se lasciati impliciti, produrrebbero implementazioni divergenti o rischi di sicurezza.

| ADR | Verdetto | Motivo sintetico |
|---|---|---|
| 0001 — Shell separate | **ACCETTARE CON MODIFICHE** | Manca il confine di build/artefatto e la regola “UI condivisa senza store globale”. |
| 0002 — Workspace/tenant | **ACCETTARE CON MODIFICHE** | Mancano status membership, cardinalità owner, cancellazione/trasferimento, classi. |
| 0003 — Auth/membership | **ACCETTARE CON MODIFICHE** | Mancano inviti esistenti/nuovi utenti, persistenza sessione, limiti di ruolo, email. |
| 0004 — Local-first/sync | **ACCETTARE CON MODIFICHE** | Envelope incompleto rispetto alla readiness; mancano state machine outbox e schema versioning. |
| 0005 — Ledger/backup | **ACCETTARE CON MODIFICHE** | La frase “2.8.2 non può leggere v2” è imprecisa; manca un solo formato canonico eventi. |
| 0006 — Onboarding allievi | **ACCETTARE CON MODIFICHE / DOMANDE APERTE** | Email-first è deciso; codice di attivazione, recupero password e minori restano aperti. |
| 0007 — Deployment | **ACCETTARE CON MODIFICHE** | Mancano root/build Vercel, domini, redirect URL, env e separazione artefatti. |

**Verdetto complessivo:** **ADR REVIEWED — PENDING USER APPROVAL.** La 2.9.0 può partire solo dopo la chiusura dei gate P0 e la correzione dei punti elencati nella sezione 8.

---

## 4. Revisione per ADR

### ADR 0001 — Motore condiviso, shell separate

**Decisione:** due shell nello stesso repository, motore e contenuti condivisi, origini separate.

**Punti validi**

- La separazione delle origini è la scelta giusta per PWA, cache, auth e release.
- Il motore `assets/js/core/` è già relativamente puro e riutilizzabile.
- Evita la duplicazione di contenuti e test tipica di due repository.

**Rilievi**

1. **“UI components condivisi” non è definito.** `ui.js` contiene DOM helper, modali, toast e grafici; alcune viste importano `store` direttamente. Condividere componenti presentazionali è ok; condividere store o viste è pericoloso.
2. **Manca il confine di build.** `tools/build_site.mjs` copia tutto tranne una lista di esclusioni. Se nasce `schools/`, finirebbe nell’artefatto GitHub Pages individuale. Serve una regola esplicita di esclusione e due output separati.
3. **Manca il confine PWA.** Servono `manifest`/`service worker`/`id` distinti per scuola; non basta “origine separata”.
4. **Manca la regola di dipendenza.** Il codice condiviso non deve importare `assets/js/schools/`, Supabase o `store.js`; la shell scuole può importare il core, non viceversa.
5. **Manca la strategia di test.** La suite individuale deve restare invariata; la suite scuole deve avere fixture e contract test propri.

**Modifiche richieste**

- Definire “shared” come: `core/` puro, `data/` versionato, componenti UI senza stato globale, utility di formato/date.
- Vietare import di `store.js`, `schools/`, Supabase e `window`/`localStorage` nel core.
- Definire due artefatti: `dist/individual` e `dist/schools` (o root Vercel dedicata), con esclusione reciproca.
- Definire manifest e service worker separati, con `id`/`scope` distinti.
- Aggiungere un test statico che impedisca al bundle individuale di importare Supabase.

**Domande aperte**

- Il branding scuola nella 2.9 è solo runtime (nome/colore) o anche manifest/icone? Raccomandazione: solo runtime; manifest per tenant nella 3.3.
- La shell scuole deve riusare le stesse route hash o route path? Raccomandazione: route proprie, non hash condiviso.

### ADR 0002 — Workspace/tenant

**Decisione:** `workspaces` con `kind individual|school`; `workspace_memberships`; `workspace_id` sui dati di apprendimento nella 3.0; workspace personale individuale solo in 3.0.

**Punti validi**

- Un solo confine `workspace_id` è più semplice di `tenant_id` nullable.
- Supporta multi-scuola e prepara la sync individuale.
- Evita tabelle duplicate individuale/scuola.

**Rilievi**

1. **Cardinalità owner non definita.** “Ultimo owner protetto” implica più owner, ma l’ADR non lo dice. Serve: almeno un owner, più owner ammessi, trasferimento esplicito.
2. **Status membership non definiti.** Servono `invited`, `active`, `suspended`, `revoked` e le transizioni; senza status, RLS non sa chi è attivo.
3. **Status workspace non definito.** Servono `active`, `suspended`, `archived`; una scuola sospesa non deve poter scrivere.
4. **Cancellazione/trasferimento non definiti.** Cosa succede a workspace, membership, classi, eventi e audit quando un owner se ne va o la scuola chiude?
5. **Classi non sono nel modello.** La 2.9 include classi minime, ma l’ADR non le nomina; `teacher_student` è derivato, ma la relazione classe/teacher/student va esplicitata.
6. **`workspace_id` nullable?** L’ADR non lo dice. Raccomandazione: **mai nullable**; l’individuale resta locale finché non crea un workspace personale in 3.0.
7. **Slug/domain non definiti.** Lo slug scuola serve per branding/URL; va reso unico e stabile.

**Modifiche richieste**

- Aggiungere `workspaces.status` e `workspace_memberships.status`.
- Definire owner cardinality e trasferimento.
- Aggiungere `classes`, `class_memberships`, `class_teachers` al modello o rimandare esplicitamente la loro definizione a un ADR successivo.
- Definire cancellazione soft/hard e audit.
- Definire che `workspace_id` non è mai nullable.
- Definire slug unico e immutable dopo la creazione (o redirect).

**Domande aperte**

- Un utente può essere owner di più scuole? Raccomandazione: sì, con membership separate.
- Un workspace scuola può essere cancellato subito o solo archiviato? **[VALIDAZIONE LEGALE/PRODUCT]**
- Un allievo può appartenere a più classi? Raccomandazione: sì, con membership multiple.

### ADR 0003 — Supabase Auth, membership e ruoli

**Decisione:** Supabase Auth email/password; ruoli in membership; inviti via Edge Function; RLS; service role solo server.

**Punti validi**

- Evita auth custom e usa `auth.uid()` per RLS.
- Ruoli nel database, non nel client.
- Inviti con token hash e scadenza.
- MFA rimandata, non bloccante.

**Rilievi**

1. **Invito a utente esistente vs nuovo utente non definito.** Se l’email esiste già, va aggiunta una membership, non creato un duplicato; se non esiste, serve creazione account. Edge Function e test devono coprire entrambi.
2. **Persistenza sessione non definita.** Supabase JS default usa storage del browser; per una SPA statica è comune, ma va deciso insieme a CSP e XSS. Non introdurre cookie custom senza necessità.
3. **Email verification e invite flow non definiti.** Se la conferma email è obbligatoria, l’invito può richiedere due passaggi; va deciso.
4. **Limiti di ruolo non definiti.** Owner può creare owner? Admin può invitare admin? Teacher può invitare? Raccomandazione: solo owner gestisce owner/admin; admin gestisce teacher/student; teacher non invita.
5. **Status membership e revoca non definiti.** ADR 0002 deve fornirli; auth deve bloccarli.
6. **Eliminazione account non distingue staff/allievi/minori.** Serve una policy unica con audit e richiesta del tutore per minori.
7. **Invite token TTL, single-use, revoca, rate limit, enumerazione non definiti.** Servono almeno TTL e single-use.
8. **Email deliverability/SMTP non definita.** Supabase default email può bastare per staging, non per produzione.

**Modifiche richieste**

- Definire matrice inviti/ruoli.
- Definire stato membership e revoca.
- Definire session persistence e CSP.
- Definire invite TTL, single-use, rate limit, existing-user behavior.
- Definire account deletion per staff e allievi.
- Definire SMTP/email provider per produzione.

**Domande aperte**

- MFA obbligatoria per owner/admin o solo disponibile? Raccomandazione: disponibile in 2.9, obbligatoria in 3.x.
- L’email di invito può essere riutilizzata dopo la revoca? Raccomandazione: no; nuovo invito.
- Un utente può cambiare email? Va gestito da Supabase Auth; definire UX e audit.

### ADR 0004 — Local-first, event ledger e sync

**Decisione:** local-first, eventi append-only, outbox, sync nella 3.0; 2.9 solo specifica.

**Punti validi**

- La scelta local-first è coerente con il prodotto.
- Gli eventi append-only sono la base giusta per dashboard e sync.
- L’idempotenza per `eventId` è corretta.

**Rilievi**

1. **Envelope incompleto.** La lista dell’ADR non include `assignmentId`, `appVersion`, `contentVersion`, `syncState`; la readiness li prevede. Va allineata.
2. **`receivedAt` non può essere generato dal client.** Deve essere server-side; l’ADR lo elenca senza distinzione.
3. **Manca la state machine outbox.** Servono `pending`, `sending`, `synced`, `failed`, `dead`, con retry/backoff e limite.
4. **Manca la versioning degli eventi.** `schemaVersion` c’è, ma non c’è una strategia di upcast/migrazione.
5. **Manca la gestione clock skew.** `occurredAt` è client; analytics e merge devono usare `receivedAt`/`clientSeq` con regole esplicite.
6. **Manca la decisione sul quiz visivo dei segnali.** Oggi `views/signs.js` registra solo una `LearningSession`, non un evento per segnale. Se la dashboard insegnante include i segnali, serve `sign_attempt`; altrimenti va escluso esplicitamente.
7. **Manca la decisione sul risultato d’esame.** Gli eventi per domanda possono ricostruirlo, ma il dettaglio UI è in `sessionStorage`; serve decidere se basta o se serve un evento snapshot.
8. **Manca il limite di retention locale.** Gli eventi crescono; serve una policy di archiviazione/pulizia.

**Modifiche richieste**

- Allineare l’envelope alla readiness e specificare i campi server-only.
- Aggiungere outbox state machine, retry, dead-letter, batch, retention.
- Aggiungere upcast/migrazione eventi.
- Decidere `sign_attempt` e exam snapshot.
- Definire clock skew e ordinamento.

**Domande aperte**

- Il ledger eventi è canonico anche per l’individuale nella 3.0? Raccomandazione: sì, ma con migrazione opt-in.
- La dashboard insegnante include i segnali? Se sì, aggiungere `sign_attempt`.
- Il risultato d’esame deve essere ricostruito o salvato come snapshot? Raccomandazione: ricostruito dagli eventi; snapshot solo se serve un audit legale.

### ADR 0005 — Event ledger canonico e backup v2

**Decisione:** eventi canonici, aggregati derivati, backup v2 con eventi opzionali, import v1/v2.

**Punti validi**

- La distinzione eventi/aggregati è corretta.
- Il backup v2 con eventi opzionali è pragmatico.
- La compatibilità v1 è necessaria.

**Rilievi**

1. **“La 2.8.2 non può leggere v2” è impreciso.** `importText()` della 2.8.2 accetta un oggetto con `state` e ignorerebbe `events`: non fallisce, ma perde la storia. Va scritto “non supportato, importa solo gli aggregati e scarta gli eventi”.
2. **Manca la distinzione tra `version` e `backupVersion`.** Il backup attuale usa `version: STATE_VERSION`; il v2 introduce `backupVersion`. Va chiarito cosa resta `version` e cosa diventa `backupVersion`.
3. **Doppio formato eventi.** `eventStore.exportAll()` ha già un envelope `gilda-drive-license-events`; il backup v2 include `events`. Serve un solo formato canonico o una regola di conversione.
4. **Manca la release mapping.** Il backup v2 è 2.9 o 3.0? Raccomandazione: specifica in 2.9, implementazione in 3.0; la 2.9 non cambia il backup individuale.
5. **Manca checksum/integrità e validazione.** Un backup con eventi deve dichiarare conteggi/versione e fallire in modo esplicito se il file è corrotto.
6. **Manca la policy di import in workspace diverso.** L’ADR la cita, ma non definisce conferma/audit.

**Modifiche richieste**

- Correggere la frase su 2.8.2.
- Definire `backupVersion` vs `version`.
- Scegliere un formato canonico eventi.
- Mappare 2.9/3.0.
- Aggiungere validazione/checksum e import cross-workspace.

**Domande aperte**

- Gli eventi sono inclusi di default o solo su scelta? Raccomandazione: scelta esplicita, default “solo progressi”.
- Il backup scuola è un export amministrativo separato? Raccomandazione: sì.
- Il backup deve essere cifrato? **[VALIDAZIONE LEGALE]**; almeno documentare che contiene dati personali.

### ADR 0006 — Identità e onboarding allievi

**Decisione:** email-first nella 2.9; codice di attivazione come alternativa successiva; niente data di nascita; niente account anonimi.

**Punti validi**

- Email-first è il percorso più semplice e recuperabile.
- Evita account anonimi e email sintetiche.
- Non raccoglie data di nascita.
- Rimanda il codice a una decisione esplicita.

**Rilievi**

1. **Il codice di attivazione è citato ma non definito.** Serve decidere: chi crea l’account, come si recupera la password, come si revoca il codice, come si evita la condivisione.
2. **`is_minor` è opzionale e non modellato.** Se serve, va deciso chi lo attesta, chi lo vede e per quanto; altrimenti non introdurlo.
3. **Consenso genitore/tutore non definito.** È un gate legale, non un dettaglio UX.
4. **Recupero password per allievo senza email non definito.** Se si adotta il codice, serve un flusso di reset gestito dalla scuola.
5. **Eliminazione account allievo/minore non definita.** Serve una richiesta tracciata e un’approvazione.
6. **“2.9.x” non esiste nella roadmap.** Allineare a 2.9.1 o 3.0.

**Modifiche richieste**

- Mantenere email-first come unica modalità 2.9.
- Spostare il codice a 3.0 o a un 2.9.1 esplicito.
- Definire `is_minor` solo se legalmente necessario.
- Definire reset e cancellazione per allievi.
- Allineare le etichette di release.

**Domande aperte**

- Lo studente può usare l’email del genitore? Raccomandazione: sì, con consenso/informativa.
- Il codice di attivazione è necessario per il primo pilota? Se sì, diventa P0 e richiede Edge Function dedicata.
- Chi può cancellare un account allievo? Scuola + audit; minore con tutore.

### ADR 0007 — Deployment

**Decisione:** Individual su GitHub Pages, Autoscuole su Vercel, origini separate, Supabase staging/prod EU.

**Punti validi**

- Origini separate sono corrette.
- Vercel consente header di sicurezza.
- Staging/prod separati sono necessari.

**Rilievi**

1. **Root/build Vercel non definito.** Con due shell nello stesso repository serve un progetto Vercel con root `schools/` o un build che produca `dist/schools`; altrimenti Vercel pubblica l’individuale.
2. **GitHub Pages exclusion non definita.** `tools/build_site.mjs` copierebbe `schools/` nell’artefatto individuale.
3. **Dominio non deciso.** `app.gilda.it` è un esempio, non una decisione.
4. **Redirect URL Supabase non definiti.** Login, reset password, inviti e preview Vercel richiedono allowlist.
5. **Env var non definite.** `SUPABASE_URL` e `SUPABASE_ANON_KEY` sono pubbliche; la service role non deve mai essere nel client.
6. **Manifest/ID PWA non definiti.** Due app installabili sulla stessa origine? No, ma su origini diverse servono `id`, `scope`, icone e nomi distinti.
7. **Preview deployment non definiti.** Vercel preview possono avere URL diversi; Supabase redirect e CORS vanno gestiti.
8. **Cache header non definiti per auth/API.** `vercel.json` attuale non basta per la shell autenticata.

**Modifiche richieste**

- Definire progetto Vercel/root o build output.
- Escludere `schools/` dall’artefatto GitHub Pages.
- Decidere dominio e redirect URL.
- Definire env e secret.
- Definire manifest/SW separati.
- Aggiungere CSP/HSTS e cache auth.

**Domande aperte**

- Dominio: `app.gilda.it` o altro? **[PRODUCT]**
- Preview Vercel devono poter usare Supabase staging? Raccomandazione: sì, con redirect allowlist e dati di test.
- Il service worker scuole deve esistere nella 2.9 o solo dopo la prima auth? Raccomandazione: nella 2.9, ma con cache solo contenuti pubblici.

---

## 5. Coerenza tra ADR

| Coppia | Stato | Problema | Correzione |
|---|---|---|---|
| 0001 ↔ 0007 | **Coerente in principio, incompleto** | Manca il confine di build/artefatto e manifest/SW | Aggiungere root/build, esclusioni, `id`/`scope` |
| 0001 ↔ 0002 | **Coerente** | Il core condiviso non deve conoscere workspace | Vietare import di workspace/store nel core |
| 0002 ↔ 0003 | **Coerente, incompleto** | Status membership e owner cardinality non definiti | Aggiungere status e regole owner |
| 0002 ↔ 0004 | **Coerente, ma da chiarire** | 2.9 non ha dati cloud; 3.0 usa `workspace_id` | Dichiarare il mapping local-only → personal workspace |
| 0003 ↔ 0006 | **Coerente, con domande aperte** | Email-first ok; codice/recupero minori aperti | Mantenere email-first in 2.9; codice in 3.0 |
| 0004 ↔ 0005 | **Incoerente nei dettagli** | Envelope incompleto; doppio formato eventi; `receivedAt` | Allineare campi e formato canonico |
| 0005 ↔ 2.8.2 | **Frase imprecisa** | 2.8.2 accetterebbe lo stato e scarterebbe gli eventi | Correggere il testo e documentare il rischio |
| 0006 ↔ privacy | **Aperto** | `is_minor`, consenso, cancellazione | Gate legale prima dell’onboarding allievi |
| 0001 ↔ build attuale | **Incoerente** | `build_site.mjs` copierebbe `schools/` | Escludere `schools/` dall’artefatto individuale |
| 0007 ↔ `vercel.json` | **Incompleto** | Nessun root/build/auth header | Aggiornare configurazione nella 2.9 |

---

## 6. Decisioni da bloccare prima dell’implementazione

| ID | Decisione | Raccomandazione | Bloccante? |
|---|---|---|---|
| D1 | Due shell, core condiviso | Sì, opzione B | Sì |
| D2 | Workspace come tenant, `workspace_id` non nullable | Sì | Sì |
| D3 | Owner cardinality | Più owner, almeno uno, trasferimento esplicito | Sì |
| D4 | Status membership | `invited`, `active`, `suspended`, `revoked` | Sì |
| D5 | Ruoli e inviti | Owner gestisce owner/admin; admin gestisce teacher/student; teacher non invita | Sì |
| D6 | Sessione auth | Storage browser Supabase + CSP, niente cookie custom nella 2.9 | Sì |
| D7 | Event envelope | Campi readiness + `receivedAt` server-only | Sì (specifica) |
| D8 | Formato backup eventi | Un solo formato canonico; eventi opzionali | Sì (specifica) |
| D9 | Onboarding allievi 2.9 | Email-first; codice solo 3.0/2.9.1 | Sì per studenti |
| D10 | Deployment school | Vercel root/build separato; GitHub Pages esclude `schools/` | Sì |
| D11 | Dominio/redirect | `app.gilda.it` + redirect Supabase | Sì per staging |
| D12 | `is_minor` | Non raccogliere nella 2.9 salvo obbligo legale | Sì per minori |

---

## 7. Domande aperte

| ID | Domanda | Owner | Impatto | Blocca |
|---|---|---|---|---|
| Q1 | Codice di attivazione senza email: necessario per il primo pilota? | Product/Legal | Onboarding allievi | E4-04, non l’incremento A |
| Q2 | `is_minor`/consenso genitore: serve un flag o solo policy? | Legal | Privacy/DPIA | Onboarding minori |
| Q3 | Dominio scuole: `app.gilda.it` o altro? | Product | Redirect/PWA | Staging/prod |
| Q4 | Regione Supabase/DPA EU? | Legal | Compliance | Produzione |
| Q5 | Sessione in localStorage o cookie? | Security | XSS/CSRF | Auth |
| Q6 | Più owner per scuola? | Product | Schema/RLS | Schema |
| Q7 | Teacher vede solo classi o tutti gli allievi? | Product | RLS/UX | E4-05 |
| Q8 | Il quiz visivo segnali entra nella dashboard? | Product | Event model | 3.0 |
| Q9 | Il risultato esame è ricostruito o snapshot? | Product | Event model | 3.0 |
| Q10 | Backup eventi default on/off? | Product | Backup UX | 3.0 |
| Q11 | Cancellazione account allievo/minore: chi approva? | Legal/Product | Privacy | E1-06/E4-06 |
| Q12 | Branding scuola nella 2.9: solo runtime? | Product | Manifest/PWA | 2.9 |

---

## 8. Sequenza P0 validata

### 8.1 Problemi trovati nella backlog

1. **E4-01 è P1 ma E3-04 (P0) dipende da E4-01.** Una dipendenza P0 non può dipendere da un task P1. Correzione: E4-01 diventa P0.
2. **E5-02 (P0) dipende da E2-03 (P1).** Il login/onboarding non deve aspettare il selettore multi-workspace. Correzione: E5-02 dipende da E2-02, non E2-03.
3. **E1-02 non dipende dalla shell scuole.** Il login non ha una casa. Correzione: E1-02 dipende anche da E5-01.
4. **E0-06 duplica E6-01/E6-02.** Correzione: E0-06 è il gate di approvazione; E6-01/E6-02 sono le specifiche dettagliate.
5. **G0.4 duplica E0-06.** Correzione: G0.4 approva lo scope; E0-06 produce la specifica.
6. **Manca un gate per dominio/redirect/sessione.** Aggiungere G0.8 (dominio/redirect) e G0.9 (sessione).
7. **La sequenza attuale mescola contratto, auth, RLS e shell.** Serve una sequenza a fasi con dipendenze esplicite.

### 8.2 Sequenza corretta

| Fase | Obiettivo | Task | Gate di uscita |
|---|---|---|---|
| **A. Contract & boundary** | Rendere espliciti contratto, envelope, namespace, backup | E0-01…E0-07, E6-01…E6-04, E8-04 | 216/216 + contract test; nessun import Supabase; docs riconciliati |
| **B. Staging & shell** | Ambiente e casa del prodotto | G0.6, G0.8, G0.9, E1-01, E5-01, E5-04, E3-09, E8-01 | Shell scuole raggiungibile; header; staging; nessun dato reale |
| **C. Auth vertical** | Login/logout/recupero | E1-02…E1-05 | Utente staff accede; route protette; sessione |
| **D. Workspace owner** | Una scuola esiste | E2-01, E2-02, E3-01, E3-02, E3-05, E3-06, E3-08 | Owner crea scuola; audit; nessun accesso cross-workspace |
| **E. Invite & class** | Teacher e student entrano | E2-05, E2-06, E4-01, E4-02, E4-03, E4-05, E3-03, E3-04, E3-07 | Teacher vede solo classi; student vede solo sé; test negativi |
| **F. Hardening** | Privacy, PWA, ops | E1-06, E5-02, E5-03, E5-05, E5-06, E7-01…E7-05, E8-02, E8-03, E8-05…E8-09 | Checklist 2.9.0 completa |

Dopo le correzioni, nessun task P0 dipende da un task P1. E4-01 è P0; E5-02 non include il workspace switch (che resta E2-03); E5-06 è logout/cambio utente.

### 8.3 Dipendenze corrette

| Task | Dipendenza corretta |
|---|---|
| E1-02 | E1-01, E5-01 |
| E4-01 | E2-01 (priorità P0) |
| E5-02 | E1-05, E2-02 |
| E0-06 | G0.4 (gate), non duplicare E6-01/E6-02 |
| E6-01/E6-02 | E0-06 |
| E3-04 | E3-03, E4-01 |
| E4-05 | E3-04, E4-01 |
| G0.8 | Dominio/redirect deciso prima di E5-01 |
| G0.9 | Sessione decisa prima di E1-02 |

---

## 9. Primo incremento di implementazione

### 9.1 Incremento A — Contract & boundary hardening

**Questo è il primo incremento eseguibile.** Non richiede Supabase, dominio, legal o dati reali. Non è la 2.9.0 completa e non introduce UI scuole.

**Scope**

- E0-01…E0-07.
- E6-01…E6-04 (specifiche, non implementazione sync).
- E8-04 (contract test).
- Nessun codice Supabase, nessuna migrazione, nessun auth.

**Deliverable**

1. `packages/repository-contract/index.js` con JSDoc e guardrail.
2. `LearningService` e `LocalRepository` allineati al contratto.
3. Contract test riusabili per un futuro `SchoolRepository`.
4. Specifica envelope eventi v2 + fixture JSON.
5. Specifica namespace storage + backup v2.
6. Test statico che vieti Supabase nel bundle individuale.
7. Documentazione riconciliata (PWA, quality, contract wording).

**Criteri di accettazione**

- 216/216 test + E2E 2.8.2 verdi.
- Contract test verdi su `LocalRepository` e su un fake adapter.
- Nessun import Supabase in `assets/js` individuale.
- Nessun cambiamento di versione, service worker o dati.
- Nessuna regressione PWA/offline.
- Documenti senza contraddizioni note.

**Perché è primo**

- Riduce il rischio maggiore: un adapter cloud che diverge dal motore.
- Non dipende da decisioni legali/dominio.
- Prepara la 2.9 senza mescolare auth e dati.

### 9.2 Primo slice cloud — Incremento B

Dopo i gate G0.1, G0.5, G0.6, G0.7, G0.8, G0.9:

**Scope**

- Supabase staging.
- Shell scuole.
- Login/logout.
- Owner crea scuola.
- Una membership teacher.
- RLS base e test negativo cross-workspace.
- Nessun progresso, nessuna dashboard, nessuna assegnazione.

**Criteri di accettazione**

- Owner accede e crea una scuola.
- Teacher invitato accede alla stessa scuola.
- Teacher di un’altra scuola non vede nulla.
- Anonimo non vede nulla.
- Audit delle azioni.
- 2.8.2 individuale invariata.

---

## 10. Modifiche documentali di questa revisione

- Ogni ADR riceve uno stato `PROPOSED — REVIEWED` e una sezione “Review”.
- L’indice ADR riflette lo stato reviewed.
- La readiness report rimanda a questa revisione.
- Il backlog recepisce le correzioni di priorità/dipendenze e il primo incremento.
- Nessun codice, contenuto o versione viene modificato.

## 11. Checklist di approvazione

- [ ] L’utente approva D1–D12.
- [ ] L’utente risolve Q1–Q12 o le accetta come deferred.
- [ ] Le ADR passano da `PROPOSED — REVIEWED` a `ACCEPTED`.
- [ ] La sequenza P0 della sezione 8 è approvata.
- [ ] L’Incremento A è autorizzato.
- [ ] L’Incremento B resta bloccato finché i gate non sono chiusi.

---

## Addendum — Increment A (21 dicembre 2026)

L’Increment A è stato eseguito senza modificare la produzione 2.8.2. I contratti sono stati formalizzati nei package e verificati da test; l’adozione runtime è rinviata all’Increment B perché richiede una rigenerazione del service worker e una modifica di versione.

Gli ADR restano **`PROPOSED — REVIEWED`**: l’implementazione dei contratti non equivale all’approvazione delle decisioni architetturali. I gate G0.1, G0.5, G0.6, G0.7, G0.8 e G0.9 restano aperti.

Dettagli: [`GILDA_INCREMENT_A_2.9.0_IMPLEMENTATION_REPORT.md`](GILDA_INCREMENT_A_2.9.0_IMPLEMENTATION_REPORT.md).
