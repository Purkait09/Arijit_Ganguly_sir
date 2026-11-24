import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { forbidden, redirect } from 'next/navigation';
import { loadSession, SESSION_COOKIE, type SessionUser } from './session';
import { can, type Permission } from '../rbac/permissions';
import { getSettings } from '../settings';

/** The signed-in staff member for this request (validated against the DB), or null. */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return loadSession(token);
});

/** For pages: requires a fully authenticated (password + MFA) staff session, else redirects. */
export async function requireStaff(): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) redirect('/admin/login?expired=1');
  if (!u.mfaEnabled) redirect('/admin/setup-mfa');
  if (!u.mfaPassed) redirect('/admin/verify');
  return u;
}

export async function hasPermission(u: SessionUser, perm: Permission): Promise<boolean> {
  const s = await getSettings();
  return can(u.role, perm, { studentsEnabled: s.studentsEnabled });
}

/** For pages: requires a permission; renders the 403 page otherwise. */
export async function requirePagePermission(perm: Permission): Promise<SessionUser> {
  const u = await requireStaff();
  if (!(await hasPermission(u, perm))) forbidden();
  return u;
}

export class AuthError extends Error {
  constructor(public status: 401 | 403) { super(status === 401 ? 'Not signed in' : 'Not permitted'); }
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function requireActionPermission(perm: Permission): Promise<SessionUser> {
  const u = await currentUser();
  if (!u || !u.mfaPassed || !u.mfaEnabled) throw new AuthError(401);
  if (!(await hasPermission(u, perm))) throw new AuthError(403);
  return u;
}
