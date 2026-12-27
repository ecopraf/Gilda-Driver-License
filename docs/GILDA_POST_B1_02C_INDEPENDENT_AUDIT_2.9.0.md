# Gilda 2.9.0 — Fourth Independent Audit post B1-02c

**Esito:** **REJECT — B1-03 BLOCKED**
**Data:** 21 dicembre 2026
**Branch:** `feature/increment-a-2.9.0`
**HEAD:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`

---

## 1. Repository state and working-tree integrity

| Verifica | Esito |
|---|---|
| Branch | `feature/increment-a-2.9.0` |
| HEAD | `9a27246b2d5c57e045f9213bb4aee19c032060d4` |
| HEAD atteso | Corrisponde |
| Working tree | B1-02 + B1-02a + B1-02b + B1-02c |
| Modifiche preesistenti | Preservate |
| Commit / push / merge / deploy | Nessuno |
| B1-03 | Non iniziato |

Il working tree contiene le modifiche precedenti e il report B1-02c. L'audit ha creato soltanto:

`docs/GILDA_POST_B1_02C_INDEPENDENT_AUDIT_2.9.0.md`

Nessun file applicativo, test o configurazione è stato modificato durante l'audit.

---

## 2. Documentation reviewed

- `docs/GILDA_POST_B1_02B_INDEPENDENT_AUDIT_2.9.0.md`
- `docs/GILDA_B1_02C_CONTRACT_INTEGRITY_REMEDIATION_REPORT_2.9.0.md`
- `docs/GILDA_B1_02B_DEEP_VALIDATION_RESET_REPORT_2.9.0.md`
- `docs/GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md`
- `docs/GILDA_B1_01_TRACEABILITY_2.9.0.md`
- `docs/GILDA_B1_01A_DECISION_CLOSURE_2.9.0.md`
- `docs/GILDA_B1_02_IMPLEMENTATION_REPORT_2.9.0.md`
- precedenti report B1-02a/B1-02b

La specifica B1-01a §A.7 è stata usata come contratto autorevole per campi sconosciuti, estensioni e conservazione dei dati.

---

## 3. Code inspected

### Core state

- `assets/js/core/storage.js`
  - `defaultState`
  - `normalizeState`
  - `validateState`
  - `validateExtensionValue`
  - `migrateLegacyState`
  - `createStore`
  - `update`
  - `replace`
  - `importText`
  - `removeKey`
  - `exportData`

### Repository

- `assets/js/storage/local-repository.js`
  - `validateBackup`
  - `importData`
  - `reset`
  - `clearEventStore`
  - `markEventClearFailure`
  - `flush`

### UI/tests/build

- `assets/js/views/settings-backup.js`
- `tests/repository-semantics.test.js`
- `tools/e2e.mjs`
- `docs/GILDA_B1_02C_CONTRACT_INTEGRITY_REMEDIATION_REPORT_2.9.0.md`
- bundle `dist/`

---

## 4. P0-01R — LearningState mandatory metadata

### 4.1 Verified fixed cases

Indipendentemente dai test, il codice e le sonde confermano:

- `delete state.version` → `VALIDATION_ERROR`;
- `delete state.createdAt` → `VALIDATION_ERROR`;
- `delete state.updatedAt` → `VALIDATION_ERROR`;
- `version: 2` → rifiuto;
- `createdAt: 'non-una-data'` → rifiuto;
- `updatedAt: null` → rifiuto;
- `replace` con metadati mancanti → rifiuto.

Per ogni rifiuto:

- stato precedente invariato;
- zero notifiche subscriber;
- `lastError` valorizzato;
- storage invariato quando applicabile.

Riproduzione:

```js
repository.update((state) => {
  delete state.createdAt;
  delete state.version;
});
```

Risultato: `VALIDATION_ERROR`, stato invariato, nessuna notifica.

**Stato: FIXED per presenza e tipo dei metadati.**

### 4.2 Residual: date validation insufficient — P1

`isDateString` usa soltanto:

```js
typeof value === 'string' && Number.isFinite(Date.parse(value))
```

Sonde:

```text
createdAt = '2026-02-30T00:00:00.000Z'
validateState → accettato
update → accettato
validateBackup → accettato
importData → accettato
```

`Date.parse('2026-02-30...')` restituisce un timestamp valido (rolling al 2 marzo), quindi una data di calendario impossibile viene accettata.

Anche `exportedAt` legacy con `'2026-02-30...'` viene usato per la migrazione.

**P1-01R-D:** validazione date non strettamente ISO/calendariale.

### 4.3 Stato P0-01R

**PARTIALLY FIXED**

- Metadati obbligatori e valori strutturalmente invalidi: FIXED.
- Date di calendario impossibili: **NOT FIXED** (P1).
- Proprietà sconosciute annidate: vedi P1 sotto.

---

## 5. P0-02R — Backup validation and import

### 5.1 Verified fixed cases

- backup completo valido;
- `state` mancante;
- `state: {}`;
- `state: {lessons:{}}`;
- `profile` mancante;
- `profile.onboarded` mancante;
- `profile.name = 123`;
- `version`, `createdAt`, `updatedAt` mancanti;
- metadati con tipo errato;
- `state` con proprietà top-level sconosciuta;
- import fallito con stato, storage e subscriber invariati;
- `importText` fallisce;
- `validateBackup` fallisce;
- `lastError` coerente.

### 5.2 Critical residual: legacy migration accepts a modern core-only incomplete backup — P0

La migrazione B1-02c è:

```text
tutti e tre i metadati assenti
+ exportedAt valido
+ nessuna chiave moderna
  (scenarioStats, topicStats, activity, streak,
   favorites, flags, meta, extensions)
