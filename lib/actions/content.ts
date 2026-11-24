'use server';
import 'server-only';
import { revalidatePath } from 'next/cache';

import { audit } from '../audit';
import { revalidatePublic, staffAction, UserError, uuid } from '../admin/guard';
import { CONTENT, isContentKey } from '../content/schemas';
import { FIELDS, formToObject } from '../content/fields';
import type { ActionState } from './types';
import { requireActionPermission } from '../auth/current';

export async function saveContent(_p: ActionState, fd: FormData): Promise<ActionState> {
  const key = String(fd.get('key') ?? '');
  const publish = fd.get('intent') === 'publish';
  if (publish) { try { await requireActionPermission('content:publish'); } catch { return { ok: false, message: 'You do not have permission to publish.' }; } }
  return staffAction('content:edit', async ({ user, tx, ip }) => {
    if (!isContentKey(key)) throw new UserError('Unknown section.');
    const raw = formToObject(fd, FIELDS[key].fields);
    const data = CONTENT[key].schema.parse(raw);
    const note = String(fd.get('note') ?? '').slice(0, 300) || null;
    if (publish) await tx`update content_versions set status = 'archived' where key = ${key} and status = 'published'`;
    const [v] = await tx<{ id: string }[]>`
      insert into content_versions (key, data, status, author_id, note, published_at)
      values (${key}, ${tx.json(data as never)}, ${publish ? 'published' : 'draft'}, ${user.userId}, ${note}, ${publish ? new Date() : null}) returning id`;
    await audit({ actorId: user.userId, action: publish ? 'content.published' : 'content.draft_saved', targetType: 'content', targetId: key, ipHash: ip, meta: { version: v!.id } }, tx);
    if (publish) revalidatePublic();
    revalidatePath(`/admin/content/${key}`);
    return { ok: true, message: publish ? 'Published. The website now shows this version.' : 'Draft saved. Use Preview to see it on the site.' };
  });
}

export async function publishVersion(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('content:publish', async ({ user, tx, ip }) => {
    const id = uuid.parse(fd.get('id'));
    const [v] = await tx<{ key: string; data: unknown }[]>`select key, data from content_versions where id = ${id}`;
    if (!v || !isContentKey(v.key)) throw new UserError('Version not found.');
    CONTENT[v.key].schema.parse(v.data); // must still be valid under the current rules
    await tx`update content_versions set status = 'archived' where key = ${v.key} and status = 'published'`;
    await tx`update content_versions set status = 'published', published_at = now() where id = ${id}`;
    await audit({ actorId: user.userId, action: 'content.published', targetType: 'content', targetId: v.key, ipHash: ip, meta: { version: id } }, tx);
    revalidatePublic();
    revalidatePath(`/admin/content/${v.key}`);
    return { ok: true, message: 'Version published.' };
  });
}

/** Restore = copy an older version into a new draft (history is never rewritten). */
export async function restoreVersion(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('content:edit', async ({ user, tx, ip }) => {
    const id = uuid.parse(fd.get('id'));
    const [v] = await tx<{ key: string; data: unknown; created_at: Date }[]>`select key, data, created_at from content_versions where id = ${id}`;
    if (!v) throw new UserError('Version not found.');
    await tx`insert into content_versions (key, data, status, author_id, note)
             values (${v.key}, ${tx.json(v.data as never)}, 'draft', ${user.userId}, ${`Restored from ${v.created_at.toISOString().slice(0, 16)}`})`;
    await audit({ actorId: user.userId, action: 'content.restored', targetType: 'content', targetId: v.key, ipHash: ip, meta: { from_version: id } }, tx);
    revalidatePath(`/admin/content/${v.key}`);
    return { ok: true, message: 'Restored as a new draft. Review it, then publish.' };
  });
}

