# Gilda Individual 2.9.0 — Release Preparation Report

**Data:** 2026-12-26 · **Branch:** `recovery/2.9.0` · **HEAD:** `9251c13` (invariato) · **PR #15:** Draft / OPEN (invariata)

**Verdetto: `RELEASE PREPARATION PASSED — DEVICE TEST PENDING`**

Versione 2.9.0 applicata, build e service worker rigenerati con il meccanismo ufficiale, suite verde (347 unitari, 19/19 E2E), artefatto `dist` verificato anche da solo. **La 2.9.0 non è pubblicabile**: il collaudo fisico iPhone/iPad resta obbligatorio.

---

## 1. Stato Git

**Iniziale**

```
branch: recovery/2.9.0 · HEAD: 9251c13
tracked modificati: 8 · untracked: 15
diff --stat: 8 file, +361/−73
PR #15: draft=true state=OPEN head=recovery/2.9.0
```

**Finale**

```
branch: recovery/2.9.0 · HEAD: 9251c13   (nessun commit, push, merge, deploy)
tracked modificati: 12 · untracked: 16
git diff --check → clean
PR #15: draft=true state=OPEN
```

**File tracked modificati in questo task (4):**

| File | Modifica |
|---|---|
| `assets/js/core/app-meta.js` | `APP_VERSION` `2.8.2` → `2.9.0` |
| `package.json` | `version` `2.8.2` → `2.9.0` |
| `data/config/app.json` | `version` `2.8.2` → `2.9.0` |
| `service-worker.js` | rigenerato da `tools/build_sw.py` → `VERSION = "2.9.0-0056c9fe10"` |

**File nuovi (2):** `docs/GILDA_INDIVIDUAL_2_9_0_IOS_IPADOS_ACCEPTANCE_CHECKLIST.md`, questo report.
**File aggiornati (1):** `docs/GILDA_INDIVIDUAL_2_9_0_RELEASE_CHECKLIST.md` (sezioni A0, A, C, F).
Le 8 modifiche preesistenti (C1/C2, N-01…N-04, `tools/e2e.mjs`, spec B1-01) sono conservate intatte: nessun ripristino, nessun reset.

## 2. Punti di versione: occorrenze reali

Il mandato indicava quattro punti; la verifica diretta ha mostrato una struttura diversa, gestita senza modifiche non autorizzate:

| # | Punto indicato | Stato reale | Azione |
|---|---|---|---|
| 1 | `assets/js/app-meta.js` | **non esiste**: il file è `assets/js/core/app-meta.js` | aggiornato `APP_VERSION = '2.9.0'` |
| 2 | `package.json` | `"version": "2.8.2"` | aggiornato a `2.9.0` |
| 3 | `data/config/app.json` | `"version": "2.8.2"` | aggiornato a `2.9.0` |
| 4 | `manifest.json` | **nessun campo `version`** (chiavi: name, short_name, description, lang, dir, start_url, scope, display, display_override, orientation, background_color, theme_color, categories, icons, shortcuts) | **non modificato**: aggiungere `version` sarebbe un cambio strutturale non necessario |
| — | `service-worker.js` | `VERSION = "2.8.2-30ab6003ef"` (file generato) | rigenerato con il generatore ufficiale |

Il service worker è il quarto punto effettivo: la sua `VERSION` è `<packageVersion>-<fingerprint>` e la cache key `gdl-${VERSION}` deriva da lì, quindi il bump senza rigenerazione avrebbe lasciato la cache 2.8.2 attiva.

**Nessun riferimento runtime a 2.8.2 residuo** (`grep 2.8.2` su `assets/`, `index.html`, `service-worker.js`, `manifest.json`, `data/` → nessun risultato). I riferimenti 2.8.2 rimasti sono solo: fixture di compatibilità nei test (`recovery.test.js`, `event-envelope.test.js`, `namespace.test.js`) e documentazione storica — entrambi corretti.

## 3. Build

Eseguita con il meccanismo ufficiale del progetto: `python3 tools/build_sw.py` (service worker) + `node tools/build_site.mjs` (build statica). Nessun comando manuale su file generati.

