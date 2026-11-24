import 'server-only';
import { cookies } from 'next/headers';
import { withRole, type Tx } from '../db';
import { randomToken, sha256 } from '../crypto';
import type { Role } from '../rbac/permissions';

export const IDLE_TIMEOUT_MIN = 15;
export const ABSOLUTE_TIMEOUT_HOURS = 12;

// __Host- prefix: Secure, Path=/ and no Domain — the cookie cannot be set or shadowed by subdomains.
export const SESSION_COOKIE = '__Host-ags_session';

export interface SessionUser {
  sessionId: string;
  userId: string;
  email: string;
  name: string;
  role: Role;
  mfaPassed: boolean;
  mfaEnabled: boolean;
  expiresAt: Date;
}

/** Creates a session row and sets the cookie. Any previous session cookie on this browser is revoked. */
export async function startSession(userId: string, mfaPassed: boolean, ipHash: string, ua: string): Promise<void> {
  const jar = await cookies();
  const old = jar.get(SESSION_COOKIE)?.value;
  const token = randomToken(32);
  const expires = new Date(Date.now() + ABSOLUTE_TIMEOUT_HOURS * 3600_000);
  await withRole('auth', null, async (tx) => {
    if (old) await tx`delete from sessions where token_hash = ${sha256(old)}`;
    await tx`insert into sessions (token_hash, user_id, mfa_passed, expires_at, ip_hash, user_agent)
             values (${sha256(token)}, ${userId}, ${mfaPassed}, ${expires}, ${ipHash}, ${ua})`;
  });
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    expires,
    priority: 'high',
  });
}

/** Session ID rotation: issue a new token for the same user (after MFA, password or role change). */
export async function rotateSession(current: SessionUser, mfaPassed: boolean, ipHash: string, ua: string) {
  await startSession(current.userId, mfaPassed, ipHash, ua);
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await withRole('auth', null, (tx) => tx`delete from sessions where token_hash = ${sha256(token)}`);
  jar.delete(SESSION_COOKIE);
}

/**
 * Looks up and validates the session for a raw token: enforces the 15-minute idle timeout,
 * the 12-hour absolute limit and the account status. Expired rows are deleted on sight.
 */
export async function loadSession(token: string | undefined, touch = true): Promise<SessionUser | null> {
  if (!token || token.length > 100) return null;
  return withRole('auth', null, async (tx) => {
    const [s] = await tx<{
      id: string; user_id: string; mfa_passed: boolean; expires_at: Date; idle: boolean; expired: boolean;
      email: string; name: string; role: Role; status: string; mfa_enabled: boolean; stale: boolean;
    }[]>`
      select s.id, s.user_id, s.mfa_passed, s.expires_at,
             s.last_seen_at < now() - make_interval(mins => ${IDLE_TIMEOUT_MIN}) as idle,
             s.expires_at <= now() as expired,
             s.last_seen_at < now() - interval '30 seconds' as stale,
             u.email, u.name, u.role, u.status, u.mfa_enabled
      from sessions s join users u on u.id = s.user_id
      where s.token_hash = ${sha256(token)}`;
    if (!s) return null;
    if (s.idle || s.expired || s.status !== 'active') {
      await tx`delete from sessions where id = ${s.id}`;
      return null;
    }
    if (touch && s.stale) await tx`update sessions set last_seen_at = now() where id = ${s.id}`;
    return {
      sessionId: s.id, userId: s.user_id, email: s.email, name: s.name, role: s.role,
      mfaPassed: s.mfa_passed, mfaEnabled: s.mfa_enabled, expiresAt: s.expires_at,
    };
  });
}

export async function revokeAllSessions(tx: Tx, userId: string, exceptSessionId?: string) {
  if (exceptSessionId) await tx`delete from sessions where user_id = ${userId} and id <> ${exceptSessionId}`;
  else await tx`delete from sessions where user_id = ${userId}`;
}

