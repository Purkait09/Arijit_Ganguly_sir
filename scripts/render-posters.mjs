/**
 * Renders the poster image of each 3D subject model with the same engine the live site uses
 * (public/models-engine.js; run `npm run build:models` first), in headless Chromium.
 *
 *   node scripts/render-posters.mjs [--only=atom,dna] [--out=public/models]
 *
 * Output per model: <kind>.webp (900 px) and <kind>@2x.webp (1600 px), transparent background.
 * Also atom.png (600 px) for the share-image card.
 */
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const flag = (n) => args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const KINDS = (flag('only') ?? 'atom,benzene,dna,surface,chip').split(',');
const OUT = flag('out') ?? 'public/models';

const server = createServer(async (req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><body style="margin:0;background:transparent">'); }
  try {
    const body = await readFile(join('public', req.url.split('?')[0]));
    res.setHeader('content-type', 'text/javascript'); res.end(body);
  } catch { res.statusCode = 404; res.end(); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.goto(base + '/');
await mkdir(OUT, { recursive: true });
const save = async (file, dataUrl) => writeFile(join(OUT, file), Buffer.from(dataUrl.split(',')[1], 'base64'));

for (const kind of KINDS) {
  for (const [size, file] of [[900, `${kind}.webp`], [1600, `${kind}@2x.webp`]]) {
    const url = await page.evaluate(async ([b, k, s]) => (await import(`${b}/models-engine.js`)).renderPoster(k, s), [base, kind, size]);
    await save(file, url);
  }
  if (kind === 'atom') {
    const png = await page.evaluate(async ([b]) => (await import(`${b}/models-engine.js`)).renderPoster('atom', 600, 'image/png'), [base]);
    await save('atom.png', png);
  }
  console.log('rendered', kind);
}
await browser.close();
server.close();
