import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const source = readFileSync(join(process.cwd(), 'tools/e2e.mjs'), 'utf8');

const withoutComments = source
  .replace(/\/\*[\s\S]*?\*\//g, ' ')
  .replace(/(^|[^:\\])\/\/[^\n]*/g, '$1 ');

// Estrae gli argomenti di ogni chiamata assert ignorando stringhe e template,
// così la formattazione o gli a capo non possono aggirare i controlli.
function assertArguments(code) {
  const calls = [];
  const pattern = /assert\.([A-Za-z]+)\s*\(/g;
  let match;
  while ((match = pattern.exec(code))) {
    let index = pattern.lastIndex - 1;
    let depth = 0;
    let quote = null;
    for (; index < code.length; index += 1) {
      const char = code[index];
      if (quote) {
        if (char === '\\') { index += 1; continue; }
        if (char === quote) quote = null;
        continue;
      }
      if (char === "'" || char === '"' || char === '`') { quote = char; continue; }
      if (char === '(') depth += 1;
      else if (char === ')') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    calls.push({ method: match[1], args: code.slice(pattern.lastIndex, index) });
  }
  return calls;
}

const handleExpressions = [/\.\$\s*\(/, /\.\$\$\s*\(/, /\.waitForSelector\s*\(/];
const calls = assertArguments(withoutComments);

test('E2E: nessun assert ispeziona un handle Playwright', () => {
  const offenders = calls
    .filter((call) => handleExpressions.some((expression) => expression.test(call.args)))
    .map((call) => `assert.${call.method}(${call.args.replace(/\s+/g, ' ').slice(0, 120)})`);
  assert.deepEqual(offenders, [], `assert su handle Playwright (esplosione di memoria al fallimento): ${offenders.join(' | ')}`);
});

test('E2E: nessun assert usa una variabile assegnata da un handle Playwright', () => {
  const assignments = [...withoutComments.matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*await\s+[\w.$]+\.\$?(?:\$)?\s*\(/g)]
    .map((match) => match[1]);
  const offenders = [];
  for (const call of calls) {
    for (const name of assignments) {
      if (new RegExp(`\\b${name}\\b`).test(call.args)) offenders.push(`assert.${call.method} usa ${name}`);
    }
  }
  assert.deepEqual(offenders, [], `assert su variabili handle: ${offenders.join(' | ')}`);
});

test('E2E: i controlli DOM usano valori primitivi serializzabili', () => {
  for (const selector of ['#recovery-accept', '#recovery-apply']) {
    assert.ok(
      withoutComments.includes(`Boolean(document.querySelector('${selector}'))`),
      `il controllo ${selector} deve usare un booleano serializzabile`
    );
  }
});

test('E2E: ogni scenario definito è registrato esattamente una volta', () => {
  const defined = [...withoutComments.matchAll(/async function (test[A-Za-z0-9_]+)\s*\(/g)].map((match) => match[1]);
  const start = withoutComments.indexOf('const scenarios = [');
  assert.ok(start > -1, 'manca la sequenza aggregata degli scenari');
  const end = withoutComments.indexOf('const scenarioNames', start);
  const block = withoutComments.slice(start, end);
  const registered = [...block.matchAll(/\[\s*'([^']+)'\s*,\s*(test[A-Za-z0-9_]+)\s*\]/g)].map((match) => match[2]);
  assert.deepEqual([...registered].sort(), [...defined].sort(), 'la sequenza aggregata non esegue esattamente tutti gli scenari definiti');
  assert.equal(new Set(registered).size, registered.length, 'la sequenza aggregata contiene scenari duplicati');
});

test('E2E: un fallimento o un esecuzione parziale non può risultare PASS', () => {
  assert.match(withoutComments, /E2E TOTAL expected=\$\{scenarios\.length\} executed=\$\{executed\} passed=\$\{passed\} failed=\$\{failures\}/);
  assert.ok(/executed !== scenarios\.length/.test(withoutComments), 'manca il controllo di esecuzione completa');
  const exitFailures = [...withoutComments.matchAll(/process\.exit\(1\)/g)].length;
  assert.ok(exitFailures >= 2, 'mancano gli exit code non-zero per fallimento e per esecuzione incompleta');
});
