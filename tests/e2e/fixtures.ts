import { test as base, expect, type Page } from '@playwright/test';
import postgres from 'postgres';
import { createCipheriv, createHmac, randomBytes } from 'node:crypto';
import { TOTP, Secret } from 'otpauth';
import { testEnv } from './env';

const env = testEnv();
export const PASSWORD = 'correct horse battery staple 42';
export const USERS = {
  owner: { email: 'owner@test.local', name: 'Test Owner', role: 'owner', secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP' },
  admin: { email: 'admin@test.local', name: 'Test Admin', role: 'admin', secret: 'KRSXG5CTMVRXEZLUKRSXG5CTMVRXEZLU' },
  editor: { email: 'editor@test.local', name: 'Test Editor', role: 'editor', secret: 'MFRGGZDFMZTWQ2LKMFRGGZDFMZTWQ2LK' },
  teacher: { email: 'teacher@test.local', name: 'Test Teacher', role: 'teacher', secret: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ' },
  locked: { email: 'lockme@test.local', name: 'Lock Test', role: 'admin', secret: 'ONSWG4TFORSWG4TFONSWG4TFORSWG4TF' },
} as const;
export type Who = keyof typeof USERS;
export const RECOVERY = ['abcde-fghjk', 'mnpqr-stuvw'];

let _sql: postgres.Sql | null = null;
/** Runtime-role (app_server) connection to the test DB; RLS applies, so statements run as app.role = owner. */
export function sql() {
  _sql ??= postgres(env.TEST_DATABASE_URL!, { max: 2, onnotice: () => {} });
  return _sql;
}
/** Schema-owner connection — used only to TRUNCATE between runs. */
export const ownerSql = () => postgres(env.TEST_DATABASE_OWNER_URL!, { max: 1, onnotice: () => {} });
export async function asOwner<T>(fn: (tx: postgres.TransactionSql) => Promise<T>): Promise<T> {
  return sql().begin(async (tx) => { await tx`select set_config('app.role', 'owner', true)`; return fn(tx); }) as Promise<T>;
}

export function encrypt(plain: string) {
  const key = Buffer.from(env.DATA_ENCRYPTION_KEY!, 'base64');
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return ['v1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), ct.toString('base64url')].join('.');
}
export const hmac = (v: string) => createHmac('sha256', Buffer.from(env.SERVER_HMAC_KEY!, 'base64')).update(v).digest('hex');
export const totp = (secret: string) => new TOTP({ secret: Secret.fromBase32(secret), digits: 6, period: 30, algorithm: 'SHA1' }).generate();

export async function login(page: Page, who: Who) {
  const u = USERS[who];
  // Replay protection rejects a code from an already-used time step; reset it so tests can sign in repeatedly.
  await asOwner((tx) => tx`update users set mfa_last_step = null where email = ${u.email}`);
  await asOwner((tx) => tx`delete from rate_limits`);
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(u.email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.waitForURL('**/admin/verify');
  await page.getByLabel('Authentication code').fill(totp(u.secret));
  await page.getByRole('button', { name: 'Verify' }).click();
  await page.waitForURL((url) => url.pathname === '/admin');
  await page.waitForLoadState('networkidle');
}

export async function lastMail(to: string) {
  const [m] = await asOwner((tx) => tx<{ subject: string; body_text: string }[]>`select subject, body_text from mail_outbox where to_email = ${to} order by id desc limit 1`);
  return m;
}

/** Waits for hydration after every navigation so interactions are never lost to a re-render. */
/** Clicks a submit button and waits for the server action's response (messages can repeat, so text alone can't be awaited). */
export async function submit(page: Page, name: string | RegExp) {
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/admin')),
    page.getByRole('button', { name }).click(),
  ]);
  await page.waitForTimeout(150);
}

export const test = base.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, opts) => { const r = await goto(url, opts); await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {}); return r; };
    await use(page);
  },
});
export { expect };
