import { requirePagePermission, hasPermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { deleteCourse, saveCourse } from '@/lib/actions/teaching';
import { ActionForm } from '@/components/admin/ActionForm';
import { Badge, PageHead } from '@/components/admin/ui';

export const metadata = { title: 'Classes' };

const PROGRAMMES = { school: '01 · Classes VI – X', higher_secondary: '02 · Classes XI – XII', neet: '03 · NEET Preparation', undergraduate: '04 · Undergraduate' } as const;

type Course = { id: string; programme: string; class_level: string; board: string; subjects: string[]; description: string; syllabus: string; language: string; fee_note: string; sort_order: number; published: boolean; active: boolean; batches: number };

function CourseFields({ c }: { c?: Course }) {
  return (
    <>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="fld"><label htmlFor={`pg-${c?.id ?? 'new'}`}>Programme</label>
        <select id={`pg-${c?.id ?? 'new'}`} name="programme" defaultValue={c?.programme ?? 'school'}>{Object.entries(PROGRAMMES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <span className="hint">Batches of this class appear under this programme on the website (and on the NEET page for NEET).</span></div>
      <div className="row">
        <div className="fld"><label htmlFor={`cl-${c?.id ?? 'new'}`}>Class / course</label><input id={`cl-${c?.id ?? 'new'}`} name="class_level" defaultValue={c?.class_level} placeholder="Class X, or BCA semester 3" required maxLength={60} /></div>
        <div className="fld"><label htmlFor={`bd-${c?.id ?? 'new'}`}>Board <span className="hint">(optional — leave empty until confirmed)</span></label><input id={`bd-${c?.id ?? 'new'}`} name="board" defaultValue={c?.board} maxLength={60} /></div>
        <div className="fld"><label htmlFor={`so-${c?.id ?? 'new'}`}>Order</label><input id={`so-${c?.id ?? 'new'}`} type="number" name="sort_order" min={0} max={999} defaultValue={c?.sort_order ?? 0} /></div>
      </div>
      <div className="fld"><label htmlFor={`sj-${c?.id ?? 'new'}`}>Subjects</label><input id={`sj-${c?.id ?? 'new'}`} name="subjects" defaultValue={c?.subjects.join(', ')} placeholder="Physics, Chemistry" maxLength={400} /><span className="hint">Separate with commas.</span></div>
      <div className="fld"><label htmlFor={`de-${c?.id ?? 'new'}`}>Short description</label><textarea id={`de-${c?.id ?? 'new'}`} name="description" defaultValue={c?.description} maxLength={4000} /></div>
      <div className="fld"><label htmlFor={`sy-${c?.id ?? 'new'}`}>Syllabus coverage</label><textarea id={`sy-${c?.id ?? 'new'}`} name="syllabus" defaultValue={c?.syllabus} maxLength={4000} /></div>
      <div className="row">
        <div className="fld"><label htmlFor={`la-${c?.id ?? 'new'}`}>Teaching language</label><input id={`la-${c?.id ?? 'new'}`} name="language" defaultValue={c?.language} placeholder="English and Bengali" maxLength={120} /></div>
        <div className="fld"><label htmlFor={`fe-${c?.id ?? 'new'}`}>Fees</label><input id={`fe-${c?.id ?? 'new'}`} name="fee_note" defaultValue={c?.fee_note} placeholder="Shared on enquiry" maxLength={300} /></div>
      </div>
      <label className="chk"><input type="checkbox" name="published" defaultChecked={c?.published} />Show on the website</label>
      <label className="chk"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} />Active</label>
    </>
  );
}

export default async function Classes() {
  const u = await requirePagePermission('course:read');
  const canWrite = await hasPermission(u, 'course:write');
  const courses = await withRole(u.role, u.userId, (tx) => tx<Course[]>`
    select c.*, (select count(*)::int from batches b where b.course_id = c.id) as batches from courses c order by sort_order, class_level`);
  return (
    <>
      <PageHead title="Classes" sub="Classes and courses within the four programmes. Publish only confirmed details — boards, fees and syllabus can stay empty. Timings and availability are set per batch." />
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Class</th><th>Programme</th><th>Board</th><th>Subjects</th><th className="num">Batches</th><th>Status</th>{canWrite && <th>Edit</th>}</tr></thead>
          <tbody>
            {courses.map((c) => (
              <tr key={c.id}>
                <th scope="row">{c.class_level}</th><td>{PROGRAMMES[c.programme as keyof typeof PROGRAMMES] ?? c.programme}</td><td>{c.board || '—'}</td><td>{c.subjects.join(', ') || '—'}</td><td className="num">{c.batches}</td>
                <td><Badge kind={c.published && c.active ? 'published' : 'draft'}>{c.published && c.active ? 'Published' : c.active ? 'Not published' : 'Inactive'}</Badge></td>
                {canWrite && (
                  <td>
                    <details><summary>Edit</summary>
                      <ActionForm action={saveCourse}><CourseFields c={c} /></ActionForm>
                      <ActionForm action={deleteCourse} submit="Delete class" danger confirm="Delete this class and its batches?"><input type="hidden" name="id" value={c.id} /></ActionForm>
                    </details>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {courses.length === 0 && <p className="empty">No classes yet. Add the classes Arijit Ganguly actually teaches.</p>}
      </div>
      {canWrite && (
        <section className="panel mt">
          <h2>Add a class</h2>
          <ActionForm action={saveCourse} submit="Add class" resetOnOk><CourseFields /></ActionForm>
        </section>
      )}
    </>
  );
}
