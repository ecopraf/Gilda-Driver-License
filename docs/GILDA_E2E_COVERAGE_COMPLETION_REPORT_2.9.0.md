# Gilda Drive License — E2E coverage completion and recovery assertions (2.9.0)

**Branch:** `recovery/2.9.0` · **HEAD:** `9251c13cfc3bc97d84b73493c2b475a2397d7301` (unchanged) · **PR #15:** still Draft, untouched
**Scope:** F-06 (recovery acceptance expectation), F-03 (`testMalformedRecovery`), F-02 (aggregate coverage 14 → 18), keeping the R2 anti-inspection protection.
**Verdict:** **`PASS — FULL E2E COVERAGE`**

> **Nota di stato (2026-12-25).** Questo report fotografa la suite al momento del task: **18 scenari**.
> La suite corrente ne ha **19**: è stato aggiunto `importProgress` (conferma obbligatoria dell'import dei progressi,
> rifiuto dei backup invalidi, annullamento innocuo, verifica degli effetti sui dati e assenza di esecuzione di markup nel dialog).
> I riferimenti "18/18" nel testo vanno letti come **stato storico**, non come stato corrente.

No commit, no push, no merge/rebase, no deploy, no production data touched, B1-03 not started.

---

## 1. Initial repository state

| Item | Value |
|---|---|
| Branch | `recovery/2.9.0` |
| HEAD | `9251c13cfc3bc97d84b73493c2b475a2397d7301` |
| Working tree (start) | `M tools/e2e.mjs` (the 2-line R2 anti-inspection fix), `?? docs/GILDA_R2_PLAYWRIGHT_MEMORY_DIAGNOSIS_REPORT_2.9.0.md`, `?? tests/e2e-harness.test.js` — preserved, not discarded |
| MemTotal / MemAvailable | 16 374 236 kB / 14 130 312 kB (13.5 GB) |
| cgroup | `memory.max=max`, `memory.current`≈1.0 GB, `memory.events`: `max 0`, `oom_kill 0` |
| Disk `/workspace` | 25 GB, 403 MB used |
| Processes / port | no live Chromium, no Node harness, no HTTP server; port 4173 free |

Pre-existing diagnostic work was verified and kept: the harness no longer passes `ElementHandle` objects to `assert`, and `tests/e2e-harness.test.js` existed. Both were then strengthened (§7) rather than rewritten from scratch.

## 2. Files modified and why

| File | Change |
|---|---|
| `tools/e2e.mjs` | +121 / −34. `testRecoveryAcceptMissingState` rewritten to assert the real safe-refusal sequence (F-06); `testMalformedRecovery` rewritten to assert the real unrecoverable payload behaviour (F-03); aggregate runner replaced by an explicit 18-entry registry with per-scenario results, expected/executed counters and non-zero exit on failure or partial run (F-02). |
| `tests/e2e-harness.test.js` | rewritten guard: 5 static checks (handle assertions, handle variables, serializable DOM checks, registry completeness, failure/partial-run exit codes). |
| `docs/GILDA_E2E_COVERAGE_COMPLETION_REPORT_2.9.0.md` | this report. |

`package.json` **not** modified: `test:e2e` already invokes `node tools/e2e.mjs`, so correcting the aggregate required no script change.

**Application code: zero changes** (`assets/**`, `core/storage.js`, `storage/local-repository.js`, recovery runtime, service worker, manifest, version, question bank, production config all untouched).

## 3. F-06 — acceptance with missing persisted state

Analysis of `canAccept` (`assets/js/core/storage.js:862`): `applied_partial && !rawIsInvalid && !recoveryCorrupt && raw !== null && candidateMatchesState`. It compares the **in-memory** state with the recovery candidate; persistence is verified only when the action commits (`readPersistedState()` → `state_missing`). The old assertion expected the control to be *absent*, which the application never promised — and its failure tripped the R2 inspection bomb.

Behaviour re-verified on the real bundle (probe + scenario, `.agent_tmp/diagnostics/PROBE.log`, `F06.log`):