| Verifica | Esito | Evidenza |
|---|---|---|
| 1. Build senza errori | **PASS** | `Build statica: 1172 file, 24 MB in dist/` (0,24 s) |
| 2. Versione 2.9.0 nei runtime | **PASS** | `dist/assets-v/8f0b41b8cf34/js/core/app-meta.js` → `2.9.0`; `dist/data/config/app.json` → `2.9.0` |
| 3. Manifest coerente | **PASS** | `dist/manifest.json` identico al sorgente; `start_url: ./`, `display: standalone`, `display_override` presente, 3 icone tutte esistenti |
| 4. Service worker coerente | **PASS** | `VERSION = "2.9.0-8f0b41b8cf34"`, cache key `gdl-2.9.0-8f0b41b8cf34` |
| 5. Precache completo | **PASS** | 1166 voci, **0 mancanti**, 51 asset JS versionati, 0 voci `assets/js/` non versionate |
| 6. Nessuna risorsa mancante | **PASS** | `dist/index.html` → `assets-v/8f0b41b8cf34/js/main.js` esistente; icone e dati presenti |
| 7. Nessun asset stale 2.8.2 | **PASS** | `grep -rl 2.8.2 dist` → vuoto |
| 8. `dist` autonomo | **PASS** | nessun riferimento `../` in `index.html`; smoke servendo solo `dist` |
| 9. Nessuna dipendenza cloud | **PASS** | `grep -ri "supabase\|vercel\|firebase" dist` → vuoto |
| 10. Nessuna regressione PWA | **PASS** | manifest, icone, SW registration, `standalone`, precache completo |

**Artefatti**

| Campo | Valore |
|---|---|
| File generati | **1172** |
| Dimensione | **25 142 343 byte** (24 MB logici, 27 MB su disco) |
| `dist/service-worker.js` SHA-256 | `8bb4bffef7a49f560072815846b9a38c7fc5e6175cd74413be3b43805c3e31c6` |
| `dist/service-worker.js` VERSION | `2.9.0-8f0b41b8cf34` |
| `service-worker.js` (sorgente) SHA-256 | `a8577e558f7f31bb96561bc7f148584cdae7e543fb6a03084e8752e4eeba34dd` |
| `service-worker.js` (sorgente) VERSION | `2.9.0-0056c9fe10` (1166 risorse) |
| `manifest.json` SHA-256 | `41782ca3a0b8a2d30ff8f63fee061cee19ab92983c501eac157c7056c5215234` |
| `dist/index.html` SHA-256 | `5a4e60530953eac2d2fcd2fc83ec4333d0430a0c51b8e467f5899826645ab5ec` |
| `dist/assets-v/8f0b41b8cf34/js/main.js` SHA-256 | `956a26a6c76ec99d8381125d3729c59eb2f1efd827746eb77d4d601595755726` |
| Risorse precache | 1166 (0 mancanti) |
| Warning | nessuno |

La build è deterministica: eseguita di nuovo dalla suite (`build-isolation.test.js`) produce lo stesso fingerprint `8f0b41b8cf34` e lo stesso hash del service worker.

## 4. Test

Preflight: RAM 13 812 MB disponibili su 15 990 (riserva ≥4,8 GB), swap 0, `memory.max=max`, `memory.current` 1,5 GB, `oom_kill 0`, porta 4173 libera, nessun processo Node/Chromium, disco 25 GB liberi su `/workspace`.

| Run | Comando | Esito | Peak cgroup | Node VmRSS | OOM | Residui |
|---|---|---|---|---|---|---|
| Unit completi | `npm test` | **347 PASS / 0 FAIL** | — | — | 0 | — |
| Test statici (A4) | `node --test tests/e2e-harness.test.js tests/individual-stability.test.js` | **11 PASS / 0 FAIL** | — | — | 0 | — |
| E2E completi | `node tools/e2e.mjs` | **19/19** (`expected=19 executed=19 passed=19 failed=0`) | 2479 MB | 321 MB | 0 | 0/0 |
| Smoke su `dist` | probe dedicata | boot + 6 rotte + SW + XSS | 2033 MB | 136 MB | 0 | 0/0 |
| Atomicità IDB | probe `idb-atomicity` | 4/4 | 1819 MB | 128 MB | 0 | 0/0 |

Nessun test aggiunto: i conteggi restano **347 unitari** e **19 E2E** (19 definiti, 19 eseguiti, 19 superati).

