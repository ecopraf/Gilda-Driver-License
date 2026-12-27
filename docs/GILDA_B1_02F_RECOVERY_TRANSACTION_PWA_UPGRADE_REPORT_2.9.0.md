# Gilda Drive License — B1-02f

## Recovery transaction integrity & PWA safe upgrade

**Branch:** `feature/increment-a-2.9.0`  
**Baseline HEAD:** `9a27246b2d5c57e045f9213bb4aee19c032060d4`  
**Scope:** remediation of the sixth independent audit after B1-02e.  
**Verdict of this implementation report:** implementation and local verification complete. This is not an independent audit and does not unblock B1-03 by itself.

---

## 1. Findings addressed

| Audit finding | B1-02f remediation | Evidence |
|---|---|---|
| P0 — acceptance after removal of the persisted state | `acceptRecovery()` now requires the active entry to be `applied_partial`, re-reads the quarantine, re-reads the persisted state twice, validates it canonically, compares it with the in-memory recovered state, and only then removes the quarantine. A missing/malformed/invalid/mismatched state is rejected and the quarantine is retained. | `tests/recovery-transaction.test.js`: missing, malformed, semantically invalid, mismatch, removed quarantine, read-back mismatch, storage error, removal error, double click |
| P0 — acceptance declared without a persisted recovered state | `readPersistedState()` rejects missing, malformed, non-canonical and read-back-inconsistent state. `acceptRecovery()` checks the state again after quarantine removal and restores the quarantine if the post-check fails. | `acceptRecovery()` statuses `state_missing`, `state_malformed`, `state_invalid`, `state_mismatch`, `readback_mismatch`, `post_accept_state_mismatch`; browser test `testRecoveryAcceptMissingState` |
| P0 — corrupted quarantine could be accepted as valid | `readRecovery()` distinguishes absent from corrupt; rejects empty, malformed, non-object, unsupported-version, missing-`items`, empty-`items`, non-string `raw`, missing `key`, and unknown status. Corrupt quarantine is blocking and exportable but never accepted. | `tests/recovery-transaction.test.js`: quarantine absent/empty/malformed/array/no-items/empty-items/future-version/missing-key/wrong-raw/unknown-status |
| P0 — PWA could combine new HTML with old cached JavaScript | Production build now copies `assets/js/**` to `assets-v/<sha256-prefix>/js/**`, rewrites `index.html` to the versioned `main.js`, removes the old `dist/assets/js` tree, and rewrites the production service-worker `CORE` to the same versioned paths. The service-worker cache version also changes with the fingerprint. | `tests/build-isolation.test.js`: versioned `main.js`, no `dist/assets/js`, no old JS in `CORE`, all versioned modules precached |
| P1 — partial quarantine handling and later entries | The quarantine keeps every entry. Only the first active entry is recovered. After it is resolved, the next entry becomes active. All entries remain exportable. | `tests/recovery-transaction.test.js`: multiple entries test; recovery UI labels the active entry and leaves later entries exportable |
| P1 — `canApply` for primitive/array/malformed payloads | `canApply` is now based on a validated `recoveryCandidate()`; primitive values, arrays, `null` and malformed JSON are not offered as automatically recoverable. | `tests/recovery-transaction.test.js`: `42`, `[1,2]`, `null`, `{bad` |
| P1 — destructive reset/import could proceed during recovery | `LocalRepository.reset()`, `deleteEvents()`, `importEvents()`, `importData()`, `saveEvent()` and `clearEventStore()` now reject with `RECOVERY_ACTIVE` while recovery is active. `removeKey()` is blocked for any key. The event store has its own write gate. | `tests/recovery-transaction.test.js`: repository gate and direct event-store gate |
| P1 — diagnostic object exposed mutable internals | Production `window.__GDL__` is now a frozen read-only facade exposing only `repository` read methods. Full `store`/`eventStore`/`data`/`router` remain available only for local `?e2e` runs. | `testProductionDiagnostics` E2E |
| P2 — misleading UI after a failed acceptance | Recovery UI handles the new statuses, re-renders after a failed acceptance, preserves the error message, and only offers acceptance when the candidate actually matches the persisted state. | `assets/js/views/recovery.js`, browser recovery test |

---

## 2. Recovery state machine

### 2.1 Quarantine states

`readRecovery()` returns one of:

