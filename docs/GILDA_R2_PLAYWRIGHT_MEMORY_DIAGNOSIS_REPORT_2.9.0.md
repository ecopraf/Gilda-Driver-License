# Gilda Drive License — R2 Playwright memory runaway diagnosis (2.9.0)

**Branch:** `recovery/2.9.0` · **HEAD:** `9251c13cfc3bc97d84b73493c2b475a2397d7301` · **PR #15:** still Draft, untouched
**Scope:** root-cause analysis of the confirmed Node/Playwright memory runaway in `testRecoveryAcceptMissingState` (`tools/e2e.mjs`).
**Verdict:** **ROOT CAUSE IDENTIFIED — TARGETED FIX VERIFIED**

---

## 1. Exact reproduction steps

Environment: 16 GB RAM, no swap, cgroup `memory.max = max`, Chromium 156.0.8078.129 at `/usr/bin/chromium`, Node 24.22.3, `playwright-core` from `node_modules`.

```
# 1. bounded runner (heap cap + external circuit breaker at baseline+4 GB + composition sampler)
.agent_tmp/diagnostics/run-diag5.sh <label> 90 4 <harness.mjs>

# 2. harness = tools/e2e.mjs lines 1-822 (all helpers + scenarios, byte-identical)
#    + an orchestrator that calls exactly one scenario
cat .agent_tmp/e2e-groups/base.mjs <orchestrator-tail> > <harness.mjs>

# 3. the scenario under test
await testRecoveryAcceptMissingState(browser);   # tools/e2e.mjs:717-765
```

The scenario (unmodified) does: onboard → inject `state.profile.foo` → reload into the recovery screen → `#recovery-apply` (partial recovery) → `localStorage.removeItem('gdl.state.v1')` → `#recovery-accept` (fails with `state_missing`) → then asserts the post-failure UI.

Minimal, Gilda-free reproduction (used to prove the mechanism):

```
MODE=bad  .agent_tmp/diagnostics/run-diag5.sh REPRO_bad  60 4 .agent_tmp/diagnostics/repro-handle-assert.mjs
MODE=safe .agent_tmp/diagnostics/run-diag5.sh REPRO_safe 60 4 .agent_tmp/diagnostics/repro-handle-assert.mjs
# repro body: launch chromium → setContent('<button id="b">') → handle = await page.$('#b')
#             MODE=bad : assert.equal(handle, null, 'msg')            -> explodes
#             MODE=safe: assert.equal(Boolean(handle), false, 'msg')  -> clean failure
```

Every run used `--max-old-space-size=512` (except the snapshot run, `256`), one browser at a time, a watchdog and an external circuit breaker; the breaker is the only protection that works, because the growth is **not** bounded by the V8 heap cap.

## 2. Memory measurements and timelines

### 2.1 The scenario, instrumented (heap cap 512 MB, breaker +4 GB)

| Observation | Value |
|---|---|
| Counters at the moment of the click (`DIAG1`, `DIAG4`, `DIAG7`) | console: 2 warnings + 2 logs (**278 bytes total**), pageerror **0**, navigations **2**, requests 146, `page.evaluate` 3, `page.click` 3 |
| Node self-reported `rss` / `heapUsed` / `external` just before the freeze | 143 MB / 54 MB / 5 MB (11 threads, 8–9 active handles) |
| cgroup `memory.current` | 1.65 GB → **13.0 GB in ~10 s** (`DIAG1`) |
| Node `VmRSS` / `RssAnon` (external sampler, `DIAG5`) | 140 MB → **3.94 GB** / **3.89 GB** |
| Node CPU | ticks 62 → 1171 in ~9 s wall ≈ **>100 % of one core** |
| Chromium RSS / CPU | 1.05 GB **flat** / ticks 597 → 603 (≈0.06 s) → **browser idle** |
| Skipped instrumentation | in-process timer stops at the click (event loop saturated); `console.log` samples were lost on SIGKILL until switched to `writeSync` |

Growth is `RssAnon` **inside the node process**, CPU-bound, with an idle browser: it is not a page loop, not a network/console flood, and not a browser leak.

### 2.2 Where exactly it starts (`DIAG6`, step markers on every Playwright call)

```
STEP click#3 #recovery-accept done
STEP waitForTimeout 300 start / done
STEP evaluate#4 start / done
STEP $ #recovery-accept start
STEP $ #recovery-accept done -> HANDLE(_ElementHandle)     <-- last marker ever written
(no "STEP $ #recovery-apply start")                        <-- freeze happens here
```

The call that returned was `page.$('#recovery-accept')` → **an `ElementHandle`, not `null`**, so the very next statement —
`assert.equal(handle, null, 'l’accettazione resta offerta con stato mancante')` (`tools/e2e.mjs:753`) — takes Node's **assertion-failure** path.

