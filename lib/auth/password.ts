import 'server-only';
import { hash, verify } from '@node-rs/argon2';

// OWASP Password Storage Cheat Sheet baseline for Argon2id: m=19 MiB, t=2, p=1.
const PARAMS = { algorithm: 2 /* Argon2id */, memoryCost: 19456, timeCost: 2, parallelism: 1, outputLen: 32 } as const;

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

export const hashPassword = (pw: string) => hash(pw.normalize('NFKC'), PARAMS);

// Pre-computed hash used to equalise timing when the account does not exist.
let dummy: string | null = null;

export async function verifyPassword(phc: string | null, pw: string): Promise<boolean> {
  if (pw.length > PASSWORD_MAX) return false;
  if (!phc) {
    dummy ??= await hashPassword('timing-equaliser-not-a-real-password');
    await verify(dummy, pw.normalize('NFKC')).catch(() => false);
    return false;
  }
  return verify(phc, pw.normalize('NFKC')).catch(() => false);
}

const COMMON = new Set(
  ('password password1 password123 passw0rd 123456789012 qwertyuiop12 iloveyou1234 welcome12345 admin1234567 ' +
   'letmein12345 abcdefghijkl 111111111111 123123123123 qwerty123456 1q2w3e4r5t6y zaq12wsxcde3 football1234 ' +
   'monkey123456 sunshine1234 princess1234 changeme1234 kolkata12345 tuition12345 teacher12345 india1234567')
    .split(' '),
);

/** Returns an error message, or null when acceptable (NIST SP 800-63B style: length + blocklist, no composition rules). */
export function passwordProblem(pw: string, email?: string): string | null {
  if (pw.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (pw.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  const lower = pw.toLowerCase();
  if (COMMON.has(lower)) return 'This password is too common. Choose a different one.';
  if (/^(.)\1+$/.test(pw)) return 'This password is too easy to guess.';
  const local = email?.split('@')[0]?.toLowerCase();
  if (local && local.length >= 4 && lower.includes(local)) return 'Do not include your email address in the password.';
  return null;
}
