# Gilda 2.9.0 — Third Independent Audit post B1-02b

**Esito:** **REJECT**
**Data:** 21 dicembre 2026
**Branch:** `feature/increment-a-2.9.0`
**HEAD:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`
**Oggetto:** certificazione integrità dati dopo B1-02b

---

## 1. Controlli preliminari

| Verifica | Esito |
|---|---|
| Branch | `feature/increment-a-2.9.0` |
| HEAD | `9a27246b2d5c57e045f9213bb4aee19c032060d4` |
| HEAD atteso | Corrisponde |
| Working tree | B1-02 + B1-02a + B1-02b + documentazione non committata |
| Modifiche preesistenti | Preservate |
| Correzioni dell'audit | Nessuna |
| File creato | Solo questo report |
| Commit / push / merge / deploy | Nessuno |
| B1-03 | Non iniziato |

Documentazione esaminata:

- `docs/GILDA_POST_B1_02_INDEPENDENT_AUDIT_2.9.0.md`
- `docs/GILDA_B1_02_IMPLEMENTATION_REPORT_2.9.0.md`
- `docs/GILDA_B1_02A_P0_REMEDIATION_REPORT_2.9.0.md`
- `docs/GILDA_POST_B1_02A_INDEPENDENT_AUDIT_2.9.0.md`
- `docs/GILDA_B1_02B_DEEP_VALIDATION_RESET_REPORT_2.9.0.md`
- `docs/GILDA_B1_01_REPOSITORY_AND_EVENT_CONTRACT_SPEC_2.9.0.md`
- `docs/GILDA_B1_01_TRACEABILITY_2.9.0.md`
- `docs/GILDA_B1_01_IMPLEMENTATION_PLAN_2.9.0.md`
- `docs/GILDA_B1_01A_DECISION_CLOSURE_2.9.0.md`

---

## 2. Metodologia

L'audit ha verificato il codice, non le dichiarazioni dei report:

1. lettura di `validateState`, `normalizeState`, `update`, `replace`, `importText`, `validateBackup`, `importData`, `reset` e `flush`;
2. riproduzione dei finding P0-01R, P0-02R e P0-04R;
3. test di casi non coperti dalla suite B1-02b:
   - cancellazione di campi obbligatori top-level;
   - import di backup senza `version`/`createdAt`/`updatedAt`;
   - campi sconosciuti ed `extensions`;
   - storage device che non rimuove realmente la chiave;
4. verifica dell'ordine validazione → normalizzazione → persistenza → notifica;
5. verifica P0-03 con append falliti, errori multipli, flush pendenti e nuovi eventi;
6. verifica del bundle Individual e delle versioni.

Nessun test applicativo è stato modificato.

---

## 3. P0-01R — Validazione profonda

### 3.1 Cosa funziona

Sono corretti e verificati:

- `profile.name = 123` → `VALIDATION_ERROR`;
- `lessons.L01.status = 'boh'` → `VALIDATION_ERROR`;
- `lessons.L01` senza `status` → rifiuto;
- `profile` senza `onboarded` → rifiuto;
- array con elementi invalidi → rifiuto;
- date invalide → rifiuto;
- numeri fuori range → rifiuto;
- enum non ammessi → rifiuto;
- cancellazione di `profile` o `lessons` in `update` → rifiuto;
- `replace()` con campi interni invalidi → rifiuto.

Per questi casi lo stato resta identico, non ci sono notifiche, `lastError` è `VALIDATION_ERROR` e un update valido successivo funziona.

### 3.2 Problema residuo: campi obbligatori top-level eliminabili — P0-01R

`LearningState` richiede, secondo B1-01a:

```text
version, createdAt, updatedAt, profile, settings, lessons,
questionStats, scenarioStats, topicStats, sessions, activity,
streak, favorites, flags, meta
```

`STATE_CANONICAL_KEYS` usato da `update` non include:

- `version`;
- `createdAt`;
- `updatedAt`.

Riproduzione:

```js
repository.update((state) => {
  delete state.createdAt;
  delete state.version;
});
```

Risultato osservato:

```text
operazione accettata
createdAt = nuovo timestamp
version = 1
lastError = null
```

Con `now` incrementato, il precedente `createdAt` viene perso e sostituito. `version` viene ricreato, ma l'input obbligatorio eliminato non viene rifiutato. Lo stesso vale per `updatedAt`.

Questo viola il requisito “proprietà obbligatorie eliminate” e il contratto `LearningState` di B1-01a.

### 3.3 Problema residuo: `replace` accetta stati senza metadati obbligatori — P0-01R/P1

`replace` e `validateBackup` usano `STATE_REQUIRED_KEYS`, che non contiene `version`, `createdAt` o `updatedAt`.

Un `replace` con:

```js
{
  profile: { name: 'X', onboarded: true },
  lessons: {},
  questionStats: {},
  sessions: []
}
```

viene accettato e `createdAt`/`updatedAt` vengono ricreati. Per uno stato legacy minimo può essere voluto, ma per uno stato corrente è una perdita di metadati e una violazione del contratto.

### 3.4 Problema residuo: campi sconosciuti eliminati in silenzio — P1

B1-01a §A.7 stabilisce:

> Campi sconosciuti nello stato: rifiuto di default con `UNSUPPORTED_VERSION` o `IMPORT_ERROR`; con `preserveUnknownStateFields:true` vengono spostati in `state.extensions` e segnalati con warning. `normalizeState()` non deve mai eliminarli in silenzio.

Comportamento verificato:

```js
repository.update((state) => {
  state.extensions = { future: { x: 1 } };
});
```

Risultato:

```text
state.extensions === undefined
```

Anche un import con:

```js
state: {
  profile: ...,
  lessons: {},
  questionStats: {},
  sessions: [],
  extensions: { foo: 'bar' }
}
```

restituisce `ok:true` e `state.extensions` è assente.

La validazione consente il campo, ma `normalizeState` lo scarta. Non è un semplice dettaglio estetico: è una perdita dati non segnalata, in contrasto con B1-01a.

### 3.5 Stato P0-01R

**PARTIALLY FIXED**

- Validazione dei tipi interni delle sezioni note: FIXED.
- Rifiuto di `profile`/`lessons` eliminati in `update`: FIXED.
- Rifiuto di `version`/`createdAt`/`updatedAt` eliminati: **NOT FIXED**.
- Conservazione o rifiuto esplicito dei campi sconosciuti: **NOT FIXED**.

---

## 4. P0-02R — Validazione e import backup

### 4.1 Cosa funziona

Sono corretti:

- backup completo valido;
- backup legacy/minimo con campi opzionali assenti;
- `state` mancante;
- `state: {}`;
- `state: {lessons:{}}`;
- `profile` mancante;
- `profile.onboarded` mancante;
- `profile.name = 123`;
- array malformati;
- `state` incompleto;
- versione top-level non supportata;
- `validateBackup` e `importData` rifiutano gli stessi stati strutturali;
- stato e storage restano invariati;
- nessuna notifica sui rifiuti;
- `lastError` valorizzato.

Verifica browser reale:

```text
Prima: profile.name='Prima', lessons=['L01']
importData({app, state:{lessons:{}}}) → ok:false, IMPORT_ERROR
dopo reload: 'Prima', ['L01']
```

### 4.2 Problema residuo: metadati obbligatori assenti accettati — P0-02R

Un backup minimo:

```js
{
  app: 'gilda-drive-license',
  state: {
    profile: { name: 'X', onboarded: true },
    lessons: {},
    questionStats: {},
    sessions: []
  }
}
```

viene accettato da `validateBackup` e importato da `importData` con `ok:true`, nonostante manchino `version`, `createdAt` e `updatedAt`.

Verifica:

```text
missing createdAt/version → validate ok:true, import ok:true
missing updatedAt         → validate ok:true, import ok:true
```

Lo stato viene normalizzato con timestamp correnti. Non viene applicato un default a un campo opzionale: vengono ricreati metadati obbligatori mancanti, cosa che il requisito P0-02R vieta.

### 4.3 Problema residuo: campi sconosciuti e `extensions` — P1

Il backup con `state.extensions` viene accettato e importato con `ok:true`, ma `extensions` non è presente nello stato finale.

`validateBackup` restituisce sempre:

```json
"unknownKeys": []
```

Non segnala né conserva le chiavi sconosciute, in contrasto con B1-01a §A.7 e con il contratto `BackupValidation`.

### 4.4 Problema residuo: eventi in un backup con stato — P1/P2

`importData` continua a importare solo lo stato quando il backup contiene sia `state` sia `events`; gli eventi non vengono importati né segnalati come warning. È un limite già noto di B1-06, ma va distinto dal P0-02R.

### 4.5 Stato P0-02R

**PARTIALLY FIXED**

- Rifiuto degli stati strutturalmente incompleti noti: FIXED.
- Rifiuto dei metadati obbligatori mancanti (`version`, `createdAt`, `updatedAt`): **NOT FIXED**.
- Conservazione/segnalazione di campi sconosciuti ed `extensions`: **NOT FIXED**.

---

## 5. P0-04R — Reset all e device ID

### 5.1 Cosa funziona

Sono verificati:

- reset all completamente riuscito;
- `deviceRemoved:true` con device rimosso;
- `removeItem` che restituisce fallimento → `ok:false`, `lastError`, device presente;
- `removeItem` che lancia → `ok:false`, `lastError`, device presente;
- `stateReset`/`eventsCleared` espliciti;
- UI con `deviceRemoved:false` mostra un messaggio specifico e non ricarica;
- banca contenuti non toccata;
- `confirm:true` obbligatorio.

### 5.2 Problema residuo: `deviceRemoved` non verifica il contenuto reale — P1

`store.removeKey` restituisce `true` se `storage.removeItem` non lancia, senza verificare che la chiave sia stata effettivamente rimossa.

Con uno storage che non implementa la rimozione (o la ignora):

```text
reset({scope:'all', confirm:true})
→ ok: true
→ deviceRemoved: true
→ gdl.device.v1: 'dev'
```

La UI mostrerebbe successo e ricaricherebbe, ma il device ID sarebbe ancora presente. Il requisito “`deviceRemoved` coerente con il contenuto effettivo di `gdl.device.v1`” non è soddisfatto.

### 5.3 Problema residuo: `lastError` non valorizzato su clear eventi fallito — P1

Se `eventStore.clear()` fallisce ma la rimozione device riesce:

- `ok:false` correttamente;
- `eventsCleared:false`;
- `lastError` resta `null`.

Il risultato è coerente, ma il requisito “`lastError` valorizzato in caso di fallimento” non è pienamente rispettato.

### 5.4 Stato P0-04R

**PARTIALLY FIXED**

- `ok` include la rimozione device: FIXED.
- Errore/eccezione `removeItem`: FIXED per i casi testati.
- Verifica effettiva della chiave rimossa: **NOT FIXED**.
- `lastError` per clear eventi fallito: **NOT FIXED** (P1 già noto).

---

## 6. P0-03 — Protezione regressione

P0-03 è rimasto corretto. Verificati:

- append riuscito;
- append fallito;
- append fallito seguito da update riuscito;
- fallimento intermedio;
- più eventi riusciti;
- flush con scritture pendenti;
- flush seguito da nuova scrittura;
- due flush consecutivi;
- più errori;
- append che lancia.

`persisted` conta solo scritture riuscite; `flush` rispetta il perimetro; il ledger non viene cancellato da un update di stato; `lastError` evento resta coerente.

**Stato P0-03: FIXED — nessuna regressione.**

---

## 7. Compatibilità e regressioni

### 7.1 Dati 2.8.2

- `normalizeState` continua a migrare lo stato 2.0.2 senza `scenarioStats`.
- Backup completo `exportData` → valido.
- Backup legacy/minimo con campi opzionali assenti → valido.
- `replace` con stato legacy `profile`/`lessons`/`questionStats`/`sessions` → valido.
- `replace` con stato corrente normalizzato → valido.

### 7.2 Dati sconosciuti

`normalizeState` scarta `extensions` e qualsiasi proprietà non nota. È una perdita dati silenziosa, non una semplice normalizzazione, perché B1-01a prevede rifiuto o conservazione esplicita.

### 7.3 Funzionalità didattiche

Non sono state modificate banca domande, quiz, scenari, esami, formule statistiche o contenuti. La suite didattica passa.

---

## 8. Verifiche automatiche

| Verifica | Risultato |
|---|---|
| `npm test` | **247/247 passati** |
| `npm run test:e2e` | **16/16 passati** |
| `npm run build` | **1171 file, 24 MB** |
| `git diff --check` | Pulito |
| Isolamento Individual | Nessun `packages/`, `tests/`, `docs/`, `apps/` |
| Supabase / auth / workspace / Autoscuole | Nessun riferimento |
| Manifest / service worker / versioni | Non modificati |
| Nuove dipendenze | Nessuna |

Test B1-02b che coprono i P0:

- `P0-01R update rifiuta modifiche annidate invalide senza normalizzarle`
- `P0-01R replace accetta uno stato legacy valido e stato normalizzato`
- `P0-02R validateBackup e importData rifiutano stati incompleti senza toccare storage o subscriber`
- `P0-02R un backup minimo con campi opzionali assenti resta valido`
- `P0-04R reset all segnala il fallimento della rimozione device come esito parziale`
- `P0-04R reset all riuscito rimuove il device e conserva un risultato positivo`
- `P0-04R reset all con removeItem che lancia resta un fallimento parziale`

Questi test non coprono:

- cancellazione di `version`/`createdAt`/`updatedAt` in `update`;
- backup con metadati obbligatori assenti;
- `extensions` e campi sconosciuti;
- storage che non rimuove realmente la chiave device.

---

## 9. Finding classificati

### P0

| ID | File/funzione | Evidenza | Impatto |
|---|---|---|---|
| P0-01R-A | `storage.js` `STATE_CANONICAL_KEYS` / `update` | `delete state.createdAt` accettato, `createdAt` ricreato | Perdita di metadati obbligatori; violazione del contratto |
| P0-01R-B | `storage.js` `validateState` / `replace` | Stato senza `version`/`createdAt`/`updatedAt` accettato | Perdita di metadati; default silenzioso |
| P0-02R-A | `storage.js` `validateState` / `importText`; `local-repository.js` `validateBackup` | Backup senza `version`/`createdAt`/`updatedAt` importato con `ok:true` | Backup incompleto accettato; metadati obbligatori ricreati |

### P1

| ID | File/funzione | Evidenza |
|---|---|---|
| P1-A | `storage.js` `normalizeState` | `extensions` e campi sconosciuti eliminati in silenzio |
| P1-B | `local-repository.js` `validateBackup` | `unknownKeys` sempre `[]`, campi top-level ignorati |
| P1-C | `local-repository.js` `removeKey` / `reset` | `deviceRemoved:true` senza verifica effettiva della chiave |
| P1-D | `local-repository.js` `reset('all')` | clear eventi fallito non valorizza `lastError` |
| P1-E | `local-repository.js` `importData` | backup con stato+eventi importa solo lo stato senza warning |
| P1-F | `settings-backup.js` | `sessionStorage` svuotato prima di sapere se il reset è riuscito |

### P2/P3

- `validateBackup` non espone `unknownKeys`/warning completi.
- `importText` e `validateBackup` hanno granularità di versione leggermente diversa.
- `stateReset:true` può essere true in memoria anche con persistenza fallita.
- `reset('events')` non valorizza `lastError` (P1 già noto).
- journal/recovery e atomicità cross-store restano B1-05/B1-06.
- filtri `listEvents`/`countEvents` e batch `importEvents` restano P1/P2.

---

## 10. Conclusione

**REJECT.**

B1-02b ha corretto la validazione profonda dei campi didattici noti e il percorso di import dei backup incompleti “evidenti”. Non ha però completato il contratto `LearningState`:

- `version`, `createdAt` e `updatedAt` possono essere eliminati da `update` e vengono ricreati;
- gli stessi metadati mancanti sono accettati in `replace`, `validateBackup` e `importData`;
- `extensions` e campi sconosciuti vengono accettati dalla validazione ma eliminati da `normalizeState`;
- `deviceRemoved` non verifica il contenuto effettivo della chiave.

P0-03 resta FIXED.

**B1-03: BLOCKED.**

Prima di B1-03 devono essere corretti:

1. `version`/`createdAt`/`updatedAt` obbligatori in `update`, `replace` e import;
2. gestione esplicita di `extensions`/campi sconosciuti: rifiuto o conservazione con warning, mai eliminazione silenziosa;
3. verifica effettiva di `gdl.device.v1` dopo la rimozione e `lastError` per clear eventi fallito;
4. test di regressione per questi percorsi.

Possono essere gestiti negli incrementi successivi: journal/recovery, sincronizzazione cross-tab, envelope canonico, checksum, filtri eventi e import eventi batch.

Nessun codice o test è stato modificato durante l'audit. Il working tree è stato preservato; è stato creato solo questo report.
