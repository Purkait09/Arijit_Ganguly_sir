'use server';
import 'server-only';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { withRole } from '../db';
import { audit } from '../audit';
import { decrypt } from '../crypto';
import { ipHash, userAgent } from '../request';
import { hashPassword, passwordProblem, verifyPassword, PASSWORD_MAX } from '../auth/password';
import { verifyTotp } from '../auth/totp';
import { clear, hit, isLimited, LIMITS } from '../auth/rate-limit';
import { endSession, loadSession, revokeAllSessions, SESSION_COOKIE, startSession } from '../auth/session';
import { consumeToken, issueToken, peekToken } from '../auth/tokens';
import { regenerateRecoveryCodes, useRecoveryCode } from '../auth/recovery';
import { sendEmail, siteUrl } from '../email';
import type { ActionState } from './types';

const GENERIC_LOGIN_ERROR = 'The email or password is incorrect, or the account is not active.';
const LOCKED = 'Too many attempts. Please wait a while before trying again.';

async function rawSession() {
  return loadSession((await cookies()).get(SESSION_COOKIE)?.value);
}

async function notify(email: string, subject: string, what: string) {
  await sendEmail(email, subject,
    `${what}\n\nIf this was not you, contact the site owner immediately so the account can be secured.\n\n${siteUrl('/admin/login')}\n`)
    .catch(() => {});
}

// ── Login (step 1: password) ────────────────────────────────────────────────
const loginSchema = z.object({ email: z.string().trim().toLowerCase().email().max(254), password: z.string().min(1).max(PASSWORD_MAX) });

export async function login(_p: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({ email: fd.get('email'), password: fd.get('password') });
  if (!parsed.success) return { ok: false, message: GENERIC_LOGIN_ERROR };
  const { email, password } = parsed.data;
  const ip = await ipHash();

  if ((await isLimited(LIMITS.loginIp, ip)) || (await isLimited(LIMITS.loginAccount, email))) {
    await audit({ actorLabel: email.slice(0, 3) + '…', action: 'auth.login_blocked', ipHash: ip });
    return { ok: false, message: LOCKED };
  }

  const user = await withRole('auth', null, async (tx) => {
    const [u] = await tx<{ id: string; password_hash: string | null; status: string; mfa_enabled: boolean }[]>`
      select id, password_hash, status, mfa_enabled from users where email = ${email}`;
    return u;
  });
  const ok = await verifyPassword(user?.password_hash ?? null, password);

  if (!ok || !user || user.status !== 'active') {
    await hit(LIMITS.loginIp, ip);
    await hit(LIMITS.loginAccount, email);
    await audit({ actorId: user?.id ?? null, actorLabel: user ? undefined : 'unknown-account', action: 'auth.login_failed', targetType: 'user', targetId: user?.id, ipHash: ip });
    return { ok: false, message: GENERIC_LOGIN_ERROR };
  }

  await startSession(user.id, false, ip, await userAgent()); // new session id on every login
  await audit({ actorId: user.id, action: 'auth.password_ok', targetType: 'user', targetId: user.id, ipHash: ip });
  redirect(user.mfa_enabled ? '/admin/verify' : '/admin/setup-mfa');
}

// ── Login (step 2: MFA) ─────────────────────────────────────────────────────
export async function verifyMfa(_p: ActionState, fd: FormData): Promise<ActionState> {
  const s = await rawSession();
  if (!s) redirect('/admin/login?expired=1');
  if (s.mfaPassed) redirect('/admin');
  const ip = await ipHash();
  if (await isLimited(LIMITS.mfa, s.userId)) return { ok: false, message: LOCKED };

  const code = String(fd.get('code') ?? '').trim().slice(0, 20);
  const useRecovery = fd.get('method') === 'recovery';

  const result = await withRole('auth', s.userId, async (tx) => {
    const [u] = await tx<{ mfa_secret_enc: string | null; mfa_last_step: string | null; email: string }[]>`
      select mfa_secret_enc, mfa_last_step::text, email from users where id = ${s.userId} for update`;
    if (!u?.mfa_secret_enc) return { ok: false as const };
    if (useRecovery) {
      const used = await useRecoveryCode(tx, s.userId, code);
      return used ? { ok: true as const, recovery: true, email: u.email } : { ok: false as const };
    }
    const step = verifyTotp(decrypt(u.mfa_secret_enc), code);
    if (step === null || (u.mfa_last_step !== null && step <= Number(u.mfa_last_step))) return { ok: false as const };
    await tx`update users set mfa_last_step = ${step} where id = ${s.userId}`;
    return { ok: true as const, recovery: false, email: u.email };
  });

  if (!result.ok) {
    await hit(LIMITS.mfa, s.userId);
    await audit({ actorId: s.userId, action: 'auth.mfa_failed', targetType: 'user', targetId: s.userId, ipHash: ip });
    return { ok: false, message: 'That code is not valid. Check the time on your phone and try again.' };
  }
  await clear(LIMITS.mfa, s.userId);
  await clear(LIMITS.loginAccount, s.email);
  await withRole('auth', s.userId, (tx) => tx`update users set last_login_at = now() where id = ${s.userId}`);
  await startSession(s.userId, true, ip, await userAgent()); // rotate the session id after MFA
  await audit({ actorId: s.userId, action: result.recovery ? 'auth.login_recovery_code' : 'auth.login_success', targetType: 'user', targetId: s.userId, ipHash: ip });
  if (result.recovery) await notify(result.email, 'A recovery code was used to sign in', 'A one-time recovery code was just used to sign in to your admin account.');
  redirect('/admin');
}

