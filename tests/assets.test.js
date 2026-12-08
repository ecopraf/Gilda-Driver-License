import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));

test('credits.json descrive ogni asset locale con fonte e licenza', () => {
  const credits = read('data/assets/credits.json');
  assert.ok(credits.assets.length >= 800);
  const ids = new Set();
  for (const asset of credits.assets) {
    assert.ok(asset.id && !ids.has(asset.id), `id duplicato: ${asset.id}`);
    ids.add(asset.id);
    if (asset.path && asset.distribution === 'public') assert.ok(existsSync(join(root, asset.path.replace(/^\//, ''))), `file mancante: ${asset.path}`);
    assert.ok(asset.source, `fonte mancante per ${asset.id}`);
    assert.ok(asset.license, `licenza mancante per ${asset.id}`);
    assert.ok(asset.rightsStatus, `stato diritti mancante per ${asset.id}`);
  }
});

test('le figure dei quesiti restano solo nell archivio di riferimento', () => {
  const credits = read('data/assets/credits.json');
  const figures = credits.assets.filter((asset) => asset.category === 'figura-quesito');
  assert.equal(figures.length, 744);
  assert.equal(figures.reduce((sum, asset) => sum + asset.questionCount, 0), 3959);
  for (const figure of figures) {
    assert.equal(figure.distribution, 'reference-only');
    assert.equal(figure.rightsStatus, 'unverified');
    assert.ok(figure.path.startsWith('/reference/question-images/'));
  }
  const publicAssets = credits.assets.filter((asset) => asset.distribution === 'public');
  assert.ok(publicAssets.length > 0);
  for (const asset of publicAssets) if (asset.path) assert.ok(!asset.path.startsWith('/reference/'));
  assert.match(readFileSync(join(root, '.vercelignore'), 'utf8'), /^reference\/$/m);
  assert.match(readFileSync(join(root, '.gitignore'), 'utf8'), /^reference\/question-images\/$/m);
});

test('catalogo segnali coerente con signs.json e crediti', () => {
  const signs = read('data/signs/signs.json').signs;
  const catalog = read('data/assets/catalog.json');
  const credits = read('data/assets/credits.json');
  const creditIds = new Set(credits.assets.map((asset) => asset.id));
  assert.equal(catalog.signs.length, signs.length);
  for (const sign of catalog.signs) {
    assert.ok(creditIds.has(sign.creditId), `credito mancante: ${sign.creditId}`);
    if (sign.path) assert.ok(existsSync(join(root, sign.path.replace(/^\//, ''))), `immagine mancante: ${sign.path}`);
  }
  assert.equal(catalog.diagrams.length, 9);
  assert.equal(catalog.questionFigures.uniqueImages, 744);
  assert.equal(catalog.questionFigures.associations, 3959);
  assert.equal(catalog.questionFigures.enabled, false);
});

test('la configurazione pubblica non espone le figure non autorizzate', () => {
  const config = read('data/config/app.json');
  assert.equal(config.questionImagesEnabled, false);
  const official = read('data/quizzes/official.json');
  for (const question of official.questions) {
    if (question.image) assert.ok(question.image.startsWith('/reference/question-images/'));
  }
});
