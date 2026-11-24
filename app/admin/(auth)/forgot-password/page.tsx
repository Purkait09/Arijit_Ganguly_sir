import Link from 'next/link';
import { AuthCard } from '@/components/admin/AuthCard';
import { ActionForm } from '@/components/admin/ActionForm';
import { requestPasswordReset } from '@/lib/actions/auth';

export const metadata = { title: 'Reset password' };

export default function Forgot() {
  return (
    <AuthCard title="Reset your password" sub="Enter the email address for your admin account. If it is active, we will send a reset link.">
      <ActionForm action={requestPasswordReset} submit="Send reset link" resetOnOk>
        <div className="fld">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required maxLength={254} />
        </div>
      </ActionForm>
      <p className="auth-link"><Link href="/admin/login">Back to sign in</Link></p>
    </AuthCard>
  );
}
