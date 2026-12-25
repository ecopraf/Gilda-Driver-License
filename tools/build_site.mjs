import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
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

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const entry of INDIVIDUAL_BUILD_INCLUDE) {
  const source = join(root, entry);
  if (!existsSync(source)) throw new Error(`build incompleta: manca la sorgente ${entry}`);
  copyEntry(source, join(out, entry));
}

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