```

Un backup moderno incompleto con sole chiavi core:

```js
{
  app: 'gilda-drive-license',
  version: 1,
  exportedAt: '2026-12-20T10:00:00.000Z',
  state: {
    profile: { name: 'Modern', onboarded: true },
    settings: { theme: 'dark', dailyGoal: 20, motivational: false },
    lessons: { L01: { status: 'done', scroll: 1 } },
    questionStats: { Q1: { seen: 1, correct: 1, wrong: 0 } },
    sessions: []
  }
}
```

viene accettato da `validateBackup` e importato da `importData`, con:

```text
ok:true
warning: "Backup legacy senza metadati..."
createdAt ricreato da exportedAt
```

Questo è proprio un moderno incompleto senza i tre metadati: la sola assenza delle chiavi moderne non lo distingue dal legacy 2.7.1. La migrazione è quindi troppo ampia rispetto al requisito:

> “A modern incomplete backup must never be accepted as legacy.”

Il caso è anche un conflitto reale con il test 2.7.1 esistente: senza un marcatore legacy esplicito, i due formati sono indistinguibili.

**P0-02R-B:** migrazione legacy ambigua che accetta moderni incompleti. È necessario un criterio deterministico aggiuntivo — per esempio un marcatore/versione legacy esplicito — oppure rifiutare i metadati mancanti e gestire il 2.7.1 con un percorso separato documentato.

### 5.3 Invalid JSON/date migration

`exportedAt: '2026-02-30...'` viene accettato come data valida e migrato. Il backup non viene rifiutato.

**P1-02R-C:** migrazione con `exportedAt` calendarialmente invalido.

### 5.4 Warning exposure

`store.importText` e `LocalRepository.importData` restituiscono `warnings`.

La UI `settings-backup.js` mostra soltanto:

```text
Progressi importati. Ricarico l’app…
```

e ignora `result.warnings`. La migrazione è quindi esposta al chiamante API, ma non all’utente.

**P1-02R-D:** warning di migrazione non mostrato nella UI.

### 5.5 Stato P0-02R

**PARTIALLY FIXED**

- Metadati mancanti/invalidi nei casi non-legacy: FIXED.
- Migrazione legacy troppo ampia: **NOT FIXED** (P0).
- Date legacy invalide: **NOT FIXED** (P1).
- Warning UI: **NOT FIXED** (P1).

---

## 6. P1 — Unknown fields and extensions

### 6.1 Verified fixed cases

- proprietà top-level sconosciuta in `update` → rifiuto;
- proprietà top-level sconosciuta in `importData` → rifiuto;
- `unknownKeys` riporta la proprietà top-level sconosciuta;
- `extensions` valido sopravvive a `update`;
- `extensions` valido sopravvive a `replace`;
- `extensions` valido sopravvive a export/import;
- dati annidati e array conservati;
- `extensions: []` rifiutato;
- valore annidato `undefined` rifiutato;
- ciclo in `extensions` rifiutato.

### 6.2 Residual: nested unknown fields accepted and silently dropped — P1

Esempio:

```js
repository.update((state) => {
  state.profile.foo = 'bar';
});
```

Risultato:

```text
operazione accettata
state.profile === { name: '', onboarded: false }
```

Anche:

```js
state.sessions.push({
  id: 'x', type: 'quiz', total: 1, correct: 1,
  custom: true, maxErrors: 7, unknown: 1
});
```

viene accettato e `normalizeState` elimina `maxErrors` e `unknown`.

La policy B1-02c è quindi applicata solo al top-level; i campi sconosciuti annidati possono ancora essere eliminati senza rifiuto né warning.

**P1-X1:** unknown nested fields silently dropped.

### 6.3 Residual: malformed extension values accepted — P1

`extensions` accetta valori che non sono JSON data:

```js
state.extensions = { when: new Date('2026-01-01T00:00:00.000Z') };
state.extensions = { m: new Map([['a', 1]]) };
state.extensions = { s: new Set([1]) };
state.extensions = { r: /x/ };
```

Tutti vengono accettati. In export/import:

- `Date` diventa stringa;
- `Map`, `Set` e `RegExp` diventano `{}`.

Il round trip modifica o perde dati di estensione senza errore.

La validazione dovrebbe accettare solo JSON data: oggetti con prototipo `Object.prototype`/`null`, array, stringhe, numeri finiti, booleani e `null`; oppure convertire esplicitamente in un formato documentato.

**P1-X2:** extension validation non abbastanza stretta; round-trip loss.

### 6.4 Residual: returned state is live — P2

`repository.state` e `store.state` restituiscono lo stato interno. La modifica diretta:

```js
const state = repository.state;
state.extensions.future.x = 99;
```

modifica lo stato interno senza notifica né persistenza.

B1-01a specifica che il chiamante MUST NOT mutare lo stato restituito; pertanto è un rischio contrattuale noto, non una violazione del repository se il contratto viene rispettato. Va però documentato come P2.

### 6.5 Unknown backup envelope keys — P2

`validateBackup` con una proprietà top-level sconosciuta nel backup:

```js
{ app, state, futureField: 1 }
```

restituisce `unknownKeys: []`.

B1-01a §A.7 prevede la segnalazione dei campi sconosciuti del top-level del backup. La segnalazione è incompleta.

**P2-X3:** backup top-level unknown keys non riportate.

### 6.6 Stato P1

**PARTIALLY FIXED**

- top-level unknown policy: FIXED;
- `extensions` valid preservation: FIXED;
- nested unknown fields: **NOT FIXED**;
- non-JSON extension values: **NOT FIXED**.

---

## 7. P0-04R — Reset integrity

### 7.1 Device removal

Verificato:

- rimozione reale → `deviceRemoved:true`;
- `removeItem` che lancia → `false`, `lastError`, device presente;
- `removeItem` che non rimuove → read-back `false`, device presente;
- errore in `getItem` dopo la rimozione → `false`;
- chiave già assente → `true` se `getItem` restituisce `null`;
- `reset all` non dichiara successo se la chiave resta.

Riproduzione:

```text
store.removeItem = () => false
gdl.device.v1 = 'dev-1'

