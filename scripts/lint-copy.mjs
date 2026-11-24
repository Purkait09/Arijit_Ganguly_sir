// Fails the build if generic marketing language slips into the site's source copy.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BANNED = [
  'revolutionary', 'world-class', 'world class', 'cutting-edge', 'cutting edge', 'unparalleled',
  'transformational', 'transform your', 'unlock your', 'empower', 'learning journey', 'ecosystem', 'holistic',
  'excellence meets', 'your success is our mission', 'future leaders', 'state-of-the-art', 'best-in-class',
  '100% results', 'guaranteed results', 'number one', 'no.1', '#1 tuition',
  'unlock your potential', 'excellence meets', 'transform your learning', 'world-class academic', 'revolutionary learning',
  'guaranteed selection', 'guaranteed rank', 'assured selection',
];
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f);
  if (statSync(p).isDirectory()) { if (!['node_modules', '.next', 'fonts'].includes(f)) walk(p); }
  else if (/\.(tsx|ts|md)$/.test(p)) files.push(p);
});
['app', 'components', 'lib'].forEach(walk);

let problems = 0;
for (const f of files) {
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    const l = line.toLowerCase();
    for (const w of BANNED) if (l.includes(w)) { console.error(`✗ ${f}:${i + 1}  "${w}"`); problems++; }
  });
}
if (problems) { console.error(`\nCopy check failed: ${problems} phrase(s) to rewrite in plain language.`); process.exit(1); }
console.log('✓ Copy check passed.');
