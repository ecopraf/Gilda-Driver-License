# Gilda 2.9.0 — Roadmap Increment B

**Stato:** pianificazione. Nessun task di questa roadmap è stato implementato.
**Base:** audit indipendente [`GILDA_POST_INCREMENT_A_AUDIT_2.9.0.md`](GILDA_POST_INCREMENT_A_AUDIT_2.9.0.md)
**Vincolo:** Increment B non deve degradare Gilda Individual 2.8.2.

---

## 1. Obiettivo e regole

Increment B prepara due cose distinte:

1. **B1 — Runtime Foundation Individual:** adottare i contratti nella shell Individual senza rompere la 2.8.2.
2. **B2 — Autoscuole Shell Foundation:** creare una seconda shell autonoma, senza auth e senza backend.
3. **B3 — Backend Preparation:** preparare Supabase, auth, workspace, membership, ruoli, RLS, inviti e privacy, senza creare ancora il database di produzione.

### Regole non negoziabili

- Nessun import Supabase nel bundle Individual.
- Nessuna condivisione di service worker, manifest, cache o store globale tra i due prodotti.
- Nessun `workspace_id` preso dal client senza verifica server-side.
- Nessuna migrazione distruttiva.
- Nessun deploy di B3 su dati reali prima dei gate privacy/legali.
- Ogni task deve avere un rollback.
- B1 e B2 possono procedere in parallelo solo dopo che B2-01/B2-02 hanno reso esplicito il confine di build.

### Gate di ingresso

| Gate | Significato | Stato |
|---|---|---|
| G0.1 | D1 approvata: due shell, core condiviso | Proposta, non approvata |
| G0.2 | D7/D8 approvate: envelope e backup | Proposta, non approvata |
| G0.3 | D10 approvata: Vercel separato, Pages esclude scuole | Proposta, non approvata |
| G0.4 | Scope B1 approvato | Da fare |
| G0.5 | Privacy/DPIA avviata per B3 | Da fare |
| G0.6 | Supabase EU staging disponibile | Da fare |
| G0.7 | Schema workspace/RLS approvato | Da fare |
| G0.8 | Dominio/redirect deciso | Aperto |
| G0.9 | Strategia sessione auth decisa | Aperto |

---

## 2. B1 — Runtime Foundation Individual

**Obiettivo:** usare davvero i contratti nella shell Individual, mantenendo compatibilità con `gdl.state.v1`, `gdl-events`, `gdl-db`, backup v1 e PWA 2.8.2.

### 2.1 Task atomici

| ID | Task | File / moduli | Prerequisiti | Dipendenze | Rischio | Priorità |
|---|---|---|---|---|---|---|
| B1-01 | Definire la semantica del contratto: valori di ritorno, errori, async, atomicità, versione | `packages/repository-contract/index.js`, `docs/GILDA_2.9.0_CONTRACTS.md`, `tests/repository-contract.test.js` | G0.4 | Nessuna | Basso | **P0** |
| B1-02 | Applicare il guardrail in `LearningService` e rendere il contratto verificato a runtime | `assets/js/core/learning-service.js`, `tests/learning-service.test.js` (nuovo), `tests/repository-contract.test.js` | B1-01 | B1-01 | Medio | **P0** |
| B1-03 | Aggiungere test comportamentali per adapter lento/errore e per il fake adapter | `tests/repository-contract.test.js`, fixture in `tests/fixtures/` | B1-01 | B1-01 | Medio | **P0** |
| B1-04 | Correggere l'envelope: versione involucro, chiavi riservate, `receivedAt` client/server | `packages/learning-events/envelope.js`, `tests/event-envelope.test.js` | G0.2 | B1-01 | Medio | **P0** |
| B1-05 | Correggere il parser backup: `product`, `backupVersion`, `stateVersion`, `events` malformati, warning e checksum | `packages/progress-engine/backup.js`, `tests/backup-contract.test.js` | G0.2 | B1-04 | Alto | **P0** |
| B1-06 | Rendere l'import v2 reale: importare stato **e** eventi, con report di warning | `assets/js/storage/local-repository.js`, `assets/js/core/storage.js`, `tests/backup-contract.test.js` | B1-05 | B1-05 | Alto | **P0** |
| B1-07 | Esportare backup v2 dalla UI come scelta esplicita ("solo progressi" / "progressi + storia") | `assets/js/views/settings-backup.js`, `assets/js/storage/local-repository.js` | B1-06 | B1-06 | Alto | **P0** |
| B1-08 | Usare le costanti namespace Individual senza cambiare le chiavi 2.8.2 | `assets/js/core/storage.js`, `assets/js/events/event-store.js`, `assets/js/db.js`, `assets/js/views/settings-app.js` | B1-01 | B1-01 | Medio | **P1** |
| B1-09 | Collegare l'envelope al modello eventi locale, senza sync | `assets/js/events/model.js`, `packages/learning-events/envelope.js`, `tests/event-envelope.test.js` | B1-04 | B1-04 | Medio | **P1** |
| B1-10 | Rendere esplicito il fallback eventi non durevole e mostrare un warning non bloccante | `assets/js/events/event-store.js`, `assets/js/core/learning-service.js`, `assets/js/views/settings-backup.js` | B1-02 | B1-02 | Medio | **P1** |
| B1-11 | Decidere e documentare il trattamento del risultato d'esame in `sessionStorage` | `docs/`, `assets/js/views/exam-session.js` (solo dopo decisione Q9) | Q9 | B1-07 | Basso | **P2** |
| B1-12 | Rigenerare service worker e build con i nuovi moduli runtime | `tools/build_sw.py`, `service-worker.js`, `tools/build_site.mjs` | B1-02…B1-10 | B1-02…B1-10 | Alto | **P0** |
| B1-13 | Aggiornare versione, manifest, quality report e note di release solo a fine B1 | `package.json`, `assets/js/core/app-meta.js`, `data/config/app.json`, `manifest.json`, `docs/quality-report.md` | B1-12 | B1-12 | Alto | **P0** |
| B1-14 | Regressione completa: unit, E2E, PWA/offline, import/export, iOS Safari | suite esistente + `tools/e2e.mjs` | B1-12/B1-13 | B1-12/B1-13 | Alto | **P0** |

