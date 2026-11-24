import Link from 'next/link';
import { requirePagePermission, hasPermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { Badge, PageHead, Pager, fmtDate } from '@/components/admin/ui';

export const metadata = { title: 'Students' };
const SIZE = 30;

export default async function Students({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; batch?: string; page?: string }> }) {
  const u = await requirePagePermission('student:read');
  const f = await searchParams;
  const page = Math.max(1, Math.min(1000, Number(f.page) || 1));
  const q = f.q?.trim().slice(0, 80);
  const status = ['active', 'paused', 'left'].includes(f.status ?? '') ? f.status : undefined;
  const batch = /^[0-9a-f-]{36}$/.test(f.batch ?? '') ? f.batch : undefined;
  const { rows, total, batches } = await withRole(u.role, u.userId, async (tx) => {
    // RLS limits teachers to students in their assigned batches.
    const where = tx`where true
      ${q ? tx`and (s.name || ' ' || s.student_code || ' ' || s.class_level) ilike ${'%' + q.replace(/[\\%_]/g, (m) => '\\' + m) + '%'}` : tx``}
      ${status ? tx`and s.status = ${status}` : tx``}
      ${batch ? tx`and s.batch_id = ${batch}` : tx``}`;
    const c = await tx<{ n: number }[]>`select count(*)::int as n from students s ${where}`;
    const rows = await tx<{ id: string; student_code: string; name: string; class_level: string; board: string; batch: string | null; status: string; admission_date: Date | null }[]>`
      select s.id, s.student_code, s.name, s.class_level, s.board, b.name as batch, s.status::text, s.admission_date
      from students s left join batches b on b.id = s.batch_id ${where} order by s.name limit ${SIZE} offset ${(page - 1) * SIZE}`;
    const batches = await tx<{ id: string; name: string }[]>`select id, name from batches where active order by name`;
    return { rows, total: c[0]?.n ?? 0, batches };
  });
  const canWrite = await hasPermission(u, 'student:write');
  const qs = (p: number) => '/admin/students?' + new URLSearchParams({ ...(q && { q }), ...(status && { status }), ...(batch && { batch }), page: String(p) });
  return (
    <>
      <PageHead title="Students" sub={u.role === 'teacher' ? 'Students in the batches assigned to you.' : 'Enrolment records. Keep these to the minimum needed to run classes.'}
        actions={canWrite && <Link className="btn" href="/admin/students/new">Add student</Link>} />
      <form className="filters" role="search" method="get">
        <label>Search<input type="search" name="q" defaultValue={q} maxLength={80} placeholder="Name, ID or class" /></label>
        <label>Status<select name="status" defaultValue={status ?? ''}><option value="">All</option><option value="active">Active</option><option value="paused">Paused</option><option value="left">Left</option></select></label>
        <label>Batch<select name="batch" defaultValue={batch ?? ''}><option value="">All</option>{batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <button className="btn btn-sm" type="submit">Apply</button>
      </form>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>ID</th><th>Name</th><th>Class</th><th>Batch</th><th>Admitted</th><th>Status</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}>
              <td className="mono">{canWrite ? <Link href={`/admin/students/${r.id}`}>{r.student_code}</Link> : r.student_code}</td>
              <td>{r.name}</td><td>{r.class_level}{r.board && ` · ${r.board}`}</td><td>{r.batch ?? '—'}</td><td className="nowrap">{fmtDate(r.admission_date)}</td>
              <td><Badge kind={r.status === 'active' ? 'active' : 'inactive'}>{r.status}</Badge></td>
            </tr>))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="empty">No students found.</p>}
      </div>
      <Pager page={page} size={SIZE} total={total} href={qs} />
    </>
  );
}