// ── MFA enrolment ───────────────────────────────────────────────────────────
export async function confirmMfaSetup(_p: ActionState, fd: FormData): Promise<ActionState> {
  const s = await rawSession();
  if (!s) redirect('/admin/login?expired=1');
  if (s.mfaEnabled) redirect('/admin');
  if (await isLimited(LIMITS.mfa, s.userId)) return { ok: false, message: LOCKED };
  const code = String(fd.get('code') ?? '').trim();
  const out = await withRole('auth', s.userId, async (tx) => {
    const [u] = await tx<{ mfa_secret_enc: string | null }[]>`select mfa_secret_enc from users where id = ${s.userId} for update`;
    if (!u?.mfa_secret_enc) return null;
    const step = verifyTotp(decrypt(u.mfa_secret_enc), code);
    if (step === null) return null;
    await tx`update users set mfa_enabled = true, mfa_last_step = ${step} where id = ${s.userId}`;
    return regenerateRecoveryCodes(tx, s.userId);
  });
  const ip = await ipHash();
  if (!out) {
    await hit(LIMITS.mfa, s.userId);
    return { ok: false, message: 'That code did not match. Make sure you scanned the code shown on this page, then try again.' };
  }
  await startSession(s.userId, true, ip, await userAgent());
  await audit({ actorId: s.userId, action: 'auth.mfa_enabled', targetType: 'user', targetId: s.userId, ipHash: ip });
  await notify(s.email, 'Two-step verification turned on', 'Two-step verification (authenticator app) was turned on for your admin account.');
  return { ok: true, message: 'Two-step verification is on.', data: { codes: out } };
}

// ── Logout ──────────────────────────────────────────────────────────────────
export async function logout(): Promise<void> {
  const s = await rawSession();
  await endSession();
  if (s) await audit({ actorId: s.userId, action: 'auth.logout', targetType: 'user', targetId: s.userId, ipHash: await ipHash() });
  redirect('/admin/login?signed_out=1');
}

// ── Password reset & invitations ────────────────────────────────────────────
const GENERIC_RESET = 'If an active account uses that email address, a reset link has been sent. The link expires in 30 minutes.';

export async function requestPasswordReset(_p: ActionState, fd: FormData): Promise<ActionState> {
  const email = String(fd.get('email') ?? '').trim().toLowerCase().slice(0, 254);
  const ip = await ipHash();
  if (await isLimited(LIMITS.resetRequest, ip)) return { ok: true, message: GENERIC_RESET };
  await hit(LIMITS.resetRequest, ip);
  if (!z.string().email().safeParse(email).success) return { ok: true, message: GENERIC_RESET };
  const issued = await withRole('auth', null, async (tx) => {
    const [u] = await tx<{ id: string }[]>`select id from users where email = ${email} and status = 'active'`;
    if (!u) return null;
    return { id: u.id, token: await issueToken(tx, u.id, 'password_reset') };
  });
  if (issued) {
    await sendEmail(email, 'Reset your admin password',
      `Use this link within 30 minutes to choose a new password:\n\n${siteUrl(`/admin/reset-password?token=${issued.token}`)}\n\nIf you did not ask for this, ignore this email — your password has not changed.\n`).catch(() => {});
    await audit({ actorId: issued.id, action: 'auth.password_reset_requested', targetType: 'user', targetId: issued.id, ipHash: ip });
  }
  return { ok: true, message: GENERIC_RESET };
}

