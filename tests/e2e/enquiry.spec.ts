import { test, expect, asOwner, login, lastMail } from './fixtures';

async function fill(page: import('@playwright/test').Page, name: string) {
  await page.goto('/contact');
  await page.getByLabel('Student’s name').fill(name);
  await page.getByLabel('NEET Preparation').check();
  await page.getByLabel('Class or course').fill('Class 12');
  await page.getByLabel('Subject of interest').fill('Physics');
  await page.getByLabel(/Contact number/).fill('98300 12345');
  await page.getByLabel('I have read how these details will be used.').check();
  await page.waitForTimeout(3200); // the form rejects submissions faster than a person can type
}

test('a parent can send an enquiry, gets a reference, and staff see it in the admin', async ({ page }) => {
  await fill(page, '<img src=x onerror=alert(1)> Riya');
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  const ref = (await page.locator('.ref').textContent())!;
  expect(ref).toMatch(/^AGS-\d{4}-\d{5}$/);
  const [row] = await asOwner((tx) => tx`select student_name, contact_phone, status::text, notice_version, marketing_consent from enquiries where reference = ${ref}`);
  expect(row).toMatchObject({ contact_phone: '+91 98300 12345', status: 'new', marketing_consent: false });
  const [cl] = await asOwner((tx) => tx`select class_level from enquiries where reference = ${ref}`);
  expect(cl!.class_level).toBe('NEET · Class 12');
  const mail = await lastMail('admissions@test.local');
  expect(mail.subject).toContain(ref);
  expect(mail.body_text).not.toContain('Riya'); // notification carries the reference only

  let alerted = false;
  page.on('dialog', async (d) => { alerted = true; await d.dismiss(); });
  await login(page, 'admin');
  await page.goto(`/admin/enquiries?q=${encodeURIComponent(ref)}`);
  await page.getByRole('link', { name: ref }).click();
  await page.waitForURL(/\/admin\/enquiries\/[0-9a-f-]{36}$/);
  await page.waitForLoadState('networkidle');
  await expect(page.getByText('<img src=x onerror=alert(1)> Riya')).toBeVisible(); // rendered as text (XSS-safe)
  expect(alerted).toBe(false);
  await page.getByLabel('Status').selectOption('follow_up');
  await page.getByLabel('Follow-up date').fill('2030-01-15');
  await page.getByLabel('Add an internal note').fill('Called — will visit on Saturday.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Enquiry updated.')).toBeVisible();
  const [audit] = await asOwner((tx) => tx`select meta from audit_logs where action = 'enquiry.status_changed' order by id desc limit 1`);
  expect(audit!.meta).toMatchObject({ from: 'new', to: 'follow_up' });
  expect(JSON.stringify(audit!.meta)).not.toContain('Saturday');
});

test('validation errors are shown and nothing is stored', async ({ page }) => {
  await page.goto('/contact');
  await page.waitForTimeout(3200);
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  const summary = page.locator('.error-summary');
  await expect(summary).toBeFocused();                                  // GOV.UK: focus moves to the summary
  await expect(summary.getByRole('heading')).toHaveText('There is a problem');
  await expect(summary.getByRole('link', { name: /Enter a 10-digit mobile number/ })).toBeVisible();
  await expect(page.locator('#e-contact_phone')).toContainText('Enter a 10-digit mobile number'); // same wording inline
  await summary.getByRole('link', { name: /Enter the student’s name/ }).click();
  await expect(page.locator('#f-name')).toBeFocused();                  // each summary entry links to its field
  await summary.getByRole('link', { name: 'Select a programme' }).click();
  await expect(page.locator('#f-prog-school')).toBeFocused();           // radios: first option
});

test('bot submissions (honeypot filled) are silently discarded', async ({ page }) => {
  const before = (await asOwner((tx) => tx<{ n: number }[]>`select count(*)::int as n from enquiries`))[0]!.n;
  await fill(page, 'Bot Test');
  await page.evaluate(() => { (document.querySelector('input[name="website"]') as HTMLInputElement).value = 'http://spam'; });
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.getByText('your enquiry has been received')).toBeVisible();
  const after = (await asOwner((tx) => tx<{ n: number }[]>`select count(*)::int as n from enquiries`))[0]!.n;
  expect(after).toBe(before);
});

test('search and filter inputs are not injectable', async ({ page }) => {
  await login(page, 'admin');
  for (const q of ["' OR 1=1 --", "%' ; drop table enquiries; --", '\\', '%_%']) {
    const res = await page.goto(`/admin/enquiries?q=${encodeURIComponent(q)}&status=${encodeURIComponent("new' or '1'='1")}&sort=${encodeURIComponent('created_at; drop table users')}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByText('No enquiries match these filters.')).toBeVisible();
  }
  const [t] = await asOwner((tx) => tx`select to_regclass('public.enquiries') as e, to_regclass('public.users') as u`);
  expect(t).toMatchObject({ e: 'enquiries', u: 'users' });
});

test('CSV export is permission-checked, audited and formula-safe', async ({ page }) => {
  await asOwner((tx) => tx`insert into enquiries (reference, student_name, contact_phone, submitted_by, class_level, subject, mode, notice_version, processing_ack_at)
    values ('AGS-TEST-CSV01', '=HYPERLINK("http://evil")', '+91 90000 11111', 'guardian', 'X', 'Maths', 'either', 't', now())`);
  await login(page, 'owner');
  const res = await page.request.get('/admin/enquiries/export?q=AGS-TEST-CSV01');
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toContain(`"'=HYPERLINK(""http://evil"")"`);
  expect(res.headers()['cache-control']).toContain('no-store');
  const [a] = await asOwner((tx) => tx`select meta from audit_logs where action = 'enquiry.exported' order by id desc limit 1`);
  expect(a!.meta).toMatchObject({ full: true });
});
