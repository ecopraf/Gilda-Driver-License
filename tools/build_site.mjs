import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const out = join(root, 'dist');
const excluded = new Set(['.git', '.github', 'dist', 'node_modules', 'tests', 'tools', 'AGENTS.md', 'README.md', 'CHANGELOG.md']);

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
for (const entry of readdirSync(root)) {
  if (!excluded.has(entry)) copyEntry(join(root, entry), join(out, entry));
}

for (const required of ['index.html', 'manifest.json', 'service-worker.js', 'data/config/app.json']) {
  if (!existsSync(join(out, required))) throw new Error(`build incompleta: manca ${required}`);
}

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
