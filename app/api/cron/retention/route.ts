import { timingSafeEqual } from 'node:crypto';
import { withRole } from '@/lib/db';
import { audit } from '@/lib/audit';
import { readSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

/**
 * Daily retention job (Vercel Cron, see vercel.json). Authenticated with CRON_SECRET.
 *  • spam enquiries older than the configured days → deleted
 *  • closed (not enrolled) enquiries older than the configured months → deleted
 *  • expired sessions, used/expired tokens, stale rate-limit buckets, old outbox rows → purged
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get('authorization') ?? '';
  const expected = `Bearer ${secret}`;
  if (!secret || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return new Response('Unauthorized', { status: 401 });
  }
  const result = await withRole('system', null, async (tx) => {
    const s = await readSettings(tx);
    const spam = await tx`delete from enquiries where status = 'spam' and created_at < now() - make_interval(days => ${s.retentionSpamDays})`;
    const closed = await tx`delete from enquiries where status = 'closed' and updated_at < now() - make_interval(months => ${s.retentionClosedMonths})`;
    await tx`delete from sessions where expires_at < now() or last_seen_at < now() - interval '1 day'`;
    await tx`delete from auth_tokens where expires_at < now() - interval '7 days'`;
    await tx`delete from rate_limits where window_start < now() - interval '2 days' and coalesce(blocked_until, now()) <= now()`;
    await tx`delete from mail_outbox where created_at < now() - interval '30 days'`;
    const out = { spam_deleted: spam.count, closed_deleted: closed.count };
    await audit({ actorLabel: 'system', action: 'retention.ran', meta: out }, tx);
    return out;
  });
  return Response.json({ ok: true, ...result }, { headers: { 'Cache-Control': 'no-store' } });
}
