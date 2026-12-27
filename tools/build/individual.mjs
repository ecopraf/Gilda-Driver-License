/**
 * Superficie di build esplicita per Gilda Individual.
 *
 * La build individuale non deve includere codice, configurazioni o asset
 * destinati a Gilda Autoscuole. Ogni nuova directory di primo livello deve
 * essere aggiunta qui solo dopo una revisione esplicita.
 */
export const INDIVIDUAL_BUILD_INCLUDE = Object.freeze([
  '.nojekyll',
  'THIRD_PARTY_NOTICES.md',
  'assets',
  'data',
  'icons',
  'index.html',
  'licenses',
  'manifest.json',
  'service-worker.js'
]);

export const INDIVIDUAL_BUILD_EXCLUDE = Object.freeze([
  '.agent_tmp',
  '.git',
  '.github',
  '.vercelignore',
  'AGENTS.md',
  'CHANGELOG.md',
  'README.md',
  'apps',
  'dist',
  'docs',
  'node_modules',
  'package-lock.json',
  'package.json',
  'packages',
  'tests',
  'tools',
  'vercel.json'
]);

export const INDIVIDUAL_REQUIRED_OUTPUT = Object.freeze([
  'index.html',
  'manifest.json',
  'service-worker.js',
  'data/config/app.json'
]);

export const INDIVIDUAL_FORBIDDEN_OUTPUT = Object.freeze([
  '.agent_tmp',
  '.vercelignore',
  'apps',
  'docs',
  'package.json',
  'packages',
  'tests',
  'tools',
  'vercel.json'
]);

export const INDIVIDUAL_FORBIDDEN_SOURCE_PATTERNS = Object.freeze([
  /@supabase\//i,
  /supabase/i,
  /apps\/autoscuole/i,
  /assets\/js\/schools/i
]);

export function assertIndividualBuildSurface(entries = []) {
  const present = new Set(entries);
  const forbidden = INDIVIDUAL_FORBIDDEN_OUTPUT.filter((entry) => present.has(entry));
  if (forbidden.length) throw new Error(`Build individuale contaminata: ${forbidden.join(', ')}`);
  return true;
}
