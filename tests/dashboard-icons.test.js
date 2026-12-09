import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));

test('le spie del cruscotto usano le 28 icone Wikimedia mappate', () => {
  const signs = read('data/signs/signs.json').signs;
  const dashboard = read('data/assets/dashboard-icons.json');
  const icons = dashboard.icons;
  assert.equal(icons.length, 28);
  assert.equal(new Set(icons.map((icon) => icon.id)).size, icons.length);
  assert.equal(new Set(icons.map((icon) => icon.filename)).size, icons.length);

  const byId = new Map(icons.map((icon) => [icon.id, icon]));
  const spie = signs.filter((sign) => sign.category === 'spie');
  assert.equal(spie.length, 28);
  assert.equal(new Set(spie.map((sign) => sign.officialImage)).size, spie.length);
  for (const sign of spie) {
    const icon = byId.get(sign.id);
    assert.ok(icon, `${sign.id}: icona non mappata`);
    assert.equal(sign.officialImage, `assets/images/spie-cruscotto/${icon.filename}`);
    assert.equal(sign.imageCredit, `dashboard-${sign.id}`);
    const file = join(root, sign.officialImage);
    assert.ok(existsSync(file), `${sign.id}: file mancante ${sign.officialImage}`);
    const svg = readFileSync(file, 'utf8');
    assert.match(svg, /<svg[\s>]/, `${sign.id}: SVG non valido`);
    assert.doesNotMatch(svg, /Wikimedia Error/, `${sign.id}: download fallito`);
  }
});

test('credits-dashboard-icons.json attribuisce ogni icona', () => {
  const credits = read('data/assets/credits-dashboard-icons.json');
  assert.equal(credits.icons.length, 28);
  for (const icon of credits.icons) {
    assert.ok(icon.id && icon.name && icon.filename, `campi base mancanti: ${icon.id}`);
    assert.ok(icon.source.startsWith('File:'), `fonte Commons mancante: ${icon.id}`);
    assert.match(icon.originalUrl, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.ok(icon.author, `autore mancante: ${icon.id}`);
    assert.ok(icon.license, `licenza mancante: ${icon.id}`);
    assert.ok(icon.licenseUrl, `URL licenza mancante: ${icon.id}`);
    assert.ok(icon.modification, `modifica mancante: ${icon.id}`);
    assert.equal(icon.acquiredAt, '2026-12-09');
    assert.ok(existsSync(join(root, 'assets/images/spie-cruscotto', icon.filename)), `file mancante: ${icon.filename}`);
  }
});

test('credits.json e catalog.json includono le spie illustrate', () => {
  const signs = read('data/signs/signs.json').signs.filter((sign) => sign.category === 'spie');
  const credits = read('data/assets/credits.json');
  const catalog = read('data/assets/catalog.json');
  const creditById = new Map(credits.assets.map((asset) => [asset.id, asset]));
  const catalogById = new Map(catalog.signs.map((sign) => [sign.id, sign]));
  for (const sign of signs) {
    const credit = creditById.get(`sign-${sign.id}`);
    assert.ok(credit, `credito mancante: ${sign.id}`);
    assert.equal(credit.path, sign.officialImage);
    assert.equal(credit.source, 'Wikimedia Commons — Category:Dashboard_SVG_icons');
    assert.ok(credit.license && credit.author && credit.sourceUrl, `attribuzione incompleta: ${sign.id}`);
    assert.equal(catalogById.get(sign.id).path, sign.officialImage);
  }
});
