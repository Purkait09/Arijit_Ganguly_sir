/**
 * Builds an offline, double-click preview of the public website from a running server.
 *
 *   node scripts/static-preview.mjs http://localhost:3300 ./preview
 *
 * Produces plain HTML + CSS + fonts + images with relative links, so `index.html` opens
 * straight from disk (file://) with nothing installed. JavaScript is removed (Next.js
 * bundles cannot load from file://); the site is built to work without it. The enquiry
 * form is replaced by a note, because it needs the real server.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';

const [base = 'http://localhost:3300', outDir = './preview'] = process.argv.slice(2);
const PAGES = ['/', '/about', '/programmes', '/neet', '/teaching-approach', '/faq', '/contact', '/privacy', '/terms'];

const pageFile = (p) => (p === '/' ? 'index.html' : `${p.slice(1)}/index.html`);
const assets = new Set();
const published = [];

async function fetchOk(path) {
  const res = await fetch(new URL(path, base), { redirect: 'manual' });
  return res.status === 200 ? res : null;
}

// Relative path from one output file to another.
const rel = (fromFile, toFile) => {
  const r = posix.relative(posix.dirname(fromFile), toFile);
  return r === '' ? posix.basename(toFile) : r;
};

function rewrite(html, file, livePages) {
  // Drop scripts and preload hints for scripts (they cannot run from file://).
  html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (m) => (m.includes('application/ld+json') ? m : ''));
  html = html.replace(/<link\b[^>]*rel="(?:preload|modulepreload)"[^>]*as="script"[^>]*\/?>/gi, '');
  html = html.replace(/<link\b[^>]*as="script"[^>]*\/?>/gi, '');
  html = html.replace(/<link\b[^>]*rel="preload"[^>]*as="font"[^>]*\/?>/gi, ''); // cross-origin font preloads fail on file://

  // Collect and relativise static assets.
  html = html.replace(/(["'(])\/(_next\/static\/[^"')\s]+|images\/[^"')\s]+|icon\.svg[^"')\s]*|media\/[^"')\s]+)/g, (_m, q, p) => {
    const clean = p.split('?')[0].replace(/\\+$/, '');
    assets.add(clean);
    return `${q}${rel(file, clean)}`;
  });
  // next/image optimised URLs → the original image.
  html = html.replace(/\/_next\/image\?url=([^&"]+)[^"\s]*/g, (_m, u) => {
    const src = decodeURIComponent(u).replace(/^\//, '');
    assets.add(src);
    return rel(file, src);
  });
  html = html.replace(/\s(?:srcset|imagesizes)="[^"]*"/g, '');

  // Internal page links → relative index.html files (anchors kept).
  html = html.replace(/href="(\/[a-z-]*)(#[^"]*)?"/g, (m, p, hash = '') => {
    const target = p === '' ? '/' : p;
    if (!livePages.includes(target)) return m.startsWith('href="/#') ? m : `href="${rel(file, 'index.html')}"`;
    return `href="${rel(file, pageFile(target))}${hash}"`;
  });
  html = html.replace(/href="\/contact\?[^"#]*(#[^"]*)?"/g, (_m, hash = '') => `href="${rel(file, 'contact/index.html')}${hash}"`);
  html = html.replace(/href="#top"/g, 'href="#top"');

  // The enquiry form needs the real server: replace it with a note.
  html = html.replace(/<form class="enquiry"[\s\S]*?<\/form>/, `<div class="confirm"><h2>Offline preview</h2><p>The enquiry form works on the live website. For now, call or WhatsApp <a href="tel:+918583828715">+91&nbsp;85838&nbsp;28715</a>.</p></div>`);

  // Slim notice so nobody mistakes this for the live site.
  html = html.replace(/<body([^>]*)>/, `<body$1><div style="background:#1D3040;color:#F5F1E8;font:500 13px/1.4 system-ui,sans-serif;text-align:center;padding:6px 12px">Offline preview of the website — forms and the admin panel work only on the live site</div>`);
  return html;
}

async function main() {
  const live = [];
  for (const p of PAGES) if (await fetchOk(p)) live.push(p);
  for (const p of live) {
    const file = pageFile(p);
    const html = await (await fetchOk(p)).text();
    const out = join(outDir, file);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, rewrite(html, file, live));
    published.push(file);
  }
  // Fonts referenced from CSS files.
  for (const a of [...assets]) {
    if (!a.endsWith('.css')) continue;
    const res = await fetchOk(`/${a}`);
    if (!res) continue;
    let css = await res.text();
    css = css.replace(/url\((["']?)\/(_next\/static\/[^)"']+)\1\)/g, (_m, q, p) => { assets.add(p); return `url(${q}${rel(a, p)}${q})`; });
    // Relative font URLs (e.g. ../media/x.woff2) resolve against the stylesheet's own folder.
    for (const m of css.matchAll(/url\((["']?)(\.\.?\/[^)"']+)\1\)/g)) assets.add(posix.normalize(posix.join(posix.dirname(a), m[2])));
    await mkdir(dirname(join(outDir, a)), { recursive: true });
    await writeFile(join(outDir, a), css);
  }
  for (const a of assets) {
    if (a.endsWith('.css')) continue;
    const res = await fetchOk(`/${a}`);
    if (!res) { console.warn('missing asset', a); continue; }
    await mkdir(dirname(join(outDir, a)), { recursive: true });
    await writeFile(join(outDir, a), Buffer.from(await res.arrayBuffer()));
  }
  console.log(`Preview written to ${outDir}: ${published.length} pages, ${assets.size} assets.`);
  console.log('Pages:', published.join(', '));
}

main().catch((e) => { console.error(e); process.exit(1); });