### 2.2 Dettaglio dei task P0

#### B1-01 — Semantica del contratto

**Descrizione:** rendere il contratto una specifica verificabile, non solo un elenco di metodi.

**Da decidere e documentare:**

- `load()` restituisce uno snapshot o una promessa di snapshot?
- `update()` è sincrono e locale per contratto; un adapter cloud aggiorna la cache e accoda?
- `save*()` restituisce `{ ok, queued, error }` o lancia?
- `replace()` è sync o async?
- `subscribe()` restituisce sempre una funzione di unsubscribe?
- `exportText()` resta sync; un adapter cloud può implementarlo su cache locale?
- Come si rappresentano errori di storage pieno, quota, IndexedDB bloccato?
- Come si versiona il contratto (`REPOSITORY_CONTRACT_VERSION`)?

**Test di accettazione:**

- test sul fake adapter con metodi che lanciano;
- test su `LocalRepository` reale;
- test che un adapter senza `load` fallisca con errore chiaro;
- test che un adapter con `exportText` asincrono venga rifiutato o gestito esplicitamente.

**Completamento:** specifica aggiornata, test verdi, nessun cambiamento di comportamento 2.8.2.

**Rollback:** revert del commit; il package non è runtime, quindi nessun impatto utente.

#### B1-02 — Guardrail in LearningService

**Descrizione:** importare il contratto e verificarlo alla creazione del servizio, senza cambiare la semantica dei metodi.

**Test di accettazione:**

- `createLearningService({ repository: fake })` passa se il fake è conforme;
- un repository incompleto fallisce subito con messaggio chiaro;
- i test esistenti di quiz/lezioni restano verdi;
- nessun import di `store.js` o Supabase nel core.

**Rollback:** revert; il servizio torna a controllare solo la presenza del repository.

#### B1-04/B1-05 — Envelope e backup

**Descrizione:** chiudere i rischi A-06, A-07, A-08, A-14, A-22…A-32.

**Test di accettazione:**

- payload con `id`/`type` non può sovrascrivere l'identità;
- `receivedAt` non è impostabile da una funzione client;
- `backupVersion: 999` viene rifiutato con errore esplicito;
- `product: 'autoscuole'` viene rifiutato in import Individual;
- `events: 'not-array'` produce errore/warning bloccante;
- evento invalido in `createBackup()` produce warning/conteggio, non perdita silenziosa;
- checksum o hash verificabile.

**Rollback:** mantenere la UI v1; il package v2 resta non usato finché i test non passano.

#### B1-06/B1-07 — Import/export v2 reale

**Descrizione:** il percorso UI deve importare stato ed eventi, non solo lo stato.

**Test di accettazione:**

- export v1 resta compatibile con 2.8.2;
- export v2 con eventi → import → `eventStore.count()` uguale al numero atteso;
- import v2 con eventi invalidi mostra warning e non cancella lo stato valido;
- import di un backup di prodotto diverso viene rifiutato;
- reset cancella stato ed eventi, come oggi.

