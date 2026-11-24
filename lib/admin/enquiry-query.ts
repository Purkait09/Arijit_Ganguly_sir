import 'server-only';
import type { Tx } from '../db';

export const ENQ_STATUSES = ['new', 'contacted', 'follow_up', 'enrolled', 'closed', 'spam'] as const;
export const STATUS_LABEL: Record<string, string> = { new: 'New', contacted: 'Contacted', follow_up: 'Follow-up', enrolled: 'Enrolled', closed: 'Closed', spam: 'Spam' };

export interface EnquiryFilters { q?: string; status?: string; due?: string; sort?: string; page?: string }

const SORTS = {
  newest: (tx: Tx) => tx`order by e.created_at desc`,
  oldest: (tx: Tx) => tx`order by e.created_at asc`,
  follow_up: (tx: Tx) => tx`order by e.follow_up_at asc nulls last, e.created_at desc`,
  name: (tx: Tx) => tx`order by e.student_name asc`,
} as const;

/** Builds the filtered query entirely from parameterised fragments — user input never touches SQL text. */
export function enquiryWhere(tx: Tx, f: EnquiryFilters) {
  const q = f.q?.trim().slice(0, 80);
  const status = (ENQ_STATUSES as readonly string[]).includes(f.status ?? '') ? f.status : undefined;
  return tx`
    where true
    ${q ? tx`and (e.student_name || ' ' || e.reference || ' ' || e.contact_phone || ' ' || e.subject) ilike ${'%' + q.replace(/[\\%_]/g, (m) => '\\' + m) + '%'}` : tx``}
    ${status ? tx`and e.status = ${status}` : tx`and e.status <> 'spam'`}
    ${f.due === '1' ? tx`and e.follow_up_at <= current_date and e.status in ('new','contacted','follow_up')` : tx``}`;
}

export const enquirySort = (tx: Tx, s?: string) => (SORTS[(s ?? 'newest') as keyof typeof SORTS] ?? SORTS.newest)(tx);
