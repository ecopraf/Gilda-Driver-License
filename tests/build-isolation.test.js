import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  INDIVIDUAL_BUILD_EXCLUDE,
  INDIVIDUAL_BUILD_INCLUDE,
  INDIVIDUAL_FORBIDDEN_OUTPUT,
  INDIVIDUAL_FORBIDDEN_SOURCE_PATTERNS,
  INDIVIDUAL_REQUIRED_OUTPUT,
  assertIndividualBuildSurface
} from '../tools/build/individual.mjs';

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) files.push(...walk(path));
    else files.push(path);
  }
  return files;
}

test('la superficie di build Individual è esplicita e non include Autoscuole', () => {
  assert.ok(INDIVIDUAL_BUILD_INCLUDE.includes('index.html'));
  assert.ok(INDIVIDUAL_BUILD_INCLUDE.includes('assets'));
  assert.ok(INDIVIDUAL_BUILD_INCLUDE.includes('data'));
  for (const forbidden of ['apps', 'packages', 'docs', 'tests', 'tools', 'vercel.json', 'package.json']) {
    assert.ok(INDIVIDUAL_BUILD_EXCLUDE.includes(forbidden), `manca esclusione ${forbidden}`);
    assert.equal(INDIVIDUAL_BUILD_INCLUDE.includes(forbidden), false, `include non deve contenere ${forbidden}`);
  }
});

test('la build Individual reale non contiene artefatti Autoscuole o documentazione', () => {
  execFileSync(process.execPath, ['tools/build_site.mjs'], { cwd: process.cwd(), stdio: 'pipe' });
  const entries = readdirSync('dist');
  for (const forbidden of INDIVIDUAL_FORBIDDEN_OUTPUT) {
    assert.equal(entries.includes(forbidden), false, `dist contiene ${forbidden}`);
  }
  for (const required of INDIVIDUAL_REQUIRED_OUTPUT) {
    assert.equal(existsSync(join('dist', required)), true, `dist manca ${required}`);
  }
  assert.equal(assertIndividualBuildSurface(entries), true);
});

test('la build versiona i JavaScript e impedisce il riuso dell’URL legacy', () => {
  execFileSync(process.execPath, ['tools/build_site.mjs'], { cwd: process.cwd(), stdio: 'pipe' });
  const index = readFileSync('dist/index.html', 'utf8');
  const match = index.match(/src="\.\/(assets-v\/[^"]+\/js\/main\.js)"/);
  assert.ok(match, 'main.js versionato non trovato in index.html');
  assert.equal(index.includes('./assets/js/main.js'), false, 'index.html riusa il vecchio URL JS');
  assert.equal(existsSync('dist/assets/js'), false, 'la build contiene ancora il vecchio albero JS ambiguo');

  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const sw = readFileSync('dist/service-worker.js', 'utf8');
  const version = sw.match(/const VERSION = "([^"]+)"/)?.[1];
  assert.ok(version?.startsWith(`${pkg.version}-`), `versione service worker inattesa: ${version}`);
  const coreMatch = sw.match(/const CORE = (\[[\s\S]*?\]);/);
  assert.ok(coreMatch, 'CORE production non trovato');
  const core = new Set(JSON.parse(coreMatch[1]));
  const jsFiles = readdirSync('dist/assets-v', { recursive: true })
    .filter((file) => String(file).endsWith('.js'))
    .map((file) => `assets-v/${String(file).replaceAll('\\', '/')}`);
  assert.ok(jsFiles.length > 0);
  for (const file of jsFiles) assert.ok(core.has(file), `modulo versionato non precachato: ${file}`);
  assert.equal([...core].some((url) => url.startsWith('assets/js/')), false, 'CORE contiene URL JS legacy');
  assert.notEqual(match[1], 'assets/js/main.js');
});

test('la configurazione Vercel pubblica la build versionata e include gli strumenti', () => {
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
  assert.equal(config.buildCommand, 'npm run build');
  assert.equal(config.outputDirectory, 'dist');
  const ignore = readFileSync('.vercelignore', 'utf8');
  assert.equal(/^tools\/$/m.test(ignore), false, '.vercelignore esclude gli strumenti necessari alla build');
});

test('il bundle Individual non importa Supabase o moduli Autoscuole', () => {
  const files = walk('assets/js').filter((file) => file.endsWith('.js'));
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    for (const pattern of INDIVIDUAL_FORBIDDEN_SOURCE_PATTERNS) {
      if (pattern.source === 'supabase') continue;
      assert.equal(pattern.test(source), false, `${file} corrisponde a ${pattern}`);
    }
    assert.equal(/from\s+['"][^'"]*supabase|import\(\s*['"][^'"]*supabase/i.test(source), false, `${file} importa Supabase`);
    assert.equal(/from\s+['"][^'"]*apps\/autoscuole/i.test(source), false, `${file} importa Autoscuole`);
  }
});
