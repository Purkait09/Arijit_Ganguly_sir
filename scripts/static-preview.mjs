/**
 * Exports the public website from a running production build as plain static files.
 *
 *   Offline preview (double-click index.html):
 *     node scripts/static-preview.mjs http://localhost:3300 ./preview
 *
 *   Hosted static site (e.g. GitHub Pages), with correct canonical/OG/sitemap URLs:
 *     node scripts/static-preview.mjs http://localhost:3300 ./site --site-url=https://user.github.io/repo
 *
 * Output: HTML + CSS + fonts + images with relative links. The React runtime is removed — the site
 * is built to work without it; only the small standalone motion script (public/motion.js) is kept. The enquiry form (which needs the real server) is replaced by
 * WhatsApp / Call / Directions actions.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const [base = 'http://localhost:3300', outDir = './preview'] = args.filter((a) => !a.startsWith('--'));
const siteUrl = flag('site-url')?.replace(/\/$/, '');
const hosted = !!siteUrl;
const origin = new URL(base).origin;

const PAGES = ['/', '/about', '/programmes', '/neet', '/teaching-approach', '/faq', '/contact', '/privacy', '/terms'];
const pageFile = (p) => (p === '/' ? 'index.html' : `${p.slice(1)}/index.html`);
const assets = new Set();
const published = [];

async function fetchOk(path) {
  const res = await fetch(new URL(path, base), { redirect: 'manual' });
  return res.status === 200 ? res : null;
}

const rel = (fromFile, toFile) => {
  const r = posix.relative(posix.dirname(fromFile), toFile);
  return r === '' ? posix.basename(toFile) : r;
};
/** Link to a page: `about/` style when hosted, `about/index.html` when opened from disk. */
const pageLink = (fromFile, page) => {
  const r = rel(fromFile, pageFile(page));
  if (!hosted) return r;
  const dir = r.replace(/index\.html$/, '');
  return dir === '' ? './' : dir;
};
/** Absolute public URL of a page path (hosted mode), with GitHub Pages' trailing slash. */
const publicUrl = (path = '/', hash = '') => `${siteUrl}${path === '/' || path === '' ? '/' : `${path}/`}${hash}`;

const ENQUIRY_BLOCK = `<div class="confirm enquiry-static">
  <h2>Send your enquiry</h2>
  <p>Message Arijit Ganguly on WhatsApp or call with the student’s class or course and subject. He will reply with the batches and timings that are available.</p>
  <div class="btn-row" style="margin-top:1rem">
    <a class="btn" href="https://wa.me/918583828715?text=${encodeURIComponent('Hello, I would like to enquire about tuition classes. Could you please share the available classes, batches and timings?')}" target="_blank" rel="noopener">WhatsApp Enquiry</a>
    <a class="btn btn-outline" href="tel:+918583828715">Call +91 85838 28715</a>
  </div>
</div>`;

async function saveOgImages(html, file) {
  // og:image / twitter:image point at generated routes: save each PNG next to its page.
  const urls = new Set([...html.matchAll(/content="([^"]*opengraph-image[^"]*)"/g)].map((m) => m[1]));
  for (const u of urls) {
    const path = new URL(u, base).pathname;
    const res = await fetchOk(path + new URL(u, base).search);
    if (!res) continue;
    const target = posix.join(posix.dirname(file), 'og.png');
    await mkdir(dirname(join(outDir, target)), { recursive: true });
    await writeFile(join(outDir, target), Buffer.from(await res.arrayBuffer()));
    const replacement = hosted ? `${siteUrl}/${target}` : rel(file, target);
    html = html.split(u).join(replacement);
  }
  return html;
}

