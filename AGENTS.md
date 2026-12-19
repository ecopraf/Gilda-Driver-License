# AGENTS.md — Gilda Drive License

## What this is

Static webapp for the Italian Patente B theory exam. Development needs no build; `npm run build` creates the deployable `dist/` artifact. Vanilla HTML/CSS/ES modules. No backend, no auth, no paid APIs. Progress is stored in `localStorage` under `gdl.state.v1`; an imported question bank lives in IndexedDB.

Question figures from the ministerial PDF are **public domain per the project owner's declaration of 2026-12-08**. They live in `assets/images/official/`, `data/config/app.json` sets `questionImagesEnabled: true`, and the full 7,011-question official bank is active. The declaration is recorded in `THIRD_PARTY_NOTICES.md`, `data/assets/credits.json` and the credits page.

## Commands

```bash
npm ci                        # dev dependencies for the E2E suite
npm test                      # node:test suites in tests/
npx playwright-core install --with-deps chromium
npm run test:e2e              # Chromium E2E, axe accessibility, offline and performance
npm run build                 # create dist/ without tests or tools
python3 -m http.server 12000  # local static server (required; file:// breaks ES modules)
npm run serve                 # same server via package.json
python3 tools/build_sw.py     # regenerate service-worker.js precache list
npm run explanations          # apply verified additions (all 7,011 entries are verified)
npm run check:explanations    # report missing/orphan explanations
```

Run `python3 tools/build_sw.py` after adding, renaming, or deleting any asset under `assets/`, `data/`, `icons/`, or after editing `index.html` / `manifest.json`.

## Layout

- `assets/js/core/` — pure logic: `storage`, `stats`, `quiz`, `srs`, `exam`, `scenarios`, `mistakes`, `import`, `rng`, `date`, `format`. Keep DOM out of this folder.
- `assets/js/views/` — one module per route/view. Views return `{ title, node }` and are registered in `assets/js/main.js`.
- `assets/js/data.js` — loads `data/config/app.json`, lesson index and modules, signs, the original bank, `data/quizzes/official.json`, `data/quizzes/explanations-meta.json` at startup and lazy-loads `data/quizzes/explanations.json` (editorial explanations keyed by official question ID, 7,011 verified and 0 synthetic in 2.7.1) and `data/assets/catalog.json`; supports filtering image questions when `questionImagesEnabled` is false (currently true); builds search indexes and the official exam pool.
- `assets/js/store.js` — state mutations; always go through it rather than writing `localStorage` directly.
- `assets/js/ui.js` — DOM helpers, modals, toasts, `ring`, `progressBar`, `sourceBadge`, `answerExplanation` (official editorial explanations are labeled non-ministerial and all verified), `reviewLessonLink`, `setDocumentTitle`.
- `assets/js/signs-render.js` + `signs-symbols.js` — original schematic SVG fallback for road signs. `sign-visual.js` prefers `sign.officialImage` and falls back to `signSVG(sign, { size })`. `assets/images/signs/` holds three public-domain Wikimedia SVG speed limits (30/50/90) used through `officialImage`.
- `assets/js/core/sign-study.js` — pure sign-learning logic: token similarity, `similarSigns`, `buildVisualQuiz`. Keep DOM out of it; `views/signs.js` renders the comparison and visual quiz.
- `assets/js/core/srs.js` — pure spaced-repetition scheduler. Every answered question gets `questionStats[id].srs` with `ease`, `intervalDays`, `repetitions`, `lapses`, `dueAt`, `state`, `confidence` and `lastConfidence`. Wrong answers return after 10 minutes; correct answers go 1 day → 3 days → growing intervals. The scheduler is persisted through `normalizeState`; old progress is migrated automatically. `views/quiz.js` and `views/lesson.js` pass the response time and a three-level explicit confidence after both correct and wrong answers. `applyConfidence` adjusts the already scheduled interval once, without recounting the answer; wrong answers stay on the 10-minute relearning step.
- `assets/js/core/scenarios.js` — picks five scenarios, shuffles alternatives per session while preserving answer IDs, records answers in `state.scenarioStats` and summarizes the session. `core/mistakes.js` aggregates repeated wrong answers by topic for Dashboard/Progressi. `views/scenarios.js` is the runner and `views/custom-exam.js` builds personalized exams.
- `assets/js/core/insights.js` — pure fragility model. `fragilityOf` scores a question from last error, accuracy, lapses, low confidence, slow correct answers and SRS interval; `fragileQuestions` ranks the fragile ones; `confidenceStats` aggregates rating counts. `quiz.js` uses it for the `fragili` and `intelligente` modes. Keep DOM out of this folder.
- `assets/js/icons.js` / `diagrams.js` — UI icons and lesson diagrams. `tools/export_diagrams.mjs` writes the 9 diagrams to `assets/images/diagrams/`.
- `tools/` — content generators, `generate_explanations.py` (applies `data/quizzes/explanations-verified-additions.json`), `add_rule_explanations.py` and `verified_rules.py` (rule-based verified explanations), `check_explanations.py`, `build_sw.py`, `build_site.mjs` (production `dist/`), `build_asset_catalog.py` (credits/catalog), `export_diagrams.mjs`, `verify_official_pdf.py` (compares every official text and answer with the ministerial A/B PDF) and `e2e.mjs` (Playwright/Chromium smoke, accessibility and offline suite). Generated `service-worker.js` must not be hand-edited.
- `data/assets/credits.json` is the source of truth for asset provenance and licences. There is no local-only reference directory: the 744 figures are public assets.
- `docs/pwa-ios-verification.md` records the automated PWA/offline check and the manual iPhone/iPad checklist. `docs/quality-report.md` records axe and performance results. `docs/audit-2.0.3.md` holds the 2.0.3 audit, the implemented C1/D1/E1 decisions and the deferred F0 proposal; `docs/audit-s33.md` records the 2.0.4 S33 normative correction; `docs/audit-2.0.5.md` records the thumbnail overflow fix; `docs/audit-2.1.0.md` records the 202-question editorial explanation pilot for L14/L17; `docs/audit-2.2.0.md` records the full-coverage layer (202 verified, 6,335 synthetic, 474 module-link); `docs/audit-2.3.0.md` records the 2.3.0 upgrade to 676 verified and zero module-link; `docs/audit-2.4.0.md` records the L18 conversion to 1,018 verified across all 25 modules; `docs/audit-2.5.0.md` records the full L02 and L09 conversion to 2,240 verified; `docs/audit-2.6.0.md` records the full L04 and L06 conversion to 3,116 verified; `docs/audit-2.7.0.md` records the completion to 7,011 verified across all 25 modules; `docs/audit-2.7.1.md` records the removal of the 390 module-summary and 123 generic sign explanations.
- `docs/audit-manuale-tesan.md` records the audit of the external 2017 Autoscuola Tesan manual. It is a didactic comparison only, never a normative source. L23 now covers RCA massimale, the 6,450,000/1,300,000 minimums and the dematerialized certificate; keep the quiz nuance that the official list still asks to exhibit the insurance certificate.

