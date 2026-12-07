import { requirePagePermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { deleteFaq, saveFaq } from '@/lib/actions/site-items';
import { ActionForm } from '@/components/admin/ActionForm';
import { Badge, PageHead } from '@/components/admin/ui';

export const metadata = { title: 'FAQs' };
type Faq = { id: string; question: string; answer: string; sort_order: number; published: boolean; show_on_home: boolean };

function Fields({ f }: { f?: Faq }) {
  const k = f?.id ?? 'new';
  return (
    <>
      {f && <input type="hidden" name="id" value={f.id} />}
      <div className="fld"><label htmlFor={`q-${k}`}>Question</label><input id={`q-${k}`} name="question" defaultValue={f?.question} required maxLength={300} /></div>
      <div className="fld"><label htmlFor={`a-${k}`}>Answer</label><textarea id={`a-${k}`} name="answer" defaultValue={f?.answer} required maxLength={3000} /><span className="hint">Publish only answers Arijit Ganguly has confirmed.</span></div>
      <div className="row"><div className="fld"><label htmlFor={`o-${k}`}>Order</label><input id={`o-${k}`} type="number" name="sort_order" min={0} max={999} defaultValue={f?.sort_order ?? 0} /></div></div>
      <label className="chk"><input type="checkbox" name="published" defaultChecked={f?.published} />Published</label>
      <label className="chk"><input type="checkbox" name="show_on_home" defaultChecked={f?.show_on_home} />Also show on the homepage</label>
    </>
  );
}

export default async function Faqs() {
  const u = await requirePagePermission('faq:write');
  const faqs = await withRole(u.role, u.userId, (tx) => tx<Faq[]>`select id, question, answer, sort_order, published, show_on_home from faqs order by sort_order, created_at`);
  return (
    <>
      <PageHead title="FAQs" sub="Questions parents ask. FAQ pages are not expected to earn special Google results; they are here because they help visitors." />
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Question</th><th>Status</th><th>Edit</th></tr></thead>
        <tbody>{faqs.map((f) => (
          <tr key={f.id}><td>{f.question}</td><td><Badge kind={f.published ? 'published' : 'draft'}>{f.published ? (f.show_on_home ? 'Published · home' : 'Published') : 'Draft'}</Badge></td>
            <td><details><summary>Edit</summary><ActionForm action={saveFaq}><Fields f={f} /></ActionForm>
              <ActionForm action={deleteFaq} submit="Delete" danger confirm="Delete this FAQ?"><input type="hidden" name="id" value={f.id} /></ActionForm></details></td></tr>))}
        </tbody></table>{faqs.length === 0 && <p className="empty">No FAQs yet.</p>}</div>
      <section className="panel mt"><h2>Add a question</h2><ActionForm action={saveFaq} submit="Add" resetOnOk><Fields /></ActionForm></section>
    </>
  );
}
