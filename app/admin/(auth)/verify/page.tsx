import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/admin/AuthCard';
import { ActionForm } from '@/components/admin/ActionForm';
import { verifyMfa } from '@/lib/actions/auth';
import { currentUser } from '@/lib/auth/current';

export const metadata = { title: 'Verify sign-in' };

export default async function Verify({ searchParams }: { searchParams: Promise<{ recovery?: string }> }) {
  const u = await currentUser();
  if (!u) redirect('/admin/login?expired=1');
  if (!u.mfaEnabled) redirect('/admin/setup-mfa');
  if (u.mfaPassed) redirect('/admin');
  const recovery = (await searchParams).recovery === '1';
  return (
    <AuthCard title="Two-step verification" sub={recovery ? 'Enter one of your one-time recovery codes.' : 'Enter the 6-digit code from your authenticator app.'}>
      <ActionForm action={verifyMfa} submit="Verify">
        <input type="hidden" name="method" value={recovery ? 'recovery' : 'totp'} />
        <div className="fld">
          <label htmlFor="code">{recovery ? 'Recovery code' : 'Authentication code'}</label>
          <input id="code" name="code" type="text" required autoFocus spellCheck={false} autoCapitalize="none"
                 {...(recovery ? { maxLength: 11, autoComplete: 'off' } : { inputMode: 'numeric', pattern: '[0-9 ]*', maxLength: 7, autoComplete: 'one-time-code' })} />
        </div>
      </ActionForm>
      <p className="auth-link">{recovery ? <a href="/admin/verify">Use the authenticator app instead</a> : <a href="/admin/verify?recovery=1">Use a recovery code</a>}</p>
    </AuthCard>
  );
}
