import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/admin/AuthCard';
import { ActionForm } from '@/components/admin/ActionForm';
import { PasswordInput } from '@/components/admin/PasswordInput';
import { login } from '@/lib/actions/auth';
import { currentUser } from '@/lib/auth/current';

export const metadata = { title: 'Sign in' };

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await currentUser();
  if (u?.mfaPassed) redirect('/admin');
  const sp = await searchParams;
  const note = sp.expired ? 'Your session ended. Please sign in again.'
    : sp.signed_out ? 'You have signed out.'
    : sp.password_set ? 'Your password has been set. You can now sign in.' : null;
  return (
    <AuthCard title="Sign in">
      {note && <p className="msg msg-info" role="status">{note}</p>}
      <ActionForm action={login} submit="Continue">
        <div className="fld">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required maxLength={254} spellCheck={false} autoCapitalize="none" />
        </div>
        <div className="fld">
          <label htmlFor="password">Password</label>
          <PasswordInput id="password" name="password" autoComplete="current-password" />
        </div>
      </ActionForm>
      <p className="auth-link"><Link href="/admin/forgot-password">Forgot your password?</Link></p>
    </AuthCard>
  );
}