## 5. Collaudo funzionale

Verificato in Chromium sulla build sorgente (19 scenari E2E reali) e sull'artefatto `dist` (smoke dedicata). Nomi degli scenari presi dal log di esecuzione, non presunti.

| Area | Copertura reale | Esito |
|---|---|---|
| Avvio iniziale | smoke `dist`: nav presente, titolo "Dashboard · Gilda Drive License", 0 errori di pagina | **PASS** |
| Navigazione | scenario `routes` + smoke `dist` su 6 rotte (`#/dashboard` 294 nodi, `#/impara` 343, `#/ripassa` 1711, `#/allenati` 433, `#/esame` 127, `#/impostazioni` 243) | **PASS** |
| Lezioni e segnali | `lessonLifecycle`, `lessonSignThumbnails`, `editorialExplanations`, `verifiedCoverage` | **PASS** |
| Simulazione quiz | `quiz` (5 domande, feedback, spiegazioni, salvataggio, a11y) | **PASS** |
| Simulazione esame | `exam` (30 domande, timer persistente, consegna, esito), `customExam` | **PASS** |
| Scenari | `scenarios` | **PASS** |
| Risposte e risultati | `quiz` + `exam`: eventi `question_attempt` (5 attesi) e sessioni verificate su IndexedDB | **PASS** |
| Statistiche e progressi | `progressInsights` | **PASS** |
| Preferiti | **nessuno scenario E2E dedicato** (nessun riferimento a "preferiti"/"favorite" in `tools/e2e.mjs`) | **NON COPERTI** — richiedono collaudo manuale (J5) |
| Import/export backup | `importProgress` (selezione, validazione, conferma, applicazione) | **PASS** |
| Conferma import progressi | `importProgress`: dialog obbligatorio, annullamento innocuo, backup non valido rifiutato | **PASS** |
| Annullamento import | `importProgress`: dati invariati dopo cancel | **PASS** |
| Recovery | `recovery`, `recoveryAcceptMissingState`, `malformedRecovery` | **PASS** |
| Import eventi | `quiz`/`exam` (scrittura eventi reale su IndexedDB) + probe atomicità dedicata (4 casi) | **PASS** |
| Offline | `offline` (contesti con `serviceWorkers: 'block'` per testare l'app senza SW) | **PASS** |
| Aggiornamento service worker | **nessuno scenario E2E**: la suite blocca il service worker per progetto. Verificato staticamente (`VERSION` univoca `2.9.0-8f0b41b8cf34`, cache key nuova) e nello smoke `dist` (registrazione `registered=true` `active=true`) | **PARZIALE** — conferma su dispositivo in G1–G5 |
| Installabilità PWA | **nessuno scenario E2E**: verificata staticamente (manifest valido, 3 icone esistenti, `display: standalone`, `start_url: ./`) e nello smoke `dist` | **PARZIALE** — Home Screen reale in A1–A3 |
| Prestazioni e diagnostica | `performance`, `productionDiagnostics`, `desktop` | **PASS** |

Due aree (preferiti, aggiornamento/installazione PWA su dispositivo) **non** sono coperte dalla suite automatica: sono esplicitamente incluse nel collaudo iOS/iPadOS (J5, G1–G5, A1–A3) e non vengono dichiarate verificate qui.

## 6. Sicurezza N-01 e atomicità C2

**XSS** — payload `x<img src=x onerror="window.__pwned=1">.json`, verificato **sul bundle di release** (`dist` servito):

```
__pwned = 0 · elementi img = 0 · figli del body = ["P"] · markup = false · nome letterale = true
```

Il nome file è mostrato come testo, nessuno script eseguito, nessun elemento creato. Identico esito nel percorso sorgente (E2E `importProgress`).

**Atomicità `importEvents` su IndexedDB reale**

| Caso | Esito |
|---|---|
| Batch valido | `ok=true`, 3 eventi, `backend=indexeddb` |
| `appendMany` con conflitto | `conflict=true`, `count 3→3`, nessuno dei nuovi scritto |
| Import con conflitto a metà | `CONFLICT`, `count 3→3`, nessuno scritto |
| Due schede | batch scritto una volta, 6 eventi/6 id, secondo import `CONFLICT` |

## 7. Collaudo iOS/iPadOS

Creato `docs/GILDA_INDIVIDUAL_2_9_0_IOS_IPADOS_ACCEPTANCE_CHECKLIST.md`: **65 prove** in 11 blocchi (installazione, offline, persistenza, backup via Files inclusa la selezione ripetuta dello stesso file, dialog di conferma/annullamento, recovery, aggiornamento PWA/SW, viewport/orientamento, differenze IndexedDB, funzionale, accessibilità), ciascuna con campi `Esito` (PASS/FAIL/BLOCKED), note, dispositivo, versione iOS/iPadOS e data.

**Stato: 0 eseguite su 65.** Nessuna prova fisica è stata eseguita e nessuna è dichiarata superata. La release resta non pubblicabile finché la sezione "Esito del collaudo" non è compilata.

## 8. Documentazione aggiornata

| Documento | Intervento |
|---|---|
| `GILDA_INDIVIDUAL_2_9_0_RELEASE_CHECKLIST.md` | versione target `2.9.0`, nuova sezione **A0** con artefatti e hash, A1–A8 marcate `[x]` con evidenza reale, sezione C rimandata alla checklist dedicata e marcata PENDENTE, nuova sezione **F** con 10 verifiche PWA (8 PASS, 2 PENDENTI) |
| `GILDA_INDIVIDUAL_2_9_0_IOS_IPADOS_ACCEPTANCE_CHECKLIST.md` | nuovo, 65 prove manuali |
| `GILDA_INDIVIDUAL_2_9_0_RELEASE_PREPARATION_REPORT.md` | questo report |

Non modificati: report storici, audit, consolidamento, `KNOWN_LIMITATIONS` (L-04 resta corretto: quattro punti, con `manifest.json` senza versione).

## 9. Perimetro

| Divieto | Stato |
|---|---|
| Commit / push / merge / rebase / deploy / pubblicazione / nuova PR | **nessuno**; PR #15 ancora Draft/OPEN, HEAD `9251c13` |
| Modifica del perimetro Individual-only | **nessuna**: nessun riferimento ad Autoscuole, backend, autenticazione o multi-tenant nei file toccati |
| Modifica del comportamento applicativo | **nessuna**: solo versioni e artefatti generati |
| `git diff --check` | **clean** |
| File fuori perimetro | **nessuno** |
| Processi residui | **0** (Node 0, HTTP 0, Chromium vivi 0) |

## 10. Limitazioni residue

1. **Collaudo fisico iPhone/iPad non eseguito** (65 prove): è la condizione che tiene aperta la release.
2. Aggiornamento del service worker verificato solo staticamente e in Chromium (la suite E2E blocca il SW per progetto): il comportamento reale di Safari (banner, doppio caricamento) va confermato sul dispositivo (G1–G5).
2-bis. **Preferiti non coperti da E2E**: nessuno scenario della suite li esercita. Restano da verificare a mano (J5) prima della pubblicazione.
3. Installabilità e avvio standalone verificati staticamente e in Chromium, non su Home Screen reale (A1–A3).
4. `manifest.json` senza campo `version`: scelta invariata; la versione vive nei quattro punti effettivi.
5. `dist` è gitignored: la build dovrà essere rigenerata al momento della pubblicazione dal medesimo commit.
6. Limiti noti del prodotto invariati: L-01 (multi-tab), L-05 (collaudo dispositivo), L-07 (idempotenza per `id`).

## 11. Problemi non risolti

Nessun difetto applicativo nuovo. Due elementi di processo da tenere presenti:

1. **Numerazione del mandato**: il punto 1 (`assets/js/app-meta.js`) e il punto 4 (`manifest.json`) non corrispondono alla struttura reale del repository; la correzione è documentata in §2 e non ha richiesto modifiche non autorizzate.
2. **`dist` rigenerato dai test**: `build-isolation.test.js` ricostruisce `dist` a ogni `npm test`; in questo task è autorizzato e il risultato è deterministico, ma resta la ragione per cui la build va verificata dopo la suite, non prima.

---

**Verdetto: `RELEASE PREPARATION PASSED — DEVICE TEST PENDING`**

Nessun commit, push, merge, deploy o pubblicazione. La 2.9.0 **non** è dichiarata pubblicabile: il collaudo reale su iPhone e iPad è obbligatorio. In attesa dell'owner.
