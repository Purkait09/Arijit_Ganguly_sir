'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { keepAlive } from '@/lib/actions/session';
import { logout } from '@/lib/actions/auth';

type Nav = { group: string; items: { href: string; label: string; count?: number }[] }[];

const IDLE_MS = 15 * 60_000;
const WARN_MS = 2 * 60_000;

export function Shell({ nav, name, role, children }: { nav: Nav; name: string; role: string; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState(IDLE_MS);
  const last = useRef(Date.now());

  useEffect(() => { last.current = Date.now(); setOpen(false); }, [path]);
  useEffect(() => {
    const onSubmit = () => { last.current = Date.now(); };
    document.addEventListener('submit', onSubmit, true);
    const t = setInterval(() => {
      const remaining = IDLE_MS - (Date.now() - last.current);
      setLeft(remaining);
      if (remaining <= 0) window.location.href = '/admin/login?expired=1';
    }, 5000);
    return () => { clearInterval(t); document.removeEventListener('submit', onSubmit, true); };
  }, []);

  const stay = async () => {
    if (await keepAlive()) { last.current = Date.now(); setLeft(IDLE_MS); }
    else window.location.href = '/admin/login?expired=1';
  };
  const isCurrent = (href: string) => (href === '/admin' ? path === '/admin' : path.startsWith(href));

  return (
    <div className="adm-shell">
      <div className="adm-mobile-top">
        <span>Admin</span>
        <button type="button" aria-expanded={open} aria-controls="adm-side" onClick={() => setOpen((v) => !v)}>Menu</button>
      </div>
      <aside id="adm-side" className={`adm-side${open ? ' open' : ''}`}>
        <div className="adm-brand"><span className="wm-name">Arijit Ganguly</span><span className="wm-sub">Administration</span></div>
        <nav aria-label="Admin">
          <ul className="adm-nav">
            {nav.map((g) => (
              <li key={g.group}>
                <div className="grp">{g.group}</div>
                <ul className="adm-nav">
                  {g.items.map((i) => (
                    <li key={i.href}>
                      <Link href={i.href} aria-current={isCurrent(i.href) ? 'page' : undefined}>
                        {i.label}{!!i.count && <span className="count" aria-label={`${i.count} new`}>{i.count}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </nav>
        <div className="adm-user">
          <strong>{name}</strong>{role}
          <form action={logout}><button type="submit">Sign out</button></form>
          <p><a href="/" className="link-quiet" target="_blank" rel="noopener">View website ↗</a></p>
        </div>
      </aside>
      <main className="adm-main" id="main">{children}</main>
      {left <= WARN_MS && left > 0 && (
        <div className="timeout-note msg msg-info" role="alertdialog" aria-live="assertive" aria-label="Session expiring">
          <p>For security, you will be signed out in about {Math.max(1, Math.ceil(left / 60_000))} minute{left > 60_000 ? 's' : ''} because of inactivity.</p>
          <p className="actions-row"><button type="button" className="btn btn-sm" onClick={stay}>Stay signed in</button></p>
        </div>
      )}
    </div>
  );
}