**Rollback:** nascondere l'opzione "progressi + storia" e mantenere il percorso v1; nessuna migrazione distruttiva.

#### B1-12/B1-13 — Service worker, build e versione

**Descrizione:** solo a fine B1, quando i moduli runtime sono stabili.

**Test di accettazione:**

- `npm run build` include i nuovi moduli in `dist/assets/js`;
- il service worker precacha tutti i moduli runtime;
- `npm test` e `npm run test:e2e` verdi;
- PWA offline funziona dopo il primo caricamento;
- versione, `app-meta.js`, `package.json`, `data/config/app.json`, manifest e SW coerenti;
- rollback documentato alla release 2.8.2.

**Rollback:** ripristinare l'artefatto 2.8.2 e il service worker precedente; la cache vecchia viene lasciata scadere.

### 2.3 Ordine B1

```text
B1-01
  ├── B1-02 → B1-03
  ├── B1-04 → B1-05 → B1-06 → B1-07
  └── B1-08
B1-02…B1-10
  └── B1-12 → B1-13 → B1-14
```

B1-09 può essere rinviato se B1-06/B1-07 non usano ancora l'envelope nel runtime. B1-11 resta P2 e dipende da Q9.

### 2.4 Cosa non è B1

- sincronizzazione cloud;
- Supabase;
- auth;
- workspace;
- service worker scuola;
- modifica del formato `gdl.state.v1`;
- cancellazione o migrazione automatica dei dati 2.8.2.

---

## 3. B2 — Autoscuole Shell Foundation

**Obiettivo:** una seconda applicazione autonoma, senza auth e senza backend, che non possa contaminare l'Individual.

### 3.1 Task atomici

| ID | Task | File / moduli | Prerequisiti | Dipendenze | Rischio | Priorità |
|---|---|---|---|---|---|---|
| B2-01 | Scegliere e documentare il percorso della shell scuola: `apps/autoscuole/` oppure `assets/js/schools/` | `docs/adr/0001...`, `docs/GILDA_2.9.0_CONTRACTS.md`, `tools/build/individual.mjs` | G0.1 | Nessuna | Basso | **P0** |
| B2-02 | Applicare la denylist scuola alla build Individual e testare l'output reale | `tools/build/individual.mjs`, `tools/build_site.mjs`, `tests/build-isolation.test.js` | B2-01 | B2-01 | Alto | **P0** |
| B2-03 | Creare entry point, index, configurazione e routing della shell scuola | percorso scelto, `assets/js/schools/main.js`, `index.html` scuola | B2-01 | B2-01 | Medio | **P0** |
| B2-04 | Creare manifest, icone e service worker separati | `apps/autoscuole/manifest.json`, `service-worker.js`, `icons/` | B2-03 | B2-03 | Alto | **P0** |
| B2-05 | Creare store/bootstrap separato, senza importare `assets/js/store.js` | `assets/js/schools/store.js`, `repository-factory` scuola | B2-03 | B2-03 | Alto | **P0** |
| B2-06 | Configurare build e output Vercel per la sola shell scuola | `vercel.json`, `package.json`, `tools/build/autoscuole.mjs` | B2-03/B2-04 | B2-03/B2-04 | Alto | **P0** |
| B2-07 | Aggiungere un regression guard che confronti l'artefatto Individual con la baseline | `tests/build-isolation.test.js`, script di diff | B2-02 | B2-02 | Medio | **P0** |
| B2-08 | Implementare branding runtime di base, senza manifest per tenant | CSS/token scuola, config | B2-03 | B2-03 | Medio | **P1** |
| B2-09 | Configurare staging Vercel e smoke test | workflow, `vercel.json`, docs | B2-06 | B2-06 | Alto | **P1** |
| B2-10 | A11y e performance budget della shell scuola | `tests/e2e-schools.mjs` | B2-03 | B2-03 | Medio | **P2** |

### 3.2 Test di accettazione B2

- `npm run build` Individual resta a 1.171 file (o al nuovo valore atteso) e non contiene percorsi scuola;
- il test di build cammina **tutto** `dist`, non solo il primo livello;
- `dist/assets/js/schools` e `dist/apps` sono assenti;
- la build scuola produce solo la shell scuola, senza `docs`, `tests`, `tools`, `packages` o dati Individual;
- il service worker scuola non cachea `/api` o `/auth`;
- il manifest scuola ha nome, `id`, icone e scope distinti;
- la shell scuola non importa `assets/js/store.js`;
- l'Individual non importa moduli scuola;
- E2E Individual invariati.