function rewrite(html, file, livePages) {
  // Drop the React runtime; keep structured data and the small motion scripts (data-static-keep).
  html = html.replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, (m, attrs) =>
    (/type="application\/ld\+json"|data-static-keep/.test(attrs) ? m.replace(/\sdata-static-keep="[^"]*"/, '') : ''));
  html = html.replace(/<link\b[^>]*as="script"[^>]*\/?>/gi, '');
  if (!hosted) html = html.replace(/<link\b[^>]*rel="preload"[^>]*as="font"[^>]*\/?>/gi, ''); // fail on file://

  // Responsive sets (React writes srcSet / imageSrcSet). The 3D model posters keep both sizes,
  // with each file made relative and copied; any other set (next/image) is dropped for its src.
  html = html.replace(/\s(srcset|imagesrcset)="([^"]*)"/gi, (m, attr, val) => {
    const parts = val.split(',').map((s) => s.trim()).filter(Boolean);
    if (!parts.every((p) => p.startsWith('/models/'))) return '';
    return ` ${attr}="${parts.map((p) => { const [u, w] = p.split(/\s+/); const clean = u.slice(1); assets.add(clean); return `${rel(file, clean)} ${w ?? ''}`.trim(); }).join(', ')}"`;
  });

  // Static assets → relative paths.
  html = html.replace(/(["'(])\/(_next\/static\/[^"')\s]+|images\/[^"')\s]+|icon\.svg[^"')\s]*|apple-icon[^"')\s]*|media\/[^"')\s]+|motion\.js[^"')\s]*|models\.js[^"')\s]*|models\/[^"')\s]+)/g, (_m, q, p) => {
    let clean = p.split('?')[0].replace(/\\+$/, '');
    if (clean === 'models.js') assets.add('models-engine.js'); // loaded by models.js on demand
    if (clean.startsWith('apple-icon') && !clean.endsWith('.png')) clean = 'apple-icon.png';
    assets.add(clean);
    return `${q}${rel(file, clean)}`;
  });
  html = html.replace(/\/_next\/image\?url=([^&"]+)[^"\s]*/g, (_m, u) => {
    const src = decodeURIComponent(u).replace(/^\//, '');
    assets.add(src);
    return rel(file, src);
  });
  html = html.replace(/\s(srcset|imagesrcset)="([^"]*)"/gi, (m, _a, v) => (/(^|,\s*)(\.\.\/|models\/)/.test(v) ? m : '')); // keep model sets only
  html = html.replace(/\simagesizes="[^"]*"/gi, (m) => m); // sizes are harmless; kept with their sets

  // Internal page links.
  html = html.replace(/href="(\/[a-z-]*)(#[^"]*)?"/g, (m, p, hash = '') => {
    const target = p === '' ? '/' : p;
    if (!livePages.includes(target)) return m.startsWith('href="/#') ? m : `href="${pageLink(file, '/')}"`;
    return `href="${pageLink(file, target)}${hash}"`;
  });
  html = html.replace(/href="\/contact\?[^"#]*(#[^"]*)?"/g, (_m, hash = '') => `href="${pageLink(file, '/contact')}${hash}"`);

  // Absolute URLs (canonical, og:url, JSON-LD ids) → the public address.
  if (hosted) {
    const esc = origin.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    html = html.replace(new RegExp(`${esc}(\\/[a-z-]*)?(#[\\w-]+)?`, 'g'), (_m, p = '/', hash = '') => publicUrl(p, hash));
    html = html.replace(/<meta name="robots"[^>]*>/g, '');
  }

  html = html.replace(/<form class="enquiry"[\s\S]*?<\/form>/, ENQUIRY_BLOCK);
  if (!hosted) {
    html = html.replace(/<body([^>]*)>/, `<body$1><div style="background:#1D3040;color:#F5F1E8;font:500 13px/1.4 system-ui,sans-serif;text-align:center;padding:6px 12px">Offline preview of the website — forms and the admin panel work only on the live site</div>`);
  }
  return html;
}

async function main() {
  const live = [];
  for (const p of PAGES) if (await fetchOk(p)) live.push(p);
  for (const p of live) {
    const file = pageFile(p);
    let html = await (await fetchOk(p)).text();
    html = await saveOgImages(html, file);
    html = rewrite(html, file, live);
    await mkdir(dirname(join(outDir, file)), { recursive: true });
    await writeFile(join(outDir, file), html);
    published.push(file);
  }

  if (hosted) {
    // 404 page (GitHub Pages serves /404.html for unknown paths). Absolute asset paths keep it
    // working at any depth.
    const res = await fetch(new URL('/__not-found__', base));
    let nf = rewrite(await res.text(), '404.html', live);
    const sitePath = new URL(siteUrl).pathname.replace(/\/$/, '');
    nf = nf.replace(/(href|src)="(?!https?:|#|mailto:|tel:)([^"]+)"/g, (_m, a, p) => `${a}="${sitePath}/${p.replace(/^\.\//, '')}"`);
    await writeFile(join(outDir, '404.html'), nf);
    await writeFile(join(outDir, '.nojekyll'), '');
    const today = new Date().toISOString().slice(0, 10);
    await writeFile(join(outDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${live.map((p) => `  <url><loc>${publicUrl(p)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
    await writeFile(join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
  }

  for (const a of [...assets]) {
    if (!a.endsWith('.css')) continue;
    const res = await fetchOk(`/${a}`);
    if (!res) continue;
    let css = await res.text();
    css = css.replace(/url\((["']?)\/(_next\/static\/[^)"']+)\1\)/g, (_m, q, p) => { assets.add(p); return `url(${q}${rel(a, p)}${q})`; });
    for (const m of css.matchAll(/url\((["']?)(\.\.?\/[^)"']+)\1\)/g)) assets.add(posix.normalize(posix.join(posix.dirname(a), m[2])));
    await mkdir(dirname(join(outDir, a)), { recursive: true });
    await writeFile(join(outDir, a), css);
  }
  for (const a of assets) {
    if (a.endsWith('.css')) continue;
    const path = a === 'apple-icon.png' ? '/apple-icon' : `/${a}`;
    const res = await fetchOk(path);
    if (!res) { console.warn('missing asset', a); continue; }
    await mkdir(dirname(join(outDir, a)), { recursive: true });
    await writeFile(join(outDir, a), Buffer.from(await res.arrayBuffer()));
  }
  console.log(`${hosted ? 'Hosted site' : 'Offline preview'} written to ${outDir}: ${published.length} pages, ${assets.size} assets.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
