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

test('the homepage features all four programmes, with NEET and undergraduate as their own subsections', async ({ page }) => {
  await page.goto('/');
  for (const t of ['Classes VI – X', 'Classes XI – XII', 'NEET Preparation', 'Undergraduate Education']) await expect(page.locator('.prog').getByText(t, { exact: true }).first()).toBeVisible();
  await expect(page.locator('.prog-neet')).toContainText('National Eligibility cum Entrance Test');
  await expect(page.locator('.prog-ug')).toContainText('B.Tech. · B.Sc. · BCA · Computer Science');
  await expect(page.locator('.prog-neet').getByRole('link', { name: 'NEET enquiry' })).toHaveAttribute('href', /wa\.me\/918583828715/);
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
  const img = page.locator('.cover--portrait img');
  await expect(img).toHaveAttribute('alt', 'Arijit Ganguly Sir');
  expect(await img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
});

test('navigation, hero and closing actions use the approved labels', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' }).first();
  for (const l of ['Home', 'About', 'Programmes', 'NEET Preparation', 'Teaching Approach', 'Contact']) await expect(nav.getByRole('link', { name: l, exact: true })).toBeVisible();
  await expect(page.locator('.stage').getByRole('link', { name: 'Explore Academic Programmes' })).toHaveAttribute('href', '/programmes');
  await expect(page.locator('.stage').getByRole('link', { name: 'Meet Arijit Ganguly Sir' })).toHaveAttribute('href', '/about');
  await expect(page.locator('.cta').getByRole('link', { name: 'Contact Arijit Ganguly Sir' })).toHaveAttribute('href', '/contact');
  await expect(page.getByRole('heading', { name: '24 years in the classroom. A commitment to understanding.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Academic guidance across different stages of education.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'An academic background beyond the classroom.' })).toBeVisible();
});

test('inner pages show a breadcrumb trail that matches the BreadcrumbList data', async ({ page }) => {
  for (const [path, name] of [['/about', 'About Sir'], ['/programmes', 'Academic Programmes'], ['/neet', 'NEET Preparation'], ['/contact', 'Contact & Admissions'], ['/faq', 'FAQs']]) {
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

test('on a phone, all programme cards can be swiped through horizontally', async ({ browser }) => {
  const { devices } = await import('@playwright/test');
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  await page.goto('/');
  const fan = page.locator('.fan');
  const visible = await fan.evaluate((f) => [...f.children].filter((c) => getComputedStyle(c).display !== 'none').length);
  expect(visible).toBe(5);                                             // portrait + all four programmes
  expect(await fan.evaluate((f) => f.scrollWidth > f.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); // page itself doesn't scroll sideways
  const box = (await fan.boundingBox())!;
  const y = Math.round(box.y + box.height / 2);
  const cdp = await ctx.newCDPSession(page);
  const touch = (type: string, x?: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] } as never);
  await touch('touchStart', 330);
  for (let x = 320; x >= 60; x -= 20) { await touch('touchMove', x); await page.waitForTimeout(16); }
  await touch('touchEnd');
  await expect.poll(() => fan.evaluate((f) => f.scrollLeft)).toBeGreaterThan(100);
  await ctx.close();
});
