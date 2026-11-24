import Link from 'next/link';
import { requirePagePermission, hasPermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { launchChecks } from '@/lib/launch';
import { STATUS_LABEL } from '@/lib/admin/enquiry-query';
import { Badge, PageHead, fmtDate, fmtDateTime } from '@/components/admin/ui';

export const metadata = { title: 'Dashboard' };

export default async function Dashboard() {
  const u = await requirePagePermission('dashboard:view');
  const [crm, students, content, audit, owner] = await Promise.all([
    hasPermission(u, 'enquiry:read'), hasPermission(u, 'student:read'), hasPermission(u, 'content:edit'), hasPermission(u, 'audit:read'), Promise.resolve(u.role === 'owner'),
  ]);
  const d = await withRole(u.role, u.userId, async (tx) => {
    const n = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;
    return {
      newEnq: crm ? await n(tx`select count(*)::int as n from enquiries where status = 'new'`) : 0,
      due: crm ? await n(tx`select count(*)::int as n from enquiries where follow_up_at <= current_date and status in ('new','contacted','follow_up')`) : 0,
      month: crm ? await n(tx`select count(*)::int as n from enquiries where created_at >= date_trunc('month', now()) and status <> 'spam'`) : 0,
      conv: crm ? (await tx<{ enrolled: number; total: number }[]>`
        select count(*) filter (where status = 'enrolled')::int as enrolled, count(*) filter (where status <> 'spam')::int as total
        from enquiries where created_at >= now() - interval '180 days'`)[0] : undefined,
      batches: await n(tx`select count(*)::int as n from batches where active`),
      enrolled: students ? await n(tx`select count(*)::int as n from students where status = 'active'`) : 0,
      upcoming: crm ? await tx<{ id: string; reference: string; student_name: string; status: string; follow_up_at: Date }[]>`
        select id, reference, student_name, status::text, follow_up_at from enquiries
        where follow_up_at is not null and status in ('new','contacted','follow_up') order by follow_up_at limit 8` : [],
      recentEnq: crm ? await tx<{ id: string; reference: string; student_name: string; class_level: string; subject: string; status: string; created_at: Date }[]>`
        select id, reference, student_name, class_level, subject, status::text, created_at from enquiries where status <> 'spam' order by created_at desc limit 6` : [],
      activity: audit ? await tx<{ at: Date; action: string; who: string | null }[]>`
        select a.at, a.action, coalesce(us.name, a.actor_label, 'system') as who from audit_logs a left join users us on us.id = a.actor_id
        where a.action not in ('enquiry.viewed') order by a.at desc limit 8` : [],
      drafts: content ? await n(tx`select count(distinct key)::int as n from content_versions v where status = 'draft' and created_at > coalesce((select max(published_at) from content_versions p where p.key = v.key and p.status = 'published'), 'epoch')`) : 0,
      checks: owner ? await launchChecks(tx) : [],
    };
  });
  const rate = d.conv && d.conv.total > 0 ? Math.round((d.conv.enrolled / d.conv.total) * 100) : null;
  const pending = d.checks.filter((c) => !c.ok);
  return (
    <>
      <PageHead title={`Good ${greeting()}, ${u.name.split(' ')[0]}`} sub="Live figures from the database." actions={crm && <Link className="btn" href="/admin/enquiries?status=new">Review new enquiries</Link>} />
      <div className="stats">
        {crm && <Link className={`stat${d.newEnq ? ' attn' : ''}`} href="/admin/enquiries?status=new"><div className="v">{d.newEnq}</div><div className="k">New enquiries</div></Link>}
        {crm && <Link className={`stat${d.due ? ' attn' : ''}`} href="/admin/enquiries?due=1&sort=follow_up"><div className="v">{d.due}</div><div className="k">Follow-ups due</div></Link>}
        {crm && <div className="stat"><div className="v">{d.month}</div><div className="k">Enquiries this month</div></div>}
        {crm && <div className="stat"><div className="v">{rate === null ? '—' : `${rate}%`}</div><div className="k">Enquiries → enrolled (last 180 days{d.conv ? `, ${d.conv.enrolled} of ${d.conv.total}` : ''})</div></div>}
        <Link className="stat" href="/admin/batches"><div className="v">{d.batches}</div><div className="k">Active batches</div></Link>
        {students && <Link className="stat" href="/admin/students?status=active"><div className="v">{d.enrolled}</div><div className="k">{u.role === 'teacher' ? 'Your students' : 'Enrolled students'}</div></Link>}
        {content && <Link className="stat" href="/admin/content"><div className="v">{d.drafts}</div><div className="k">Unpublished drafts</div></Link>}
      </div>
      <div className="grid-2">
        {crm && (
          <section className="panel"><h2>Upcoming follow-ups</h2>
            {d.upcoming.length === 0 ? <p className="hint">None scheduled.</p> : (
              <table className="tbl"><tbody>{d.upcoming.map((e) => (
                <tr key={e.id}><td className="nowrap">{fmtDate(e.follow_up_at)}</td><td><Link href={`/admin/enquiries/${e.id}`}>{e.student_name}</Link></td><td><Badge kind={e.status}>{STATUS_LABEL[e.status]}</Badge></td></tr>))}
              </tbody></table>)}
          </section>
        )}
        {crm && (
          <section className="panel"><h2>Latest enquiries</h2>
            {d.recentEnq.length === 0 ? <p className="hint">No enquiries yet.</p> : (
              <table className="tbl"><tbody>{d.recentEnq.map((e) => (
                <tr key={e.id}><td className="mono"><Link href={`/admin/enquiries/${e.id}`}>{e.reference}</Link></td><td>{e.student_name}<br /><span className="hint">{e.class_level} · {e.subject}</span></td><td><Badge kind={e.status}>{STATUS_LABEL[e.status]}</Badge></td></tr>))}
              </tbody></table>)}
          </section>
        )}
        {audit && (
          <section className="panel"><h2>Recent activity</h2>
            <ul className="timeline-adm">{d.activity.map((a, i) => <li key={i}><span className="when">{fmtDateTime(a.at)} · {a.who}</span><div className="mono">{a.action}</div></li>)}</ul>
            <p><Link href="/admin/audit-logs">Full audit log</Link></p>
          </section>
        )}
        <section className="panel"><h2>Quick actions</h2>
          <ul className="quick">
            {crm && <li><Link href="/admin/enquiries?due=1&sort=follow_up">Work through due follow-ups</Link></li>}
            {students && u.role !== 'teacher' && <li><Link href="/admin/students/new">Add a student</Link></li>}
            {content && <li><Link href="/admin/content/site.contact">Update contact details</Link></li>}
            {content && <li><Link href="/admin/media">Upload photographs</Link></li>}
            {content && <li><Link href="/admin/faqs">Edit FAQs</Link></li>}
            <li><Link href="/admin/sessions">Account security</Link></li>
          </ul>
        </section>
        {owner && (
          <section className="panel"><h2>Launch readiness — {pending.length === 0 ? 'ready' : `${pending.length} item${pending.length > 1 ? 's' : ''} outstanding`}</h2>
            <p className="hint">The site must not launch with placeholder business information. Placeholders show only outside production.</p>
            <ul className="checklist">{d.checks.map((c) => (
              <li key={c.label}><span className={c.ok ? 'ok' : 'no'} aria-hidden="true">{c.ok ? '✓' : '○'}</span><span>{c.label}{!c.ok && <span className="hint"> — {c.where}</span>}<span className="visually-hidden">{c.ok ? ' (done)' : ' (outstanding)'}</span></span></li>))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

function greeting() {
  const h = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}
