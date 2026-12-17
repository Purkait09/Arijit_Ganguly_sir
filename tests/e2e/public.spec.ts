import { test, expect } from './fixtures';

const PAGES = ['/', '/about', '/programmes', '/neet', '/teaching-approach', '/faq', '/contact', '/privacy', '/terms'];

test.setTimeout(120_000);

test('every public page loads with a unique title, description, canonical URL and one H1', async ({ page }) => {
  const titles = new Set<string>(), descs = new Set<string>(), canon = new Set<string>();
  for (const p of PAGES) {
    const res = await page.goto(p);
    expect(res?.status(), p).toBe(200);
    titles.add(await page.title());
    descs.add((await page.locator('meta[name="description"]').getAttribute('content')) ?? '');
    canon.add((await page.locator('link[rel="canonical"]').getAttribute('href')) ?? '');
    await expect(page.locator('h1'), p).toHaveCount(1);
    expect(await page.locator('meta[property="og:image"]').count(), `${p} og:image`).toBeGreaterThan(0);
    expect(await page.locator('meta[name="keywords"]').count(), `${p} no meta keywords`).toBe(0);
  }
  expect(titles.size).toBe(PAGES.length);
  expect(descs.size).toBe(PAGES.length);
  expect(canon.size).toBe(PAGES.length);
});

test('no horizontal scrolling at phone, tablet and desktop widths', async ({ page }) => {
  test.setTimeout(180_000);
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const p of PAGES) {
      await page.goto(p);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${p} @ ${width}`).toBeLessThanOrEqual(0);
    }
  }
});

test('structured data is valid JSON with no ratings, reviews or invented details', async ({ page }) => {
  for (const p of PAGES) {
    await page.goto(p);
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(blocks.length, p).toBeGreaterThan(0);
    for (const b of blocks) {
      const json = JSON.parse(b);
      const s = JSON.stringify(json);
      expect(s).not.toMatch(/aggregateRating|"review"|ratingValue|FAQPage|openingHours|geo"/);
    }
  }
});

test('robots.txt, sitemap and noindex behave correctly outside production', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /'); // non-production disallows everything
  const sm = await (await request.get('/sitemap.xml')).text();
  expect(sm).toContain('/about');
  expect(sm).not.toContain('/admin');
  const home = await request.get('/');
  expect(home.headers()['x-robots-tag']).toContain('noindex'); // staging/test are never indexed
  const admin = await request.get('/admin/login');
  expect(admin.headers()['x-robots-tag']).toContain('noindex');
  expect(admin.headers()['cache-control']).toContain('no-store');
});

test('unknown pages return 404', async ({ request }) => {
  expect((await request.get('/no-such-page')).status()).toBe(404);
  expect((await request.get('/notes/does-not-exist')).status()).toBe(404);
});

test('security headers are present', async ({ request }) => {
  const h = (await request.get('/')).headers();
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['content-security-policy']).toContain("object-src 'none'");
  expect(h['strict-transport-security']).toContain('max-age=63072000');
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(h['x-powered-by']).toBeUndefined();
  const a = (await request.get('/admin/login')).headers();
  expect(a['content-security-policy']).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
});

test('the old /classes address redirects permanently to /programmes', async ({ request }) => {
  const res = await request.get('/classes', { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()['location']).toMatch(/\/programmes$/);
});

test('the homepage features all four programmes, each with its subjects and an enquiry link', async ({ page }) => {
  await page.goto('/');
  const sec = page.locator('.pscroll');
  for (const t of ['Classes VI – X', 'Classes XI – XII', 'NEET Preparation', 'Undergraduate Education']) await expect(sec.getByRole('link', { name: t, exact: true })).toBeVisible();
  await expect(sec.locator('.pscroll-item[data-i="2"]')).toContainText('National Eligibility cum Entrance Test');
  await expect(sec.locator('.pscroll-item[data-i="3"]')).toContainText('Computer Science');
  await expect(sec.locator('.pscroll-item[data-i="2"] a', { hasText: 'NEET enquiry' })).toHaveAttribute('href', /wa\.me\/918583828715/);
});

for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'tablet', width: 768, height: 1024 }, { name: 'phone', width: 390, height: 844 }, { name: 'small phone', width: 375, height: 667 }]) {
  test(`programme index follows the scroll on ${vp.name}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto('/');
    const sec = page.locator('.pscroll');
    const track = sec.locator('.pscroll-track');
    const active = () => sec.locator('.pscroll-item.is-active').getAttribute('data-i');
    const top = await track.evaluate((t) => t.getBoundingClientRect().top + scrollY);
    const span = await track.evaluate((t) => t.offsetHeight - t.querySelector<HTMLElement>('.pscroll-pin')!.offsetHeight);
    const hdr = await sec.locator('.pscroll-pin').evaluate((p) => parseFloat(getComputedStyle(p).top));
    for (const [i, f] of [[0, 0.1], [1, 0.35], [2, 0.6], [3, 0.9]] as const) {
      await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(top - hdr + span * f));
      await expect.poll(active).toBe(String(i));
      const item = sec.locator(`.pscroll-item[data-i="${i}"]`);
      await expect(item.locator('.pscroll-panel')).toBeVisible();
      await expect(item.locator('.pscroll-title')).toBeInViewport();
      const first = (await sec.locator('.pscroll-title').first().boundingBox())!;
      expect(first.y, 'list starts below the sticky header').toBeGreaterThanOrEqual(hdr - 1);
      await expect(item.locator('.pscroll-panel .btn')).toBeInViewport({ ratio: 1 }); // enquiry button fully on screen
      await expect.poll(() => sec.locator('.pscroll-panel:visible').count()).toBe(1); // the previous panel finishes fading out
      const btn = (await item.locator('.pscroll-panel .btn').boundingBox())!;
      const bar = await page.locator('.mbar').evaluate((b) => (getComputedStyle(b).display === 'none' ? innerHeight : b.getBoundingClientRect().top)).catch(() => vp.height);
      expect(btn.y + btn.height, 'enquiry button clear of the fixed bottom bar').toBeLessThanOrEqual(bar);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('with reduced motion, every heading and every programme detail shows without animation', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.classList.contains('motion'))).toBe(false);
  await expect(page.locator('.pscroll-panel')).toHaveCount(4);
  for (const p of await page.locator('.pscroll-panel').all()) await expect(p).toBeVisible();
  expect(await page.locator('.lsplit .sc').first().evaluate((c) => getComputedStyle(c).opacity)).toBe('1');
  await ctx.close();
});

