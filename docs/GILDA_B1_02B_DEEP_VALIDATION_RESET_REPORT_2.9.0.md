# Gilda 2.9.0 — B1-02b Deep Validation & Reset Integrity

**Esito:** **READY FOR INDEPENDENT RE-AUDIT**
**Data:** 21 dicembre 2026
**Branch:** `feature/increment-a-2.9.0`
**HEAD iniziale:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`
**HEAD finale:** `9a27246b2d5c57e045f9213bb4aee19c032060d4` — nessun commit creato

---

## 1. Controlli preliminari

| Verifica | Esito |
|---|---|
| Branch | `feature/increment-a-2.9.0` |
| HEAD | `9a27246b2d5c57e045f9213bb4aee19c032060d4` |
| HEAD atteso | Corrisponde |
| Working tree iniziale | B1-02 + B1-02a + documentazione non committata |
| Working tree finale | B1-02 + B1-02a + B1-02b + report |
| Modifiche preesistenti | Preservate |
| Commit / push / merge / deploy | Nessuno |
| B1-03 | Non iniziato |

Documentazione letta:

- `docs/GILDA_POST_B1_02_INDEPENDENT_AUDIT_2.9.0.md`
- `docs/GILDA_B1_02_IMPLEMENTATION_REPORT_2.9.0.md`
- `docs/GILDA_B1_02A_P0_REMEDIATION_REPORT_2.9.0.md`
- `docs/GILDA_POST_B1_02A_INDEPENDENT_AUDIT_2.9.0.md`
- `docs/GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md`
- `docs/GILDA_B1_01_TRACEABILITY_2.9.0.md`
- `docs/GILDA_B1_01_IMPLEMENTATION_PLAN_2.9.0.md`
- `docs/GILDA_B1_01A_DECISION_CLOSURE_2.9.0.md`

---

## 2. File modificati

Codice:

| File | Intervento |
|---|---|
| `assets/js/core/storage.js` | Validazione profonda dello stato; validazione import; protezione versione backup |
| `assets/js/storage/local-repository.js` | `validateBackup` condiviso con `importText`; codice `UNSUPPORTED_VERSION`; reset all con device failure |
| `assets/js/views/settings-backup.js` | Messaggio UI per reset all parziale con device non rimosso |

Test:

| File | Intervento |
|---|---|
| `tests/repository-semantics.test.js` | 7 test B1-02b per P0-01R, P0-02R e P0-04R |
| `tools/e2e.mjs` | Terzo caso E2E reset: device ID non rimosso |

Report:

- `docs/GILDA_B1_02B_DEEP_VALIDATION_RESET_REPORT_2.9.0.md`

Non sono stati modificati banca domande, contenuti, quiz, scenari, esami, statistiche, manifest, service worker, versioni, workflow o dipendenze.

---

## 3. P0-01R — Validazione profonda dello stato

### 3.1 Root cause

La validazione B1-02a controllava solo la presenza delle sezioni top-level. `normalizeState` continuava a trasformare valori annidati invalidi nei default:

```js
repository.update((state) => {
  state.profile.name = 123;
  state.lessons.L01 = { status: 'boh' };
});
```

Risultato precedente:

```text
profile.name = ''
lessons.L01.status = 'started'
lastError = null
```

I dati validi precedenti venivano persi.

### 3.2 Soluzione

In `assets/js/core/storage.js` è stata introdotta `validateState(value)`, che restituisce un elenco di errori e viene eseguita **prima** di `normalizeState`.

Campi e vincoli verificati:

- `profile.name` stringa;
- `profile.onboarded` booleano;
- `settings.theme` in `auto|light|dark`;
- `settings.dailyGoal` numero 1–100;
- `settings.motivational` booleano;
- `lessons` oggetto; ogni voce richiede `status` in `started|done`; `scroll` opzionale ma, se presente, numero 0–1; date e `activeMs` validi;
- `questionStats` oggetto; ogni voce richiede `seen`, `correct`, `wrong` numerici non negativi; `confidenceCounts`, `confidenceLog`, `srs`, flag e date validate se presenti;
- `scenarioStats` e `topicStats` con metriche numeriche;
- `sessions` array; ogni voce richiede `total` positivo e valida campi numerici, tipo, data, `passed`, `custom`, `topics`;
- `activity` con chiavi data e valori numerici;
- `streak` con `current`/`best` numerici e `lastDay` null o data;
- `favorites.lessons` e `favorites.signs` array di stringhe;
- `flags`, `meta`, `createdAt`, `updatedAt` e `version` validati quando presenti;
- proprietà sconosciute consentite, per rispettare B1-01a.

`store.update` e `store.replace` ora:

1. clonano/ricevono il candidato;
2. eseguono `validateState`;
3. se ci sono errori lanciano `VALIDATION_ERROR` con `details.errors`;
4. non chiamano `normalizeState`;
5. non modificano lo stato precedente;
6. non notificano i subscriber;
7. non persistono.

La callback continua a ricevere una copia isolata del draft: una mutazione invalida non tocca lo stato corrente.

### 3.3 Test

- `profile.name = 123`;
- `lessons.L01.status = 'boh'`;
- `lessons.L01` senza `status`;
- `profile` senza `onboarded`;
- `favorites.lessons = [1]`;
- `activity` con valore numerico errato;
- mutazione multipla con un campo valido e uno invalido;
- cancellazione di `lessons` o `profile` in un update;
- `replace()` formalmente completo ma internamente invalido;
- stato legacy valido con `profile`, `questionStats`, `sessions`, `lessons`;
- update valido successivo.

Per ogni caso invalido: stato identico, zero notifiche, `VALIDATION_ERROR`, `lastError` valorizzato.

**Stato: FIXED AND TESTED**

---

## 4. P0-02R — Import di backup strutturalmente incompleti

### 4.1 Root cause

`store.importText` accettava qualsiasi oggetto con una chiave nota. `validateBackup` accettava qualsiasi oggetto con `app` corretto e `state` object. Un backup come:

```js
{ app: 'gilda-drive-license', state: { lessons: {} } }
```

veniva importato con `ok:true`, cancellando i progressi.

### 4.2 Soluzione

`validateState` è riutilizzata da:

- `store.importText`, prima di `normalizeState`;
- `LocalRepository.validateBackup`, prima di dichiarare il backup valido.

`store.importText` ora rifiuta lo stato invalido con `IMPORT_ERROR` e non modifica né lo stato né lo storage.

`validateBackup` restituisce `IMPORT_ERROR` per uno stato strutturalmente invalido e `UNSUPPORTED_VERSION` per una versione stato non supportata.

`LocalRepository.importData` preserva il codice `UNSUPPORTED_VERSION` invece di convertirlo in `IMPORT_ERROR`.

### 4.3 Test

Sono coperti:

- backup completo valido;
- backup legacy/minimo valido con campi opzionali assenti;
- `state` mancante;
- `state: {}`;
- `state: {lessons:{}}`;
- `profile` mancante;
- proprietà annidata mancante (`profile.onboarded`);
- tipo errato (`profile.name = 123`);
- versione non supportata;
- import valido dopo i rifiuti.

Per ogni backup invalido:

- `validateBackup` restituisce `ok:false`;
- `importData` restituisce `ok:false`;
- stato precedente identico;
- storage precedente identico;
- zero notifiche;
- `lastError` valorizzato.

Verifica browser reale: import di `{app, state:{lessons:{}}}` con progressi `Prima/L01` → `ok:false`, stato invariato, storage invariato, dopo reload `Prima/L01`.

**Stato: FIXED AND TESTED**

---

## 5. P0-04R — reset all e device ID

### 5.1 Root cause

`reset('all')` calcolava `deviceRemoved`, ma non lo includeva in `ok`:

```js
ok: events.eventsCleared && !store.lastPersistError
```

Se `removeItem('gdl.device.v1')` falliva, il risultato era comunque `ok:true` e `lastError` restava null.

### 5.2 Soluzione

In `reset('all')`:

- la rimozione del device è gestita esplicitamente;
- se fallisce, `ok:false`;
- `lastError` viene valorizzato con `STORAGE_UNAVAILABLE` e `details.operation = 'reset-device'`;
- il risultato espone `deviceRemoved:false` e `deviceError`;
- `stateReset:true` ed `eventsCleared` restano espliciti, perché stato ed eventi possono essere già stati cancellati: l’esito è parziale, non “nulla è cambiato”;
- la banca contenuti non viene toccata.

La UI `settings-backup.js` ora distingue anche `deviceRemoved:false` e mostra:

> Progressi ed eventi azzerati, ma il device ID non è stato rimosso. Il reset non è completo: ricarica solo dopo aver risolto il problema.

Non esegue reload.

### 5.3 Test

- reset all completamente riuscito;
- device rimosso;
- `removeItem` che restituisce esito falso;
- `removeItem` che lancia;
- device ID ancora presente sul fallimento;
- `ok:false`;
- `lastError` valorizzato;
- `stateReset:true` ed `eventsCleared:true` nel risultato parziale;
- UI senza reload e con messaggio device;
- banca contenuti non coinvolta.

**Stato: FIXED AND TESTED**

---

## 6. Protezione P0-03

P0-03 è rimasto invariato. La suite B1-02a continua a coprire:

- append riuscito;
- append fallito;
- errore seguito da update riuscito;
- fallimento intermedio;
- flush con scritture pendenti;
- flush successivi;
- append con eccezione;
- conteggio `persisted`;
- `lastError` evento non cancellato da update di stato.

Tutti i test P0-03 sono passati nella suite finale. Non sono state introdotte modifiche alla coda o al ledger.

---

## 7. Compatibilità legacy

Verificato:

- `replace` con stato legacy valido `profile` + `questionStats` + `sessions` + `lessons` → accettato;
- `importData` con backup minimo valido e `scenarioStats`/`topicStats`/`settings`/`activity`/`streak`/`favorites`/`flags`/`meta` assenti → accettato e normalizzato;
- `normalizeState` continua a migrare lo stato 2.0.2 senza `scenarioStats`;
- backup completo `exportData` → `validateBackup` ok;
- `importText`/`importData` di un backup completo → ok;
- `replace` con stato normalizzato corrente → ok.

Non viene applicato un default a `profile`, `questionStats` o `sessions` mancanti: sono le chiavi minime richieste per riconoscere uno stato Gilda.

---

## 8. Verifiche finali

| Verifica | Risultato |
|---|---|
| `npm test` | **247/247 passati** |
| `npm run test:e2e` | **16/16 passati** |
| `npm run build` | **1171 file, 24 MB in `dist/`** |
| `git diff --check` | Pulito |
| Isolamento Individual | Nessun `packages/`, `tests/`, `docs/`, `apps/` |
| Supabase / auth / workspace / Autoscuole | Nessun riferimento nel bundle |
| Manifest / service worker / versioni | Non modificati |
| Nuove dipendenze | Nessuna |
| Verifica browser reale import malformato | Stato e storage preservati |
| Verifica P0-03 | Tutti i test verdi |

Test B1-02b aggiunti:

1. `P0-01R update rifiuta modifiche annidate invalide senza normalizzarle`
2. `P0-01R replace accetta uno stato legacy valido e stato normalizzato`
3. `P0-02R validateBackup e importData rifiutano stati incompleti senza toccare storage o subscriber`
4. `P0-02R un backup minimo con campi opzionali assenti resta valido`
5. `P0-04R reset all segnala il fallimento della rimozione device come esito parziale`
6. `P0-04R reset all riuscito rimuove il device e conserva un risultato positivo`
7. `P0-04R reset all con removeItem che lancia resta un fallimento parziale`

E2E: `reset: la UI non dichiara successo se result.ok è false` copre anche `deviceRemoved:false`.

---

## 9. Limitazioni residue

Non affrontate in B1-02b:

- journal/recovery e atomicità cross-store (B1-05/B1-06);
- sincronizzazione cross-tab;
- envelope canonico completo, checksum e backup v2;
- `listEvents`/`countEvents` filtri e ordinamento;
- atomicità batch `importEvents`;
- `reset('events')` fallito non valorizza `lastError` (P1 già noto);
- `reset('all')` non espone una UI dedicata: il messaggio device è predisposto per un risultato `scope:'all'`, mentre l’attuale pulsante UI usa il reset legacy;
- campi sconosciuti consentiti dalla validazione ma ancora scartati da `normalizeState` (compatibilità B1-01a, non P0).

La validazione non tenta di rendere atomico ciò che non lo è: in caso di reset device fallito il risultato dichiara esplicitamente l’esito parziale.

---

## 10. Stato dei finding

| Finding | Stato |
|---|---|
| P0-01R — validazione profonda | **FIXED AND TESTED** |
| P0-02R — import strutturalmente incompleto | **FIXED AND TESTED** |
| P0-04R — reset all e device ID | **FIXED AND TESTED** |
| P0-03 — protezione regressione | **FIXED, PRESERVED AND TESTED** |

---

## 11. Conclusione

P0-01R, P0-02R e P0-04R sono corretti, coperti da test unitari, test E2E e una verifica browser reale. P0-03 resta risolto.

**READY FOR INDEPENDENT RE-AUDIT.**

Nessun commit, push, pull, merge, rebase, cherry-pick, PR, deploy o modifica alla produzione è stato eseguito. B1-03 non è stato iniziato.
