import { requirePagePermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { saveStudent } from '@/lib/actions/teaching';
import { ActionForm } from '@/components/admin/ActionForm';
import { StudentFields } from '@/components/admin/StudentFields';
import { PageHead } from '@/components/admin/ui';

export const metadata = { title: 'Add student' };

export default async function NewStudent({ searchParams }: { searchParams: Promise<{ enquiry?: string }> }) {
  const u = await requirePagePermission('student:write');
  const enquiryId = (await searchParams).enquiry;
  const { batches, pre } = await withRole(u.role, u.userId, async (tx) => {
    const batches = await tx<{ id: string; label: string }[]>`select b.id, c.class_level || ' · ' || b.name as label from batches b join courses c on c.id = b.course_id where b.active order by label`;
    const pre = enquiryId && /^[0-9a-f-]{36}$/.test(enquiryId)
      ? (await tx<{ student_name: string; class_level: string; subject: string; contact_phone: string }[]>`select student_name, class_level, subject, contact_phone from enquiries where id = ${enquiryId} and anonymised_at is null`)[0]
      : undefined;
    return { batches, pre };
  });
  return (
    <>
      <PageHead title="Add student" sub={pre ? 'Pre-filled from the enquiry. The enquiry will be marked as enrolled.' : undefined} />
      <section className="panel">
        <ActionForm action={saveStudent} submit="Save student">
          <StudentFields batches={batches} enquiryId={pre ? enquiryId : undefined}
            s={pre ? { name: pre.student_name, class_level: pre.class_level, subjects: [pre.subject], guardian_phone: pre.contact_phone, admission_date: new Date().toISOString().slice(0, 10) } : undefined} />
        </ActionForm>
      </section>
    </>
  );
}
