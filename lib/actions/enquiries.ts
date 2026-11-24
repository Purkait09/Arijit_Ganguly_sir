'use server';
import 'server-only';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { audit } from '../audit';
import { staffAction, UserError, uuid } from '../admin/guard';
import type { ActionState } from './types';

const STATUSES = ['new', 'contacted', 'follow_up', 'enrolled', 'closed', 'spam'] as const;

const updateSchema = z.object({
  id: uuid,
  status: z.enum(STATUSES),
  follow_up_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('').transform(() => undefined)),
  assigned_to: uuid.optional().or(z.literal('').transform(() => undefined)),
  note: z.string().trim().max(2000).optional(),
});

export async function updateEnquiry(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('enquiry:update', async ({ user, tx, ip }): Promise<ActionState> => {
    const d = updateSchema.parse(Object.fromEntries(fd));
    const [cur] = await tx<{ status: string; follow_up_at: string | null; assigned_to: string | null }[]>`
      select status::text, to_char(follow_up_at, 'YYYY-MM-DD') as follow_up_at, assigned_to from enquiries where id = ${d.id} for update`;
    if (!cur) throw new UserError('That enquiry no longer exists.'); // also the BOLA guard: RLS hides rows the role may not see
    if (d.assigned_to) {
      const [a] = await tx`select 1 from users where id = ${d.assigned_to} and status = 'active' and role in ('owner','admin')`;
      if (!a) throw new UserError('Choose an active owner or administrator.');
    }
    if (d.status === 'follow_up' && !d.follow_up_at) return { ok: false, errors: { follow_up_at: 'Set a follow-up date for this status.' } };
    await tx`update enquiries set status = ${d.status}, follow_up_at = ${d.follow_up_at ?? null}, assigned_to = ${d.assigned_to ?? null} where id = ${d.id}`;
    const changed: string[] = [];
    if (cur.status !== d.status) {
      changed.push('status');
      await tx`insert into enquiry_events (enquiry_id, actor_id, kind, from_status, to_status) values (${d.id}, ${user.userId}, 'status', ${cur.status}, ${d.status})`;
    }
    if ((cur.follow_up_at ?? undefined) !== d.follow_up_at) {
      changed.push('follow_up_at');
      await tx`insert into enquiry_events (enquiry_id, actor_id, kind, note) values (${d.id}, ${user.userId}, 'follow_up', ${d.follow_up_at ? `Follow-up set for ${d.follow_up_at}` : 'Follow-up date cleared'})`;
    }
    if ((cur.assigned_to ?? undefined) !== d.assigned_to) {
      changed.push('assigned_to');
      await tx`insert into enquiry_events (enquiry_id, actor_id, kind, note) values (${d.id}, ${user.userId}, 'assign', ${d.assigned_to ? 'Assigned' : 'Unassigned'})`;
    }
    if (d.note) {
      changed.push('note');
      await tx`insert into enquiry_events (enquiry_id, actor_id, kind, note) values (${d.id}, ${user.userId}, 'note', ${d.note})`;
    }
    if (changed.length) {
      await audit({ actorId: user.userId, action: cur.status !== d.status ? 'enquiry.status_changed' : 'enquiry.updated', targetType: 'enquiry', targetId: d.id, ipHash: ip,
        meta: { fields: changed, ...(cur.status !== d.status ? { from: cur.status, to: d.status } : {}) } }, tx);
    }
    revalidatePath(`/admin/enquiries/${d.id}`);
    return { ok: true, message: changed.length ? 'Enquiry updated.' : 'No changes.' };
  });
}

/** DPDP erasure: removes personal fields but keeps the reference and status history for accountability. */
export async function anonymiseEnquiry(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('enquiry:delete', async ({ user, tx, ip }) => {
    const id = uuid.parse(fd.get('id'));
    const [r] = await tx`update enquiries set student_name = '[erased]', contact_phone = '00000000', message = '', marketing_consent = false,
      anonymised_at = now(), status = case when status in ('new','contacted','follow_up') then 'closed'::enquiry_status else status end
      where id = ${id} and anonymised_at is null returning id`;
    if (!r) throw new UserError('Already anonymised, or not found.');
    await tx`update enquiry_events set note = '[erased]' where enquiry_id = ${id} and kind = 'note'`;
    await audit({ actorId: user.userId, action: 'enquiry.anonymised', targetType: 'enquiry', targetId: id, ipHash: ip }, tx);
    revalidatePath(`/admin/enquiries/${id}`);
    return { ok: true, message: 'Personal details erased. The reference and history remain.' };
  });
}

export async function deleteEnquiry(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('enquiry:delete', async ({ user, tx, ip }) => {
    const id = uuid.parse(fd.get('id'));
    const [r] = await tx<{ reference: string }[]>`delete from enquiries where id = ${id} returning reference`;
    if (!r) throw new UserError('Not found.');
    await audit({ actorId: user.userId, action: 'enquiry.deleted', targetType: 'enquiry', targetId: id, ipHash: ip, meta: { reference: r.reference } }, tx);
    return { ok: true, message: `Enquiry ${r.reference} deleted.` };
  });
}