1. after partial recovery: `#recovery-accept` present, `#recovery-apply` absent, state written;
2. persisted state removed externally: `#recovery-accept` still present (candidate still matches the in-memory state), state `null`, quarantine present;
3. click → refused: status *“Lo stato recupero non è più presente: la quarantena è stata conservata…”*, state still `null`, **quarantine byte-identical** before/after;
4. export still returns the original raw (532 bytes, byte-equal);
5. reload: `#recovery-accept` absent, `#recovery-apply` present (safe re-apply offered), state `null`, quarantine intact;
6. no console/page errors.

Assertions went from 5 to 16 and now verify presence → click → `state_missing` refusal → quarantine preserved → no data loss/overwrite → export → post-reload invariants. `canAccept` and the runtime were **not** modified.

## 4. F-03 — malformed (unrecoverable) payload

Rebuilt behaviour: a non-JSON payload yields `reason: malformed_json`, `malformed: true`, `status: pending`, `candidate` null → `canApply` false and `canAccept` false, so neither `#recovery-apply` nor `#recovery-accept` exists; the raw is preserved in `gdl.state.v1` and in quarantine, and `#recovery-export` stays available.

The old test clicked `#recovery-apply` (a control that is never rendered) and only failed after a 30 s timeout. It now asserts: recovery screen shown; message matching `/JSON malformato|non è JSON valido/i`; **no** apply, **no** accept, export present; `gdl.state.v1` unchanged; quarantine item holds the exact raw, `malformed: true`, `status: pending`; export returns exactly `{payload-non-json` (17 bytes); after reload all invariants still hold; no console errors. Deterministic, no click on absent controls, no timeout-based failure, 16 assertions (from 4). No application change was needed or made.

## 5. Full scenario list and outcome

Aggregate run `AGG18`, one browser, sequential, heap cap 1024 MB, breaker +5 GB:

| # | Scenario | Result | ms |
|---|---|---|---|
| 1 | routes | PASS | 49020 |
| 2 | lessonSignThumbnails | PASS | 28363 |
| 3 | lessonLifecycle | PASS | 6026 |
| 4 | editorialExplanations | PASS | 3602 |
| 5 | verifiedCoverage | PASS | 2866 |
| 6 | desktop | PASS | 1772 |
| 7 | quiz | PASS | 4454 |
| 8 | reset | PASS | 4736 |
| 9 | exam | PASS | 6825 |
| 10 | scenarios | PASS | 6365 |
| 11 | customExam | PASS | 4178 |
| 12 | progressInsights | PASS | 3465 |
| 13 | offline | PASS | 3396 |
| 14 | performance | PASS | 1052 |
| 15 | recovery | PASS | 5183 |
| 16 | recoveryAcceptMissingState | PASS | 5721 |
| 17 | malformedRecovery | PASS | 3340 |
| 18 | productionDiagnostics | PASS | 1305 |

**18 defined, 18 executed, 18 passed, 0 failed, 0 skipped, 0 disabled, no mocks, no parallelism.**

## 6. Aggregate executes all 18

`tools/e2e.mjs` now declares an explicit registry (`[label, fn]`), runs it in order in a single Node process, prints one line per scenario plus a summary, and exits non-zero if a scenario fails **or** if `executed !== expected`:

```
E2E TOTAL expected=18 executed=18 passed=18 failed=0
E2E completato: copertura completa della suite.
```

Exit code **0**. Duplicate labels abort the run before launching anything. R1–R4 (`recovery`, `recoveryAcceptMissingState`, `malformedRecovery`, `productionDiagnostics`) are included once each.

## 7. R2 anti-regression test

`tests/e2e-harness.test.js` — **5/5 pass** (`node --test tests/e2e-harness.test.js`), no browser:

1. no `assert` argument contains `.$(` / `.$$(` / `.waitForSelector(`;
2. no `assert` uses a variable assigned from a handle-returning call;
3. the recovery DOM checks use `Boolean(document.querySelector(...))`;
4. every `async function test*` is registered exactly once in the registry;
5. failure/partial-run exits are wired (`E2E TOTAL expected=…`, `executed !== scenarios.length`, ≥2 `process.exit(1)`).

