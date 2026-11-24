import 'server-only';
import { withRole } from '../db';
import { decrypt, encrypt } from '../crypto';
import { newTotpSecret } from './totp';

/**
 * Ensures a pending (not yet confirmed) TOTP secret exists for the signed-in user and returns it
 * for display during enrolment. NOT a server action — called only from the setup page after the
 * session has been verified.
 */
export async function pendingTotpSecret(userId: string): Promise<string> {
  return withRole('auth', userId, async (tx) => {
    const [u] = await tx<{ mfa_secret_enc: string | null; mfa_enabled: boolean }[]>`select mfa_secret_enc, mfa_enabled from users where id = ${userId}`;
    if (u?.mfa_enabled) throw new Error('MFA already enabled');
    if (u?.mfa_secret_enc) return decrypt(u.mfa_secret_enc);
    const secret = newTotpSecret();
    await tx`update users set mfa_secret_enc = ${encrypt(secret)} where id = ${userId}`;
    return secret;
  });
}