### 2.3 Before/after matrix

| Variant | Peak node RSS | Browser | Outcome |
|---|---|---|---|
| Unpatched, **no** heap cap (previous session) | **11.8 GB** | ~1.03 GB flat | runtime restart |
| Unpatched, cap 512 (`R2_capped`, `DIAG7`) | 638 MB → **exit 134** (V8 heap OOM) | flat | bounded abort |
| Unpatched, cap 512 + breaker (`DIAG5/DIAG6`) | **3.9–4.1 GB anon** | flat | breaker tripped at 4 GB |
| **Repro** `assert.equal(handle, null)` | **4.06 GB anon** | flat | breaker tripped |
| **Repro** `assert.equal(Boolean(handle), false)` | **119 MB** | flat | clean `true !== false` |
| **Patched scenario** (`R2FIX`) | **130 MB** (`VmRSS`), cgroup 1.62 GB | flat | exit 1, clean message |

## 3. Heap snapshot findings

`--heapsnapshot-near-heap-limit=1 --max-old-space-size=256` on the minimal repro
(`.agent_tmp/diagnostics/Heap.20261225.122234.15138.0.001.heapsnapshot`, 275 MB, analysed by `analyze-snapshot.mjs`):

```
node_count=2911140  total_self_size_mb=362  strings=2663991
string        | <ref *8> _ElementHandle {  _channel: [EventEmitter2],  _connection: <ref *1> Connection ... | count=1       size_mb=134.3
native        | system / JSArrayBufferData                                                                  | count=46      size_mb=83.9
sliced string | (sliced string)                                                                             | count=2615433 size_mb=83.7
array         | (object elements)                                                                           | count=1589    size_mb=21.2
```

The dominant allocation is **one 134.3 MB string that is literally the `util.inspect` rendering of the `ElementHandle` object graph**, plus 2.6 M sliced-string nodes produced while building it. Nothing here belongs to the application, the page, or the protocol transport.

## 4. Root cause (proven)

> The scenario compared a Playwright handle with a literal. When the comparison fails, `node:assert` builds its diagnostic message by deep-inspecting the argument. Inspecting a Playwright `ElementHandle` walks the `_channel` → `Connection` → handles/emitters graph to the assert inspection depth, which grows combinatorially: CPU-bound traversal producing a 134 MB string and millions of substrings, i.e. multi-gigabyte RSS in seconds.

Three independent lines of evidence:

1. **Single variable changed, no Gilda code**: identical repro, `assert.equal(handle, null)` → 4.06 GB runaway; `assert.equal(Boolean(handle), false)` → 119 MB and an immediate clean failure.
2. **Snapshot content** (section 3): the retained/generated object *is* the inspected handle rendering.
3. **Positioning** (section 2.2): the freeze begins exactly between `$('#recovery-accept')` returning a handle and the next statement.

Why it had never been seen: the bomb only detonates when the assertion **fails**, and this assertion only fails because of a separate expectation mismatch (section 9, F-06). All shipped scenarios pass, so the path was never taken — and the scenario itself is not invoked by the aggregate command (F-02).

Contributing factor worth recording: `--max-old-space-size` does **not** contain this leak. Only the external breaker stopped it; with a 512 MB heap cap the process still reached 3.9–4.1 GB `RssAnon` (the cap merely converted one variant into `exit 134`).

## 5. Evidence separating application / browser / driver / harness

| Hypothesis | Verdict | Evidence |
|---|---|---|
| A. Application recovery UI loop | **Excluded** | Browser idle (0.06 s CPU in 9 s), RSS flat at 1.05 GB; 0 pageerrors, 278 console bytes total, 2 navigations |
| B. Browser-side DOM/event behaviour | **Excluded** | same as A; `renderRecoveryView()` runs once per click (no observers/timers in `recovery.js`, `ui.js`, `store.js`, `chrome.js`) |
| C. Playwright transport / event buffering | **Excluded** | The 134 MB object in the snapshot is `util.inspect` output, not protocol frames; `arrayBuffers`/`external` were 5 MB at the freeze; the browser wrote nothing |
| D. Test harness / assertion mechanics | **CONFIRMED** | Section 4: same handle, two assertion styles, 4.06 GB vs 119 MB |
| E. Serialization / diagnostic logging | **Excluded** | No `console.log` of the handle; `E2E_TRACE_CONSOLE` was unset in the exploding runs; my own instrumentation writes ≤200 B/sample |

## 6. Changes made (exact file list)

