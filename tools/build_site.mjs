import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { INDIVIDUAL_BUILD_INCLUDE, INDIVIDUAL_REQUIRED_OUTPUT, assertIndividualBuildSurface } from './build/individual.mjs';

const root = process.cwd();
const out = join(root, 'dist');

function copyEntry(source, destination) {
  if (statSync(source).isDirectory()) {
    mkdirSync(destination, { recursive: true });
    for (const entry of readdirSync(source)) copyEntry(join(source, entry), join(destination, entry));
  } else {
    copyFileSync(source, destination);
  }
}

function listFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) files.push(...listFiles(path));
    else files.push(path);
  }
  return files;
}

function fingerprintJavaScript(dir) {
  const hash = createHash('sha256');
  for (const file of listFiles(dir).sort()) {
    const relative = file.slice(dir.length + 1).replaceAll('\\', '/');
    hash.update(relative);
    hash.update('\0');
    hash.update(readFileSync(file));
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 12);
}

function versionJavaScriptAssets() {
  const source = join(root, 'assets', 'js');
  const fingerprint = fingerprintJavaScript(source);
  const versioned = join(out, 'assets-v', fingerprint, 'js');
  copyEntry(source, versioned);
  rmSync(join(out, 'assets', 'js'), { recursive: true, force: true });

  const indexPath = join(out, 'index.html');
  const index = readFileSync(indexPath, 'utf8');
  const script = `./assets-v/${fingerprint}/js/main.js`;
  const nextIndex = index.replace('./assets/js/main.js', script);
  if (nextIndex === index) throw new Error('build incompleta: script main.js non trovato in index.html');
  writeFileSync(indexPath, nextIndex);

  const swPath = join(out, 'service-worker.js');
  let sw = readFileSync(swPath, 'utf8');
  const coreMatch = sw.match(/const CORE = \[([\s\S]*?)\];/);
  if (!coreMatch) throw new Error('build incompleta: CORE del service worker non trovato');
  const core = JSON.parse(`[${coreMatch[1].trim().replace(/,\s*$/, '')}]`);
  const versionedCore = core.map((url) => (
    url.startsWith('assets/js/') ? `assets-v/${fingerprint}/js/${url.slice('assets/js/'.length)}` : url
  ));
  const packageVersion = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
  sw = sw.replace(/const VERSION = "[^"]+";/, `const VERSION = "${packageVersion}-${fingerprint}";`);
  sw = sw.replace(coreMatch[0], `const CORE = ${JSON.stringify(versionedCore, null, 2)};`);
  writeFileSync(swPath, sw);

  for (const url of versionedCore) {
    if (!url.startsWith('assets-v/')) continue;
    if (!existsSync(join(out, url))) throw new Error(`build incompleta: asset versionato mancante ${url}`);
  }
  return fingerprint;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const entry of INDIVIDUAL_BUILD_INCLUDE) {
  const source = join(root, entry);
  if (!existsSync(source)) throw new Error(`build incompleta: manca la sorgente ${entry}`);
  copyEntry(source, join(out, entry));
}

const javascriptFingerprint = versionJavaScriptAssets();

for (const required of INDIVIDUAL_REQUIRED_OUTPUT) {
  if (!existsSync(join(out, required))) throw new Error(`build incompleta: manca ${required}`);
}
assertIndividualBuildSurface(readdirSync(out));

const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else files.push(path);
  }
};
walk(out);
const bytes = files.reduce((total, file) => total + statSync(file).size, 0);
console.log(`Build statica: ${files.length} file, ${Math.round(bytes / 1024 / 1024)} MB in dist/`);
