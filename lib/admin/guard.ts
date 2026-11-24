import 'server-only';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { AuthError, requireActionPermission } from '../auth/current';
import { withRole, type Tx } from '../db';
import type { SessionUser } from '../auth/session';
import type { Permission } from '../rbac/permissions';
import type { ActionState } from '../actions/types';
import { ipHash } from '../request';

export interface Ctx { user: SessionUser; tx: Tx; ip: string }

/**
 * Every admin mutation goes through here: verifies the session + permission server-side,
 * runs the work in a transaction under the user's RLS role, and maps errors to safe messages.
 */
export async function staffAction(perm: Permission, fn: (c: Ctx) => Promise<ActionState | void>): Promise<ActionState> {
  try {
    const user = await requireActionPermission(perm);
    const ip = await ipHash();
    const out = await withRole(user.role, user.userId, (tx) => fn({ user, tx, ip }));
    return out ?? { ok: true, message: 'Saved.' };
  } catch (e) {
    if (e instanceof AuthError) return { ok: false, message: e.status === 401 ? 'Your session has ended. Please sign in again.' : 'You do not have permission to do that.' };
    if (e instanceof z.ZodError) {
      const errors: Record<string, string> = {};
      for (const i of e.issues) errors[i.path.join('.') || 'form'] ??= i.message;
      return { ok: false, errors };
    }
    if (e instanceof UserError) return { ok: false, message: e.message };
    if (isRedirect(e)) throw e;
    console.error('[admin action]', e instanceof Error ? e.message : 'unknown error');
    return { ok: false, message: 'Something went wrong. Nothing was changed.' };
  }
}

/** An error whose message is safe to show to staff. */
export class UserError extends Error {}

function isRedirect(e: unknown) {
  return typeof e === 'object' && e !== null && 'digest' in e && String((e as { digest: unknown }).digest).startsWith('NEXT_');
}

/** Refreshes every statically generated public page after content changes. */
export function revalidatePublic() {
  revalidatePath('/', 'layout');
}

export const fdObj = (fd: FormData) => Object.fromEntries([...fd.keys()].filter((k) => !k.startsWith('$ACTION')).map((k) => {
  const all = fd.getAll(k);
  return [k, all.length > 1 ? all : all[0]];
}));

export const uuid = z.string().uuid();