reset({ scope:'all', confirm:true })
→ ok:false
→ deviceRemoved:false
→ gdl.device.v1: 'dev-1'
→ lastError: STORAGE_UNAVAILABLE
```

**Stato: FIXED AND VERIFIED per i casi testati.**

### 7.2 Event clearing

Verificato:

- `clearEventStore` restituisce `ok:false` → `eventsCleared:false`, `lastError`;
- `clearEventStore` lancia → `eventsCleared:false`, `lastError`;
- reset all, events e legacy;
- `stateReset` ed `eventsCleared` restano separati;
- UI non ricarica su `ok:false`;
- `confirm:true` resta obbligatorio.

### 7.3 Residual: state persistence failure and `stateReset`

`stateReset:true` descrive lo stato in memoria, non necessariamente la persistenza. Se `persist()` fallisce:

- `ok:false`;
- `lastError` dello stato;
- `stateReset:true`.

Non è una falsa conferma completa perché `ok:false` e la UI non ricarica, ma il campo può essere interpretato come “reset persistito”. Va documentato come P2.

### 7.4 Stato P0-04R

**FIXED AND VERIFIED** per device e clear eventi; resta P2 sulla semantica di `stateReset`.

---

## 8. P0-03 — Regression audit

Riprodotti/verificati nella suite:

- append riuscito;
- append fallito;
- append fallito seguito da update riuscito;
- fallimento intermedio;
- più eventi riusciti;
- flush con scritture pendenti;
- flush seguito da nuova scrittura;
- due flush consecutivi;
- più errori;
- append con eccezione;
- `persisted`;
- `lastError`;
- ledger errori;
- nessuna regressione introdotta da B1-02c.

**Stato: FIXED, PRESERVED AND VERIFIED.**

---

## 9. Compatibility and isolation

### 2.8.2 / legacy

Verificato:

- stato 2.8.2 completo → valido;
- `normalizeState` migra 2.0.2 senza `scenarioStats`;
- fixture 2.7.1 → importabile tramite migrazione esplicita;
- backup completo → export/import valido;
- dati didattici non modificati;
- nessun reset inatteso nei test di caricamento.

Il conflitto legacy/modern descritto in §5.2 resta aperto.

### Individual build

| Verifica | Esito |
|---|---|
| `dist` senza `packages/` | OK |
| `dist` senza `tests/` | OK |
| `dist` senza `docs/` | OK |
| `dist` senza `apps/` | OK |
| Supabase | Assente |
| Auth / workspace | Assenti |
| Autoscuole runtime | Assente |
| Manifest / service worker / versioni | Non modificati |
| Nuove dipendenze | Nessuna |
| Deployment config | Non modificata |

---

## 10. Test execution

| Comando | Risultato |
|---|---|
| `npm test` | **254/254 passati** |
| `npm run test:e2e` | **17/17 passati** |
| `npm run build` | **1171 file, 24 MB in `dist/`** |
| `git diff --check` | Pulito |

I test B1-02c coprono:

- metadati mancanti/invalidi in `update` e `replace`;
- metadati mancanti in `validateBackup`/`importText`/`importData`;
- migrazione legacy con warning;
- unknown top-level e `extensions`;
- device read-back, errore di lettura, `removeItem` inerte;
- clear eventi fallito o lanciato;
- UI senza successo su import senza `version`.

Non coprono:

- date di calendario impossibili;
- modern core-only incomplete backup accettato come legacy;
- nested unknown fields;
- `Date`/`Map`/`Set`/`RegExp` in `extensions`;
- warning di migrazione nella UI;
- backup top-level unknown keys.

Queste lacune sono state verificate con sonde Node esplicite (§4.2, §5.2, §6.2, §6.3).

---

## 11. Finding classification

### P0

| ID | Evidenza | Impatto |
|---|---|---|
| P0-02R-B | Un backup moderno con sole chiavi core, senza metadati, viene accettato come legacy e importato con `ok:true` | Violazione del requisito “modern incomplete backup must never be accepted as legacy”; migrazione non deterministica |

### P1

| ID | Evidenza |
|---|---|
| P1-01R-D | Date di calendario impossibili (`2026-02-30`) accettate in `validateState`, `update`, `validateBackup`, `importData` |
| P1-02R-C | `exportedAt` legacy invalido accettato e migrato |
| P1-02R-D | Warning di migrazione non esposto nella UI |
| P1-X1 | Unknown nested fields accettati e scartati da `normalizeState` |
| P1-X2 | `Date`/`Map`/`Set`/`RegExp` in `extensions` accettati; export/import perde o cambia dati |

### P2

- `validateBackup` non riporta unknown keys del top-level del backup;
- `stateReset:true` può indicare reset in memoria con persistenza fallita;
- `repository.state` restituisce lo stato interno mutabile (contratto caller MUST NOT mutate);
- `createStore` normalizza silenziosamente unknown top-level provenienti da localStorage;
- `importData` di backup full ignora gli eventi (B1-06);
- journal/recovery, cross-tab, checksum e envelope canonico restano deferred.

### P3

- Messaggi/UX della migrazione legacy possono essere migliorati;
- documentazione delle date ISO e delle estensioni può essere più esplicita.

---

## 12. Previous findings status

| Finding | Stato |
|---|---|
| P0-01R-A/B metadati obbligatori | **FIXED AND VERIFIED** per presenza/tipo; date P1 |
| P0-02R-A metadati nei backup | **PARTIALLY FIXED** — mancanza fissata, migrazione moderna ambigua P0 |
| P1 unknown fields/extensions | **PARTIALLY FIXED** — top-level + valid extensions; nested/malformed P1 |
| P0-04R device read-back | **FIXED AND VERIFIED** |
| P0-04R event clear `lastError` | **FIXED AND VERIFIED** |
| P0-03 event append/flush | **FIXED, PRESERVED AND VERIFIED** |

---

## 13. Verdict

**REJECT — B1-03 BLOCKED.**

Il P0-02R-B è un problema critico: un backup moderno incompleto con sole chiavi core viene accettato come legacy e importato. La migrazione B1-02c non è abbastanza deterministica e non soddisfa “modern incomplete backup must never be accepted as legacy”.

Prima di B1-03 devono essere corretti:

1. distinguere in modo deterministico legacy 2.7.1 da moderno incompleto, oppure richiedere un marcatore/percorso legacy esplicito;
2. validare rigorosamente `createdAt`, `updatedAt` ed `exportedAt` come date ISO calendariali valide;
3. applicare la policy unknown anche ai campi annidati delle sezioni canoniche;
4. rifiutare valori non JSON in `extensions` e verificare il round trip;
5. esporre il warning di migrazione nella UI;
6. riportare le unknown keys del top-level del backup.

Nessuna correzione è stata eseguita durante l'audit. Il working tree è stato preservato; è stato creato solo questo report.