- **absent** — key not present; normal boot if the state is valid.
- **valid** — `{ version: 1, items: [...] }`, every item has a string `raw` and a key; status is `pending` or `applied_partial`.
- **corrupt** — empty, malformed JSON, unsupported version, missing/invalid `items`, incomplete entries or unknown status.

A corrupt quarantine is never silently discarded. It blocks writes, remains exportable, and cannot be applied or accepted.

### 2.2 Recovery application

`recover()`:

1. refuses if the quarantine is corrupt;
2. refuses malformed payloads;
3. validates the candidate with `recoveryCandidate()`;
4. persists a quarantine copy if the current raw was not already there;
5. writes the recovered state, reads it back, validates it canonically, and restores the previous raw on failure;
6. marks the entry `applied_partial` when normalization had to drop invalid fields;
7. never removes a quarantine that it could not write.

### 2.3 Acceptance transaction

`acceptRecovery()` sequence:

```text
target = recoveryItems[0]
require target.status == applied_partial
require !rawIsInvalid
require readRecovery(storage) succeeds
require the exact target (key + raw) is still present and applied_partial
require in-memory state is canonically valid
require persisted state is present, stable across two reads, canonical and equal to in-memory state
remove only the exact target from the quarantine
require persisted state is still present, stable and equal after removal
success: notify()
failure: restore the previous quarantine, rebuild recovery metadata, return a non-ok status
```

`canAccept` now also requires that the normalized candidate of the active entry matches the current state. This prevents the UI from offering acceptance when the persisted state is missing, malformed or mismatched.

### 2.4 Error/status codes

Recovery failures are reported as non-ok results, not success:

- `state_missing`
- `state_malformed`
- `state_invalid`
- `state_mismatch`
- `readback_mismatch`
- `post_accept_state_mismatch`
- `quarantine_missing`
- `quarantine_corrupt`
- `quarantine_not_applied`
- `cleanup_failed`
- `storage_unavailable`
- `not_applied`

Destructive repository operations during recovery use the repository error code `RECOVERY_ACTIVE`.

---

## 3. PWA safe-upgrade design

### 3.1 Production asset layout

`npm run build` now produces:

```text
dist/
  index.html                         # points to assets-v/<fingerprint>/js/main.js
  service-worker.js                  # CORE points to assets-v/<fingerprint>/js/**
  assets-v/<fingerprint>/js/**       # 51 JavaScript modules
  assets/css/**
  assets/images/**
  data/**
  icons/**
  licenses/**
```

The build fingerprint is a SHA-256 prefix over the JavaScript tree. Any JavaScript change produces a new directory, so a new HTML document cannot load an old JavaScript module from an old cache.

The old `dist/assets/js` tree is removed. The production service-worker `CORE` contains 51 versioned JavaScript paths and zero `assets/js/` paths.

### 3.2 Cache update

The production service worker keeps the existing `gdl-*` cache strategy but its `VERSION` changes with the build. On activation it deletes every `gdl-*` cache whose name is not the current one. The new cache precaches the versioned JavaScript paths referenced by the new HTML.

### 3.3 Deployment

- GitHub Pages workflow already runs `npm run build` and publishes `dist/`.
- `vercel.json` now declares `buildCommand: npm run build` and `outputDirectory: dist`.
- `/assets-v/(.*)` is served as `public, max-age=31536000, immutable`.
- `/`, `/index.html` and `/service-worker.js` are revalidated.
- `.vercelignore` includes `tools/` because the build needs it.

---

## 4. Files changed in B1-02f

### Application/runtime

- `assets/js/core/storage.js`
  - strict quarantine reading, corrupt reasons, candidate validation;
  - acceptance preconditions, double state read, canonical validation, state comparison, post-removal check and quarantine restoration;
  - `canApply` / `canAccept` hardening;
  - `removeKey()` blocked during recovery.
- `assets/js/storage/local-repository.js`
  - `RECOVERY_ACTIVE` gate for reset, event deletion, event import, data import, event save and event-store clearing.
- `assets/js/events/event-store.js`
  - optional write-block callback; append, appendMany, deleteMany and clear reject while blocked.
- `assets/js/store.js`
  - connects the event store to `store.recovery.active`.
- `assets/js/main.js`
  - frozen read-only production diagnostics facade; full diagnostics only for local E2E.
