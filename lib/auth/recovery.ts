import 'server-only';
import { randomBytes } from 'node:crypto';
import type { Tx } from '../db';
import { hmac } from '../crypto';

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // no look-alike characters

function code(): string {
  const b = randomBytes(10);
  const s = Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join('');
  return `${s.slice(0, 5)}-${s.slice(5)}`;
}

const norm = (c: string) => c.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Replaces the user's recovery codes. The plaintext codes are returned once and never stored. */
export async function regenerateRecoveryCodes(tx: Tx, userId: string): Promise<string[]> {
  const codes = Array.from({ length: 10 }, code);
  await tx`delete from recovery_codes where user_id = ${userId}`;
  for (const c of codes) await tx`insert into recovery_codes (user_id, code_hash) values (${userId}, ${hmac('rc:' + norm(c))})`;
  return codes;
}

export async function useRecoveryCode(tx: Tx, userId: string, input: string): Promise<boolean> {
  const n = norm(input);
  if (n.length !== 10) return false;
  const [r] = await tx<{ id: string }[]>`
    update recovery_codes set used_at = now()
    where user_id = ${userId} and code_hash = ${hmac('rc:' + n)} and used_at is null returning id`;
  return !!r;
}

export async function remainingRecoveryCodes(tx: Tx, userId: string): Promise<number> {
  const [r] = await tx<{ n: number }[]>`select count(*)::int as n from recovery_codes where user_id = ${userId} and used_at is null`;
  return r?.n ?? 0;
}