test('headings keep their full text for screen readers and search engines', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Understanding first. Excellence follows.' })).toBeVisible();
  await expect(page.locator('h1')).toHaveText('Understanding first. Excellence follows.');
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('.ftr-mark .sc').last().evaluate((c) => getComputedStyle(c).opacity)).toBe('1');
});

test('programmes page separates school, NEET and undergraduate and publishes no unconfirmed details', async ({ page }) => {
  await page.goto('/programmes');
  for (const id of ['school', 'higher-secondary', 'neet', 'undergraduate']) await expect(page.locator(`#${id}`)).toBeVisible();
  await expect(page.locator('#school')).toContainText('Physics');
  await expect(page.locator('#higher-secondary')).toContainText('Biology');
  const text = (await page.locator('main').innerText()).toLowerCase();
  for (const banned of ['icse', 'cbse', 'wbbse', '₹', 'rank', 'selected', '100%']) expect(text, banned).not.toContain(banned);
});

test('contact number is a tel: link and WhatsApp opens a pre-filled NEET message', async ({ page }) => {
  await page.goto('/contact');
  await expect(page.locator('main a[href="tel:+918583828715"]').first()).toBeVisible();
  await expect(page.locator('footer a[href="tel:+918583828715"]')).toBeVisible();
  await page.goto('/neet');
  const href = await page.getByRole('link', { name: /NEET enquiry on WhatsApp/ }).getAttribute('href');
  expect(href).toMatch(/^https:\/\/wa\.me\/918583828715\?text=/);
  expect(decodeURIComponent(href!.split('text=')[1]!)).toContain('NEET preparation batch');
});

test('the address is identical in the footer and on the contact page', async ({ page }) => {
  await page.goto('/contact');
  const main = (await page.locator('main .addr').innerText()).replace(/\s+/g, ' ');
  const footer = (await page.locator('footer .addr').innerText()).replace(/\s+/g, ' ');
  expect(main).toBe(footer);
  expect(main).toContain('10/12 R.K.P. Deb Road');
  expect(main).toContain('Dakshineswar');
  expect(main).toContain('Military Gate');
});

