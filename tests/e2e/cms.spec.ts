import { test, expect, asOwner, login } from './fixtures';
import { deflateSync } from 'node:zlib';

function png(w: number, h: number) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t: string, d: Buffer) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h, 0x7a);
  for (let y = 0; y < h; y++) raw[y * (w * 3 + 1)] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

test('content: draft → preview → publish → restore, with versions kept', async ({ page }) => {
  test.setTimeout(120_000);
  await login(page, 'editor');
  await page.goto('/admin/content/home.hero');
  await page.getByLabel('Headline (first line)').fill('Draft headline for testing.');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Draft saved')).toBeVisible();

  await page.goto('/');
  await expect(page.locator('h1')).not.toContainText('Draft headline'); // not public yet

  await page.goto('/admin/preview?path=/');
  await expect(page.locator('h1')).toContainText('Draft headline for testing.');
  await expect(page.getByText('Preview: showing unpublished drafts.')).toBeVisible();
  await page.goto('/admin/preview/exit');

  await page.goto('/admin/content/home.hero');
  await page.getByRole('button', { name: 'Save and publish' }).click();
  await expect(page.getByText('Published.')).toBeVisible();
  await expect.poll(async () => { await page.goto('/'); return page.locator('h1').textContent(); }, { timeout: 15_000 }).toContain('Draft headline for testing.');

  await page.goto('/admin/content/home.hero');
  await page.getByRole('button', { name: 'Restore as draft' }).last().click();
  await expect(page.getByText('Restored as a new draft').first()).toBeVisible();
  const versions = await asOwner((tx) => tx`select status::text from content_versions where key = 'home.hero' order by created_at`);
  expect(versions.map((v) => v.status)).toEqual(['draft', 'published', 'draft']);
  // put the default back
  await asOwner((tx) => tx`delete from content_versions where key = 'home.hero'`);
});

test('CMS text cannot inject HTML or script into the public site', async ({ page }) => {
  await login(page, 'editor');
  await page.goto('/admin/content/home.experience');
  await page.getByLabel('Statement').fill('<script>window.__pwned=1</script><b>bold</b>');
  await page.getByRole('button', { name: 'Save and publish' }).click();
  await expect(page.getByText('Published.')).toBeVisible();
  await expect.poll(async () => { await page.goto('/'); return page.locator('.exp-statement').textContent(); }, { timeout: 15_000 }).toContain('<script>');
  expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
  await asOwner((tx) => tx`delete from content_versions where key = 'home.experience'`);
});

test('uploads: only real images are accepted, re-encoded without metadata', async ({ page }) => {
  test.setTimeout(120_000);
  await login(page, 'editor');
  await page.goto('/admin/media');
  const upload = async (name: string, mimeType: string, buffer: Buffer) => {
    await page.getByLabel(/^Image/).setInputFiles({ name, mimeType, buffer });
    await page.getByLabel('Description (alt text)').fill('Test upload description');
    await Promise.all([page.waitForResponse((r) => r.request().method() === 'POST'), page.getByRole('button', { name: 'Upload' }).click()]);
  };
  await upload('shell.php.jpg', 'image/jpeg', Buffer.from('<?php system($_GET["c"]); ?>'));
  await expect(page.locator('.msg-err, .form-status[data-state=error]')).toContainText('Only JPEG, PNG, WebP or AVIF');
  await upload('logo.svg', 'image/svg+xml', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'));
  await expect(page.locator('.msg-err, .form-status[data-state=error]')).toContainText('Only JPEG, PNG, WebP or AVIF');
  await upload('huge.jpg', 'image/jpeg', Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(11 * 1024 * 1024)]));
  await expect(page.locator('.msg-err, .form-status[data-state=error]')).toBeVisible();
  await upload('photo.png', 'image/png', png(64, 48));
  await expect(page.getByText('Uploaded.')).toBeVisible();
  const [m] = await asOwner((tx) => tx<{ storage_key: string; mime: string }[]>`select storage_key, mime from media order by created_at desc limit 1`);
  expect(m!.mime).toBe('image/webp');
  expect(m!.storage_key).toMatch(/^[0-9a-f-]{36}\/64\.webp$/); // random name, never the uploaded filename
  const res = await page.request.get(`/media/${m!.storage_key}`);
  expect(res.headers()['content-type']).toBe('image/webp');
  expect((await page.request.get('/media/..%2F..%2F.env.local')).status()).toBe(404);
  const rejected = await asOwner((tx) => tx`select count(*)::int as n from audit_logs where action = 'media.upload_rejected'`);
  expect(rejected[0]!.n).toBeGreaterThanOrEqual(2);
});

test('testimonials cannot be published without recorded consent', async ({ page }) => {
  await login(page, 'editor');
  await page.goto('/admin/testimonials');
  const form = page.locator('section.panel').last();
  await form.getByLabel(/Testimonial/).fill('Arijit Ganguly explains every step until it makes sense.');
  await form.getByLabel('Attribution').fill('A parent');
  await form.getByLabel('Published on the website').check();
  await form.getByRole('button', { name: 'Add' }).click();
  await expect(form.locator('.msg-err')).toContainText('written consent');
});

test('editors can change programme descriptions; a NEET batch with timings appears on the NEET page', async ({ page }) => {
  test.setTimeout(120_000);
  await login(page, 'editor');
  await page.goto('/admin/content/programmes.main');
  const original = await page.getByLabel('Summary').nth(2).inputValue();
  await page.getByLabel('Summary').nth(2).fill(`${original} Edited in test.`);
  await page.getByRole('button', { name: 'Save and publish' }).click();
  await expect(page.getByText('Published.')).toBeVisible();
  await expect.poll(async () => { await page.goto('/programmes'); return page.locator('#neet').innerText(); }, { timeout: 15_000 }).toContain('Edited in test.');

  await page.goto('/admin/classes');
  const add = page.locator('section.panel').last();
  await add.getByLabel('Programme').selectOption('neet');
  await add.getByLabel('Class / course').fill('NEET 2027');
  await add.getByLabel('Show on the website').check();
  await add.getByRole('button', { name: 'Add class' }).click();
  await expect(add.getByText(/Saved and published/)).toBeVisible();   // board left empty — allowed
  await page.goto('/admin/batches');
  const b = page.locator('section.panel').last();
  await b.getByLabel('Class', { exact: true }).selectOption({ label: 'NEET 2027 · ' });
  await b.getByLabel('Batch name').fill('NEET weekend batch');
  await b.getByLabel('Days and timings').fill('Sat · Sun, 8–11 am');
  await b.getByLabel('Availability').fill('6 seats left');
  await b.getByLabel('Show on the website').check();
  await b.getByRole('button', { name: 'Add batch' }).click();
  await expect(b.getByText('Batch saved.')).toBeVisible();
  await expect.poll(async () => { await page.goto('/neet'); return page.locator('main').innerText(); }, { timeout: 15_000 }).toContain('Sat · Sun, 8–11 am');
  await expect(page.locator('main')).toContainText('6 seats left');
  // Put the published wording back through the UI so cached public pages are regenerated too.
  await page.goto('/admin/content/programmes.main');
  await page.getByLabel('Summary').nth(2).fill(original);
  await page.getByRole('button', { name: 'Save and publish' }).click();
  await expect(page.getByText('Published.')).toBeVisible();
  await asOwner((tx) => tx`delete from courses where class_level = 'NEET 2027'`);
});
