import { requirePagePermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { mediaUrl } from '@/lib/media/url';
import { deleteMedia, updateMediaAlt, uploadMedia } from '@/lib/actions/media';
import { ActionForm } from '@/components/admin/ActionForm';
import { PageHead, fmtDate } from '@/components/admin/ui';

export const metadata = { title: 'Photographs' };

export default async function Media() {
  const u = await requirePagePermission('media:write');
  const items = await withRole(u.role, u.userId, (tx) => tx<{ id: string; storage_key: string; alt: string; width: number; height: number; bytes: number; created_at: Date }[]>`
    select id, storage_key, alt, width, height, bytes, created_at from media order by created_at desc`);
  return (
    <>
      <PageHead title="Photographs" sub="Real photographs of Arijit Ganguly, the classroom and teaching materials only. Uploads are checked, resized and stripped of location data." />
      <section className="panel">
        <h2>Upload a photograph</h2>
        <ActionForm action={uploadMedia} submit="Upload" resetOnOk>
          <div className="fld"><label htmlFor="file">Image (JPEG, PNG, WebP or AVIF, up to 10 MB)</label><input id="file" name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required /></div>
          <div className="fld"><label htmlFor="alt">Description (alt text)</label><input id="alt" name="alt" maxLength={300} required placeholder="Arijit Ganguly explaining a problem on the board" /><span className="hint">Describe what the photograph shows. Do not name students without consent.</span></div>
          <p className="hint">Only upload photographs you have the right to use. Get written consent before uploading any photograph in which a student can be identified.</p>
        </ActionForm>
      </section>
      <section className="panel">
        <h2>Library</h2>
        {items.length === 0 ? <p className="hint">No photographs yet.</p> : (
          <div className="media-grid">
            {items.map((m) => (
              <figure key={m.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(m.storage_key)} alt={m.alt} loading="lazy" width={m.width} height={m.height} />
                <figcaption>
                  {m.width}×{m.height} · {Math.round(m.bytes / 1024)} KB · {fmtDate(m.created_at)}
                  <details><summary>Edit</summary>
                    <ActionForm action={updateMediaAlt} submit="Save"><input type="hidden" name="id" value={m.id} /><div className="fld"><label htmlFor={`a-${m.id}`}>Description</label><textarea id={`a-${m.id}`} name="alt" defaultValue={m.alt} maxLength={300} /></div></ActionForm>
                    <ActionForm action={deleteMedia} submit="Delete" danger confirm="Delete this photograph?"><input type="hidden" name="id" value={m.id} /></ActionForm>
                  </details>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
