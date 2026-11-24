import { requireStaff } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { changePassword, newRecoveryCodes } from '@/lib/actions/auth';
import { revokeSession } from '@/lib/actions/system';
import { remainingRecoveryCodes } from '@/lib/auth/recovery';
import { ActionForm } from '@/components/admin/ActionForm';
import { CodesForm } from '@/components/admin/CodesForm';
import { PasswordInput } from '@/components/admin/PasswordInput';
import { PageHead, fmtDateTime } from '@/components/admin/ui';

export const metadata = { title: 'My account & sessions' };

function device(ua: string | null) {
  if (!ua) return 'Unknown device';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Other';
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return `${br} on ${os}`;
}

export default async function Sessions() {
  const u = await requireStaff();
  const all = u.role === 'owner';
  const { sessions, codesLeft } = await withRole(u.role, u.userId, async (tx) => ({
    sessions: await tx<{ id: string; name: string; created_at: Date; last_seen_at: Date; expires_at: Date; user_agent: string | null; mfa_passed: boolean }[]>`
      select s.id, us.name, s.created_at, s.last_seen_at, s.expires_at, s.user_agent, s.mfa_passed from sessions s join users us on us.id = s.user_id
      where s.expires_at > now() and s.last_seen_at > now() - interval '15 minutes' ${all ? tx`` : tx`and s.user_id = ${u.userId}`}
      order by s.last_seen_at desc`,
    codesLeft: await remainingRecoveryCodes(tx, u.userId),
  }));
  return (
    <>
      <PageHead title="My account & sessions" sub={`${u.name} · ${u.email}. Sessions end after 15 minutes without activity and always after 12 hours.`} />
      <section className="panel">
        <h2>{all ? 'Active sessions (all staff)' : 'Your active sessions'}</h2>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr>{all && <th>Person</th>}<th>Device</th><th>Signed in</th><th>Last active</th><th>Ends by</th><th></th></tr></thead>
          <tbody>{sessions.map((s) => (
            <tr key={s.id}>{all && <td>{s.name}</td>}<td>{device(s.user_agent)}{s.id === u.sessionId && ' (this device)'}{!s.mfa_passed && ' · awaiting 2-step'}</td>
              <td className="nowrap">{fmtDateTime(s.created_at)}</td><td className="nowrap">{fmtDateTime(s.last_seen_at)}</td><td className="nowrap">{fmtDateTime(s.expires_at)}</td>
              <td><ActionForm action={revokeSession} submit={s.id === u.sessionId ? 'Sign out' : 'End session'} className="inline-form"><input type="hidden" name="id" value={s.id} /></ActionForm></td></tr>))}
          </tbody></table></div>
      </section>
      <div className="grid-2">
        <section className="panel"><h2>Change password</h2>
          <ActionForm action={changePassword} submit="Change password" resetOnOk>
            <div className="fld"><label htmlFor="cur">Current password</label><PasswordInput id="cur" name="current" autoComplete="current-password" /></div>
            <div className="fld"><label htmlFor="npw">New password</label><PasswordInput id="npw" name="password" autoComplete="new-password" /><span className="hint">At least 12 characters.</span></div>
            <div className="fld"><label htmlFor="cpw">Confirm new password</label><PasswordInput id="cpw" name="confirm" autoComplete="new-password" /></div>
          </ActionForm>
        </section>
        <section className="panel"><h2>Recovery codes</h2>
          <p className="hint">{codesLeft} of 10 unused. Create new ones if you have used several or think they may have been seen.</p>
          <CodesForm action={newRecoveryCodes} submit="Create new recovery codes">
            <div className="fld"><label htmlFor="rc">Current authenticator code</label><input id="rc" name="code" inputMode="numeric" maxLength={7} autoComplete="one-time-code" required /></div>
          </CodesForm>
        </section>
      </div>
    </>
  );
}