### 3.3 Ordine B2

```text
B2-01 → B2-02 → B2-07
B2-01 → B2-03 → B2-04 → B2-06 → B2-09
B2-03 → B2-05
B2-03 → B2-08
B2-03 → B2-10
```

B2-01 e B2-02 possono essere fatti subito, anche prima di B1, perché non toccano il runtime Individual. B2-03…B2-06 richiedono una decisione esplicita sul percorso e sulla configurazione Vercel.

### 3.4 Cosa non è B2

- login;
- Supabase;
- workspace;
- ruoli;
- dati reali;
- sync;
- dashboard insegnante.

---

## 4. B3 — Preparazione Backend

**Obiettivo:** preparare il backend senza creare ancora un database di produzione e senza dati reali.

### 4.1 Task atomici

| ID | Task | File / moduli | Prerequisiti | Dipendenze | Rischio | Priorità |
|---|---|---|---|---|---|---|
| B3-01 | Decidere regione EU, DPA, staging/prod e variabili pubbliche Supabase | docs, `.env.example`, CI | G0.5/G0.6 | Nessuna | Alto (legale) | **P0** |
| B3-02 | Definire schema `profiles`, `workspaces`, `workspace_memberships`, `classes`, `class_memberships`, `class_teachers` | migrazioni SQL (solo staging) | B3-01/G0.7 | B3-01 | Alto | **P0** |
| B3-03 | Definire helper RLS e policy per workspace/membership/ruoli | migrazioni SQL | B3-02 | B3-02 | Alto | **P0** |
| B3-04 | Implementare auth email/password, sessione, refresh, logout e route guard | shell scuola, Supabase client | B3-01/B3-02/B3-03 | B3-01…B3-03 | Alto | **P0** |
| B3-05 | Implementare creazione workspace owner e membership | shell scuola + RPC/Edge Function | B3-03/B3-04 | B3-03/B3-04 | Alto | **P0** |
| B3-06 | Implementare inviti staff e onboarding allievi email-first | Edge Function, shell scuola | B3-05 | B3-05 | Alto | **P0** |
| B3-07 | Implementare classi e assegnazioni | schema + UI | B3-05/B3-06 | B3-05/B3-06 | Alto | **P1** |
| B3-08 | Redigere data inventory, retention, DPIA e policy minori | docs legali | G0.5 | B3-01 | Alto | **P0** |
| B3-09 | Definire sync/outbox/ack e conflitti; nessuna implementazione | docs, envelope, fixture | B1-04 | B1-04 | Medio | **P1** |
| B3-10 | Creare harness Supabase locale e fixture due workspace/ruoli | `supabase/`, tests | B3-02/B3-03 | B3-02/B3-03 | Alto | **P0** |
| B3-11 | Aggiungere audit log e osservabilità senza PII | schema + Edge Function | B3-05 | B3-05 | Medio | **P1** |
| B3-12 | Configurare staging/prod, backup e release gate | CI/CD, docs | B3-10 | B3-10 | Alto | **P0** |

### 4.2 Test di accettazione B3

- anonimo non legge nessuna tabella;
- studente legge solo i propri dati;
- teacher legge solo le classi assegnate;
- admin/owner gestiscono solo il proprio workspace;
- nessun accesso cross-workspace, con test negativi per ogni tabella;
- invito monouso, scadenza, revoca e audit;
- cancellazione account/minore tracciata;
- nessuna `service_role` nel client;
- nessun dato reale in staging;
- sync/outbox solo specifica, nessun upload reale finché non esiste il gate.

### 4.3 Ordine B3

```text
B3-01 → B3-08
B3-01 → B3-02 → B3-03 → B3-10
B3-03 → B3-04 → B3-05 → B3-06 → B3-07
B3-05 → B3-11
B1-04 → B3-09
B3-10 → B3-12
```

B3-01 e B3-08 possono partire subito come attività documentali/legali. B3-02…B3-07 richiedono staging e G0.7. B3-09 resta specifica e non deve introdurre sync in produzione.

### 4.4 Cosa non è B3

- creare il database di produzione;
- migrare dati Individual;
- attivare sync nell'Individual;
- pubblicare la shell scuola con dati reali;
- usare `service_role` nel browser.

---

## 5. Priorità complessiva

### P0 — Indispensabile

- B1-01, B1-02, B1-03, B1-04, B1-05, B1-06, B1-07, B1-12, B1-13, B1-14.
- B2-01, B2-02, B2-03, B2-04, B2-05, B2-06, B2-07.
- B3-01, B3-02, B3-03, B3-04, B3-05, B3-06, B3-08, B3-10, B3-12.