- `assets/js/views/recovery.js`
  - new status messages, quarantine corruption reason, active-entry labeling, per-entry export/copy, failure re-render.

### Build/deploy

- `tools/build_site.mjs`
  - JavaScript fingerprinting, `assets-v` copy, HTML rewrite, production service-worker `CORE` rewrite, old JS tree removal.
- `service-worker.js`
  - regenerated source precache after the JavaScript changes (`2.8.2-9adaefd0fb`, 1166 resources).
- `vercel.json`
  - explicit build/output, immutable versioned assets, revalidation for HTML/SW.
- `.vercelignore`
  - keeps build tools available on Vercel.
- `README.md`
  - production build and safe-upgrade instructions, including the remaining old-cached-HTML limitation.

### Tests

- `tests/recovery-transaction.test.js` — new, 20 tests.
- `tests/build-isolation.test.js` — versioned-build and Vercel configuration tests.
- `tests/repository-boundary.test.js` — reset/import gate expectations updated to the new `RECOVERY_ACTIVE` contract.
- `tools/e2e.mjs` — new browser regression for acceptance after state removal; stronger production-diagnostics assertions.

No pre-existing test was removed. The two boundary assertions were updated to the new, stricter contract; they still assert that reset/import are rejected and that the raw state is unchanged.

---

## 5. Verification results

### Unit and static tests

```text
npm test
tests 311
pass 311
fail 0
```

Includes:

- 20 B1-02f recovery transaction tests;
- B1-02e recovery suite;
- repository boundary suite;
- build isolation and versioning;
- content, quality, PWA, security and data tests.

### Browser E2E

```text
npm run test:e2e
22 checks passed
```

Including:

- recovery raw preservation and partial recovery;
- new acceptance rejection when the persisted state is missing, with exportable raw;
- malformed recovery;
- production diagnostics not exposing store/eventStore/data/router;
- PWA offline with 1166 cached resources;
- exam, quiz, scenarios, custom exam, progress, reset/import failures.

### Production build evidence

```text
source service worker: 2.8.2-9adaefd0fb
dist service worker:   2.8.2-f29a9e0b9eec
index main.js:         assets-v/f29a9e0b9eec/js/main.js
dist files:            1172
dist/assets/js:        absent
versioned JS modules:  51
CORE versioned paths:  51
CORE old assets/js:    0
```

### Reproduction commands

```bash
npm test
npm run test:e2e
python3 tools/build_sw.py
npm run build
node --test tests/build-isolation.test.js
```

---

## 6. Limitations and residual risks

1. **Old HTML already cached by an old service worker, first launch offline.** The build prevents the dangerous combination of new HTML with old cached JavaScript. A client that has an old `index.html` in an old service worker cache and opens offline before any online update can still execute the old bootstrap. Code already installed offline cannot be replaced without a connection. After an online load, the new service worker installs and removes old `gdl-*` caches. This limitation is documented in `README.md`.
2. **Storage failure during quarantine restoration.** If localStorage fails after the quarantine was removed and the post-check then fails, the raw is restored in memory and the operation returns failure; no success is declared. If the restoration write itself fails, the raw can be lost because the storage layer is failing. This is a storage-failure residual, not a false acceptance.
3. **Cross-tab concurrency.** Acceptance is synchronous and revalidates the quarantine and state, but there is no cross-tab lock. Two tabs that manipulate localStorage at the same instant are not serialized by a Web Lock/SharedWorker. The post-removal check reduces the window; it does not provide distributed atomicity.
4. **Multiple quarantine entries.** Only the first active entry can be applied; later entries remain visible and exportable and become active after the first is resolved. Parallel application of multiple entries is deliberately not offered.
5. **Source service worker vs production service worker.** The source `service-worker.js` keeps unversioned `assets/js` paths for development/E2E. Only the `dist/` production build rewrites them to `assets-v/<fingerprint>`. Publishing the repository root without `npm run build` does not get the versioned safe-upgrade layout.
6. **No backend/account.** All progress is local. Clearing browser data or losing the device loses local progress unless the user exported a backup.
7. **Independent audit still required.** This report records implementation and tests, not an external acceptance. B1-03 remains blocked until an independent audit passes B1-02f.

---

## 7. Git status

No commit, push, pull request, merge, rebase or deployment was performed for this report.

The working tree remains dirty from the earlier B1-02d/B1-02e work plus the B1-02f changes listed above.
