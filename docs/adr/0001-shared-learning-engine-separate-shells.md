# ADR 0001 — Motore didattico condiviso, shell separate

- **Status:** PROPOSED — REVIEWED (pending approval)
- **Date:** 2026-12-21
- **Review:** 2026-12-21 — reviewed, pending user approval
- **Decision owners:** Product + Engineering
- **Supersedes:** none

## Context

Il repository contiene oggi una sola applicazione individuale statica:

- shell unica in `index.html` + `assets/js/main.js`;
- routing hash in `main.js:102-121`;
- store singleton `assets/js/store.js:10`;
- contenuti condivisi in `data/`;
- motore puro in `assets/js/core/`;
- PWA unica con `manifest.json` e `service-worker.js`.

Gilda Autoscuole richiede login, ruoli, workspace, dashboard insegnante, assegnazioni, cache autenticata e branding. Inserire queste responsabilità nella shell individuale mescolerebbe:

- dati locali e dati cloud;
- cache pubblica e cache autenticata;
- PWA individuale e PWA scuola;
- routing senza auth e routing con guardie;
- release individuale e release scuola.

Il vincolo è un solo sviluppatore: la soluzione deve evitare duplicazione di motore e contenuti, ma anche evitare una toolchain monorepo prematura.

## Options

### A. Un’unica shell con “modalità scuola”

Un solo entry point, un solo service worker, una sola PWA. La modalità cambia in base al ruolo.

**Pro:** un deploy, una pipeline, una cache.

**Contro:** auth e cache pubblica convivono; rischio di servire dati autenticati da cache; il manifest resta ambiguo; le guardie diventano pervasive; il rollback di una modalità può rompere l’altra.

### B. Due shell nello stesso repository, motore condiviso, origini separate

- Individuale: shell attuale su GitHub Pages.
- Scuole: nuova shell `assets/js/schools/` su Vercel.
- Motore e contenuti condivisi.
- Service worker e manifest separati.

**Pro:** isolamento di sicurezza e cache; release indipendenti; l’individuale resta congelata; riuso massimo.

**Contro:** due bootstrap, due pipeline, due PWA; richiede disciplina sui confini.

### C. Due repository separati

**Pro:** isolamento massimo.

**Contro:** duplicazione di `core/`, `data/`, test e correzioni; drift inevitabile per un solo sviluppatore.

### D. Monorepo con package e build tool

**Pro:** confini forti e versioning interno.

**Contro:** toolchain, build e pubblicazione più complessi; non necessari alla scala attuale.

## Decision

**Adottare l’opzione B.**

- Gilda Individual mantiene l’attuale shell e l’attuale pipeline GitHub Pages.
- Gilda Autoscuole nasce come seconda shell nello stesso repository, con origine separata e pipeline propria.
- `assets/js/core/`, `data/` e i componenti UI generici restano condivisi.
- Auth, workspace, routing, cache, sync e dashboard restano nella shell scuole.

## Consequences

### Positive

- L’individuale non importa Supabase e resta offline-first.
- La cache autenticata non può contaminare la PWA individuale.
- Le release possono essere separate.
- Il motore e i contenuti restano una sola fonte.

### Negative / trade-off

- Due entry point e due build da mantenere.
- Serve un contratto esplicito per evitare divergenze tra `LocalRepository` e `SchoolRepository`.
- La documentazione deve indicare chiaramente quale shell è quale.

### Follow-up

- ADR 0007 per il deployment.
- Task E0-04/E0-05 per il contratto repository.
- Task E5-01/E5-04 per la shell e la cache scuole.

## Compliance

La decisione è rispettata se:

- il bundle individuale non contiene import Supabase;
- il service worker individuale non serve route scuole;
- il service worker scuole non cachea auth/API;
- la suite individuale 216/216 (196 baseline 2.8.2 + 20 Increment A) resta verde.

## Review 2026-12-21

**Verdict: ACCEPT WITH CHANGES.** La separazione delle shell è confermata. Prima dell’approvazione va reso esplicito il confine di build/artefatto e la regola di condivisione.

**Required before acceptance**

- Definire “shared” come `core/` puro, `data/` versionato, UI presentazionale senza store globale.
- Vietare al core import di `store.js`, `assets/js/schools/`, Supabase, `window` e `localStorage`.
- Definire due artefatti separati: individuale e scuole, con esclusione reciproca.
- Definire manifest, `id` e service worker distinti.
- Aggiungere un test statico che impedisca a Supabase di entrare nel bundle individuale.

**Open questions**

- Branding scuola 2.9: solo runtime o anche manifest/icone? Raccomandazione: solo runtime.
- Routing scuole: route proprie o hash condiviso? Raccomandazione: route proprie.

**Review reference:** `docs/GILDA_AUTOSCUOLE_ADR_REVIEW_2.9.0.md`