### P1 — Importante

- B1-08, B1-09, B1-10.
- B2-08, B2-09.
- B3-07, B3-09, B3-11.

### P2 — Miglioramento successivo

- B1-11.
- B2-10.
- MFA, branding per tenant, domini personalizzati, ottimizzazioni.

---

## 6. Dipendenze e percorso critico

```text
Audit
  │
  ├── B1-01 ─ B1-02 ─ B1-03
  │      │
  │      ├── B1-04 ─ B1-05 ─ B1-06 ─ B1-07
  │      └── B1-08
  │
  ├── B2-01 ─ B2-02 ─ B2-07
  │      │
  │      └── B2-03 ─ B2-04 ─ B2-06 ─ B2-09
  │
  └── B3-01 ─ B3-02 ─ B3-03 ─ B3-04 ─ B3-05 ─ B3-06
         │
         └── B3-08
```

**Percorso critico per l'Individual:** B1-01 → B1-04 → B1-05 → B1-06 → B1-07 → B1-12 → B1-14.

**Percorso critico per la scuola:** B2-01 → B2-02 → B2-03 → B2-04 → B2-06 → B3-01 → B3-02 → B3-03 → B3-04.

---

## 7. Primo task consigliato

**B1-01 — Semantica del contratto.**

Perché:

- non tocca la shell Individual né il service worker;
- non richiede Supabase, dominio, legal o dati reali;
- sblocca B1-02/B1-03 e B3-09;
- costringe a decidere ora ciò che altrimenti verrebbe improvvisato nell'adapter cloud;
- ha rollback banale: il package non è runtime.

In parallelo, senza rischio per l'Individual, si può eseguire **B2-01** (decisione sul percorso della shell scuola) e **B2-02** (denylist di build), perché sono attività di confine e di test.

---

## 8. Cosa può essere sviluppato senza rischiare Gilda Individual

| Attività | Rischio per Individual | Nota |
|---|---|---|
| B1-01/B1-03/B1-04/B1-05 | Basso | Solo package e test, nessun runtime |
| B1-02 | Medio | Import nel core; richiede regressione |
| B1-06/B1-07 | Alto | Tocca import/export reale; richiede fixture e rollback |
| B1-08/B1-09 | Medio | Solo se le chiavi restano identiche |
| B1-12/B1-13 | Alto | Service worker e versione; richiede release separata |
| B2-01/B2-02 | Basso | Documenti e build guard |
| B2-03…B2-06 | Medio/alto | Shell separata; nessun impatto se build isolata |
| B3-01/B3-08 | Basso per il codice | Solo documenti/legale |
| B3-02…B3-07 | Alto per la scuola, nullo per Individual | Solo staging, nessun dato reale |

---

## 9. Criteri di uscita dell'Increment B

B1 è completo quando:

- il contratto è applicato a runtime e testato;
- backup v2 importa stato ed eventi senza perdite;
- product/version/state guard sono testati;
- service worker e build includono i nuovi moduli;
- 216+ test, E2E, PWA/offline e iOS Safari sono verdi;
- versione e documentazione sono coerenti;
- rollback alla 2.8.2 è documentato.

B2 è completo quando:

- esiste una shell scuola autonoma, senza auth;
- build, manifest, icone e service worker sono separati;
- l'artefatto Individual non contiene percorsi scuola;
- Vercel pubblica solo la shell scuola;
- l'Individual resta invariata e verde.

B3 è completo quando:

- staging Supabase EU è disponibile;
- schema e RLS sono testati con due workspace;
- auth, workspace, membership, ruoli e inviti funzionano in staging;
- privacy/DPIA e gestione minori sono approvate;
- sync/outbox è solo specifica, non produzione;
- nessun dato reale è stato usato senza gate.

---

## 10. Rischi di pianificazione

| Rischio | Impatto | Mitigazione |
|---|---|---|
| B1 e B2 vengono mescolati | Regressioni Individual | Branch, build e release separati |
| B1-07 viene attivato prima di B1-06 | Perdita eventi | Gate: test roundtrip obbligatorio |
| B2 usa `assets/js/schools` senza denylist | Shell scuola nel bundle Individual | B2-02 prima di B2-03 |
| B3 crea schema senza RLS | Leak cross-tenant | B3-03 prima di B3-04 |
| Sync anticipata | Dati locali sovrascritti | B3-09 solo specifica; implementazione 3.0 |
| Privacy/minori trattati dopo | Blocco legale | B3-08 in parallelo a B3-01 |
| Versione/SW cambiati troppo presto | Cache mista | B1-12/B1-13 solo a fine B1 |
