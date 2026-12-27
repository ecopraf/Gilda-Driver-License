# Gilda 2.9.0 — B1-02c Contract Integrity Remediation

**Esito:** **READY FOR INDEPENDENT RE-AUDIT**
**Data:** 21 dicembre 2026
**Branch:** `feature/increment-a-2.9.0`
**HEAD iniziale:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`
**HEAD finale:** nessun commit creato

---

## 1. Controlli preliminari

| Verifica | Esito |
|---|---|
| Branch | `feature/increment-a-2.9.0` |
| HEAD | `9a27246b2d5c57e045f9213bb4aee19c032060d4` |
| HEAD atteso | Corrisponde |
| Working tree | B1-02 + B1-02a + B1-02b + documentazione preesistente |
| Modifiche preesistenti | Preservate |
| Commit / push / merge / deploy | Nessuno |
| B1-03 | Non iniziato |

Documentazione letta:

- `docs/GILDA_POST_B1_02B_INDEPENDENT_AUDIT_2.9.0.md`
- `docs/GILDA_B1_02B_DEEP_VALIDATION_RESET_REPORT_2.9.0.md`
- `docs/GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md`
- `docs/GILDA_B1_01_TRACEABILITY_2.9.0.md`
- `docs/GILDA_B1_01A_DECISION_CLOSURE_2.9.0.md`
- `docs/GILDA_B1_02_IMPLEMENTATION_REPORT_2.9.0.md`

---

## 2. File ispezionati e modificati

### Modificati in B1-02c

| File | Modifica |
|---|---|
| `assets/js/core/storage.js` | Metadati obbligatori, validazione `extensions`, rifiuto campi sconosciuti top-level, migrazione legacy, read-back `removeKey` |
| `assets/js/storage/local-repository.js` | Migrazione/validazione backup, `unknownKeys`, errori clear eventi nel reset |
| `tests/repository-semantics.test.js` | Test B1-02c e aggiornamento fixture legacy/minime con metadati obbligatori |
| `tools/e2e.mjs` | Test UI per import senza `version` |
| `docs/GILDA_B1_02C_CONTRACT_INTEGRITY_REMEDIATION_REPORT_2.9.0.md` | Questo report |

### Ispezionati, non modificati in B1-02c

- `assets/js/core/learning-service.js`
- `assets/js/events/event-store.js`
- `assets/js/storage/repository-factory.js`
- `assets/js/views/settings-backup.js`
- `packages/repository-contract/index.js`
- Tutti i test preesistenti, la banca dati, i contenuti, le formule statistiche, il manifest e il service worker.

Nessuna dipendenza, versione, manifest, service worker o configurazione di deploy è stata modificata.

---

## 3. Root cause e correzioni

### 3.1 P0-01R-A/B — metadati LearningState

#### Root cause

`LearningState` richiede `version`, `createdAt` e `updatedAt`, ma:

- `STATE_REQUIRED_KEYS` non li includeva;
- `STATE_CANONICAL_KEYS` usato da `update` non li includeva;
- `validateState` accettava valori `undefined` se la proprietà esisteva;
- `normalizeState` ricreava i metadati mancanti, trasformando una mutazione invalida in un successo.

#### Correzione

- `STATE_METADATA_KEYS = ['version','createdAt','updatedAt']`.
- I metadati sono obbligatori in `STATE_REQUIRED_KEYS` e `STATE_CANONICAL_KEYS`.
- `validateState` richiede:
  - `version` numerico uguale a `1`;
  - `createdAt` e `updatedAt` ISO validi;
  - presenza effettiva delle proprietà, non soltanto valori non `undefined`.
- `update` valida il draft con `requireCanonical:true`.
- `replace` valida con le chiavi obbligatorie complete.
- La normalizzazione avviene solo dopo la validazione.

Riproduzione ora rifiutata:

```js
repository.update((state) => {
  delete state.createdAt;
  delete state.version;
});
```

Risultato:

```text
VALIDATION_ERROR
state invariato
zero notifiche
lastError = VALIDATION_ERROR
```

Test aggiunti per ciascun campo:

- `delete state.version`;
- `delete state.createdAt`;
- `delete state.updatedAt`;
- `version: 2`;
- `createdAt: 'non-una-data'`;
- `updatedAt: null`.

### 3.2 P0-02R-A — metadati nei backup

#### Root cause

`validateBackup`, `importText` e `importData` usavano `validateState`, ma i metadati non erano obbligatori. Un backup senza `version`, `createdAt` o `updatedAt` veniva accettato e normalizzato.

#### Correzione

- `validateState` richiede i tre metadati.
- `validateBackup` valida lo stato migrato prima di restituire `ok:true`.
- `importText` valida prima di applicare lo stato.
- `importData` non dichiara successo se `importText` fallisce.
- In caso di rifiuto: stato invariato, storage invariato, nessuna notifica, `lastError` coerente.

Test aggiunti per ciascun campo mancante e per valori invalidi.

### 3.3 Migrazione legacy esplicita

Per non rompere il formato 2.7.1/2.0.2 che non aveva i metadati, è stata introdotta una migrazione ristretta:

```text
tutti e tre i metadati assenti
+ exportedAt valido
+ nessuna chiave moderna
  (scenarioStats, topicStats, activity, streak,
   favorites, flags, meta, extensions)
