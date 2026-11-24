'use server';
import 'server-only';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { audit } from '../audit';
import { revalidatePublic, staffAction, UserError, uuid } from '../admin/guard';
import { revokeAllSessions } from '../auth/session';
import { issueToken } from '../auth/tokens';
import { sendEmail, siteUrl } from '../email';
import type { ActionState } from './types';

const ROLES = ['owner', 'admin', 'editor', 'teacher'] as const;

// ── Staff ───────────────────────────────────────────────────────────────────
export async function inviteUser(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('user:manage', async ({ user, tx, ip }) => {
    const d = z.object({
      email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254),
      name: z.string().trim().min(1, 'Enter a name').max(120),
      role: z.enum(ROLES),
    }).parse(Object.fromEntries(fd));
    const [exists] = await tx`select 1 from users where email = ${d.email}`;
    if (exists) throw new UserError('An account with that email already exists.');
    const [u] = await tx<{ id: string }[]>`insert into users (email, name, role, status) values (${d.email}, ${d.name}, ${d.role}, 'invited') returning id`;
    const token = await issueToken(tx, u!.id, 'invite');
    await audit({ actorId: user.userId, action: 'user.invited', targetType: 'user', targetId: u!.id, ipHash: ip, meta: { role: d.role } }, tx);
    await sendEmail(d.email, 'You have been invited to the admin panel',
      `${user.name} has invited you to help manage the Arijit Ganguly Sir website as ${d.role}.\n\nCreate your password within 48 hours:\n${siteUrl(`/admin/accept-invite?token=${token}`)}\n\nYou will then set up two-step verification with an authenticator app.\n`);
    revalidatePath('/admin/users');
    return { ok: true, message: `Invitation sent to ${d.email}.` };
  });
}

export async function updateUser(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('user:manage', async ({ user, tx, ip }) => {
    const d = z.object({ id: uuid, op: z.enum(['role', 'disable', 'enable', 'reset_mfa', 'revoke_sessions', 'resend_invite']), role: z.enum(ROLES).optional() })
      .parse(Object.fromEntries(fd));
    const [target] = await tx<{ id: string; email: string; role: string; status: string; name: string }[]>`select id, email, role::text, status::text, name from users where id = ${d.id} for update`;
    if (!target) throw new UserError('Not found.');
    const owners = async () => (await tx<{ n: number }[]>`select count(*)::int as n from users where role = 'owner' and status = 'active'`)[0]!.n;
    if (d.id === user.userId && ['role', 'disable', 'reset_mfa'].includes(d.op)) throw new UserError('You cannot change your own role, status or two-step verification here.');

    switch (d.op) {
      case 'role': {
        if (!d.role) throw new UserError('Choose a role.');
        if (target.role === 'owner' && d.role !== 'owner' && (await owners()) <= 1) throw new UserError('There must always be at least one active owner.');
        await tx`update users set role = ${d.role} where id = ${d.id}`;
        await revokeAllSessions(tx, d.id); // privilege change → the user must sign in again
        await audit({ actorId: user.userId, action: 'user.role_changed', targetType: 'user', targetId: d.id, ipHash: ip, meta: { from: target.role, to: d.role } }, tx);
        await sendEmail(target.email, 'Your admin role changed', `Your role on the admin panel is now: ${d.role}. Please sign in again.\n`).catch(() => {});
        break;
      }
      case 'disable':
        if (target.role === 'owner' && (await owners()) <= 1) throw new UserError('There must always be at least one active owner.');
        await tx`update users set status = 'disabled' where id = ${d.id}`;
        await revokeAllSessions(tx, d.id);
        await audit({ actorId: user.userId, action: 'user.disabled', targetType: 'user', targetId: d.id, ipHash: ip }, tx);
        break;
      case 'enable':
        await tx`update users set status = case when password_hash is null then 'invited'::staff_status else 'active'::staff_status end where id = ${d.id}`;
        await audit({ actorId: user.userId, action: 'user.enabled', targetType: 'user', targetId: d.id, ipHash: ip }, tx);
        break;
      case 'reset_mfa':
        await tx`update users set mfa_enabled = false, mfa_secret_enc = null, mfa_last_step = null where id = ${d.id}`;
        await tx`delete from recovery_codes where user_id = ${d.id}`;
        await revokeAllSessions(tx, d.id);
        await audit({ actorId: user.userId, action: 'user.mfa_reset', targetType: 'user', targetId: d.id, ipHash: ip }, tx);
        await sendEmail(target.email, 'Two-step verification was reset', 'Two-step verification for your admin account was reset by the owner. You will set it up again at your next sign-in. If you did not ask for this, contact the owner.\n').catch(() => {});
        break;
      case 'revoke_sessions':
        await revokeAllSessions(tx, d.id);
        await audit({ actorId: user.userId, action: 'user.sessions_revoked', targetType: 'user', targetId: d.id, ipHash: ip }, tx);
        break;
      case 'resend_invite': {
        if (target.status !== 'invited') throw new UserError('This person has already accepted the invitation.');
        const token = await issueToken(tx, d.id, 'invite');
        await sendEmail(target.email, 'Your invitation to the admin panel', `Create your password within 48 hours:\n${siteUrl(`/admin/accept-invite?token=${token}`)}\n`);
        await audit({ actorId: user.userId, action: 'user.invite_resent', targetType: 'user', targetId: d.id, ipHash: ip }, tx);
        break;
      }
    }
    revalidatePath('/admin/users');
    return { ok: true, message: 'Done.' };
  });
}