test('the portrait is the real photograph and loads', async ({ page }) => {
  await page.goto('/');
  const img = page.locator('.exp-photo img');
  await expect(img).toHaveAttribute('alt', 'Arijit Ganguly');
  expect(await img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
});

test('navigation, hero and closing actions use the approved labels', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' }).first();
  for (const l of ['Home', 'About', 'Programmes', 'NEET Preparation', 'Teaching Approach', 'Contact']) await expect(nav.getByRole('link', { name: l, exact: true })).toBeVisible();
  await expect(page.locator('.hh').getByRole('link', { name: 'Explore Academic Programmes' })).toHaveAttribute('href', '/programmes');
  await expect(page.locator('.hh').getByRole('link', { name: 'Meet Arijit Ganguly' })).toHaveAttribute('href', '/about');
  await expect(page.locator('.cta').getByRole('link', { name: 'Contact Arijit Ganguly' })).toHaveAttribute('href', '/contact');
  await expect(page.getByRole('heading', { name: '24 years in the classroom. A commitment to understanding.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Academic guidance across different stages of education.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'An academic background beyond the classroom.' })).toBeVisible();
});

test('inner pages show a breadcrumb trail that matches the BreadcrumbList data', async ({ page }) => {
  for (const [path, name] of [['/about', 'About'], ['/programmes', 'Academic Programmes'], ['/neet', 'NEET Preparation'], ['/contact', 'Contact & Admissions'], ['/faq', 'FAQs']]) {
    await page.goto(path);
    const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(crumbs.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    await expect(crumbs.locator('[aria-current="page"]')).toHaveText(name);
    const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t)).find((j) => j['@type'] === 'BreadcrumbList');
    expect(ld.itemListElement.map((i: { name: string }) => i.name), path).toEqual(['Home', name]);
  }
});

test('Get Directions opens Google Maps for the written address (no invented coordinates)', async ({ page }) => {
  await page.goto('/contact');
  const href = await page.locator('main').getByRole('link', { name: 'Get Directions', exact: true }).getAttribute('href');
  expect(href).toMatch(/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=/);
  expect(decodeURIComponent(href!)).toContain('10/12 R.K.P. Deb Road');
  expect(href).not.toMatch(/@\d|ll=|query_place_id/);
  await expect(page.locator('footer').getByRole('link', { name: /Get directions/ })).toHaveAttribute('href', href!);
});

test('the five subject forms are drawn in the hero and animate only when motion is allowed', async ({ browser }) => {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    const ctx = await browser.newContext({ reducedMotion });
    const page = await ctx.newPage();
    await page.goto('/');
    const forms = page.locator('.hh [data-form]');
    await expect(forms).toHaveCount(5);
    expect(await forms.evaluateAll((f) => f.map((x) => x.getAttribute('data-form')).sort())).toEqual(['field', 'graph', 'helix', 'lattice', 'orbit']);
    for (const f of await forms.all()) expect(await f.getAttribute('aria-hidden')).toBe('true');
    const electron = page.locator('.hh [data-form="orbit"] [data-orbit]').first();
    const a = await electron.getAttribute('cx');
    await page.waitForTimeout(700);
    const b = await electron.getAttribute('cx');
    if (reducedMotion === 'reduce') expect(b, 'static under reduced motion').toBe(a);
    else expect(b, 'animates when motion is allowed').not.toBe(a);
    await ctx.close();
  }
});

test('the phone menu opens full screen, lists every page and closes again', async ({ browser }) => {
  const { devices } = await import('@playwright/test');
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  await page.goto('/');
  const menu = page.locator('.hdr-mobile');
  await menu.locator('summary').click();
  const panel = menu.locator('.hdr-panel');
  await expect(panel).toBeVisible();
  const box = (await panel.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(389);
  for (const l of ['Home', 'About', 'Programmes', 'NEET Preparation', 'Contact']) await expect(panel.getByRole('link', { name: new RegExp(`${l}$`) }).first()).toBeVisible();
  await menu.locator('summary').click();
  await expect(panel).toBeHidden();
  await panel.evaluate(() => undefined);
  await ctx.close();
});
