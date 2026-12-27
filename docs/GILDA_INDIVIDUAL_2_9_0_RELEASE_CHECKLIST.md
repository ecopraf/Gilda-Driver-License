# Gilda Individual 2.9.0 — Checklist di release e collaudo

**Versione target:** `2.9.0` · **Build preparata:** 2026-12-26 · **Stato: preparazione completata, collaudo su dispositivo pendente.**

Legenda: `[x]` verificato in questo ambiente con evidenza · `[ ]` non eseguito.

Le voci della sezione A sono state eseguite e verificate il 2026-12-26 (dettagli e hash in `GILDA_INDIVIDUAL_2_9_0_RELEASE_PREPARATION_REPORT.md`). Le sezioni B, C, D, E **non** sono state eseguite: richiedono dispositivo fisico, pubblicazione e decisione dell'owner. **La 2.9.0 non è pubblicabile finché C non è completata.**

## A0. Artefatti della build 2.9.0

| Campo | Valore |
|---|---|
| File generati in `dist/` | **1172** |
| Dimensione | **25 142 343 byte** (24 MB logici, 27 MB su disco) |
| `dist/service-worker.js` | `VERSION = "2.9.0-8f0b41b8cf34"` · cache key `gdl-2.9.0-8f0b41b8cf34` · SHA-256 `8bb4bffef7a49f560072815846b9a38c7fc5e6175cd74413be3b43805c3e31c6` |
| `service-worker.js` (sorgente) | `VERSION = "2.9.0-0056c9fe10"` · SHA-256 `a8577e558f7f31bb96561bc7f148584cdae7e543fb6a03084e8752e4eeba34dd` |
| `manifest.json` | SHA-256 `41782ca3a0b8a2d30ff8f63fee061cee19ab92983c501eac157c7056c5215234` (identico in `dist/`) |
| `dist/index.html` | SHA-256 `5a4e60530953eac2d2fcd2fc83ec4333d0430a0c51b8e467f5899826645ab5ec` |
| `dist/assets-v/8f0b41b8cf34/js/main.js` | SHA-256 `956a26a6c76ec99d8381125d3729c59eb2f1efd827746eb77d4d601595755726` |
| Risorse precache | **1166** voci, 0 mancanti |

## A. Prima del rilascio (bloccanti)

| # | Voce | Comando / azione | Esito |
|---|---|---|---|
| A1 | Versione applicativa (**4 punti**) | `APP_VERSION` = `2.9.0` in `assets/js/core/app-meta.js`; `version` = `2.9.0` in `package.json` e `data/config/app.json`; `service-worker.js` rigenerato da `tools/build_sw.py` → `2.9.0-0056c9fe10`. `manifest.json` non ha campo versione (invariato per scelta) | **[x]** 2026-12-26 |
| A2 | Rebuild | `node tools/build_site.mjs` → 1172 file, 24 MB, nessun errore | **[x]** 2026-12-26 |
| A3 | Cache service worker | `dist/service-worker.js`: `VERSION = "2.9.0-8f0b41b8cf34"`, cache key `gdl-2.9.0-8f0b41b8cf34`, CORE 1166 voci tutte presenti | **[x]** 2026-12-26 |
| A4 | Test statici | `node --test tests/e2e-harness.test.js tests/individual-stability.test.js` → 11 PASS / 0 FAIL | **[x]** 2026-12-26 |
| A5 | Test unitari | `npm test` → **347 PASS / 0 FAIL** (verificato il 2026-12-26 dopo il bump; era 336, prima 322) | **[x]** 2026-12-26 |
| A6 | E2E completi | `node tools/e2e.mjs` → **`expected=19 executed=19 passed=19 failed=0`** (picco cgroup 2479 MB, OOM 0, residui 0) | **[x]** 2026-12-26 |
| A7 | Nessuna dipendenza cloud | `grep -ri "supabase\|vercel\|firebase" dist/` → nessun risultato; nessun riferimento a backend remoti | **[x]** 2026-12-26 |
| A8 | Diff pulito | `git diff --check` → clean | **[x]** 2026-12-26 |

## B. Aggiornamento da 2.8.2

| # | Voce | Azione | Esito |
|---|---|---|---|
| B1 | Installazione 2.8.2 | su dispositivo, sotto-profilo dedicato | ☐ |
| B2 | Dati reali in 2.8.2 | completare 1 lezione, 1 quiz, 1 esame | ☐ |
| B3 | Backup preventivo | esportare i progressi dalla 2.8.2 | ☐ |
| B4 | Pubblicazione 2.9.0 | solo dopo autorizzazione | ☐ |
| B5 | Aggiornamento SW | ricaricare due volte, verificare chiusura del banner di aggiornamento | ☐ |
| B6 | Dati conservati | profilo, progressi, preferiti, storico esami invariati | ☐ |
| B7 | Nessun asset mancante | console senza 404 su `assets-v/` | ☐ |
| B8 | Ripristino backup 2.8.2 | reimportare il file esportato al punto B3 | ☐ |

