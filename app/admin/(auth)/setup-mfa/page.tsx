import { redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { AuthCard } from '@/components/admin/AuthCard';
import { CodesForm } from '@/components/admin/CodesForm';
import { confirmMfaSetup } from '@/lib/actions/auth';
import { currentUser } from '@/lib/auth/current';
import { pendingTotpSecret } from '@/lib/auth/mfa';
import { totpUri } from '@/lib/auth/totp';

export const metadata = { title: 'Set up two-step verification' };

export default async function SetupMfa() {
  const u = await currentUser();
  if (!u) redirect('/admin/login?expired=1');
  if (u.mfaEnabled && !u.mfaPassed) redirect('/admin/verify');
  // Once enabled, keep rendering the same tree (without the secret) so the one-time recovery codes
  // returned by the action stay on screen after the post-action refresh.
  const done = u.mfaEnabled && u.mfaPassed;
  const secret = done ? null : await pendingTotpSecret(u.userId);
  const qr = secret ? await QRCode.toDataURL(totpUri(secret, u.email), { margin: 1, width: 200, color: { dark: '#1D3040', light: '#FFFFFF' } }) : null;
  return (
    <AuthCard title="Set up two-step verification" sub="Every admin account must use an authenticator app (for example Google Authenticator, Microsoft Authenticator or 1Password).">
      <ol className="steps-adm">
        <li>Scan this code with your authenticator app.</li>
      </ol>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {qr && <img className="qr" src={qr} alt="QR code for adding this account to an authenticator app" width={200} height={200} />}
      {secret && <p className="hint">Can’t scan? Enter this key manually: <code className="mono">{secret.match(/.{1,4}/g)?.join(' ')}</code></p>}
      <CodesForm action={confirmMfaSetup} submit="Turn on two-step verification" next="/admin">
        <div className="fld">
          <label htmlFor="code">Then enter the 6-digit code it shows</label>
          <input id="code" name="code" inputMode="numeric" pattern="[0-9 ]*" maxLength={7} autoComplete="one-time-code" required />
        </div>
      </CodesForm>
    </AuthCard>
  );
}
