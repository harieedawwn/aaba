// node tests/run.mjs : node --check on every .js/.mjs file + run every *.selftest.mjs. Non-zero exit on failure.
import { readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    if (n.startsWith('.') || n === 'node_modules') continue;
    const p = join(d, n);
    statSync(p).isDirectory() ? walk(p) : /\.m?js$/.test(n) && files.push(p);
  }
})(root);
let bad = 0, checked = 0, ran = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  checked++; if (r.status) { bad++; console.error('SYNTAX', f, '\n' + r.stderr); }
  if (f.endsWith('.selftest.mjs')) {
    const t = spawnSync(process.execPath, [f], { encoding: 'utf8' });
    ran++; if (t.status) { bad++; console.error('SELFTEST FAIL', f, '\n' + t.stdout + t.stderr); }
  }
}
console.log(`${checked} files checked, ${ran} selftests, ${bad ? bad + ' FAILED' : 'all OK'}`);
process.exit(bad ? 1 : 0);