## C. Collaudo funzionale iOS/iPadOS (manuale, dispositivo) — **PENDENTE**

Le prove dettagliate, con campi PASS/FAIL/BLOCKED, dispositivo, versione iOS/iPadOS e data, sono in `GILDA_INDIVIDUAL_2_9_0_IOS_IPADOS_ACCEPTANCE_CHECKLIST.md`. Sintesi dei blocchi:

Safari iOS, orientamento verticale e orizzontale, con e senza rete.

| # | Area | Verifica | Esito |
|---|---|---|---|
| C1 | Installazione PWA | "Aggiungi a Home", icona e nome corretti, avvio standalone | ☐ |
| C2 | Avvio offline | modalità aereo, apertura app, dashboard funzionante | ☐ |
| C3 | Quiz | avvio, risposta corretta/errata, spiegazione, avanzamento | ☐ |
| C4 | Simulazione esame | 30 domande, timer, sospensione/ripresa, esito | ☐ |
| C5 | Esercitazione per argomento | filtro argomento, selezione domande, nessun duplicato | ☐ |
| C6 | Ripasso errori | elenco errori, ripasso, aggiornamento statistiche | ☐ |
| C7 | Statistiche e progressi | coerenza numeri tra dashboard, statistiche e dettaglio | ☐ |
| C8 | Obiettivi e continuità | obiettivo giornaliero, streak, cambio giorno | ☐ |
| C9 | Sessioni | ripresa sessione dopo chiusura app, nessuna perdita di stato | ☐ |
| C10 | Offline durante quiz | perdita rete a metà quiz: nessun blocco, dati conservati | ☐ |
| C11 | Backup | esportazione file, condivisione/Archivio Files, reimportazione | ☐ |
| C12 | Recovery | introdurre un payload non valido, verificare schermata, export raw, annulla conferma, accetta conferma | ☐ |
| C13 | Reset | azzera progressi (con conferma), verifica che profilo/impostazioni restino | ☐ |
| C14 | Accessibilità | VoiceOver su dashboard e quiz, aree di tocco ≥ 44 px | ☐ |
| C15 | Tema e leggibilità | tema auto/chiaro/scuro, testo non troncato | ☐ |
| C16 | Prestazioni | apertura < 2 s, scorrimento fluido, nessun crash | ☐ |

## D. Collaudo desktop (Chrome/Safari/Firefox)

| # | Voce | Esito |
|---|---|---|
| D1 | Avvio, navigazione e responsive > 1024 px | ☐ |
| D2 | Backup/ripristino con file locale | ☐ |
| D3 | Offline (DevTools → Offline) | ☐ |
| D4 | Aggiornamento con due schede aperte (limite L-01 noto) | ☐ |
| D5 | Console senza errori in uso normale | ☐ |

## E. Dopo il rilascio

| # | Voce | Esito |
|---|---|---|
| E1 | Verifica `https://ecopraf.github.io/Gilda-Driver-License/` serve la nuova build | ☐ |
| E2 | Tag/annotazione di release nel repository | ☐ |
| E3 | Aggiornamento del changelog utente | ☐ |
| E4 | Chiusura o aggiornamento della PR #15 secondo la decisione del manutentore | ☐ |

## Note

- A1–A3 sono gli unici passi che modificano il comportamento di aggiornamento: vanno fatti insieme, mai separatamente.
- In caso di anomalia durante C o D: fermarsi, salvare la console, non riprovare in sequenza automatica. Il protocollo resource-safe resta valido anche per il collaudo manuale (un browser per volta).

## F. Verifiche PWA eseguite sulla build 2.9.0

| # | Voce | Esito |
|---|---|---|
| F1 | Manifest identico tra sorgente e `dist`, `start_url` `./`, `display` `standalone`, 3 icone presenti | **PASS** 2026-12-26 |
| F2 | `index.html` carica `assets-v/8f0b41b8cf34/js/main.js` (esiste, 51 asset JS versionati) | **PASS** 2026-12-26 |
| F3 | Precache completo: 1166 voci, 0 mancanti, nessuna voce `assets/js/` non versionata | **PASS** 2026-12-26 |
| F4 | Nessun asset 2.8.2 residuo in `dist` (`grep 2.8.2` vuoto) | **PASS** 2026-12-26 |
| F5 | `dist` autonomo: nessun riferimento `../` o a file fuori dalla build | **PASS** 2026-12-26 |
| F6 | Smoke su `dist` servito: boot, 6 rotte, service worker `registered=true` `active=true` con `2.9.0-8f0b41b8cf34`, 0 errori di pagina | **PASS** 2026-12-26 |
| F7 | XSS N-01 sul bundle di release: `__pwned=0`, 0 `img`, nome file come testo | **PASS** 2026-12-26 |
| F8 | Atomicità `importEvents` su IndexedDB reale: 4/4 casi corretti | **PASS** 2026-12-26 |
| F9 | Installazione su Home Screen / avvio standalone su dispositivo | **PENDENTE** (sezione C) |
| F10 | Aggiornamento service worker su dispositivo reale | **PENDENTE** (sezione C) |
