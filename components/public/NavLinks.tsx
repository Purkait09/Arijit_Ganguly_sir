'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function NavLinks({ variant, items }: { variant: 'desktop' | 'mobile'; items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <ul>
      {items.map((l, i) => (
        <li key={l.href}>
          <Link href={l.href} className={variant === 'desktop' ? 'link-quiet' : 'menu-link'}
                aria-current={path === l.href ? 'page' : undefined}
                onClick={variant === 'mobile' ? (e) => e.currentTarget.closest('details')?.removeAttribute('open') : undefined}>
            {variant === 'mobile' && <span className="menu-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>}
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
