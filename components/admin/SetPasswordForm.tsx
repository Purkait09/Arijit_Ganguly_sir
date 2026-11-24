import { ActionForm } from './ActionForm';
import { PasswordInput } from './PasswordInput';
import { completePasswordToken } from '@/lib/actions/auth';

export function SetPasswordForm({ token, purpose }: { token: string; purpose: 'invite' | 'password_reset' }) {
  return (
    <ActionForm action={completePasswordToken} submit={purpose === 'invite' ? 'Create password' : 'Set new password'}>
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="purpose" value={purpose} />
      <div className="fld">
        <label htmlFor="password">New password</label>
        <PasswordInput id="password" name="password" autoComplete="new-password" describedBy="pw-hint" />
        <p className="hint" id="pw-hint">At least 12 characters. A long passphrase or a password-manager password is best.</p>
      </div>
      <div className="fld">
        <label htmlFor="confirm">Confirm new password</label>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" />
      </div>
    </ActionForm>
  );
}