## Content rules

- The bundled bank has 7,011 **official** questions from the A/B page updated 30/10/2026; the current PDF has metadata 29/10/2026 (`data/quizzes/official.json`, `source: "official"`) and 305 **original didactic** questions (`data/quizzes/bank.json`, `source: "original"`). All 7,316 are active. Never label the original ones as official.
- Official questions have no ministerial explanation. `data/quizzes/explanations.json` holds separate **editorial, non-ministerial** explanations for all 7,011 official questions, keyed by ID. All 7,011 entries are `status: "verified"` with `reviewedAt`; the synthetic and module-link layers are no longer used. Keep `answer` only in `official.json`; never present editorial text as ministerial. The 305 original questions carry full explanations.
- Every question needs `id`, `topic`, `difficulty`, `question`, `answer` (boolean), `explanation`, `source`, `sourceVersion`. `whyWrong` is strongly recommended.
- Official/imported questions must keep their original wording and be marked with `source: "official"`; the UI shows a “Ministeriale” badge. Do not invent an answer or alter the official answer.
- Lessons live in `data/lessons/NN.json` with `id`, `order`, `part`, `topic`, `title`, `subtitle`, `minutes`, `level`, `updatedAt`, `objectives`, `sections`, `miniQuiz`, `references`, `audit`. `data/lessons/index.json` must list every module.
- Dashboard warning lights use 28 SVGs in `assets/images/spie-cruscotto/`, mapped by `data/assets/dashboard-icons.json` and credited in `data/assets/credits-dashboard-icons.json`; `sign.officialImage` points to them. Signs live in `data/signs/signs.json` with `id`, `name`, `category`, `shape`, `symbol`, optional `text`/`value`, `officialImage`, `meaning`, `behavior`, `limits`, `example`, `mistakes`, `lesson`. Lesson views also add `EXTRA_LESSON_SIGNS` for cross-topic references. Wikimedia SVG replacements must be public domain or compatible and credited in `THIRD_PARTY_NOTICES.md`.
- Every lesson must keep at least two HTTPS `references` and an `audit` object with `status` (`reviewed`/`sourced`), `verifiedAt`, `normativeCutoff`, `notes`. A reviewed lesson needs a date; a sourced lesson must have `verifiedAt: null`. `tests/audit.test.js` enforces this and currently requires all 25 lessons reviewed.
- Keep the 25-topic / 4-part structure in `data/config/app.json` aligned with lesson topics and question topics.

## Tests and invariants

