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

test('le figure dei quesiti sono pubbliche e di pubblico dominio', () => {
  const credits = read('data/assets/credits.json');
  const figures = credits.assets.filter((asset) => asset.category === 'figura-quesito');
  assert.equal(figures.length, 744);
  assert.equal(figures.reduce((sum, asset) => sum + asset.questionCount, 0), 3959);
  for (const figure of figures) {
    assert.equal(figure.distribution, 'public');
    assert.equal(figure.rightsStatus, 'public-domain');
    assert.equal(figure.license, 'Public domain');
    assert.ok(figure.path.startsWith('/assets/images/official/'));
    assert.ok(existsSync(join(root, figure.path.replace(/^\//, ''))), `file mancante: ${figure.path}`);
  }
  assert.ok(credits.assets.every((asset) => asset.distribution === 'public'));
  assert.match(credits.sourceVersions.publicDomainDeclaration, /2026-12-08/);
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
  assert.equal(catalog.questionFigures.enabled, true);
  assert.equal(catalog.questionFigures.directory, '/assets/images/official');
  assert.equal(catalog.questionFigures.rightsStatus, 'public-domain');
});

test('la configurazione pubblica include le figure di pubblico dominio', () => {
  const config = read('data/config/app.json');
  assert.equal(config.questionImagesEnabled, true);
  const official = read('data/quizzes/official.json');
  for (const question of official.questions) {
    if (question.image) assert.ok(question.image.startsWith('/assets/images/official/'));
  }
});
