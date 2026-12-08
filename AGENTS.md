# AGENTS.md — Gilda Drive License

## What this is

Static, no-build webapp for the Italian Patente B theory exam. Vanilla HTML/CSS/ES modules. No backend, no auth, no paid APIs. Progress is stored in `localStorage` under `gdl.state.v1`; an imported question bank lives in IndexedDB.

Question figures from the ministerial PDF are **not public**: they live in `reference/question-images/` (excluded by `.vercelignore`). `data/config/app.json` sets `questionImagesEnabled: false`, and `data.js` filters image questions out of the public bank. Do not re-enable them in production without a verified licence or authorization.

## Commands

```bash
npm test                      # node:test suites in tests/
python3 -m http.server 12000  # local static server (required; file:// breaks ES modules)
npm run serve                 # same server via package.json
python3 tools/build_sw.py     # regenerate service-worker.js precache list
```

Run `python3 tools/build_sw.py` after adding, renaming, or deleting any asset under `assets/`, `data/`, `icons/`, or after editing `index.html` / `manifest.json`.

## Layout

- `assets/js/core/` — pure logic: `storage`, `stats`, `quiz`, `exam`, `import`, `rng`, `date`, `format`. Keep DOM out of this folder.
- `assets/js/views/` — one module per route/view. Views return `{ title, node }` and are registered in `assets/js/main.js`.
- `assets/js/data.js` — loads `data/config/app.json`, lesson index and modules, signs, the original bank, `data/quizzes/official.json` and `data/assets/catalog.json`; filters image questions when `questionImagesEnabled` is false; builds search indexes and the official exam pool.
- `assets/js/store.js` — state mutations; always go through it rather than writing `localStorage` directly.
- `assets/js/ui.js` — DOM helpers, modals, toasts, `ring`, `progressBar`, `sourceBadge`, `setDocumentTitle`.
- `assets/js/signs-render.js` + `signs-symbols.js` — original schematic SVG fallback for road signs. `sign-visual.js` prefers `sign.officialImage` and falls back to `signSVG(sign, { size })`. `assets/images/signs/` holds three public-domain Wikimedia SVG speed limits (30/50/90) used through `officialImage`.
- `assets/js/icons.js` / `diagrams.js` — UI icons and lesson diagrams. `tools/export_diagrams.mjs` writes the 9 diagrams to `assets/images/diagrams/`.
- `tools/` — content generators, `build_sw.py`, `build_asset_catalog.py` (credits/catalog), `export_diagrams.mjs`. Generated `service-worker.js` must not be hand-edited.
- `reference/` — local-only question figures; `reference/question-images/` is gitignored and never deployed. `data/assets/credits.json` is the source of truth for asset provenance and licences.

## Content rules

- The bundled archive has 7,011 **official** questions from the A/B list updated 17/09/2026 (`data/quizzes/official.json`, `source: "official"`) and 250 **original didactic** questions (`data/quizzes/bank.json`, `source: "original"`). The public bank is 3,052 official + 250 original because 3,959 image questions are filtered out. Never label the original ones as official.
- Official questions have no ministerial explanation: keep the neutral explanation and `lessonId`, and never invent a per-question reason. The 250 original questions carry full explanations.
- Every question needs `id`, `topic`, `difficulty`, `question`, `answer` (boolean), `explanation`, `source`, `sourceVersion`. `whyWrong` is strongly recommended.
- Official/imported questions must keep their original wording and be marked with `source: "official"`; the UI shows a “Ministeriale” badge. Do not invent an answer or alter the official answer.
- Lessons live in `data/lessons/NN.json` with `id`, `number`, `title`, `subtitle`, `topic`, `topicLabel`, `minutes`, `level`, `updated`, `objectives`, `sections`, `miniQuiz`, `summary`. `data/lessons/index.json` must list every module.
- Signs live in `data/signs/signs.json` with `id`, `name`, `category`, `shape`, `symbol`, optional `text`/`value`, `officialImage`, `meaning`, `behavior`, `limits`, `example`, `mistakes`, `lesson`. Lesson views also add `EXTRA_LESSON_SIGNS` for cross-topic references. Wikimedia SVG replacements must be public domain or compatible and credited in `THIRD_PARTY_NOTICES.md`.
- Keep the 25-topic / 4-part structure in `data/config/app.json` aligned with lesson topics and question topics.

## Tests and invariants

- `tests/data.test.js` asserts 25 topics, 25 modules, 250 original questions, 7,011 official questions, official image paths, no duplicate official text+image, valid mini-quiz links, manifest icons and service-worker precache entries. Update it deliberately if counts change.
- `tests/assets.test.js` asserts 826 credits, 744 reference-only figures (3,959 associations), sign/catalog/credit consistency, `.vercelignore`, and `questionImagesEnabled: false`.
- `tests/exam.test.js` fixes the exam contract: 30 questions, 20 minutes, max 3 errors, 4 errors = fail, unanswered = wrong.
- Do not weaken tests to make a change pass. Fix the logic or update the contract explicitly.

## Gotchas

- Hash routing (`#/impara`, `#/lezione/L01`, `#/esame/run`). Vercel needs no rewrite rules.
- The service worker is cache-first for assets; during development, bump the cache version by rerunning `build_sw.py` and reload twice (or clear site data) to see changes.
- `reference/` is deliberately not tracked, not precached and not deployed. Local study with figures requires editing `questionImagesEnabled` to `true`; do not commit that change for production. Tests must not require the reference files to exist.
- The exam timer is timestamp-based and persisted in `sessionStorage`; reloading resumes it, closing the tab loses it.
- `openModal({ dismissible: false })` hides the close button and disables backdrop/Escape close.
- iOS Safari can evict `localStorage`; the JSON backup/restore in Settings is the recovery path.
