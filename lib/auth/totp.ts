import 'server-only';
import { Secret, TOTP } from 'otpauth';

const ISSUER = 'Arijit Ganguly Sir · Admin';
const PERIOD = 30;

export function newTotpSecret(): string {
  return new Secret({ size: 20 }).base32;
}

export function totpUri(secretB32: string, email: string): string {
  return new TOTP({ issuer: ISSUER, label: email, algorithm: 'SHA1', digits: 6, period: PERIOD, secret: Secret.fromBase32(secretB32) }).toString();
}

/**
 * Verifies a 6-digit code within ±1 step. Returns the accepted time-step, or null.
 * Callers must reject steps <= the user's last accepted step (replay protection).
 */
export function verifyTotp(secretB32: string, code: string, now = Date.now()): number | null {
  const token = code.replace(/\s/g, '');
  if (!/^\d{6}$/.test(token)) return null;
  const totp = new TOTP({ algorithm: 'SHA1', digits: 6, period: PERIOD, secret: Secret.fromBase32(secretB32) });
  const delta = totp.validate({ token, timestamp: now, window: 1 });
  if (delta === null) return null;
  return Math.floor(now / 1000 / PERIOD) + delta;
}
