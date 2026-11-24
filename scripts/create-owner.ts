/**
 * Bootstraps the first owner account. There is no public registration.
 *   npm run create-owner -- --email owner@example.in --name "Arijit Ganguly"
 * Prints a one-time link (valid 48 h) where the owner sets a password and then enrols
 * an authenticator app. No password ever passes through the command line.
 */
import './env';
import postgres from 'postgres';
import { createHash, randomBytes } from 'node:crypto';

const arg = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
const email = arg('email')?.trim().toLowerCase();
const name = arg('name')?.trim();
if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !name) {
  console.error('Usage: npm run create-owner -- --email <email> --name "<full name>"');
  process.exit(1);
}
const sql = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
try {
  const token = randomBytes(32).toString('base64url');
  await sql.begin(async (tx) => {
    await tx`select set_config('app.role', 'system', true)`;
    const [exists] = await tx`select 1 from users where email = ${email}`;
    if (exists) throw new Error('An account with that email already exists.');
    const [u] = await tx<{ id: string }[]>`insert into users (email, name, role, status) values (${email}, ${name}, 'owner', 'invited') returning id`;
    await tx`insert into auth_tokens (token_hash, user_id, purpose, expires_at)
             values (${createHash('sha256').update(token).digest('hex')}, ${u!.id}, 'invite', now() + interval '48 hours')`;
    await tx`insert into audit_logs (actor_label, action, target_type, target_id) values ('cli', 'user.owner_bootstrapped', 'user', ${u!.id})`;
  });
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  console.log(`\nOwner account created for ${email}.\nOpen this link within 48 hours to set the password (it works once):\n\n  ${base}/admin/accept-invite?token=${token}\n`);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await sql.end();
}
