#!/usr/bin/env node
// Safe key audit: NEVER prints a key. Decodes only the public JWT header/payload of legacy keys
// and reports which Postgres role each key really has. Run before touching any security code.
//   node scripts/check-supabase-keys.mjs                      (scans the default env files)
//   node scripts/check-supabase-keys.mjs path/to/.env ...     (explicit files)
import { readFileSync, existsSync } from 'node:fs';

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['apps/api/.env', 'apps/web/.env', 'apps/web-v2/.env', 'apps/api/.env.local', 'apps/web-v2/.env.local'];

const SECRET_NAMES = /service|secret/i;
const PUBLIC_PREFIX = /^VITE_|^NEXT_PUBLIC_/;
let problems = 0;
const bad = (msg) => { problems++; console.log(`  PROBLEM  ${msg}`); };
const ok = (msg) => console.log(`  ok       ${msg}`);

function parseEnv(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 1) continue;
    out[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^['"]|['"]$/g, '');
  }
  return out;
}

function describe(value) {
  if (!value || /your-|here$|^$/.test(value)) return { kind: 'placeholder' };
  if (value.startsWith('sb_publishable_')) return { kind: 'publishable' };
  if (value.startsWith('sb_secret_')) return { kind: 'secret' };
  const parts = value.split('.');
  if (parts.length === 3) {
    try {
      const p = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      return { kind: 'jwt', role: p.role, ref: p.ref, exp: p.exp };
    } catch { /* fall through */ }
  }
  return { kind: 'unknown' };
}

const refs = new Set();
for (const f of files) {
  if (!existsSync(f)) continue;
  console.log(`\n${f}`);
  const env = parseEnv(readFileSync(f, 'utf8'));
  for (const [name, value] of Object.entries(env)) {
    if (!/SUPABASE.*(KEY|SECRET)/i.test(name)) continue;
    const d = describe(value);
    const label = d.kind === 'jwt' ? `jwt role=${d.role} ref=${d.ref ?? '?'}` : d.kind;
    console.log(`  ${name}: ${label}`);
    if (d.ref) refs.add(d.ref);
    const isServiceRole = d.role === 'service_role' || d.kind === 'secret';
    if (PUBLIC_PREFIX.test(name) && isServiceRole) bad(`${name} is a service-role/secret key in a PUBLIC (browser) variable. Rotate it NOW.`);
    else if (/ANON|PUBLISHABLE/i.test(name) && isServiceRole) bad(`${name} holds a service-role key: the API bypasses RLS everywhere and the name hides it. Fix the variable and rotate.`);
    else if (SECRET_NAMES.test(name) && (d.role === 'anon' || d.kind === 'publishable')) bad(`${name} holds an anon/publishable key; admin operations will fail.`);
    else if (d.kind !== 'placeholder') ok(`${name} matches its name`);
  }
}
if (refs.size > 1) bad(`keys belong to ${refs.size} different Supabase projects (${[...refs].join(', ')}). Check you are not mixing staging and production.`);
console.log(problems ? `\n${problems} problem(s) found.` : '\nNo key problems found.');
process.exit(problems ? 1 : 0);
