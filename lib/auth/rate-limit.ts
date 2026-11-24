import 'server-only';
import { withRole } from '../db';
import { hmac } from '../crypto';

export interface Limit { name: string; max: number; windowSec: number; blockSec: number }

export const LIMITS = {
  loginAccount: { name: 'login:acct', max: 5, windowSec: 900, blockSec: 900 },
  loginIp: { name: 'login:ip', max: 20, windowSec: 900, blockSec: 900 },
  mfa: { name: 'mfa:acct', max: 5, windowSec: 900, blockSec: 900 },
  resetRequest: { name: 'reset:ip', max: 5, windowSec: 3600, blockSec: 3600 },
  enquiryIp: { name: 'enquiry:ip', max: 5, windowSec: 3600, blockSec: 3600 },
  upload: { name: 'upload:user', max: 60, windowSec: 3600, blockSec: 900 },
} satisfies Record<string, Limit>;

const key = (l: Limit, subject: string) => `${l.name}:${hmac(subject).slice(0, 40)}`;

/** True when the subject is currently blocked. */
export async function isLimited(l: Limit, subject: string): Promise<boolean> {
  return withRole('system', null, async (tx) => {
    const [row] = await tx<{ blocked: boolean }[]>`
      select coalesce(blocked_until > now(), false) as blocked from rate_limits where bucket = ${key(l, subject)}`;
    return row?.blocked ?? false;
  });
}

/**
 * Records one event. Once `max` is exceeded inside the window the subject is blocked;
 * each further event while over the limit doubles the block (capped at 24 h).
 * Returns true if the subject is now blocked.
 */
export async function hit(l: Limit, subject: string): Promise<boolean> {
  return withRole('system', null, async (tx) => {
    const [row] = await tx<{ count: number }[]>`
      insert into rate_limits (bucket, count, window_start) values (${key(l, subject)}, 1, now())
      on conflict (bucket) do update set
        count = case when rate_limits.window_start < now() - make_interval(secs => ${l.windowSec})
                     and coalesce(rate_limits.blocked_until, now()) <= now() then 1 else rate_limits.count + 1 end,
        window_start = case when rate_limits.window_start < now() - make_interval(secs => ${l.windowSec})
                     and coalesce(rate_limits.blocked_until, now()) <= now() then now() else rate_limits.window_start end
      returning count`;
    const count = row?.count ?? 1;
    if (count <= l.max) return false;
    const secs = Math.min(l.blockSec * 2 ** Math.min(count - l.max - 1, 10), 86400);
    await tx`update rate_limits set blocked_until = now() + make_interval(secs => ${secs}) where bucket = ${key(l, subject)}`;
    return true;
  });
}

export async function clear(l: Limit, subject: string): Promise<void> {
  await withRole('system', null, (tx) => tx`delete from rate_limits where bucket = ${key(l, subject)}`);
}
