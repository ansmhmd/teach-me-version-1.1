#!/usr/bin/env node
// Fails if the gzip size of the entry JS chunks referenced by dist/index.html exceeds the budget (kB).
// usage: node scripts/check-bundle-size.mjs <dist-dir> <budget-kB>
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const [dist = 'dist', budgetArg = '200'] = process.argv.slice(2);
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const files = [...html.matchAll(/(?:src|href)="\/?(assets\/[^"]+\.js)"/g)].map((m) => m[1]);
if (!files.length) { console.error('No entry JS found in index.html'); process.exit(2); }
let total = 0;
for (const f of new Set(files)) {
  const kb = gzipSync(readFileSync(join(dist, f))).length / 1024;
  total += kb;
  console.log(`${f}: ${kb.toFixed(1)} kB gzip`);
}
console.log(`entry total: ${total.toFixed(1)} kB gzip (budget ${budgetArg} kB)`);
process.exit(total > Number(budgetArg) ? 1 : 0);
