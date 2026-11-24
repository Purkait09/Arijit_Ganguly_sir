import Link from 'next/link';
import type { ReactNode } from 'react';

export function PageHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="adm-head">
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}

export function Badge({ kind, children }: { kind: string; children: ReactNode }) {
  return <span className={`badge b-${kind}`}>{children}</span>;
}

export function Pager({ page, size, total, href }: { page: number; size: number; total: number; href: (p: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <nav className="pager" aria-label="Pagination">
      <span>{total === 0 ? 'No results' : `${(page - 1) * size + 1}–${Math.min(page * size, total)} of ${total}`}</span>
      <span className="actions-row">
        {page > 1 && <Link className="btn btn-outline btn-sm" href={href(page - 1)}>Previous</Link>}
        {page < pages && <Link className="btn btn-outline btn-sm" href={href(page + 1)}>Next</Link>}
      </span>
    </nav>
  );
}

export const fmtDate = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '—';
export const fmtDateTime = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '—';
