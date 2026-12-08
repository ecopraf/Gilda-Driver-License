import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { diagramSVG } from '../assets/js/diagrams.js';

const names = ['tipi-strada', 'incrocio-destra', 'rotatoria', 'distanza', 'sorpasso', 'carico', 'luci', 'cinture', 'fermata'];
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'assets/images/diagrams');
await mkdir(out, { recursive: true });
for (const name of names) {
  const svg = diagramSVG(name);
  if (!svg) throw new Error(`Diagramma mancante: ${name}`);
  await writeFile(join(out, `${name}.svg`), svg, 'utf8');
}
console.log(`${names.length} diagrammi esportati in assets/images/diagrams/`);