- `tests/data.test.js` asserts 25 topics, 25 modules, 305 original questions, 7,011 official questions, the 30/10/2026 page version, the 29/10/2026 PDF metadata, verification counts, official image paths, no duplicate official text+image, valid mini-quiz links, manifest icons and service-worker precache entries. Update it deliberately if counts change.
- `tools/verify_official_pdf.py <pdf>` requires `pypdf`, compares all 7,011 texts and answers with the current A/B PDF, and exits non-zero on any mismatch. It does not download the PDF and does not re-crop images.
- `tests/insights.test.js` fixes fragility categories, fragile filtering/order, and confidence aggregation. `tests/stats.test.js` covers slow-answer counts, confidence history, scenario/question metric separation, session labels and chronological trend order. `tests/quiz.test.js` covers the `fragili` and `intelligente` pools.
- `tests/assets.test.js` asserts 1,024 credits, 744 public-domain figures in `assets/images/official/` (3,959 associations), sign/catalog/credit consistency, and `questionImagesEnabled: true`.
- `assets/js/core/stats.js` computes readiness from course completion (40%), overall quiz accuracy (40%) and a recency-weighted average of the last five exams plus recent pass rate (20%). With fewer than 3 exams the exam component is scaled as provisional; level 4 requires at least 3 recent exams, 2 passed, a recent weighted average of at least 27/30 and at least 60% recent passes. `bestExam` remains a historical record only and must not drive readiness or level 4.
- `tests/exam.test.js` fixes the official exam contract: 30 questions, 20 minutes, max 3 errors, 4 errors = fail, unanswered = wrong. `tests/custom-exam.test.js` covers the proportional custom thresholds and `tests/scenarios.test.js` covers the 34-scenario bank, A/B/C distribution, alternative shuffling and the S32–S34 normative checks.
- `tests/audit.test.js` enforces lesson sources/audit metadata and the fixes for daytime lights, roundabout reform status and the 4.25 t alternative-fuel exception.
- `tests/sign-study.test.js` covers similar-sign ranking and visual-quiz generation (10 questions, 4 unique options, correct option present, small-pool fallback).
- `data/scenarios/scenarios.json` contains 34 original scenarios covering all 25 topics; they are didactic, never labeled official. Each has a scene, three choices, one correct answer, an explanation and a `lessonId`. Correct answers are distributed 11 A / 11 B / 12 C. Alternatives are shuffled per session without changing the JSON or the answer ID. S32 covers fog, S33 emergency-lane breakdown and S34 motorcycle first aid; S34 must not recommend helmet removal or unnecessary movement. Custom exams use the official pool by default and can opt into original questions; their error threshold is proportional (`customExamMaxErrors`: 1/2/3 for 10/20/30 questions) and they are stored as `custom-exam`, not `exam`.
- `tests/dashboard-icons.test.js` checks the 28 dashboard SVGs, their Commons mapping and attribution, and the `signs.json` → `credits.json` → `catalog.json` chain.
- `tests/quality.test.js` checks the PWA manifest, `index.html` accessibility/PWA requirements, full service-worker precache coverage, static size budgets and the CI contract (`npm test`, Playwright E2E, `npm run build`, deploy only from `main`). `tests/explanations.test.js` checks full 7,011-question coverage, no orphans, verified schema, references and that answers are not redefined. `npm run check:explanations` prints per-module coverage and exits non-zero on gaps. `npm run test:e2e` runs axe on 13 routes in light and dark themes and checks the editorial explanation UI; serious/critical violations must stay at zero. New 2.0.0 suites: `tests/scenarios.test.js`, `tests/mistakes.test.js`, `tests/custom-exam.test.js`.
- Do not weaken tests to make a change pass. Fix the logic or update the contract explicitly.

## Gotchas

- Hash routing (`#/impara`, `#/lezione/L01`, `#/esame/run`). Vercel needs no rewrite rules.
- The service worker is cache-first for assets; during development, bump the cache version by rerunning `build_sw.py` and reload twice (or clear site data) to see changes. `main.js` reloads automatically on `controllerchange` unless a quiz, exam or scenario session is active; clients older than 2.0.0 need one manual reload because they lack that listener.
- The 744 question figures are part of the public deploy and service-worker precache. If the public-domain declaration changes, set `questionImagesEnabled` to `false`, update credits/notices, and rebuild the service worker.
- The exam timer is timestamp-based and persisted in `sessionStorage`; reloading resumes it, closing the tab loses it.
- `openModal({ dismissible: false })` hides the close button and disables backdrop/Escape close.
- iOS Safari can evict `localStorage`; the JSON backup/restore in Settings is the recovery path.
- GitHub Pages deploys the `dist/` artifact produced by `npm run build`; the workflow runs unit tests and E2E before deploy. Version 2.0.3 was merged in PR #11 (squash `0ef8881`) and deployed by run `48533406117`; version 2.0.4 (S33 wording correction) was released from `hotfix/s33-normative-correction`; version 2.0.5 (lesson sign thumbnail containment) is released from `hotfix/lesson-sign-thumbnails`; version 2.1.0 (editorial explanations for L14/L17) was released from `feature/editorial-explanations`; version 2.2.0 (full editorial coverage and orphan audit) is released from `main`; production is <https://ecopraf.github.io/Gilda-Driver-License/>. `workflow_dispatch` on a non-main branch runs tests but skips deploy because of the `github.ref == 'refs/heads/main'` condition.
- Accessibility: do not put `aria-label` on `.sign-card`; its SVG may contain visible text and axe reports a label/content mismatch. Keep the artwork `aria-hidden` and the action in `.sr-only`. Use `progressBar(..., { label })` for every progress bar. White text on semantic fills must use `--success-solid` / `--danger-solid` / `--warn-solid`, not the soft `--success` / `--danger` / `--warn` text tokens.
