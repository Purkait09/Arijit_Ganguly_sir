import { requirePagePermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { inviteUser, updateUser } from '@/lib/actions/system';
import { ActionForm } from '@/components/admin/ActionForm';
import { Badge, PageHead, fmtDateTime } from '@/components/admin/ui';

export const metadata = { title: 'Staff' };
const ROLES = [['owner', 'Owner — full access'], ['admin', 'Administrator — enquiries, students, batches'], ['editor', 'Content editor — website content only'], ['teacher', 'Teacher — assigned batches only']] as const;

export default async function Users() {
  const u = await requirePagePermission('user:manage');
  const users = await withRole(u.role, u.userId, (tx) => tx<{ id: string; email: string; name: string; role: string; status: string; mfa_enabled: boolean; last_login_at: Date | null; sessions: number }[]>`
    select id, email, name, role::text, status::text, mfa_enabled, last_login_at, (select count(*)::int from sessions s where s.user_id = users.id and s.expires_at > now()) as sessions
    from users order by status, role, name`);
  return (
    <>
      <PageHead title="Staff" sub="There is no public sign-up. Staff join only by invitation and must use two-step verification. Changing someone’s role signs them out everywhere." />
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>2-step</th><th>Last sign-in</th><th>Manage</th></tr></thead>
        <tbody>{users.map((s) => (
          <tr key={s.id}>
            <td>{s.name}{s.id === u.userId && ' (you)'}</td><td>{s.email}</td><td>{s.role}</td>
            <td><Badge kind={s.status}>{s.status}</Badge></td><td>{s.mfa_enabled ? 'On' : 'Not set up'}</td><td className="nowrap">{fmtDateTime(s.last_login_at)}</td>
            <td>{s.id !== u.userId && (
              <details><summary>Manage</summary>
                <ActionForm action={updateUser} submit="Change role"><input type="hidden" name="id" value={s.id} /><input type="hidden" name="op" value="role" />
                  <div className="fld"><label htmlFor={`r-${s.id}`}>Role</label><select id={`r-${s.id}`} name="role" defaultValue={s.role}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div></ActionForm>
                {s.status === 'invited' && <ActionForm action={updateUser} submit="Resend invitation"><input type="hidden" name="id" value={s.id} /><input type="hidden" name="op" value="resend_invite" /></ActionForm>}
                <ActionForm action={updateUser} submit={`End all sessions (${s.sessions})`}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="op" value="revoke_sessions" /></ActionForm>
                {s.mfa_enabled && <ActionForm action={updateUser} submit="Reset two-step verification" danger confirm="Reset this person’s two-step verification? They will set it up again at next sign-in."><input type="hidden" name="id" value={s.id} /><input type="hidden" name="op" value="reset_mfa" /></ActionForm>}
                {s.status === 'disabled'
                  ? <ActionForm action={updateUser} submit="Re-enable"><input type="hidden" name="id" value={s.id} /><input type="hidden" name="op" value="enable" /></ActionForm>
                  : <ActionForm action={updateUser} submit="Disable account" danger confirm="Disable this account and sign it out everywhere?"><input type="hidden" name="id" value={s.id} /><input type="hidden" name="op" value="disable" /></ActionForm>}
              </details>)}
            </td>
          </tr>))}
        </tbody></table></div>
      <section className="panel mt"><h2>Invite a staff member</h2>
        <ActionForm action={inviteUser} submit="Send invitation" resetOnOk>
          <div className="row">
            <div className="fld"><label htmlFor="in">Name</label><input id="in" name="name" required maxLength={120} /></div>
            <div className="fld"><label htmlFor="ie">Email</label><input id="ie" name="email" type="email" required maxLength={254} /></div>
          </div>
          <div className="fld"><label htmlFor="ir">Role</label><select id="ir" name="role" defaultValue="editor">{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><span className="hint">Give each person the least access they need.</span></div>
        </ActionForm>
      </section>
    </>
  );
}
