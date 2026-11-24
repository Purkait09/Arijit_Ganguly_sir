import { requirePagePermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { deleteTestimonial, saveTestimonial } from '@/lib/actions/site-items';
import { ActionForm } from '@/components/admin/ActionForm';
import { Badge, PageHead } from '@/components/admin/ui';

export const metadata = { title: 'Testimonials' };
type T = { id: string; quote: string; attribution: string; context: string; year: number | null; consent_recorded: boolean; approved_at: Date | null; published: boolean };

function Fields({ t }: { t?: T }) {
  const k = t?.id ?? 'new';
  return (
    <>
      {t && <input type="hidden" name="id" value={t.id} />}
      <div className="fld"><label htmlFor={`q-${k}`}>Testimonial (exactly as given)</label><textarea id={`q-${k}`} name="quote" defaultValue={t?.quote} required maxLength={1200} /></div>
      <div className="row">
        <div className="fld"><label htmlFor={`a-${k}`}>Attribution</label><input id={`a-${k}`} name="attribution" defaultValue={t?.attribution} placeholder="Riya’s parent" required maxLength={120} /></div>
        <div className="fld"><label htmlFor={`c-${k}`}>Context</label><input id={`c-${k}`} name="context" defaultValue={t?.context} placeholder="Class X, ICSE" maxLength={120} /></div>
        <div className="fld"><label htmlFor={`y-${k}`}>Year</label><input id={`y-${k}`} type="number" name="year" min={1990} max={2100} defaultValue={t?.year ?? ''} /></div>
      </div>
      <label className="chk"><input type="checkbox" name="consent_recorded" defaultChecked={t?.consent_recorded} />Written consent to publish has been obtained and filed</label>
      <label className="chk"><input type="checkbox" name="approve" defaultChecked={!!t?.approved_at} />Approved — this is a genuine, unedited testimonial</label>
      <label className="chk"><input type="checkbox" name="published" defaultChecked={t?.published} />Published on the website</label>
    </>
  );
}

export default async function Testimonials() {
  const u = await requirePagePermission('testimonial:write');
  const items = await withRole(u.role, u.userId, (tx) => tx<T[]>`select id, quote, attribution, context, year, consent_recorded, approved_at, published from testimonials order by created_at desc`);
  return (
    <>
      <PageHead title="Testimonials" sub="Genuine feedback only, published with consent. Never invent, combine or ‘improve’ quotes, and do not add star ratings." />
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Quote</th><th>Attribution</th><th>Status</th><th>Edit</th></tr></thead>
        <tbody>{items.map((t) => (
          <tr key={t.id}><td>{t.quote.slice(0, 120)}{t.quote.length > 120 && '…'}</td><td>{t.attribution}</td>
            <td><Badge kind={t.published ? 'published' : 'draft'}>{t.published ? 'Published' : t.approved_at ? 'Approved' : 'Awaiting approval'}</Badge></td>
            <td><details><summary>Edit</summary><ActionForm action={saveTestimonial}><Fields t={t} /></ActionForm>
              <ActionForm action={deleteTestimonial} submit="Delete" danger confirm="Delete this testimonial?"><input type="hidden" name="id" value={t.id} /></ActionForm></details></td></tr>))}
        </tbody></table>{items.length === 0 && <p className="empty">No testimonials yet. The section stays hidden on the website until one is published.</p>}</div>
      <section className="panel mt"><h2>Add a testimonial</h2><ActionForm action={saveTestimonial} submit="Add" resetOnOk><Fields /></ActionForm></section>
    </>
  );
}
