import 'server-only';
import type { Tx } from '../db';
import { randomToken, sha256 } from '../crypto';

const TTL = { password_reset: 30 * 60, invite: 48 * 3600 } as const;
export type TokenPurpose = keyof typeof TTL;

/** Issues a single-use token. Older unused tokens of the same purpose are invalidated. Only the hash is stored. */
export async function issueToken(tx: Tx, userId: string, purpose: TokenPurpose): Promise<string> {
  const token = randomToken(32);
  await tx`update auth_tokens set used_at = now() where user_id = ${userId} and purpose = ${purpose} and used_at is null`;
  await tx`insert into auth_tokens (token_hash, user_id, purpose, expires_at)
           values (${sha256(token)}, ${userId}, ${purpose}, now() + make_interval(secs => ${TTL[purpose]}))`;
  return token;
}

/** Peeks at a token without consuming it (to render the form). */
export async function peekToken(tx: Tx, token: string, purpose: TokenPurpose): Promise<string | null> {
  if (!token || token.length > 100) return null;
  const [r] = await tx<{ user_id: string }[]>`
    select user_id from auth_tokens
    where token_hash = ${sha256(token)} and purpose = ${purpose} and used_at is null and expires_at > now()`;
  return r?.user_id ?? null;
}

/** Atomically consumes a token. Returns the user id, or null if invalid, expired or already used. */
export async function consumeToken(tx: Tx, token: string, purpose: TokenPurpose): Promise<string | null> {
  if (!token || token.length > 100) return null;
  const [r] = await tx<{ user_id: string }[]>`
    update auth_tokens set used_at = now()
    where token_hash = ${sha256(token)} and purpose = ${purpose} and used_at is null and expires_at > now()
    returning user_id`;
  return r?.user_id ?? null;
}
