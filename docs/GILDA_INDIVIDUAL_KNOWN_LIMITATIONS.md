# Gilda Individual — Limiti noti (2.9.0)

Documento di continuità: cosa l'app **non** fa oggi, perché, e cosa serve per cambiarlo.
Ultimo aggiornamento: consolidamento 2.9.0 (HEAD `9251c13`).

## L-01 — Nessuna coordinazione tra schede

**Comportamento:** due schede aperte sullo stesso browser mantengono copie separate dello stato in memoria. Le protezioni attuali sono locali alla scheda: `rawIsInvalid`, confronto `sameRecoveredState`, read-back dopo scrittura, gate `assertRecoveryClear` su tutte le operazioni di scrittura. L'ultima scheda che salva vince.

**Impatto:** nessuna corruzione strutturale (lo stato viene sempre validato prima di essere scritto), possibile perdita dell'ultima modifica della scheda meno recente.

**Perché non è stato corretto ora:** richiede un protocollo di coordinamento (evento `storage`, `BroadcastChannel`, lease con scadenza) con impatto architetturale e nuovi casi limite; non è giustificato per un'app personale mono-dispositivo senza una decisione esplicita.

**Se si decide di affrontarlo:** iniziare da un `BroadcastChannel('gdl')` che invalida lo stato in memoria quando la revisione su disco cambia, con test multi-contesto Playwright.

## L-02 — Il backup JSON "progressi" non include il ledger eventi

**Comportamento:** `Esporta progressi` produce un backup di **stato** (lezioni, risposte, statistiche, preferiti, storico esami). Il ledger eventi ha un export separato (`repository.exportEvents`). Il testo nell'interfaccia lo dichiara. `validateBackup` rifiuta esplicitamente un file con `backupVersion: 2` con messaggio "sarà introdotto in B1-05".

**Impatto:** chi vuole conservare anche il ledger deve esportare i due archivi. Un ripristino completo da un solo file non è possibile oggi.

**Se si decide di affrontarlo:** è il backup canonico v2 previsto da B1-05/ADR 0005 (stato + eventi + metadati + checksum). Il parsing canonico esiste già nel livello contratto ed è coperto da test; manca l'attivazione nel percorso Individual.

## L-03 — Ultimo intervallo perso se il browser viene terminato senza lifecycle

**Comportamento:** il tempo di studio viene accumulato a partire dagli eventi di sessione; la vista lezione reagisce a `visibilitychange`. Se il sistema operativo termina il browser (o la scheda) senza eventi lifecycle, l'ultimo intervallo può non essere registrato.

**Impatto:** sottostima di pochi minuti nel caso peggiore; nessuna corruzione.

**Se si decide di affrontarlo:** heartbeat periodico (es. ogni 30 s) con checkpoint su `sessionStorage`/IDB, oppure chiusura dell'intervallo su `pagehide`.

## L-04 — Versione applicativa ancora 2.8.2

**Comportamento:** la versione è distribuita su **quattro** punti e tutti riportano `2.8.2`: `assets/js/core/app-meta.js` (`APP_VERSION`), `package.json` (`version`), `data/config/app.json` (`version`, usata dalla UI/configurazione dei contenuti) e `service-worker.js` (`VERSION`, che la build rigenera come `<packageVersion>-<fingerprint>` in `tools/build_site.mjs:63`). `manifest.json` non ha campo `version`; un `app.json` alla radice del repository non esiste.

**Impatto:** finché non si incrementa la versione, un aggiornamento pubblicato non è distinguibile dalla 2.8.2 e la cache del service worker non cambia nome.

**Passo di rilascio (non eseguito in questo task):** bump coordinato dei **quattro** punti (`app-meta.js`, `package.json`, `data/config/app.json`, `service-worker.js` tramite rebuild), rebuild, verifica del nuovo `VERSION` in `dist/service-worker.js`.

## L-05 — Collaudo manuale su dispositivo non eseguito

Nessun iPhone/iPad/desktop fisico disponibile in questo ambiente. La checklist è in `GILDA_INDIVIDUAL_2_9_0_RELEASE_CHECKLIST.md`. **Non dichiarare eseguito ciò che non lo è.**

## L-06 — Avviso ambientale (non di prodotto)

Nel sandbox di sviluppo restano processi `chromium`/`chrome_crashpad` in stato `defunct` (RSS 0) dopo le esecuzioni E2E: non vengono raccolti perché PID 1 non fa reaping. Nessun impatto su build, test o app.

## L-07 — Idempotenza dell'import eventi basata sull'id, non sul contenuto

**Comportamento:** `importEvents` identifica un evento dal campo `id` e confronta gli eventi per uguaglianza JSON completa.

- stesso `id` con contenuto identico → contato in `duplicateEvents`, non riscritto;
- stesso `id` con contenuto diverso → `CONFLICT`, nessuna sovrascrittura e nessun evento del batch scritto;
- `id` diversi con contenuto identico → **entrambi** gli eventi vengono importati.

**Impatto:** un archivio ri-esportato con identificativi rigenerati produrrebbe duplicati logici nel ledger. Non c'è deduplicazione per contenuto semantico (nessun hash, nessuna normalizzazione).

**Perché è un limite e non un difetto:** l'identità dell'evento nel contratto B1-01 è l'`id`; introdurre una deduplica per contenuto cambierebbe la semantica del ledger e richiederebbe una decisione di prodotto. Documentato in `GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md` (sezione `importEvents`).

**Non mitigato in 2.9.0:** nessun percorso UI espone l'import di eventi, quindi l'impatto utente è latente.

## Nota su Autoscuole

Le ADR 0002, 0003, 0004, 0006, 0007 e i documenti `GILDA_AUTOSCUOLE_*` restano nel repository come **materiale di decisione**, non come funzionalità. Con la sospensione di Gilda Autoscuole non vanno implementati workspace, autenticazione, ruoli, sync cloud o dashboard. Rivalutarli è una decisione futura e separata.
