import Link from 'next/link';
import { AuthCard } from '@/components/admin/AuthCard';
import { SetPasswordForm } from '@/components/admin/SetPasswordForm';
import { withRole } from '@/lib/db';
import { peekToken } from '@/lib/auth/tokens';

export const metadata = { title: 'Create your password', referrer: 'no-referrer' as const };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token ?? '';
  const valid = token ? await withRole('auth', null, (tx) => peekToken(tx, token, 'invite')) : null;
  if (!valid) {
    return (
      <AuthCard title="Link expired" sub="This link is invalid, has already been used, or has expired.">
        <p className="auth-link"><Link href="/admin/forgot-password">Request a new link</Link></p>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Create your password" sub="After this you will set up two-step verification with an authenticator app.">
      <SetPasswordForm token={token} purpose="invite" />
    </AuthCard>
  );
}
