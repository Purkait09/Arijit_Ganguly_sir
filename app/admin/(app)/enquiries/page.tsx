import Link from 'next/link';
import { requirePagePermission, hasPermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { enquirySort, enquiryWhere, ENQ_STATUSES, STATUS_LABEL, type EnquiryFilters } from '@/lib/admin/enquiry-query';
import { Badge, PageHead, Pager, fmtDate } from '@/components/admin/ui';

export const metadata = { title: 'Enquiries' };
const SIZE = 25;

export default async function Enquiries({ searchParams }: { searchParams: Promise<EnquiryFilters> }) {
  const u = await requirePagePermission('enquiry:read');
  const f = await searchParams;
  const page = Math.max(1, Math.min(1000, Number(f.page) || 1));
  const { rows, total } = await withRole(u.role, u.userId, async (tx) => {
    const where = enquiryWhere(tx, f);
    const [{ n }] = (await tx<{ n: number }[]>`select count(*)::int as n from enquiries e ${where}`) as unknown as [{ n: number }];
    const rows = await tx<{ id: string; reference: string; student_name: string; class_level: string; subject: string; status: string; follow_up_at: Date | null; created_at: Date; assignee: string | null }[]>`
      select e.id, e.reference, e.student_name, e.class_level, e.subject, e.status::text, e.follow_up_at, e.created_at, u.name as assignee
      from enquiries e left join users u on u.id = e.assigned_to ${where} ${enquirySort(tx, f.sort)}
      limit ${SIZE} offset ${(page - 1) * SIZE}`;
    return { rows, total: n };
  });
  const canExport = await hasPermission(u, 'enquiry:export');
  const qs = (p: Partial<EnquiryFilters>) => '/admin/enquiries?' + new URLSearchParams(Object.entries({ ...f, ...p }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <>
      <PageHead title="Enquiries" sub="Every enquiry from the website. Spam is hidden unless you filter for it."
        actions={canExport && <a className="btn btn-outline" href={`/admin/enquiries/export?${new URLSearchParams(Object.entries(f).filter(([k, v]) => v && k !== 'page') as [string, string][])}`}>Export CSV</a>} />
      <form className="filters" role="search" method="get">
        <label>Search<input type="search" name="q" defaultValue={f.q} placeholder="Name, reference, phone, subject" maxLength={80} /></label>
        <label>Status<select name="status" defaultValue={f.status ?? ''}><option value="">All (except spam)</option>{ENQ_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></label>
        <label>Sort<select name="sort" defaultValue={f.sort ?? 'newest'}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="follow_up">Follow-up date</option><option value="name">Student name</option></select></label>
        <label className="chk"><input type="checkbox" name="due" value="1" defaultChecked={f.due === '1'} />Follow-ups due</label>
        <button className="btn btn-sm" type="submit">Apply</button>
        <Link className="btn btn-ghost btn-sm" href="/admin/enquiries">Reset</Link>
      </form>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Reference</th><th>Student</th><th>Class · Subject</th><th>Status</th><th>Follow-up</th><th>Assigned</th><th>Received</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="mono nowrap"><Link href={`/admin/enquiries/${r.id}`}>{r.reference}</Link></td>
                <td>{r.student_name}</td>
                <td>{r.class_level} · {r.subject}</td>
                <td><Badge kind={r.status}>{STATUS_LABEL[r.status]}</Badge></td>
                <td className="nowrap">{fmtDate(r.follow_up_at)}</td>
                <td>{r.assignee ?? '—'}</td>
                <td className="nowrap">{fmtDate(r.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="empty">No enquiries match these filters.</p>}
      </div>
      <Pager page={page} size={SIZE} total={total} href={(p) => qs({ page: String(p) })} />
    </>
  );
}
