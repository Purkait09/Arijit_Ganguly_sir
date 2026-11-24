import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test, expect, login } from './fixtures';

const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

async function audit(page: import('@playwright/test').Page, path: string) {
  await page.goto(path);
  await page.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((e) => e.classList.add('is-visible')));
  await page.waitForTimeout(600);
  await page.addScriptTag({ content: axeSource });
  const r = await page.evaluate(() => (window as unknown as { axe: { run: (o: unknown) => Promise<{ violations: { id: string; impact: string; nodes: { target: string[] }[] }[] }> } })
    .axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
  return r.violations.map((v) => `${v.id} (${v.impact}) ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
}

test('public pages have no WCAG 2.2 AA violations (axe)', async ({ page }) => {
  test.setTimeout(180_000);
  for (const p of ['/', '/about', '/programmes', '/neet', '/teaching-approach', '/faq', '/contact', '/privacy', '/terms']) {
    for (const w of [375, 1280]) {
      await page.setViewportSize({ width: w, height: 900 });
      expect(await audit(page, p), `${p} @ ${w}`).toEqual([]);
    }
  }
});

test('admin and sign-in pages have no WCAG 2.2 AA violations (axe)', async ({ page }) => {
  test.setTimeout(180_000);
  for (const p of ['/admin/login', '/admin/forgot-password']) expect(await audit(page, p), p).toEqual([]);
  await login(page, 'owner');
  for (const p of ['/admin', '/admin/enquiries', '/admin/students', '/admin/classes', '/admin/batches', '/admin/content', '/admin/content/site.contact',
    '/admin/media', '/admin/testimonials', '/admin/faqs', '/admin/notes', '/admin/users', '/admin/audit-logs', '/admin/settings', '/admin/sessions', '/admin/data-requests'])
    expect(await audit(page, p), p).toEqual([]);
});