```

In questo caso `version`, `createdAt` e `updatedAt` vengono ricostruiti da `exportedAt` e viene restituito un warning esplicito.

Non vengono migrati:

- uno stato con metadati parziali;
- uno stato con chiavi moderne;
- un backup senza `exportedAt`;
- un `replace` diretto;
- una mutazione `update`.

Questo mantiene compatibilità con il test 2.7.1 esistente senza accettare backup incompleti arbitrari.

### 3.4 P1 — campi sconosciuti e `extensions`

#### Root cause

`validateState` accettava proprietà top-level sconosciute, mentre `normalizeState` le eliminava. `extensions` non era preservato.

#### Correzione

Regola conservativa implementata:

- proprietà top-level sconosciute → `VALIDATION_ERROR` / `IMPORT_ERROR`;
- `extensions` è l'unica proprietà estensibile ammessa;
- `extensions` deve essere un oggetto semplice;
- valori annidati devono essere JSON-compatibili: stringhe, numeri finiti, booleani, `null`, array e oggetti semplici;
- `undefined`, funzioni, simboli, `NaN`, `Infinity`, cicli e oggetti non semplici vengono rifiutati;
- `normalizeState` conserva una copia di `extensions`.

Test coperti:

- proprietà top-level sconosciuta rifiutata;
- `extensions` valido conservato dopo `update`;
- `extensions` conservato dopo `replace`;
- `extensions` conservato dopo export/import;
- dati annidati conservati;
- `extensions` non-oggetto rifiutato;
- valore annidato non serializzabile rifiutato;
- `unknownKeys` riportato da `validateBackup`.

### 3.5 P0-04R — reset e device ID

#### Root cause

`removeKey` restituiva `true` dopo `removeItem` senza verificare che la chiave fosse sparita. Un `removeItem` che non rimuoveva nulla produceva un falso successo.

#### Correzione

```js
removeKey(targetKey) {
  try {
    storage.removeItem(targetKey);
    return storage.getItem(targetKey) === null;
  } catch {
    return false;
  }
}
```

`reset('all')` ora:

- verifica il read-back di `gdl.device.v1`;
- restituisce `deviceRemoved:false` se la chiave è ancora presente;
- valorizza `lastError` con `STORAGE_UNAVAILABLE`;
- mantiene `ok:false`;
- conserva `stateReset`/`eventsCleared` reali;
- non dichiara successo completo.

Test coperti:

- reset riuscito con rimozione reale;
- `removeItem` che restituisce esplicitamente fallimento;
- `removeItem` che lancia;
- `removeItem` che non rimuove nulla (read-back);
- errore di lettura del device;
- UI senza reload e con messaggio device.

### 3.6 P0-04R — clear eventi fallito

#### Root cause

`reset` riportava `eventsCleared:false` ma non valorizzava `lastError`.

#### Correzione

- `markEventClearFailure` crea un `RepositoryError` `STORAGE_UNAVAILABLE` con `details.operation = 'reset-events'`.
- Il reset legacy, events e all valorizza `lastError` in caso di clear fallito o lanciato.
- Gli indicatori `stateReset` ed `eventsCleared` restano separati e reali.
- Il successivo reset riuscito pulisce un errore `reset` precedente, senza cancellare errori di altre sorgenti.

Test coperti:

- `clearEventStore` che restituisce `ok:false`;
- `clearEventStore` che lancia;
- reset all e reset events;
- reset legacy;
- `lastError` e indicatori parziali.

---

## 4. Test aggiunti

In `tests/repository-semantics.test.js`:

1. `B1-02c update e replace rifiutano metadati obbligatori mancanti o invalidi`
2. `B1-02c validateBackup e importData rifiutano ciascun metadato mancante`
3. `B1-02c unknown top-level fields sono rifiutati; extensions valide sono preservate`
4. `B1-02c un backup legacy riconosciuto migra i metadati con warning`
5. `B1-02c reset all verifica il read-back del device e non dichiara successo se removeItem non rimuove`
6. `B1-02c reset all tratta un errore di lettura del device come fallimento`
7. `B1-02c reset all e reset events riportano clear eventi fallito o lanciato`

In `tools/e2e.mjs`:

- `testImportMetadataFailureUI`: import reale di un backup senza `version` → nessun successo, nessun reload, stato e storage invariati.

Fixture esistenti aggiornate:

- `Legacy` e `Minima` ora includono `version`, `createdAt` e `updatedAt`.

Motivo: i metadati sono ora obbligatori per `replace` e per i backup. Non è stata rimossa nessuna asserzione; è stata resa esplicita la forma canonica richiesta dal contratto.

---

## 5. Verifiche

| Verifica | Risultato |
|---|---|
| `npm test` | **254/254 passati** |
| `npm run test:e2e` | **17/17 passati** |
| `npm run build` | **1171 file, 24 MB in `dist/`** |
| `git diff --check` | Pulito |
| Isolamento Individual | Nessun `packages/`, `tests/`, `docs/`, `apps/` |
| Supabase / auth / workspace / Autoscuole | Nessun riferimento nel bundle |
| Manifest / service worker / versioni | Non modificati |
| Nuove dipendenze | Nessuna |

Verifica browser reale:

- `extensions` con dati annidati sopravvive a `update` e reload;
- `version`/`createdAt`/`updatedAt` restano presenti;
- import senza `version` → `ok:false`, stato/storage invariati;
- import con proprietà top-level sconosciuta → `ok:false`.

---

## 6. Compatibilità 2.8.2

- Gli stati 2.8.2 completi hanno già i tre metadati e restano validi.
- `normalizeState` continua a migrare lo stato 2.0.2 senza `scenarioStats`.
- Il test 2.7.1 esistente resta importabile tramite la migrazione legacy esplicita.
- `replace` richiede ora i metadati; un `replace` legacy privo dei metadati viene rifiutato, mentre l'import legacy riconosciuto viene migrato.
- I dati didattici 2.8.2 non sono stati modificati.

Formati migrati:

- legacy con tutti i metadati assenti, `exportedAt` valido e nessuna chiave moderna.

Formati rifiutati:

- metadati parziali;
- metadati invalidi;
- stato moderno con metadati mancanti;
- backup senza `exportedAt` privo di metadati;
- proprietà top-level sconosciute;
- `extensions` non valido.

---

## 7. Limitazioni residue e deferred

Non affrontate in B1-02c:

- journal e recovery B1-05;
- envelope canonico v2 e checksum;
- sincronizzazione cross-tab;
- import degli eventi contenuti in backup full (B1-06);
- `listEvents`/`countEvents` e atomicità batch `importEvents`;
- campi sconosciuti annidati nelle sezioni canoniche: la policy B1-02c è esplicita sul top-level; `normalizeState` continua a normalizzare le sezioni note;
- load di uno stato localStorage con proprietà top-level sconosciute: `createStore` continua a normalizzare; la validazione rigorosa è applicata a `update`, `replace` e import.

Queste limitazioni sono documentate e non vengono dichiarate risolte.

---

## 8. Stato finale

| Finding | Stato |
|---|---|
| P0-01R-A/B — metadati LearningState | **FIXED AND TESTED** |
| P0-02R-A — metadati nei backup | **FIXED AND TESTED** |
| P1 — unknown fields/extensions | **FIXED AND TESTED** (policy top-level + extensions) |
| P0-04R — device ID read-back | **FIXED AND TESTED** |
| P0-04R — event clear `lastError` | **FIXED AND TESTED** |
| P0-03 — event append/flush | **FIXED, PRESERVED AND TESTED** |

**READY FOR INDEPENDENT RE-AUDIT.**

Nessun commit, push, merge, PR, deploy o modifica alla produzione è stato eseguito. B1-03 non è stato iniziato.
