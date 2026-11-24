import { requirePagePermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { PageHead, Pager, fmtDateTime } from '@/components/admin/ui';

export const metadata = { title: 'Audit log' };
const SIZE = 50;

export default async function AuditLogs({ searchParams }: { searchParams: Promise<{ action?: string; actor?: string; page?: string }> }) {
  const u = await requirePagePermission('audit:read');
  const f = await searchParams;
  const page = Math.max(1, Math.min(2000, Number(f.page) || 1));
  const action = /^[a-z_.]{1,60}$/.test(f.action ?? '') ? f.action : undefined;
  const actor = /^[0-9a-f-]{36}$/.test(f.actor ?? '') ? f.actor : undefined;
  const { rows, total, actors } = await withRole(u.role, u.userId, async (tx) => {
    const where = tx`where true ${action ? tx`and a.action like ${action + '%'}` : tx``} ${actor ? tx`and a.actor_id = ${actor}` : tx``}`;
    const c = await tx<{ n: number }[]>`select count(*)::int as n from audit_logs a ${where}`;
    const rows = await tx<{ id: string; at: Date; actor: string | null; actor_label: string | null; action: string; target_type: string | null; target_id: string | null; meta: Record<string, unknown> }[]>`
      select a.id::text, a.at, us.name as actor, a.actor_label, a.action, a.target_type, a.target_id, a.meta
      from audit_logs a left join users us on us.id = a.actor_id ${where} order by a.at desc limit ${SIZE} offset ${(page - 1) * SIZE}`;
    const actors = await tx<{ id: string; name: string }[]>`select id, name from users order by name`;
    return { rows, total: c[0]?.n ?? 0, actors };
  });
  const qs = (p: number) => '/admin/audit-logs?' + new URLSearchParams({ ...(action && { action }), ...(actor && { actor }), page: String(p) });
  return (
    <>
      <PageHead title="Audit log" sub="Append-only record of sign-ins, changes, exports and deletions. It stores who, what and when — never passwords, codes or personal details." />
      <form className="filters" method="get">
        <label>Action starts with<input name="action" defaultValue={action} placeholder="auth. / enquiry. / content." maxLength={60} /></label>
        <label>Person<select name="actor" defaultValue={actor ?? ''}><option value="">Anyone</option>{actors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
        <button className="btn btn-sm">Apply</button>
      </form>
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}><td className="nowrap">{fmtDateTime(r.at)}</td><td>{r.actor ?? r.actor_label ?? 'system'}</td><td className="mono">{r.action}</td>
            <td className="mono">{r.target_type ? `${r.target_type}:${(r.target_id ?? '').slice(0, 8)}` : '—'}</td>
            <td className="mono">{Object.keys(r.meta).length ? JSON.stringify(r.meta) : ''}</td></tr>))}
        </tbody></table>{rows.length === 0 && <p className="empty">No entries.</p>}</div>
      <Pager page={page} size={SIZE} total={total} href={qs} />
    </>
  );
}
