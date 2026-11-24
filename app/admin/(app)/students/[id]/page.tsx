import { notFound } from 'next/navigation';
import { requirePagePermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { anonymiseStudent, saveStudent } from '@/lib/actions/teaching';
import { ActionForm } from '@/components/admin/ActionForm';
import { StudentFields } from '@/components/admin/StudentFields';
import { PageHead } from '@/components/admin/ui';

export const metadata = { title: 'Student' };

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requirePagePermission('student:write');
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const data = await withRole(u.role, u.userId, async (tx) => {
    const [s] = await tx<{ id: string; student_code: string; name: string; class_level: string; board: string; subjects: string[]; guardian_phone: string; batch_id: string | null; admission_date: string | null; status: string; anonymised_at: Date | null }[]>`
      select id, student_code, name, class_level, board, subjects, guardian_phone, batch_id, to_char(admission_date, 'YYYY-MM-DD') as admission_date, status::text, anonymised_at
      from students where id = ${id}`;
    const batches = await tx<{ id: string; label: string }[]>`select b.id, c.class_level || ' · ' || b.name as label from batches b join courses c on c.id = b.course_id order by label`;
    return s ? { s, batches } : null;
  });
  if (!data) notFound();
  const { s, batches } = data;
  return (
    <>
      <PageHead title={`${s.student_code} · ${s.name}`} />
      {s.anonymised_at ? <p className="msg msg-info">This record’s personal details were erased.</p> : (
        <div className="grid-2 grid-2-1">
          <section className="panel"><ActionForm action={saveStudent} submit="Save changes"><StudentFields s={s} batches={batches} /></ActionForm></section>
          <section className="panel"><h2>Data protection</h2><p className="hint">For an erasure request, or once records no longer need to be kept.</p>
            <ActionForm action={anonymiseStudent} submit="Erase personal details" danger confirm="Erase this student’s name and guardian number? This cannot be undone."><input type="hidden" name="id" value={s.id} /></ActionForm>
          </section>
        </div>
      )}
    </>
  );
}
