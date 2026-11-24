import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePagePermission, hasPermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { audit } from '@/lib/audit';
import { ENQ_STATUSES, STATUS_LABEL } from '@/lib/admin/enquiry-query';
import { anonymiseEnquiry, deleteEnquiry, updateEnquiry } from '@/lib/actions/enquiries';
import { ActionForm } from '@/components/admin/ActionForm';
import { Badge, PageHead, fmtDateTime } from '@/components/admin/ui';
import { MODE_LABEL } from '@/lib/public-data';

export const metadata = { title: 'Enquiry' };

export default async function EnquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  const u = await requirePagePermission('enquiry:read');
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const data = await withRole(u.role, u.userId, async (tx) => {
    // RLS only returns rows this role may read; anything else is indistinguishable from "not found".
    const [e] = await tx<{ id: string; reference: string; student_name: string; contact_phone: string; submitted_by: string; class_level: string; subject: string; mode: string; message: string; status: string; follow_up_at: string | null; assigned_to: string | null; marketing_consent: boolean; notice_version: string; processing_ack_at: Date; created_at: Date; anonymised_at: Date | null }[]>`
      select id, reference, student_name, contact_phone, submitted_by, class_level, subject, mode::text, message, status::text,
             to_char(follow_up_at, 'YYYY-MM-DD') as follow_up_at, assigned_to, marketing_consent, notice_version, processing_ack_at, created_at, anonymised_at
      from enquiries where id = ${id}`;
    if (!e) return null;
    const events = await tx<{ id: string; kind: string; from_status: string | null; to_status: string | null; note: string | null; created_at: Date; actor: string | null }[]>`
      select ev.id, ev.kind, ev.from_status::text, ev.to_status::text, ev.note, ev.created_at, us.name as actor
      from enquiry_events ev left join users us on us.id = ev.actor_id where ev.enquiry_id = ${id} order by ev.created_at desc`;
    const staff = await tx<{ id: string; name: string }[]>`select id, name from users where status = 'active' and role in ('owner','admin') order by name`;
    await audit({ actorId: u.userId, action: 'enquiry.viewed', targetType: 'enquiry', targetId: id }, tx);
    return { e, events, staff };
  });
  if (!data) notFound();
  const { e, events, staff } = data;
  const canUpdate = await hasPermission(u, 'enquiry:update');
  const canDelete = await hasPermission(u, 'enquiry:delete');
  const studentsOn = await hasPermission(u, 'student:write');
  const phoneDigits = e.contact_phone.replace(/\D/g, '');
  return (
    <>
      <PageHead title={e.reference} sub={<>Received {fmtDateTime(e.created_at)} · <Badge kind={e.status}>{STATUS_LABEL[e.status]}</Badge></>}
        actions={<><Link className="btn btn-outline" href="/admin/enquiries">All enquiries</Link>
          {studentsOn && e.status !== 'spam' && !e.anonymised_at && <Link className="btn" href={`/admin/students/new?enquiry=${e.id}`}>Enrol as student</Link>}</>} />
      <div className="grid-2 grid-2-1">
        <div>
          <section className="panel">
            <h2>Details</h2>
            <dl className="dl">
              <dt>Student</dt><dd>{e.student_name}</dd>
              <dt>Sent by</dt><dd>{e.submitted_by === 'guardian' ? 'Parent / guardian' : 'Student (18 or over)'}</dd>
              <dt>Contact</dt><dd>{e.anonymised_at ? '—' : <><a href={`tel:+${phoneDigits}`}>{e.contact_phone}</a> · <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}</dd>
              <dt>Class</dt><dd>{e.class_level}</dd>
              <dt>Subject</dt><dd>{e.subject}</dd>
              <dt>Mode</dt><dd>{MODE_LABEL[e.mode] ?? e.mode}</dd>
              <dt>Message</dt><dd className="pre">{e.message || '—'}</dd>
              <dt>Consent</dt><dd>Notice {e.notice_version} acknowledged {fmtDateTime(e.processing_ack_at)} · Future-batch updates: {e.marketing_consent ? 'yes' : 'no'}</dd>
              {e.anonymised_at && <><dt>Erased</dt><dd>{fmtDateTime(e.anonymised_at)}</dd></>}
            </dl>
          </section>
          <section className="panel">
            <h2>History</h2>
            <ol className="timeline-adm">
              {events.map((ev) => (
                <li key={ev.id}>
                  <span className="when">{fmtDateTime(ev.created_at)} · {ev.actor ?? 'Website'}</span>
                  <div>
                    {ev.kind === 'created' && 'Enquiry received'}
                    {ev.kind === 'status' && <>Status: {STATUS_LABEL[ev.from_status ?? ''] ?? '—'} → <strong>{STATUS_LABEL[ev.to_status ?? '']}</strong></>}
                    {ev.kind !== 'created' && ev.kind !== 'status' && ev.kind !== 'note' && ev.note}
                    {ev.kind === 'note' && <p className="note">{ev.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <div>
          {canUpdate && !e.anonymised_at && (
            <section className="panel">
              <h2>Update</h2>
              <ActionForm action={updateEnquiry} submit="Save changes">
                <input type="hidden" name="id" value={e.id} />
                <div className="fld"><label htmlFor="st">Status</label>
                  <select id="st" name="status" defaultValue={e.status}>{ENQ_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></div>
                <div className="fld"><label htmlFor="fu">Follow-up date</label><input id="fu" type="date" name="follow_up_at" defaultValue={e.follow_up_at ?? ''} /></div>
                <div className="fld"><label htmlFor="as">Assigned to</label>
                  <select id="as" name="assigned_to" defaultValue={e.assigned_to ?? ''}><option value="">Unassigned</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
                <div className="fld"><label htmlFor="nt">Add an internal note</label><textarea id="nt" name="note" maxLength={2000} /><span className="hint">Visible to owners and administrators only.</span></div>
              </ActionForm>
            </section>
          )}
          {canDelete && (
            <section className="panel">
              <h2>Data protection</h2>
              <p className="hint">Use these for an erasure request, or when the enquiry should not be kept.</p>
              {!e.anonymised_at && (
                <ActionForm action={anonymiseEnquiry} submit="Erase personal details" danger confirm="Erase the student’s name, phone number and message? This cannot be undone.">
                  <input type="hidden" name="id" value={e.id} />
                </ActionForm>
              )}
              <ActionForm action={deleteEnquiry} submit="Delete enquiry completely" danger confirm="Delete this enquiry and its history permanently?">
                <input type="hidden" name="id" value={e.id} />
              </ActionForm>
            </section>
          )}
          <p className="hint">Follow-up dates and status changes are recorded in the audit log.</p>
        </div>
      </div>
    </>
  );
}
