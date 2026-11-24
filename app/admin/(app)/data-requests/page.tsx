import Link from 'next/link';
import { requirePagePermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { saveDataRequest } from '@/lib/actions/system';
import { ActionForm } from '@/components/admin/ActionForm';
import { Badge, PageHead, fmtDate } from '@/components/admin/ui';

export const metadata = { title: 'Data requests' };
const KIND = { access: 'Access (what do you hold?)', correction: 'Correction', erasure: 'Erasure', withdraw_consent: 'Withdraw consent (future batches)' } as const;

export default async function DataRequests() {
  const u = await requirePagePermission('dpdp:manage');
  const rows = await withRole(u.role, u.userId, (tx) => tx<{ id: string; kind: keyof typeof KIND; subject_ref: string; details: string; status: string; created_at: Date; completed_at: Date | null; handler: string | null }[]>`
    select r.id, r.kind, r.subject_ref, r.details, r.status, r.created_at, r.completed_at, us.name as handler from data_requests r left join users us on us.id = r.handled_by order by r.status, r.created_at desc`);
  return (
    <>
      <PageHead title="Data requests" sub={<>Requests from parents, guardians or students under the DPDP Act. Log each one, act on it (use the enquiry or student page to correct or erase), then mark it complete. See <Link href="/privacy" target="_blank">privacy policy</Link>.</>} />
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Received</th><th>Type</th><th>Reference</th><th>Status</th><th>Update</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}><td className="nowrap">{fmtDate(r.created_at)}</td><td>{KIND[r.kind]}</td><td className="mono">{r.subject_ref}</td>
            <td><Badge kind={r.status === 'open' ? 'follow_up' : 'closed'}>{r.status}</Badge>{r.completed_at && ` ${fmtDate(r.completed_at)}`}</td>
            <td><details><summary>Update</summary><ActionForm action={saveDataRequest}>
              <input type="hidden" name="id" value={r.id} /><input type="hidden" name="kind" value={r.kind} /><input type="hidden" name="subject_ref" value={r.subject_ref} />
              <div className="fld"><label htmlFor={`d-${r.id}`}>Notes on what was done</label><textarea id={`d-${r.id}`} name="details" defaultValue={r.details} maxLength={2000} /></div>
              <div className="fld"><label htmlFor={`s-${r.id}`}>Status</label><select id={`s-${r.id}`} name="status" defaultValue={r.status}><option value="open">Open</option><option value="completed">Completed</option><option value="rejected">Rejected (explain in notes)</option></select></div>
            </ActionForm></details></td></tr>))}
        </tbody></table>{rows.length === 0 && <p className="empty">No requests logged.</p>}</div>
      <section className="panel mt"><h2>Log a request</h2>
        <ActionForm action={saveDataRequest} submit="Log request" resetOnOk>
          <div className="row">
            <div className="fld"><label htmlFor="k">Type</label><select id="k" name="kind">{Object.entries(KIND).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
            <div className="fld"><label htmlFor="r">Enquiry reference or student ID</label><input id="r" name="subject_ref" required maxLength={120} placeholder="AGS-2026-00012" /></div>
          </div>
          <div className="fld"><label htmlFor="dd">Details (how the request arrived, what was asked)</label><textarea id="dd" name="details" maxLength={2000} /><span className="hint">Verify the requester’s identity before acting. Do not paste identity documents here.</span></div>
        </ActionForm>
      </section>
    </>
  );
}
