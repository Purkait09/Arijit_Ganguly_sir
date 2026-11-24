'use server';
import 'server-only';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { audit } from '../audit';
import { revalidatePublic, staffAction, UserError, uuid } from '../admin/guard';
import { hit, isLimited, LIMITS } from '../auth/rate-limit';
import { processImage, UploadRejected } from '../media/process';
import { putPublic, removePublic } from '../media/store';
import type { ActionState } from './types';

const alt = z.string().trim().min(3, 'Describe the photograph for people who cannot see it (at least 3 characters).').max(300);

export async function uploadMedia(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('media:write', async ({ user, tx, ip }) => {
    if (await isLimited(LIMITS.upload, user.userId)) throw new UserError('Upload limit reached. Try again later.');
    await hit(LIMITS.upload, user.userId);
    const altText = alt.parse(fd.get('alt'));
    let img;
    try { img = await processImage(fd.get('file') as File); }
    catch (e) {
      if (e instanceof UploadRejected) {
        // Separate transaction: the action's own transaction rolls back when the upload is rejected.
        await audit({ actorId: user.userId, action: 'media.upload_rejected', ipHash: ip, meta: { reason: e.message.slice(0, 80) } });
        throw new UserError(e.message);
      }
      throw e;
    }
    const [dup] = await tx<{ id: string }[]>`select id from media where sha256 = ${img.sha256}`;
    if (dup) throw new UserError('This photograph has already been uploaded.');
    await putPublic(img.key, img.body, 'image/webp');
    await tx`insert into media (id, storage_key, mime, width, height, bytes, sha256, alt, uploaded_by)
             values (${img.id}, ${img.key}, 'image/webp', ${img.width}, ${img.height}, ${img.bytes}, ${img.sha256}, ${altText}, ${user.userId})`;
    await audit({ actorId: user.userId, action: 'media.uploaded', targetType: 'media', targetId: img.id, ipHash: ip, meta: { width: img.width, height: img.height } }, tx);
    revalidatePath('/admin/media');
    return { ok: true, message: 'Uploaded. Assign it to a slot under Content → Photographs.' };
  });
}

export async function updateMediaAlt(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('media:write', async ({ user, tx, ip }) => {
    const id = uuid.parse(fd.get('id'));
    const [r] = await tx`update media set alt = ${alt.parse(fd.get('alt'))} where id = ${id} returning id`;
    if (!r) throw new UserError('Not found.');
    await audit({ actorId: user.userId, action: 'media.updated', targetType: 'media', targetId: id, ipHash: ip, meta: { fields: ['alt'] } }, tx);
    revalidatePublic(); revalidatePath('/admin/media');
    return { ok: true, message: 'Description saved.' };
  });
}

export async function deleteMedia(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('media:write', async ({ user, tx, ip }) => {
    const id = uuid.parse(fd.get('id'));
    const [inUse] = await tx`select 1 from content_versions where key = 'site.photos' and status = 'published' and data::text like ${'%' + id + '%'}`;
    if (inUse) throw new UserError('This photograph is in use on the website. Replace it under Content → Photographs first.');
    const [r] = await tx<{ storage_key: string }[]>`delete from media where id = ${id} returning storage_key`;
    if (!r) throw new UserError('Not found.');
    await removePublic(r.storage_key);
    await audit({ actorId: user.userId, action: 'media.deleted', targetType: 'media', targetId: id, ipHash: ip }, tx);
    revalidatePath('/admin/media');
    return { ok: true, message: 'Deleted.' };
  });
}