// ── Sessions ────────────────────────────────────────────────────────────────
export async function revokeSession(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('dashboard:view', async ({ user, tx, ip }) => {
    const id = uuid.parse(fd.get('id'));
    // Object-level check: your own sessions, or any session if you manage all sessions (owner).
    const all = user.role === 'owner';
    const [r] = all
      ? await tx`delete from sessions where id = ${id} returning user_id`
      : await tx`delete from sessions where id = ${id} and user_id = ${user.userId} returning user_id`;
    if (!r) throw new UserError('Session not found.');
    await audit({ actorId: user.userId, action: 'session.revoked', targetType: 'session', targetId: id, ipHash: ip }, tx);
    revalidatePath('/admin/sessions');
    return { ok: true, message: id === user.sessionId ? 'Signed out.' : 'Session ended.' };
  });
}

// ── Settings ────────────────────────────────────────────────────────────────
export async function saveSettings(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('settings:write', async ({ user, tx, ip }) => {
    const d = z.object({
      students_enabled: z.preprocess((v) => v === 'on', z.boolean()),
      retention_spam_days: z.coerce.number().int().min(1).max(365),
      retention_closed_months: z.coerce.number().int().min(1).max(120),
      privacy_notice_version: z.string().trim().min(3).max(40),
      legal_reviewed: z.preprocess((v) => v === 'on', z.boolean()),
    }).parse(Object.fromEntries(fd));
    await tx`update settings set students_enabled=${d.students_enabled}, retention_spam_days=${d.retention_spam_days}, retention_closed_months=${d.retention_closed_months},
             privacy_notice_version=${d.privacy_notice_version}, legal_reviewed=${d.legal_reviewed}, updated_at=now(), updated_by=${user.userId}`;
    await audit({ actorId: user.userId, action: 'settings.updated', targetType: 'settings', ipHash: ip, meta: { students_enabled: d.students_enabled, legal_reviewed: d.legal_reviewed } }, tx);
    revalidatePublic();
    return { ok: true, message: 'Settings saved.' };
  });
}

// ── DPDP data-principal requests ────────────────────────────────────────────
export async function saveDataRequest(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('dpdp:manage', async ({ user, tx, ip }) => {
    const d = z.object({
      id: uuid.optional().or(z.literal('').transform(() => undefined)),
      kind: z.enum(['access', 'correction', 'erasure', 'withdraw_consent']),
      subject_ref: z.string().trim().min(3, 'Enter the enquiry reference or student ID').max(120),
      details: z.string().trim().max(2000).default(''),
      status: z.enum(['open', 'completed', 'rejected']).default('open'),
    }).parse(Object.fromEntries(fd));
    const [r] = d.id
      ? await tx<{ id: string }[]>`update data_requests set status=${d.status}, details=${d.details}, handled_by=${user.userId},
          completed_at = case when ${d.status} <> 'open' then now() else null end where id=${d.id} returning id`
      : await tx<{ id: string }[]>`insert into data_requests (kind, subject_ref, details, handled_by) values (${d.kind}, ${d.subject_ref}, ${d.details}, ${user.userId}) returning id`;
    if (!r) throw new UserError('Not found.');
    if (d.kind === 'withdraw_consent' && !d.id) {
      await tx`update enquiries set marketing_consent = false where reference = ${d.subject_ref}`;
    }
    await audit({ actorId: user.userId, action: d.id ? 'dpdp.request_updated' : 'dpdp.request_logged', targetType: 'data_request', targetId: r.id, ipHash: ip, meta: { kind: d.kind, status: d.status } }, tx);
    revalidatePath('/admin/data-requests');
    return { ok: true, message: 'Saved.' };
  });
}
