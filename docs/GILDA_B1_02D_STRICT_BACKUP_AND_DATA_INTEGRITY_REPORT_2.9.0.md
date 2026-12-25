# Gilda 2.9.0 — B1-02d Strict Backup and Data Integrity Report

**Esito:** **READY FOR INDEPENDENT RE-AUDIT**
**Data:** 21 dicembre 2026
**Branch:** `feature/increment-a-2.9.0`
**HEAD iniziale e finale:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`

---

## 1. Stato iniziale e integrità del working tree

| Verifica | Esito |
|---|---|
| Branch | `feature/increment-a-2.9.0` |
| HEAD | `9a27246b2d5c57e045f9213bb4aee19c032060d4` |
| HEAD atteso | Corrisponde |
| Working tree | B1-02 + B1-02a + B1-02b + B1-02c + B1-02d |
| Modifiche preesistenti | Preservate |
| Commit / push / PR / merge / rebase / deploy | Nessuno |
| B1-03 / B1-04 | Non iniziati |

Nessun reset, clean, stash o scarto di lavoro è stato eseguito. Il working tree precedente è rimasto intatto.

---

## 2. Evidenza storica dei formati di backup

Ho ispezionato l'implementazione originale, non soltanto il test sintetico:

```bash
git show a7e3cb2:assets/js/core/storage.js   # 2.0.2
git show 10977ad:assets/js/core/storage.js   # 2.7.1
```

Entrambe le versioni hanno:

- `defaultState()` con `version`, `createdAt`, `updatedAt`;
- `exportData()` con `{ app, version, exportedAt, state }`;
- uno stato esportato che contiene già i tre metadati obbligatori.

Anche 2.8.2 e il contratto B1-01a usano lo stesso schema.

Il fixture del vecchio test `i backup 2.7.1 restano importabili` era incompleto: rappresentava un payload legacy *sintetico*, non un backup realmente prodotto da 2.7.1. Il fixture è stato corretto aggiungendo i metadati che il codice storico esportava davvero.

**Conclusione storica:** non esiste un formato storico genuino senza metadati. Non c'è un marcatore legacy affidabile da usare per distinguere un 2.7.1 reale da un moderno incompleto: entrambi, se privi di metadati, sono ambigui. La scelta corretta è quindi **rifiutare** i payload ambigui e non introdurre una migrazione euristica.

Le prove storiche complete sono in:

- `assets/js/core/storage.js` attuale;
- `tests/repository.test.js` fixture 2.7.1 corretta;
- commit `a7e3cb2` e `10977ad`.

---

## 3. Legacy migration design

### Decisione

La migrazione automatica `migrateLegacyState` è stata **rimossa**.

Non esiste più alcuna ricostruzione automatica di `version`, `createdAt` o `updatedAt` basata sull'assenza dei metadati o su `exportedAt`.

### Regola attuale

- backup con tutti i metadati → validato normalmente;
- backup con uno o più metadati mancanti → `IMPORT_ERROR`;
- backup con metadati invalidi → `IMPORT_ERROR`;
- backup con `exportedAt` invalido → `IMPORT_ERROR`;
- nessun backup ambiguo viene accettato come legacy.

### Perché non c'è un percorso legacy esplicito

Il percorso esplicito sarebbe necessario solo se esistessero backup storici genuini privi di metadati. L'ispezione dei commit 2.0.2 e 2.7.1 dimostra il contrario. Un percorso esplicito per un formato che non è mai esistito aggiungerebbe una superficie di attacco senza beneficio.

I test 8–11 del mandato (migrazione esplicita richiesta/non richiesta/annullamento) non sono applicabili: non esiste un formato legacy ambiguo da migrare. Il test corrispondente verifica invece il rifiuto deterministico.

---

## 4. Modifiche per finding

### P0-02R-B — Migrazione legacy deterministica

**Stato: FIXED AND TESTED**

- rimosso `migrateLegacyState`;
- rimosso `LEGACY_STATE_MODERN_KEYS`;
- rimossi i warning di migrazione automatica;
- `validateBackup`, `importText`, `importData` rifiutano ogni stato incompleto;
- il fixture 2.7.1 reale è ora canonico con metadati;
- un payload ambiguo con sole chiavi core viene rifiutato.

Test:

- backup 2.7.1 autentico con metadati → importabile;
- backup legacy sintetico senza metadati → rifiutato;
- moderno incompleto con struttura core → rifiutato.

### P1-01R-D / P1-02R-C — Date

**Stato: FIXED AND TESTED**

Implementata `isDateString` rigorosa e `isDateOnly` per le date senza orario.

### P1-X1 — Campi sconosciuti annidati

**Stato: FIXED AND TESTED**

Validazione ricorsiva per ogni sezione canonica.

### P1-X2 — Estensioni JSON-safe

**Stato: FIXED AND TESTED**

`extensions` accetta solo JSON data; `Date`, `Map`, `Set`, `RegExp`, funzioni, `undefined`, `BigInt`, simboli, `NaN`, `Infinity` e riferimenti ciclici sono rifiutati.

### P1-02R-D — Warning UI

**Stato: FIXED AND TESTED per i warning disponibili**

La migrazione automatica non esiste più. I warning di import (per esempio campi top-level non riconosciuti) vengono propagati da `importData` e mostrati nella UI con toast `warn`; non vengono nascosti da un generico messaggio di successo.

### P2-X3 — unknownKeys

**Stato: FIXED AND TESTED**

`validateBackup` riporta:

- campi top-level del backup;
- campi top-level dello stato;
- percorsi annidati sconosciuti;
- distingue i metadati mancanti, che non sono unknownKeys.

---

## 5. Validazione date

Formato accettato per timestamp:

```text
YYYY-MM-DDTHH:mm:ss[.S[S[S]]]Z
```

Regole:

- anno, mese, giorno reali;
- anni bisestili;
- febbraio 28/29;
- mesi da 1 a 12;
- giorni da 1 al massimo del mese;
- ore 00–23;
- minuti 00–59;
- secondi 00–59;
- millisecondi 0–999;
- timezone `Z` obbligatoria.

Formato accettato per date senza orario (`activity`, `streak.lastDay`):

```text
YYYY-MM-DD
```

Sono rifiutati:

```text
2026-02-30T00:00:00.000Z
2026-04-31T00:00:00.000Z
2026-13-01T00:00:00.000Z
2026-01-00T00:00:00.000Z
2026-01-01T24:00:00.000Z
2026-01-01T00:60:00.000Z
2026-01-01T00:00:60.000Z
2026-01-01T00:00:00+00:00
2026-01-01
```

Sono accettati:

```text
2026-01-01T00:00:00.000Z
2024-02-29T23:59:59.999Z
2026-12-31T12:30:45Z
```

La validazione è applicata a:

- `createdAt`;
- `updatedAt`;
- `exportedAt`;
- `meta.lastOpen`;
- date delle lezioni;
- `lastSeen` di domande, scenari e argomenti;
- date SRS;
- `sessions[].at`;
- date della cronologia confidence;
- chiavi `activity`;
- `streak.lastDay`.

`normalizeState` usa fallback sicuri per date non valide e non le reinserisce nel nuovo stato persistito.

---

## 6. Validazione ricorsiva dello schema

Sono state definite whitelist esplicite per:

| Struttura | Chiavi consentite |
|---|---|
| `profile` | `name`, `onboarded` |
| `settings` | `theme`, `dailyGoal`, `motivational` |
| `lessons[id]` | `status`, `scroll`, `completedAt`, `startedAt`, `activeMs`, `updatedAt` |
| `questionStats[id]` | `seen`, `correct`, `wrong`, `lastCorrect`, `lastSeen`, `flagged`, `confidenceCounts`, `confidenceLog`, `slowCount`, `responseMsTotal`, `responseCount`, `srs` |
| `confidenceCounts` | `low`, `medium`, `high` |
| `confidenceLog[]` | `value`, `at` |
| `srs` | `ease`, `intervalDays`, `repetitions`, `lapses`, `dueAt`, `lastReviewedAt`, `lastResponseMs`, `confidence`, `lastConfidence`, `state` |
| `scenarioStats[id]` | `seen`, `correct`, `wrong`, `lastSeen`, `lastCorrect`, `lastChoice` |
| `topicStats[topic]` | `seen`, `correct`, `wrong`, `lastSeen` |
| `sessions[]` | `id`, `type`, `custom`, `mode`, `at`, `total`, `correct`, `wrong`, `unanswered`, `passed`, `durationMs`, `topics`, `maxErrors` |
| `activity[day]` | `questions`, `lessons`, `minutes` |
| `streak` | `current`, `best`, `lastDay` |
| `favorites` | `lessons`, `signs` |
| `flags` | `importCount`, `installHintDismissed`, `lastBank` |
| `meta` | `lastOpen`, `version` |
| `extensions` | JSON-safe arbitrario |

Collezioni a chiave dinamica:

- `lessons`: ID lezione dinamico, valore con schema lesson;
- `questionStats`: ID domanda dinamico, valore con schema question stat;
- `scenarioStats`: ID scenario dinamico;
- `topicStats`: topic dinamico;
- `activity`: data ISO calendariale dinamica;
- `sessions[].topics`: topic dinamico con conteggio numerico.

I campi sconosciuti annidati producono `VALIDATION_ERROR`; non vengono eliminati silenziosamente.

`maxErrors` delle sessioni personalizzate, già generato dall'applicazione, è ora preservato da `normalizeState` invece di essere scartato.

---

## 7. JSON-safe extensions

Accettati:

- `null`;
- stringhe;
- booleani;
- numeri finiti;
- array di valori JSON-safe;
- oggetti con prototipo `Object.prototype` o `null`, contenenti valori JSON-safe.

Rifiutati:

- `Date`;
- `Map`;
- `Set`;
- `RegExp`;
- funzioni;
- `undefined`;
- `BigInt`;
- simboli;
- `NaN`;
- `Infinity`;
- riferimenti ciclici;
- istanze non plain;
- qualsiasi altro valore non serializzabile.

Inoltre:

- `normalizeState` clona `extensions`;
- l'oggetto originale passato a `update` non è condiviso con lo stato interno;
- `repository.state` restituisce una copia difensiva;
- export/import conserva la struttura JSON-safe;
- mutazioni successive dell'oggetto sorgente o dello snapshot non modificano lo stato del repository.

Testato con array, oggetti annidati, `null`, export/import e mutazione dello snapshot.

---

## 8. UI warning

`importData` propaga i warning di `validateBackup`.

`settings-backup.js`:

- import normale senza warning → messaggio di successo standard;
- import con warning → toast `warn` che elenca i campi non importati;
- import fallito → errore, nessun reload;
- nessun percorso silenzioso.

Test E2E reale:

```text
✓ import: warning visibile nella UI
```

Non esiste più una migrazione legacy automatica da segnalare. Se in futuro verrà introdotta una migrazione esplicita, il percorso UI dovrà mostrare conferma e warning dedicati; la UI attuale è già predisposta a mostrare `result.warnings`.

---

## 9. unknownKeys

`collectUnknownKeys` riporta in modo deterministico:

- campi top-level del backup non riconosciuti;
- campi top-level dello stato non riconosciuti;
- percorsi annidati sconosciuti, per esempio `state.profile.foo`;
- non riporta i metadati mancanti come se fossero campi sconosciuti.

Il risultato include anche `warnings` espliciti: i campi top-level non riconosciuti non vengono importati.

Categorie riconosciute:

- `app`, `version`, `exportedAt`, `state`, `events`;
- envelope v2: `backupFormat`, `backupVersion`, `kind`, `product`, `stateVersion`, `eventSchemaVersion`, `appVersion`, `contentVersion`, `eventsIncluded`, `eventCount`, `meta`.

---

## 10. Assessment P2/P3

### A. `stateReset` e persistenza

**FIXED AND TESTED**

Il risultato di reset include ora:

- `stateReset`: reset in memoria;
- `statePersisted`: persistenza riuscita;
- `eventsCleared`;
- `deviceRemoved`.

Un reset con persistenza fallita restituisce `ok:false` e `statePersisted:false`, senza fingere un successo completo.

### B. Mutable `repository.state`

**FIXED AND TESTED**

`repository.state` restituisce una copia difensiva tramite `cloneState`.

La mutazione dello snapshot non altera lo stato interno né bypassa la validazione. `store.state` resta l'API low-level con il contratto esistente “caller MUST NOT mutate”; il percorso pubblico del repository è ora sicuro.

### C. LocalStorage load normalization

**PARTIALLY FIXED**

`createStore` ora:

- valida lo stato caricato;
- espone `loadWarnings`;
- preserva i campi top-level sconosciuti in `extensions.__legacyUnknownTopLevel`;
- usa fallback sicuri per date non valide;
- non elimina silenziosamente i campi top-level sconosciuti.

I campi sconosciuti annidati vengono segnalati in `loadWarnings` ma, se lo stato è invalido, `normalizeState` applica le regole canoniche. Non c'è ancora una migrazione completa dei dati annidati invalidi; è un residuo P2, non un percorso di import o update.

### D. Deferred

Restano deferred senza dipendenza diretta:

- import completo di stato + event ledger (B1-06);
- journal e recovery B1-05;
- cross-tab synchronization;
- checksum/envelope canonico v2;
- backend/cloud sync;
- `packages/progress-engine/backup.js` non è usato dal runtime Individual ed è parte del percorso B1-05.

---

## 11. Test e risultati

| Comando | Risultato |
|---|---|
| `npm test` | **262/262 passati** |
| `npm run test:e2e` | **18/18 passati** |
| `npm run build` | **1171 file, 24 MB in `dist/`** |
| `git diff --check` | Pulito |

Test B1-02d aggiunti o aggiornati:

- date valide, bisestili, febbraio 30, aprile 31, mese 13,
  giorno zero, ore/minuti/secondi invalidi, timezone non `Z`,
  date-only, valori non stringa;
- `update`, `replace`, `validateState`, `validateBackup`,
  `importData`, `importText`;
- campi sconosciuti in profile, settings, lesson, questionStat,
  session, meta, scenarioStats, topicStats, activity, streak,
  favorites, flags, srs, confidenceCounts, confidenceLog;
- `extensions` JSON-safe e non JSON-safe;
- ciclo, mutazione esterna, snapshot, export/import;
- load con unknown top-level e `loadWarnings`;
- `unknownKeys` top-level, stato, nested e metadati mancanti;
- fixture 2.7.1 reale con metadati;
- backup ambiguo senza metadati;
- `statePersisted`;
- UI warning.

Test E2E esistenti preservati: route, responsive, accessibilità,
lezioni, quiz, reset, import failure, esame, scenari, esame custom,
progressi, PWA offline, performance.

---

## 12. Compatibilità Individual 2.8.2

- stati 2.8.2 completi restano validi;
- il fixture 2.7.1 autentico con metadati resta importabile;
- `normalizeState` continua a gestire i dati 2.0.2 per le sezioni mancanti;
- non viene fabbricato alcun metadato per un backup moderno incompleto;
- nessun progresso dei test di compatibilità è andato perso;
- nessun reset inatteso.

---

## 13. Limiti residui

1. `store.state` è ancora l'API low-level mutabile; il contratto B1-01a richiede al chiamante di non mutarlo. `repository.state` è ora una snapshot difensiva.
2. I campi sconosciuti annidati nello stato localStorage invalido vengono segnalati ma normalizzati; non vengono ricostruiti in una struttura canonica separata. È un residuo P2.
3. `packages/progress-engine/backup.js` non è usato dal runtime Individual; il suo percorso legacy appartiene a B1-05.
4. Import completo stato+eventi, journal, recovery, cross-tab e checksum restano B1-05/B1-06.
5. `loadWarnings` è disponibile all'API ma non ancora visualizzato in una schermata UI dedicata.

---

## 14. Classificazione finale

| Finding | Stato |
|---|---|
| P0-02R-B migrazione legacy deterministica | **FIXED AND TESTED** |
| P0-01R-A/B metadati obbligatori | **FIXED AND TESTED** |
| P1 date ISO/calendariali | **FIXED AND TESTED** |
| P1 unknown nested fields | **FIXED AND TESTED** |
| P1 JSON-safe extensions | **FIXED AND TESTED** |
| P1 warning UI | **FIXED AND TESTED** |
| P2 unknownKeys | **FIXED AND TESTED** |
| P2 `stateReset` persistenza | **FIXED AND TESTED** |
| P2 mutable `repository.state` | **FIXED AND TESTED** |
| P2 localStorage load | **PARTIALLY FIXED** |
| P0-03 append/flush | **FIXED, PRESERVED AND TESTED** |
| P0-04 reset | **FIXED, PRESERVED AND TESTED** |

---

## 15. Conferma finale

- Branch: `feature/increment-a-2.9.0`
- HEAD: `9a27246b2d5c57e045f9213bb4aee19c032060d4`
- Nessun commit, push, PR, merge, rebase o deploy.
- B1-03 **non iniziato**.
- B1-04 **non iniziato**.
- Working tree preesistente preservato.

**READY FOR INDEPENDENT RE-AUDIT.**
