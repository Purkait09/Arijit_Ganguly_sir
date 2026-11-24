import { test, expect, asOwner, login, lastMail, totp, submit, USERS, PASSWORD, RECOVERY } from './fixtures';

test('unauthenticated visitors cannot reach any admin page or private API', async ({ page, request }) => {
  for (const p of ['/admin', '/admin/enquiries', '/admin/students', '/admin/users', '/admin/audit-logs', '/admin/settings', '/admin/content/site.contact']) {
    await page.goto(p);
    await expect(page, p).toHaveURL(/\/admin\/login/);
  }
  expect((await request.get('/admin/enquiries/export')).status()).toBe(401);
  expect((await request.get('/api/cron/retention')).status()).toBe(401);
  expect((await request.get('/api/cron/retention', { headers: { authorization: 'Bearer wrong' } })).status()).toBe(401);
});

test('sign-in requires password and a TOTP code; the session cookie is hardened and rotated', async ({ page, context }) => {
  await asOwner((tx) => tx`delete from sessions where user_id = (select id from users where email = ${USERS.owner.email})`);
  await login(page, 'owner');
  const cookie = (await context.cookies()).find((c) => c.name === '__Host-ags_session')!;
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax', path: '/' });
  const [{ n }] = await asOwner((tx) => tx<{ n: number }[]>`select count(*)::int as n from sessions s join users u on u.id = s.user_id where u.email = ${USERS.owner.email}`);
  expect(n).toBe(1); // the pre-MFA session was replaced, not kept alongside
  const [stored] = await asOwner((tx) => tx<{ password_hash: string; mfa_secret_enc: string }[]>`select password_hash, mfa_secret_enc from users where email = ${USERS.owner.email}`);
  expect(stored!.password_hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
  expect(stored!.mfa_secret_enc).toMatch(/^v1\./);
  expect(stored!.mfa_secret_enc).not.toContain(USERS.owner.secret);
});

test('a password alone never grants access', async ({ page }) => {
  await asOwner((tx) => tx`delete from rate_limits`);
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(USERS.owner.email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.waitForURL('**/admin/verify');
  await page.goto('/admin/enquiries');
  await expect(page).toHaveURL(/\/admin\/verify/);
  await page.getByLabel('Authentication code').fill('000000');
  await page.getByRole('button', { name: 'Verify' }).click();
  await expect(page.locator('.msg-err, .form-status[data-state=error]')).toContainText('not valid');
});

test('a TOTP code cannot be replayed', async ({ page, browser }) => {
  await login(page, 'admin');
  const [{ step }] = await asOwner((tx) => tx<{ step: string }[]>`select mfa_last_step::text as step from users where email = ${USERS.admin.email}`);
  const code = totp(USERS.admin.secret);
  const other = await (await browser.newContext()).newPage();
  await other.goto('/admin/login');
  await other.getByLabel('Email').fill(USERS.admin.email);
  await other.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await other.getByRole('button', { name: 'Continue' }).click();
  await other.waitForURL('**/admin/verify');
  await other.getByLabel('Authentication code').fill(code);
  await other.getByRole('button', { name: 'Verify' }).click();
  const now = Math.floor(Date.now() / 30000);
  if (Number(step) >= now) await expect(other.locator('.msg-err')).toContainText('not valid');
});

test('recovery codes work exactly once', async ({ page }) => {
  for (const attempt of [1, 2]) {
    await asOwner((tx) => tx`delete from rate_limits`);
    await page.context().clearCookies();
    await page.goto('/admin/login');
    await page.getByLabel('Email').fill(USERS.owner.email);
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.waitForURL('**/admin/verify');
    await page.goto('/admin/verify?recovery=1');
    await page.getByLabel('Recovery code').fill(RECOVERY[0]!);
    await page.getByRole('button', { name: 'Verify' }).click();
    if (attempt === 1) await page.waitForURL((u) => u.pathname === '/admin');
    else await expect(page.locator('.msg-err, .form-status[data-state=error]')).toContainText('not valid');
  }
  expect((await lastMail(USERS.owner.email)).subject).toContain('recovery code');
});

test('repeated wrong passwords lock the account, with a generic message', async ({ page }) => {
  await asOwner((tx) => tx`delete from rate_limits`);
  await page.goto('/admin/login');
  const msgs: string[] = [];
  for (let i = 0; i < 7; i++) {
    await page.getByLabel('Email').fill(USERS.locked.email);
    await page.getByLabel('Password', { exact: true }).fill(`wrong password ${i}`);
    await submit(page, 'Continue');
    msgs.push((await page.locator('.msg-err, .form-status[data-state=error]').textContent()) ?? '');
  }
  expect(msgs[0]).toContain('email or password is incorrect');
  expect(msgs.at(-1)).toContain('Too many attempts');
  // Even the correct password is refused while locked.
  await page.getByLabel('Email').fill(USERS.locked.email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await submit(page, 'Continue');
  await expect(page.locator('.msg-err, .form-status[data-state=error]')).toContainText('Too many attempts');
  // Unknown accounts get the same message as wrong passwords (no account enumeration).
  await asOwner((tx) => tx`delete from rate_limits`);
  await page.getByLabel('Email').fill('nobody@test.local');
  await page.getByLabel('Password', { exact: true }).fill('whatever whatever');
  await submit(page, 'Continue');
  await expect(page.locator('.msg-err, .form-status[data-state=error]')).toContainText('email or password is incorrect');
});

test('password reset: generic response, single-use token, expiry, sessions revoked', async ({ page, browser }) => {
  const victim = await (await browser.newContext()).newPage();
  await login(victim, 'editor');

  await page.goto('/admin/forgot-password');
  await page.getByLabel('Email').fill('not-a-user@test.local');
  await submit(page, 'Send reset link');
  const generic = await page.locator('.msg-ok').textContent();
  await page.getByLabel('Email').fill(USERS.editor.email);
  await submit(page, 'Send reset link');
  expect(await page.locator('.msg-ok').textContent()).toBe(generic);

  const mail = await lastMail(USERS.editor.email);
  const link = mail.body_text.match(/\/admin\/reset-password\?token=[\w-]+/)![0];
  const newPw = 'a brand new passphrase 2026';
  await page.goto(link);
  await page.getByLabel('New password', { exact: true }).fill(newPw);
  await page.getByLabel('Confirm new password').fill(newPw);
  await page.getByRole('button', { name: 'Set new password' }).click();
  await page.waitForURL('**/admin/login?password_set=1');
  // The old session on the other device was revoked.
  await victim.goto('/admin');
  await expect(victim).toHaveURL(/\/admin\/login/);
  // The link cannot be used again.
  await page.goto(link);
  await expect(page.getByRole('heading', { name: 'Link expired' })).toBeVisible();
  // An expired token is refused.
  await page.goto('/admin/forgot-password');
  await page.getByLabel('Email').fill(USERS.editor.email);
  await submit(page, 'Send reset link');
  const link2 = (await lastMail(USERS.editor.email)).body_text.match(/\/admin\/reset-password\?token=[\w-]+/)![0];
  await asOwner((tx) => tx`update auth_tokens set expires_at = now() - interval '1 minute' where used_at is null`);
  await page.goto(link2);
  await expect(page.getByRole('heading', { name: 'Link expired' })).toBeVisible();
  // restore the shared password for other tests
  const { hash } = await import('@node-rs/argon2');
  const h = await hash(PASSWORD, { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1, outputLen: 32 });
  await asOwner((tx) => tx`update users set password_hash = ${h} where email = ${USERS.editor.email}`);
});

test('sessions expire after 15 idle minutes and logout invalidates the session server-side', async ({ page, context }) => {
  await login(page, 'admin');
  await asOwner((tx) => tx`update sessions set last_seen_at = now() - interval '16 minutes' where user_id = (select id from users where email = ${USERS.admin.email})`);
  await page.goto('/admin/enquiries');
  await expect(page).toHaveURL(/\/admin\/login\?expired=1/);

  await login(page, 'admin');
  const stolen = (await context.cookies()).find((c) => c.name === '__Host-ags_session')!;
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForURL('**/admin/login?signed_out=1');
  await context.addCookies([stolen]); // replaying the old cookie must not work
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login/);

  await login(page, 'admin');
  await asOwner((tx) => tx`update sessions set expires_at = now() - interval '1 second' where user_id = (select id from users where email = ${USERS.admin.email})`);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login/); // 12-hour absolute limit enforced
});

test('invited staff must set a password and enrol MFA before reaching the admin', async ({ page }) => {
  await login(page, 'owner');
  await page.goto('/admin/users');
  await page.getByLabel('Name').fill('New Coordinator');
  await page.getByLabel('Email').fill('newstaff@test.local');
  await page.getByLabel('Role').last().selectOption('admin');
  await page.getByRole('button', { name: 'Send invitation' }).click();
  await expect(page.getByText('Invitation sent')).toBeVisible();
  const link = (await lastMail('newstaff@test.local')).body_text.match(/\/admin\/accept-invite\?token=[\w-]+/)![0];
  await page.context().clearCookies();
  await page.goto(link);
  await page.getByLabel('New password', { exact: true }).fill('short');
  await page.getByLabel('Confirm new password').fill('short');
  await page.getByRole('button', { name: 'Create password' }).click();
  await expect(page.locator('.msg-err, .form-status[data-state=error]')).toContainText('at least 12 characters');
  await page.getByLabel('New password', { exact: true }).fill('coordinator passphrase 2026');
  await page.getByLabel('Confirm new password').fill('coordinator passphrase 2026');
  await page.getByRole('button', { name: 'Create password' }).click();
  await page.waitForURL('**/admin/login?password_set=1');
  await page.getByLabel('Email').fill('newstaff@test.local');
  await page.getByLabel('Password', { exact: true }).fill('coordinator passphrase 2026');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.waitForURL('**/admin/setup-mfa');
  await page.goto('/admin/enquiries');
  await expect(page).toHaveURL(/\/admin\/(setup-mfa|verify)/); // no access before MFA
  await page.goto('/admin/setup-mfa');
  const key = (await page.locator('code').textContent())!.replace(/\s/g, '');
  await page.getByLabel(/6-digit code/).fill(totp(key));
  await page.getByRole('button', { name: 'Turn on two-step verification' }).click();
  await expect(page.getByLabel('Recovery codes')).toBeVisible();
  expect((await page.getByLabel('Recovery codes').locator('span').allTextContents()).length).toBe(10);
  await page.getByRole('link', { name: /continue/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Good');
});