| File | Change |
|---|---|
| `tools/e2e.mjs` | 2 lines (753-754): the recovery assertions now evaluate serializable booleans instead of comparing Playwright handles. Condition and message are unchanged (`#recovery-accept` must be absent → `false`; `#recovery-apply` must be present → `true`). No assertion removed, no coverage weakened. |
| `tests/e2e-harness.test.js` | **new** — static regression guard (section 7). |
| `docs/GILDA_R2_PLAYWRIGHT_MEMORY_DIAGNOSIS_REPORT_2.9.0.md` | this report. |

No application code touched: `assets/js/**` (including `core/storage.js` and `storage/local-repository.js`) is byte-identical to `9251c13`; no recovery-transaction semantics changed. No commit, push, merge, rebase, deploy; PR #15 remains Draft.

## 7. Regression test added

`tests/e2e-harness.test.js` (runs in `npm test`, no browser, ~60 ms):

1. no `assert.<method>(… await <receiver>.$( …)` anywhere in `tools/e2e.mjs` — the exact pattern that detonates;
2. the two recovery control assertions must use `Boolean(document.querySelector(...))`.

Verified both ways: the guard **flags** the pre-fix line and **accepts** the post-fix line; `node --test tests/e2e-harness.test.js` → 2/2 pass. Rationale for a static guard rather than a memory-threshold test: the proven defect is a source pattern, and a memory-bounded browser test would have to encode a laptop-specific limit (the very thing the mandate forbids).

## 8. Results under bounded execution

| Run | Command | Result |
|---|---|---|
| `R2FIX` (patched scenario, cap 512, breaker +4 GB) | `run-diag5.sh R2FIX 120 4 run-R2-fixed.mjs` | **no runaway**: peak cgroup 1.62 GB, node `VmRSS` **130 MB**, no breaker trip, no OOM (`oom_kill` unchanged), browser closed, exit **1** with `SCENARIO FAIL: l’accettazione resta offerta con stato mancante` |

The runaway is eliminated (130 MB vs 3.9–11.8 GB) and, crucially, the failure is now **reported instead of hidden**: the assertion throws a one-line message in milliseconds.

The scenario still fails, and that is correct: see F-06. It is not a memory problem and it is not fixed here.

## 9. Remaining uncertainties / separate findings (not fixed)

- **F-06 (expectation vs implementation — needs a product decision).** After `localStorage.removeItem('gdl.state.v1')`, `#recovery-accept` is **still rendered**: `canAccept` (`assets/js/core/storage.js:862`) requires `applied_partial` + `!rawIsInvalid` + candidate matching the **in-memory** state, but not the **persisted** state. The click is refused safely (`state_missing`, quarantine retained, writes still blocked), so the invariant “no acceptance without a persisted recovered state” holds at commit time — only the UI affordance is broader than the scenario asserts. Either the button should be hidden while the persisted state is missing (application change, needs justification) or the assertion should be reworded (test change). Out of scope here by mandate.
- **F-02 (unchanged):** `npm run test:e2e` invokes 14 of 18 declared scenarios; `testRecovery`, `testRecoveryAcceptMissingState`, `testMalformedRecovery`, `testProductionDiagnostics` are never called.
- **F-03 (unchanged):** `testMalformedRecovery` clicks `#recovery-apply`, which is intentionally not rendered for malformed payloads; it fails by 30 s click timeout instead of asserting `unrecoverable`.
- **Not established:** the exact internal assert/`inspect` depth that produces 134 MB (Node internals, observed but not instrumented further); and whether the original session's 11.8 GB run used the identical harness revision (same trigger and same signature, so the attribution holds, but only this branch's code was measured).
- Residual environment observation: each `browser.close()` leaves ~4 `defunct` chromium/crashpad entries (RSS 0) reparented to PID 1, which does not reap them; `pids.max` 629 145 so no operational impact.

## 10. Explicit confirmation

**No full E2E suite was run during this investigation.** No `npm run test:e2e`, no aggregate invocation, never more than one browser at a time. Only: `node --check`, the single new unit test file, and single-scenario runs (plus the two minimal reproductions) under a 256/512 MB heap cap with an external circuit breaker.

## 11. Production code

**No production code was changed.** `assets/js/**`, `index.html`, `service-worker.js`, `data/**`, `packages/**` are unmodified. The only tracked changes are the E2E harness fix (`tools/e2e.mjs`, 2 lines), the new harness test, and this report.

---

**Final verdict: `ROOT CAUSE IDENTIFIED — TARGETED FIX VERIFIED`**

Work stops here: no general PR remediation, no B1-03. Evidence files: `.agent_tmp/diagnostics/` (`DIAG1`…`DIAG7`, `REPRO_safe|bad`, `SNAP`, `R2FIX`, `.trace` samplers, `Heap.*.heapsnapshot` + `.top.txt`, harness copies).
