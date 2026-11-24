import { AuthError, requireActionPermission, hasPermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { audit } from '@/lib/audit';
import { csvRow } from '@/lib/csv';
import { enquirySort, enquiryWhere, type EnquiryFilters } from '@/lib/admin/enquiry-query';
import { ipHash } from '@/lib/request';

/**
 * CSV export. Administrators get a limited column set (no message text or consent detail);
 * owners get everything. Every export is audited. Never cached.
 */
export async function GET(req: Request) {
  let u;
  try { u = await requireActionPermission('enquiry:export'); }
  catch (e) { return new Response('Forbidden', { status: e instanceof AuthError ? e.status : 403 }); }
  const full = await hasPermission(u, 'enquiry:export_full');
  const f = Object.fromEntries(new URL(req.url).searchParams) as EnquiryFilters;
  const rows = await withRole(u.role, u.userId, async (tx) => {
    const r = await tx`
      select e.reference, e.created_at, e.status::text, e.student_name, e.contact_phone, e.class_level, e.subject, e.mode::text,
             e.follow_up_at, u.name as assignee, e.message, e.marketing_consent, e.notice_version
      from enquiries e left join users u on u.id = e.assigned_to ${enquiryWhere(tx, f)} ${enquirySort(tx, f.sort)} limit 5000`;
    await audit({ actorId: u.userId, action: 'enquiry.exported', ipHash: await ipHash(), meta: { rows: r.length, full, status: f.status ?? 'all' } }, tx);
    return r;
  });
  const head = ['Reference', 'Received', 'Status', 'Student', 'Contact', 'Class', 'Subject', 'Mode', 'Follow-up', 'Assigned to', ...(full ? ['Message', 'Future-batch consent', 'Notice version'] : [])];
  const body = rows.map((r) => csvRow([r.reference, r.created_at, r.status, r.student_name, r.contact_phone, r.class_level, r.subject, r.mode,
    r.follow_up_at, r.assignee, ...(full ? [r.message, r.marketing_consent ? 'yes' : 'no', r.notice_version] : [])]));
  return new Response('﻿' + [csvRow(head), ...body].join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
