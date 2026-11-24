import 'server-only';
import { withRole, type Tx } from './db';

export interface AuditEntry {
  actorId?: string | null;
  actorLabel?: string;
  action: string;               // e.g. auth.login_failed, enquiry.status_changed
  targetType?: string;
  targetId?: string;
  ipHash?: string;
  /** Identifiers and field names only — never passwords, tokens, phone numbers or message text. */
  meta?: Record<string, string | number | boolean | null | string[]>;
}

const FORBIDDEN_META = /pass|token|secret|code|phone|email|message|note|name$/i;

function scrub(meta: AuditEntry['meta'] = {}) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) out[k] = FORBIDDEN_META.test(k) && k !== 'fields' ? '[redacted]' : v;
  return out;
}

export async function audit(e: AuditEntry, tx?: Tx): Promise<void> {
  const run = (t: Tx) => t`
    insert into audit_logs (actor_id, actor_label, action, target_type, target_id, ip_hash, meta)
    values (${e.actorId ?? null}, ${e.actorLabel ?? null}, ${e.action}, ${e.targetType ?? null},
            ${e.targetId ?? null}, ${e.ipHash ?? null}, ${t.json(scrub(e.meta) as never)})`;
  if (tx) await run(tx);
  else await withRole('system', null, run);
}
