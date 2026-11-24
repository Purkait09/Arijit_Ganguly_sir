import { test, expect, asOwner, login } from './fixtures';

test('a content editor cannot see enquiries, students, staff or the audit log', async ({ page }) => {
  await login(page, 'editor');
  for (const p of ['/admin/enquiries', '/admin/students', '/admin/users', '/admin/audit-logs', '/admin/settings', '/admin/data-requests']) {
    const res = await page.goto(p);
    expect(res?.status(), p).toBe(403);
  }
  expect((await page.request.get('/admin/enquiries/export')).status()).toBe(403);
  await page.goto('/admin');
  await expect(page.getByRole('navigation', { name: 'Admin' })).toContainText('Content');
  await expect(page.getByRole('navigation', { name: 'Admin' })).not.toContainText('Enquiries');
  const [e] = await asOwner((tx) => tx<{ id: string }[]>`insert into enquiries (reference, student_name, contact_phone, submitted_by, class_level, subject, mode, notice_version, processing_ack_at)
    values ('AGS-TEST-RBAC1', 'Private Person', '+91 90000 22222', 'guardian', 'X', 'Maths', 'either', 't', now()) returning id`);
  const res = await page.goto(`/admin/enquiries/${e!.id}`);
  expect(res?.status()).toBe(403);
  await expect(page.getByText('Private Person')).toHaveCount(0);
});

test('a teacher sees only students in their assigned batch (object-level access)', async ({ page }) => {
  await login(page, 'teacher');
  await page.goto('/admin/students');
  await expect(page.getByText('Visible To Teacher')).toBeVisible();
  await expect(page.getByText('Hidden From Teacher')).toHaveCount(0);
  const [hidden] = await asOwner((tx) => tx<{ id: string }[]>`select id from students where student_code = 'STU-T2'`);
  expect((await page.goto(`/admin/students/${hidden!.id}`))?.status()).toBe(403); // teachers cannot open records at all
  expect((await page.goto('/admin/enquiries'))?.status()).toBe(403);
});

test('an administrator gets a limited export; changing a role signs that person out', async ({ page, browser }) => {
  await login(page, 'admin');
  const csv = await (await page.request.get('/admin/enquiries/export')).text();
  expect(csv.split('\n')[0]).not.toContain('Message');
  expect((await page.goto('/admin/users'))?.status()).toBe(403);

  const ownerPage = await (await browser.newContext()).newPage();
  await login(ownerPage, 'owner');
  await ownerPage.goto('/admin/users');
  const row = ownerPage.getByRole('row', { name: /Test Admin/ });
  await row.getByText('Manage').click();
  await row.getByLabel('Role').selectOption('editor');
  await row.getByRole('button', { name: 'Change role' }).click();
  await expect(row.getByText('Done.')).toBeVisible();
  await page.goto('/admin/enquiries');
  await expect(page).toHaveURL(/\/admin\/login/);
  await asOwner((tx) => tx`update users set role = 'admin' where email = 'admin@test.local'`);
});

test('opening a record that does not exist or is out of scope gives 404, not data', async ({ page }) => {
  await login(page, 'admin');
  expect((await page.goto('/admin/enquiries/00000000-0000-4000-8000-000000000000'))?.status()).toBe(404);
  expect((await page.goto('/admin/enquiries/not-a-uuid'))?.status()).toBe(404);
});

test('turning off the student module blocks it for every role, including the owner', async ({ page }) => {
  await asOwner((tx) => tx`update settings set students_enabled = false`);
  await login(page, 'owner');
  expect((await page.goto('/admin/students'))?.status()).toBe(403);
  await asOwner((tx) => tx`update settings set students_enabled = true`);
});

test('server actions reject cross-origin requests', async ({ request }) => {
  const res = await request.post('/admin/login', { headers: { Origin: 'https://attacker.example', 'Next-Action': 'x' }, data: 'a=b' });
  expect(res.status()).toBe(403);
  const noOrigin = await request.post('/admin/enquiries', { data: 'a=b' });
  expect(noOrigin.status()).toBe(403);
});

test('the audit log records sign-ins and changes without personal data', async ({ page }) => {
  await login(page, 'owner');
  const rows = await asOwner((tx) => tx<{ action: string; meta: unknown }[]>`select action, meta from audit_logs`);
  const actions = new Set(rows.map((r) => r.action));
  for (const a of ['auth.login_success', 'auth.login_failed', 'enquiry.created', 'enquiry.status_changed', 'enquiry.exported', 'user.role_changed', 'user.invited'])
    expect(actions, a).toContain(a);
  const all = JSON.stringify(rows);
  expect(all).not.toMatch(/9830012345|correct horse|Riya|Saturday/);
  // The application role cannot alter or delete audit history.
  const { default: postgres } = await import('postgres');
  const app = postgres(process.env.TEST_DATABASE_URL!, { max: 1, onnotice: () => {} });
  await expect(app.begin(async (tx) => { await tx`select set_config('app.role','owner',true)`; await tx`update audit_logs set action = 'x.y'`; })).rejects.toThrow(/permission denied/);
  await expect(app.begin(async (tx) => { await tx`select set_config('app.role','owner',true)`; await tx`delete from audit_logs`; })).rejects.toThrow(/permission denied/);
  await app.end();
});
