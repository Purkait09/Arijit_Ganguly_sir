import { requirePagePermission, hasPermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { saveNote } from '@/lib/actions/site-items';
import { ActionForm } from '@/components/admin/ActionForm';
import { Badge, PageHead, fmtDate } from '@/components/admin/ui';

export const metadata = { title: 'Notes from the Classroom' };
type N = { id: string; slug: string; title: string; summary: string; body_md: string; status: string; author: string | null; reviewer: string | null; reviewed_at: Date | null; published_at: Date | null };

function Fields({ n }: { n?: N }) {
  const k = n?.id ?? 'new';
  return (
    <>
      {n && <input type="hidden" name="id" value={n.id} />}
      <div className="row">
        <div className="fld"><label htmlFor={`t-${k}`}>Title</label><input id={`t-${k}`} name="title" defaultValue={n?.title} required maxLength={160} /></div>
        <div className="fld"><label htmlFor={`s-${k}`}>Web address</label><input id={`s-${k}`} name="slug" defaultValue={n?.slug} required maxLength={100} placeholder="ohms-law-explained" /></div>
      </div>
      <div className="fld"><label htmlFor={`su-${k}`}>Summary</label><textarea id={`su-${k}`} name="summary" defaultValue={n?.summary} required maxLength={300} /></div>
      <div className="fld"><label htmlFor={`b-${k}`}>Article (Markdown: ## headings, **bold**, lists, links)</label><textarea id={`b-${k}`} name="body_md" defaultValue={n?.body_md} rows={16} maxLength={60000} /><span className="hint">HTML is not allowed and will appear as plain text.</span></div>
    </>
  );
}

export default async function Notes() {
  const u = await requirePagePermission('notes:write');
  const canReview = await hasPermission(u, 'notes:review');
  const notes = await withRole(u.role, u.userId, (tx) => tx<N[]>`
    select n.id, n.slug, n.title, n.summary, n.body_md, n.status::text, a.name as author, r.name as reviewer, n.reviewed_at, n.published_at
    from notes_articles n left join users a on a.id = n.author_id left join users r on r.id = n.reviewer_id order by n.updated_at desc`);
  return (
    <>
      <PageHead title="Notes from the Classroom" sub="Original, teacher-reviewed explanations. Every article must be checked by a knowledgeable reviewer before it is published. No generated filler." />
      {notes.map((n) => (
        <section key={n.id} className="panel">
          <div className="actions-row"><h2>{n.title}</h2><Badge kind={n.status}>{n.status}</Badge>
            <span className="hint">By {n.author ?? '—'} · {n.reviewer ? `Reviewed by ${n.reviewer}, ${fmtDate(n.reviewed_at)}` : 'Not reviewed'}</span></div>
          <details><summary>Edit</summary>
            <ActionForm action={saveNote} submit="Save draft" extra={<>
              {canReview && !n.reviewer && <button className="btn btn-outline" name="intent" value="review">Mark as reviewed</button>}
              {n.reviewer && n.status !== 'published' && <button className="btn btn-outline" name="intent" value="publish">Publish</button>}
              {n.status === 'published' && <button className="btn btn-outline" name="intent" value="unpublish">Unpublish</button>}
            </>}><Fields n={n} /></ActionForm>
          </details>
        </section>
      ))}
      <section className="panel mt"><h2>New article</h2><ActionForm action={saveNote} submit="Create draft" resetOnOk><Fields /></ActionForm></section>
    </>
  );
}