Bypass resistance checked against 7 shapes: same-line handle, multi-line reformatted handle, `$$`, `waitForSelector`, handle stored in a variable → **all FLAGGED**; serializable boolean and `locator().innerText()` → **correctly ignored**. Comment stripping plus a quote-aware argument scanner make formatting and line breaks irrelevant.

## 8. Unit tests and build

| Check | Result |
|---|---|
| `node --check tools/e2e.mjs`, `node --check tests/e2e-harness.test.js` | OK |
| `node --test tests/e2e-harness.test.js` | 5 pass, 0 fail |
| `npm test` (31 files) | **316 pass, 0 fail** (1.25 s) |
| `npm run build` → `node tools/build_site.mjs` | **OK** — `Build statica: 1172 file, 24 MB in dist/`, exit 0, `dist/` is gitignored |

## 9. Per-group memory, duration and cleanup

| Group | Scenarios | Result | Wall | cgroup peak | Node `VmRSS` peak | Leftovers | exit |
|---|---|---|---|---|---|---|---|
| F06 | recoveryAcceptMissingState | PASS | 5.9 s | 1904 MB | 131 MB | 0 processes, port free | 0 |
| F03 | malformedRecovery | PASS | 3.4 s | 1897 MB | 131 MB | 0 | 0 |
| RECOVERY4 | recovery + accept-missing + malformed + diagnostics | PASS 4/4 | 15.7 s | 1917 MB | 150 MB | 0 | 0 |
| AGG18 | all 18 | PASS 18/18 | 137.6 s | **2608 MB** | **325 MB** | 0 | 0 |
| BUILD | production build | OK | ~1 s | 1566 MB | 7 MB | 0 | 0 |

Before/after: MemAvailable 13.5 GB → 13.8 GB; cgroup `memory.current` returned to baseline after every group; `oom_kill 0` throughout; no breaker trip in any run; each group ran in its own Node process with heap cap (`512 MB` for scenario groups, `1024 MB` for the aggregate), a watchdog and an external memory circuit breaker at +4/+5 GB. Chromium RSS is reported only where the sampler matched live browser processes; the container's `ps comm`-based attribution under-reports it (the diagnosis measured ≈1.0–1.6 GB), so cgroup peak is the authoritative figure.

## 10. Tests not executed / residual issues

- **Not executed:** nothing in the E2E suite was skipped. The aggregate ran **once** (not repeated after failure, because it did not fail). No scenario was run in parallel, none was disabled, no assertion was removed.
- **Residual (cosmetic):** 68 `defunct` chromium/crashpad entries reparented to PID 1, which does not reap them; RSS 0, `pids.max` 629 145 → no operational impact.
- **Product note, deliberately not changed (F-06):** `#recovery-accept` is rendered whenever the candidate matches the in-memory state, even if the persisted state has vanished; the commit-time check refuses safely. The suite now documents this behaviour explicitly. Hiding the control would be an application/UX change and is out of scope here.

## 11. `git diff --check` and final tree

```
$ git diff --check
(no output — no whitespace errors)

$ git status --porcelain
 M tools/e2e.mjs
?? docs/GILDA_E2E_COVERAGE_COMPLETION_REPORT_2.9.0.md
?? docs/GILDA_R2_PLAYWRIGHT_MEMORY_DIAGNOSIS_REPORT_2.9.0.md
?? tests/e2e-harness.test.js

$ git diff --stat
 tools/e2e.mjs | 155 ++++++++++++++++++++++++++++++++++++++++++++-----------------
 1 file changed, 121 insertions(+), 34 deletions(-)
```

HEAD still `9251c13cfc3bc97d84b73493c2b475a2397d7301`; PR #15 still Draft and unmodified; no commit/push/deploy; no production data touched.

---

**Final verdict: `PASS — FULL E2E COVERAGE`**
18/18 scenarios executed and passed in one sequential aggregate run, F-06 and F-03 now assert the real application behaviour and its safety invariants, the R2 memory protection is intact and statically guarded, and no application code was changed.