/** Used by both the reset form and the invitation-acceptance form. */
export async function completePasswordToken(_p: ActionState, fd: FormData): Promise<ActionState> {
  const token = String(fd.get('token') ?? '');
  const purpose = fd.get('purpose') === 'invite' ? 'invite' : 'password_reset';
  const pw = String(fd.get('password') ?? '');
  const confirm = String(fd.get('confirm') ?? '');
  const ip = await ipHash();

  const email = await withRole('auth', null, async (tx) => {
    const id = await peekToken(tx, token, purpose);
    if (!id) return null;
    const [u] = await tx<{ email: string }[]>`select email from users where id = ${id}`;
    return u?.email ?? null;
  });
  if (!email) return { ok: false, message: 'This link is invalid or has expired. Please request a new one.' };
  const problem = passwordProblem(pw, email);
  if (problem) return { ok: false, errors: { password: problem } };
  if (pw !== confirm) return { ok: false, errors: { confirm: 'The passwords do not match.' } };

  const hashed = await hashPassword(pw);
  const userId = await withRole('auth', null, async (tx) => {
    const id = await consumeToken(tx, token, purpose); // atomic single use
    if (!id) return null;
    await tx`update users set password_hash = ${hashed}, password_changed_at = now(),
             status = case when status = 'invited' then 'active'::staff_status else status end where id = ${id}`;
    await revokeAllSessions(tx, id);
    return id;
  });
  if (!userId) return { ok: false, message: 'This link is invalid or has expired. Please request a new one.' };
  await clear(LIMITS.loginAccount, email); // a verified reset lifts this account's lockout
  await audit({ actorId: userId, action: purpose === 'invite' ? 'auth.invite_accepted' : 'auth.password_reset', targetType: 'user', targetId: userId, ipHash: ip });
  await notify(email, 'Your admin password was changed', 'The password for your admin account was just set.');
  redirect('/admin/login?password_set=1');
}

// ── Signed-in account security ──────────────────────────────────────────────
export async function changePassword(_p: ActionState, fd: FormData): Promise<ActionState> {
  const s = await rawSession();
  if (!s?.mfaPassed) redirect('/admin/login?expired=1');
  const current = String(fd.get('current') ?? '');
  const pw = String(fd.get('password') ?? '');
  if (await isLimited(LIMITS.loginAccount, s.email)) return { ok: false, message: LOCKED };
  const [u] = await withRole('auth', s.userId, (tx) => tx<{ password_hash: string }[]>`select password_hash from users where id = ${s.userId}`);
  if (!(await verifyPassword(u?.password_hash ?? null, current))) {
    await hit(LIMITS.loginAccount, s.email);
    return { ok: false, errors: { current: 'Your current password is incorrect.' } };
  }
  const problem = passwordProblem(pw, s.email);
  if (problem) return { ok: false, errors: { password: problem } };
  if (pw !== String(fd.get('confirm') ?? '')) return { ok: false, errors: { confirm: 'The passwords do not match.' } };
  const hashed = await hashPassword(pw);
  await withRole('auth', s.userId, async (tx) => {
    await tx`update users set password_hash = ${hashed}, password_changed_at = now() where id = ${s.userId}`;
    await revokeAllSessions(tx, s.userId);
  });
  const ip = await ipHash();
  await startSession(s.userId, true, ip, await userAgent());
  await audit({ actorId: s.userId, action: 'auth.password_changed', targetType: 'user', targetId: s.userId, ipHash: ip });
  await notify(s.email, 'Your admin password was changed', 'The password for your admin account was changed. Other signed-in devices were signed out.');
  return { ok: true, message: 'Password changed. Other devices have been signed out.' };
}

export async function newRecoveryCodes(_p: ActionState, fd: FormData): Promise<ActionState> {
  const s = await rawSession();
  if (!s?.mfaPassed) redirect('/admin/login?expired=1');
  const code = String(fd.get('code') ?? '');
  const codes = await withRole('auth', s.userId, async (tx) => {
    const [u] = await tx<{ mfa_secret_enc: string; mfa_last_step: string | null }[]>`select mfa_secret_enc, mfa_last_step::text from users where id = ${s.userId} for update`;
    const step = u ? verifyTotp(decrypt(u.mfa_secret_enc), code) : null;
    if (step === null || (u?.mfa_last_step && step <= Number(u.mfa_last_step))) return null;
    await tx`update users set mfa_last_step = ${step} where id = ${s.userId}`;
    return regenerateRecoveryCodes(tx, s.userId);
  });
  if (!codes) return { ok: false, errors: { code: 'That code is not valid.' } };
  await audit({ actorId: s.userId, action: 'auth.recovery_codes_regenerated', targetType: 'user', targetId: s.userId, ipHash: await ipHash() });
  await notify(s.email, 'New recovery codes created', 'New recovery codes were created for your admin account. The old codes no longer work.');
  return { ok: true, message: 'New recovery codes created. The old ones no longer work.', data: { codes } };
}
