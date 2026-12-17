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

test('the hero 3D centrepiece has posters for all five subjects and goes live when motion is allowed', async ({ browser }) => {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    const ctx = await browser.newContext({ reducedMotion });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    const hero = page.locator('.hh .model');
    await expect(hero).toHaveCount(1);
    expect(await hero.getAttribute('aria-hidden')).toBe('true');
    expect(await hero.getAttribute('data-model')).toBe('atom,benzene,dna,surface,chip');
    const posters = hero.locator('img');
    await expect(posters).toHaveCount(5);
    for (const img of await posters.all()) expect(await img.getAttribute('alt')).toBe('');
    // the first poster has loaded (no broken images)
    await expect.poll(() => posters.first().evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    if (reducedMotion === 'reduce') {
      await page.waitForTimeout(2500);
      await expect(page.locator('.model-canvas'), 'no live 3D under reduced motion').toHaveCount(0);
      await expect(posters.first()).toBeVisible();
    } else {
      await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
      const canvas = hero.locator('canvas');
      // the canvas is not blank, and it moves
      const shot = () => canvas.screenshot().then((b) => b.toString('base64'));
      const a = await shot(); await page.waitForTimeout(800); const b = await shot();
      expect(a, 'the model animates').not.toBe(b);
      expect(await canvas.evaluate((c: HTMLCanvasElement) => c.width > 0 && c.height > 0)).toBe(true);
      // it cycles to the next subject and the label follows
      await expect.poll(() => hero.getAttribute('data-i'), { timeout: 10_000 }).toBe('1');
      // the 3D engine is only fetched after the page has loaded
      const timing = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
        const eng = performance.getEntriesByType('resource').find((r) => r.name.includes('models-engine'));
        return { load: nav.loadEventEnd, engine: eng?.startTime ?? -1 };
      });
      expect(timing.engine).toBeGreaterThanOrEqual(timing.load);
    }
    expect(errors).toEqual([]);
    await ctx.close();
  }
});

test('on a phone, dragging a 3D model sideways rotates it without scrolling the page sideways', async ({ browser }) => {
  const { devices } = await import('@playwright/test');
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  await page.goto('/');
  const hero = page.locator('.hh .model');
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  expect(await hero.locator('canvas').evaluate((c) => getComputedStyle(c).touchAction)).toBe('pan-y');
  const box = (await hero.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => scrollX)).toBe(0);
  await ctx.close();
});

for (const device of ['iPhone SE', 'iPhone 13', 'Galaxy S8'] as const) {
  test(`on ${device}, the header fits and the menu opens full screen above everything`, async ({ browser }) => {
    const { devices } = await import('@playwright/test');
    const ctx = await browser.newContext({ ...devices[device] });
    const page = await ctx.newPage();
    await page.goto('/');
    const bar = page.locator('.hdr-bar');
    expect(await bar.evaluate((b) => b.scrollWidth - b.clientWidth), 'header bar does not overflow').toBeLessThanOrEqual(0);
    const summary = page.locator('.hdr-mobile summary');
    const s = (await summary.boundingBox())!;
    expect(s.height, 'Menu button keeps its pill height (label not wrapped)').toBeLessThanOrEqual(46);
    expect(s.x + s.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    await summary.click();
    const panel = page.locator('.hdr-panel');
    await expect(panel).toBeVisible();
    expect((await summary.boundingBox())!.height, 'Close label not wrapped').toBeLessThanOrEqual(46);
    const { width, height } = page.viewportSize()!;
    expect((await panel.boundingBox())!.width).toBeGreaterThanOrEqual(width - 1);
    // Nothing (e.g. the floating Call/WhatsApp pill) covers the bottom of the open menu.
    expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x!, y!)?.closest('.hdr-panel'), [width / 2, height - 20])).toBe(true);
    for (const l of ['Home', 'About', 'Programmes', 'NEET Preparation', 'Contact']) await expect(panel.getByRole('link', { name: new RegExp(`${l}$`) }).first()).toBeVisible();
    await summary.click();
    await expect(panel).toBeHidden();
    await expect(page.locator('.mbar')).toBeVisible();
    await ctx.close();
  });
}

test('the 404 page lists the same pages as the navigation', async ({ page }) => {
  const res = await page.goto('/this-page-does-not-exist');
  expect(res?.status()).toBe(404);
  const nav = await page.getByRole('navigation', { name: 'Main' }).first().getByRole('link').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
  const listed = await page.locator('.nf-links a').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
  expect(listed).toEqual([...nav, '/faq']);
});

test('on a phone, controls outside running text are at least 24×24 px', async ({ browser }) => {
  const { devices } = await import('@playwright/test');
  const ctx = await browser.newContext({ ...devices['iPhone SE'] });
  const page = await ctx.newPage();
  for (const p of ['/', '/about', '/programmes', '/neet', '/contact', '/faq']) {
    await page.goto(p);
    const small = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(
      '.site-header a, .site-header summary, .site-footer a, .mbar a, .crumbs a, .btn, .link-arrow, .jump a, .hh a, .pscroll-title a, .faq summary')]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).visibility !== 'hidden' && (r.width < 24 || r.height < 24); })
      .map((e) => `${(e.textContent ?? '').trim().slice(0, 30)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`));
    expect(small, p).toEqual([]);
  }
  await ctx.close();
});

test('no section of a public page is left empty', async ({ page }) => {
  for (const p of ['/', '/about', '/programmes', '/neet', '/faq', '/contact', '/privacy', '/terms']) {
    await page.goto(p);
    const empty = await page.evaluate(() => [...document.querySelectorAll('main section')].filter((s) => {
      const clone = s.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('h1, h2, h3, .marker, .label, svg').forEach((n) => n.remove());
      return (clone.textContent ?? '').replace(/\s+/g, ' ').trim().length < 20;
    }).map((s) => s.querySelector('h1, h2')?.textContent?.trim() ?? s.className));
    expect(empty, p).toEqual([]);
  }
});
