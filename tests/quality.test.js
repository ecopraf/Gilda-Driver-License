import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const read = (path) => readFileSync(join(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const bytes = (path) => statSync(join(root, path)).size;
const listFiles = (dir) => readdirSync(join(root, dir), { recursive: true })
  .filter((entry) => statSync(join(root, dir, entry)).isFile());

test('manifest PWA installabile e completo', () => {
  const manifest = json('manifest.json');
  assert.equal(manifest.lang, 'it');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.name && manifest.short_name);
  assert.ok(manifest.theme_color && manifest.background_color);
  const icons = new Map(manifest.icons.map((icon) => [`${icon.sizes}:${icon.purpose}`, icon]));
  assert.ok(icons.has('192x192:any'));
  assert.ok(icons.has('512x512:any'));
  assert.ok(icons.has('512x512:maskable'));
  for (const icon of manifest.icons) {
    assert.ok(existsSync(join(root, icon.src.replace(/^\.\//, ''))), `icona mancante: ${icon.src}`);
  }
  assert.ok(manifest.shortcuts.length >= 3);
  for (const shortcut of manifest.shortcuts) assert.match(shortcut.url, /^\.\/#\//);
});

test('index.html ha i requisiti di accessibilità e PWA', () => {
  const html = read('index.html');
  assert.match(html, /<html lang="it"/);
  assert.match(html, /name="viewport"/);
  assert.match(html, /rel="manifest"/);
  assert.match(html, /rel="apple-touch-icon"/);
  assert.match(html, /class="skip-link"/);
  assert.match(html, /<main id="view"[^>]*tabindex="-1"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /name="theme-color"/);
  assert.doesNotMatch(html, /(?:src|href)="https?:\/\//, 'risorse esterne non consentite');
});

test('il service worker precacha tutti i moduli, i CSS e i dati', () => {
  const sw = read('service-worker.js');
  const block = sw.match(/const CORE = \[(.*?)\];/s);
  assert.ok(block, 'blocco CORE non trovato');
  const core = new Set([...block[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]));
  assert.ok(core.size > 1000, `precache troppo piccola: ${core.size}`);
  for (const file of listFiles('assets/js')) assert.ok(core.has(`assets/js/${file}`), `modulo non precachato: ${file}`);
  for (const file of listFiles('assets/css')) assert.ok(core.has(`assets/css/${file}`), `CSS non precachato: ${file}`);
  for (const file of ['manifest.json', 'data/config/app.json', 'data/lessons/index.json', 'data/quizzes/official.json', 'data/quizzes/explanations.json', 'data/signs/signs.json', 'data/scenarios/scenarios.json', 'icons/icon-192.png']) {
    assert.ok(core.has(file), `risorsa non precachata: ${file}`);
  }
  assert.match(sw, /const VERSION = "/);
});

test('budget di performance statici rispettati', () => {
  const jsBytes = listFiles('assets/js').reduce((total, file) => total + bytes(`assets/js/${file}`), 0);
  const cssBytes = listFiles('assets/css').reduce((total, file) => total + bytes(`assets/css/${file}`), 0);
  const imageBytes = listFiles('assets/images').reduce((total, file) => total + bytes(`assets/images/${file}`), 0);
  assert.ok(jsBytes < 500 * 1024, `JavaScript troppo pesante: ${Math.round(jsBytes / 1024)} KB`);
  assert.ok(cssBytes < 100 * 1024, `CSS troppo pesante: ${Math.round(cssBytes / 1024)} KB`);
  assert.ok(bytes('data/quizzes/official.json') < 6 * 1024 * 1024, 'banca ufficiale troppo pesante');
  assert.ok(imageBytes < 20 * 1024 * 1024, `immagini troppo pesanti: ${Math.round(imageBytes / 1024 / 1024)} MB`);
});

test('la verifica PWA iOS è documentata', () => {
  assert.ok(existsSync(join(root, 'docs/pwa-ios-verification.md')));
  const doc = read('docs/pwa-ios-verification.md');
  assert.match(doc, /Safari/);
  assert.match(doc, /Aggiungi alla schermata Home/);
  assert.match(doc, /localStorage/);
});

test('la pipeline esegue unit test, E2E e build prima del deploy', () => {
  const workflow = read('.github/workflows/pages.yml');
  assert.match(workflow, /npm ci/);
  assert.match(workflow, /npm test/);
  assert.match(workflow, /playwright-core install --with-deps chromium/);
  assert.match(workflow, /npm run test:e2e/);
  assert.match(workflow, /npm run build/);
  assert.match(workflow, /needs: test/);
  assert.match(workflow, /github\.ref == 'refs\/heads\/main'/);
  const pkg = json('package.json');
  assert.equal(pkg.scripts.build, 'node tools/build_site.mjs');
  assert.ok(existsSync(join(root, 'tools/build_site.mjs')));
});
