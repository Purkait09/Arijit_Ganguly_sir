import { requirePagePermission, hasPermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { deleteBatch, saveBatch } from '@/lib/actions/teaching';
import { ActionForm } from '@/components/admin/ActionForm';
import { Badge, PageHead, fmtDate } from '@/components/admin/ui';
import { MODE_LABEL } from '@/lib/public-data';

export const metadata = { title: 'Batches' };

type Batch = { id: string; course_id: string; course: string; name: string; schedule: string; mode: string; group_type: string; capacity: number | null; availability: string; start_date: string | null; published: boolean; active: boolean; students: number; teachers: string[] };

export default async function Batches() {
  const u = await requirePagePermission('course:read');
  const canWrite = await hasPermission(u, 'course:write');
  const canAssign = u.role === 'owner' || u.role === 'admin';
  const studentsOn = await hasPermission(u, 'student:read');
  const { batches, courses, teachers } = await withRole(u.role, u.userId, async (tx) => ({
    batches: await tx<Batch[]>`
      select b.id, b.course_id, c.class_level || ' · ' || c.board as course, b.name, b.schedule, b.mode::text, b.group_type, b.capacity, b.availability,
             to_char(b.start_date, 'YYYY-MM-DD') as start_date, b.published, b.active,
             (select count(*)::int from students s where s.batch_id = b.id and s.status = 'active') as students,
             coalesce((select array_agg(user_id::text) from teacher_batches t where t.batch_id = b.id), '{}') as teachers
      from batches b join courses c on c.id = b.course_id order by c.sort_order, c.class_level, b.name`,
    courses: await tx<{ id: string; label: string }[]>`select id, class_level || ' · ' || board as label from courses order by sort_order, class_level`,
    teachers: canAssign ? await tx<{ id: string; name: string }[]>`select id, name from users where role = 'teacher' and status <> 'disabled' order by name` : [],
  }));

  const Fields = ({ b }: { b?: Batch }) => {
    const k = b?.id ?? 'new';
    return (
      <>
        {b && <input type="hidden" name="id" value={b.id} />}
        <div className="row">
          <div className="fld"><label htmlFor={`co-${k}`}>Class</label><select id={`co-${k}`} name="course_id" defaultValue={b?.course_id} required>{courses.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
          <div className="fld"><label htmlFor={`na-${k}`}>Batch name</label><input id={`na-${k}`} name="name" defaultValue={b?.name} placeholder="Weekday evening" required maxLength={120} /></div>
        </div>
        <div className="fld"><label htmlFor={`sc-${k}`}>Days and timings</label><input id={`sc-${k}`} name="schedule" defaultValue={b?.schedule} placeholder="Mon · Wed · Fri, 5–7 pm" maxLength={200} /></div>
        <div className="row">
          <div className="fld"><label htmlFor={`mo-${k}`}>Mode</label><select id={`mo-${k}`} name="mode" defaultValue={b?.mode ?? 'offline'}>{Object.entries(MODE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div className="fld"><label htmlFor={`gt-${k}`}>Type</label><select id={`gt-${k}`} name="group_type" defaultValue={b?.group_type ?? 'group'}><option value="group">Group</option><option value="individual">Individual</option></select></div>
          <div className="fld"><label htmlFor={`ca-${k}`}>Capacity</label><input id={`ca-${k}`} type="number" name="capacity" min={1} max={500} defaultValue={b?.capacity ?? ''} /></div>
        </div>
        <div className="row">
          <div className="fld"><label htmlFor={`av-${k}`}>Availability</label><input id={`av-${k}`} name="availability" defaultValue={b?.availability} placeholder="3 seats left" maxLength={120} /></div>
          <div className="fld"><label htmlFor={`sd-${k}`}>Start date</label><input id={`sd-${k}`} type="date" name="start_date" defaultValue={b?.start_date ?? ''} /></div>
        </div>
        {canAssign && teachers.length > 0 && (
          <fieldset className="fieldset"><legend>Teachers (can see students in this batch)</legend>
            {teachers.map((t) => <label key={t.id} className="chk"><input type="checkbox" name="teachers" value={t.id} defaultChecked={b?.teachers.includes(t.id)} />{t.name}</label>)}
          </fieldset>
        )}
        <label className="chk"><input type="checkbox" name="published" defaultChecked={b?.published} />Show on the website</label>
        <label className="chk"><input type="checkbox" name="active" defaultChecked={b?.active ?? true} />Active</label>
      </>
    );
  };

  return (
    <>
      <PageHead title="Batches" sub="Timings, mode, capacity and availability for each class." />
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Batch</th><th>Class</th><th>Schedule</th><th>Mode</th><th>Starts</th>{studentsOn && <th className="num">Students</th>}<th>Status</th>{canWrite && <th>Edit</th>}</tr></thead>
          <tbody>
            {batches.map((b) => (
              <tr key={b.id}>
                <th scope="row">{b.name}</th><td>{b.course}</td><td>{b.schedule || '—'}</td><td>{MODE_LABEL[b.mode]}</td><td className="nowrap">{fmtDate(b.start_date)}</td>
                {studentsOn && <td className="num">{b.students}{b.capacity ? ` / ${b.capacity}` : ''}</td>}
                <td><Badge kind={b.published && b.active ? 'published' : 'draft'}>{b.published && b.active ? 'Published' : b.active ? 'Not published' : 'Inactive'}</Badge></td>
                {canWrite && <td><details><summary>Edit</summary>
                  <ActionForm action={saveBatch}><Fields b={b} /></ActionForm>
                  <ActionForm action={deleteBatch} submit="Delete batch" danger confirm="Delete this batch? Students in it will become unassigned."><input type="hidden" name="id" value={b.id} /></ActionForm>
                </details></td>}
              </tr>
            ))}
          </tbody>
        </table>
        {batches.length === 0 && <p className="empty">No batches yet.</p>}
      </div>
      {canWrite && courses.length > 0 && <section className="panel mt"><h2>Add a batch</h2><ActionForm action={saveBatch} submit="Add batch" resetOnOk><Fields /></ActionForm></section>}
      {canWrite && courses.length === 0 && <p className="msg msg-info mt">Add a class first, then its batches.</p>}
    </>
  );
}
