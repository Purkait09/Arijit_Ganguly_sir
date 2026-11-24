import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePagePermission, hasPermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { CONTENT, isContentKey } from '@/lib/content/schemas';
import { FIELDS, type Field } from '@/lib/content/fields';
import { parseContent } from '@/lib/content';
import { publishVersion, restoreVersion, saveContent } from '@/lib/actions/content';
import { ActionForm } from '@/components/admin/ActionForm';
import { Badge, PageHead, fmtDateTime } from '@/components/admin/ui';

export const metadata = { title: 'Edit content' };

type Media = { id: string; alt: string };

function Input({ f, name, value, media }: { f: Field; name: string; value: unknown; media: Media[] }) {
  const id = `f-${name.replace(/\./g, '-')}`;
  if (f.type === 'list') return null;
  if (f.type === 'hidden') return <input type="hidden" name={name} value={value === undefined || value === null ? '' : String(value)} />;
  if (f.type === 'checkbox') return <label className="chk"><input type="checkbox" name={name} defaultChecked={!!value} />{f.label}</label>;
  const v = value === undefined || value === null ? '' : Array.isArray(value) ? value.join(', ') : String(value);
  return (
    <div className="fld">
      <label htmlFor={id}>{f.label}</label>
      {f.type === 'textarea' ? <textarea id={id} name={name} defaultValue={v} maxLength={f.max} />
        : f.type === 'media' ? <select id={id} name={name} defaultValue={v}><option value="">None</option>{media.map((m) => <option key={m.id} value={m.id}>{m.alt}</option>)}</select>
        : <input id={id} name={name} type={f.type === 'number' ? 'number' : f.type} defaultValue={v} maxLength={f.max} placeholder={f.placeholder} />}
      {f.hint && <span className="hint">{f.hint}</span>}
    </div>
  );
}

const at = (o: unknown, path: string) => path.split('.').reduce<unknown>((a, k) => (a && typeof a === 'object' ? (a as Record<string, unknown>)[k] : undefined), o);

export default async function EditContent({ params }: { params: Promise<{ key: string }> }) {
  const u = await requirePagePermission('content:edit');
  const { key } = await params;
  if (!isContentKey(key)) notFound();
  const canPublish = await hasPermission(u, 'content:publish');
  const { versions, media } = await withRole(u.role, u.userId, async (tx) => ({
    versions: await tx<{ id: string; status: string; data: unknown; note: string | null; created_at: Date; author: string | null }[]>`
      select v.id, v.status::text, v.data, v.note, v.created_at, us.name as author from content_versions v left join users us on us.id = v.author_id
      where v.key = ${key} order by v.created_at desc limit 30`,
    media: await tx<Media[]>`select id, alt from media order by created_at desc`,
  }));
  const current = parseContent(key, versions[0]?.data);
  const { help, preview, fields } = FIELDS[key];
  return (
    <>
      <PageHead title={CONTENT[key].label} sub={help}
        actions={<>{preview && <a className="btn btn-outline" href={`/admin/preview?path=${encodeURIComponent(preview)}`} target="_blank" rel="noopener">Preview draft ↗</a>}<Link className="btn btn-ghost" href="/admin/content">All sections</Link></>} />
      <div className="grid-2 grid-2-1">
        <section className="panel">
          <ActionForm action={saveContent} submit="Save draft"
            extra={canPublish && <button type="submit" name="intent" value="publish" className="btn btn-outline">Save and publish</button>}>
            <input type="hidden" name="key" value={key} />
            {fields.map((f) => f.type === 'list' ? (
              <fieldset key={f.name} className="fieldset">
                <legend>{f.label}</legend>
                {Array.from({ length: Math.min(f.max, ((at(current, f.name) as unknown[]) ?? []).length + 2) }, (_, i) => (
                  <div key={i} className="repeat">
                    {f.of.map((sub) => <Input key={sub.name} f={sub} name={`${f.name}.${i}.${sub.name}`} value={at(current, `${f.name}.${i}.${sub.name}`)} media={media} />)}
                  </div>
                ))}
                <span className="hint">Clear every field in a row to remove it. Save to get more empty rows.</span>
              </fieldset>
            ) : <Input key={f.name} f={f} name={f.name} value={at(current, f.name)} media={media} />)}
            <div className="fld"><label htmlFor="note">Note for the version history (optional)</label><input id="note" name="note" maxLength={300} /></div>
          </ActionForm>
        </section>
        <section className="panel">
          <h2>Version history</h2>
          {versions.length === 0 && <p className="hint">No saved versions — the site uses the built-in defaults.</p>}
          <ol className="timeline-adm">
            {versions.map((v) => (
              <li key={v.id}>
                <span className="when">{fmtDateTime(v.created_at)} · {v.author ?? '—'}</span>
                <div className="actions-row"><Badge kind={v.status}>{v.status}</Badge>{v.note && <span className="hint">{v.note}</span>}</div>
                <div className="actions-row">
                  {canPublish && v.status !== 'published' && <ActionForm action={publishVersion} submit="Publish this version" className="inline-form"><input type="hidden" name="id" value={v.id} /></ActionForm>}
                  <ActionForm action={restoreVersion} submit="Restore as draft" className="inline-form"><input type="hidden" name="id" value={v.id} /></ActionForm>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
