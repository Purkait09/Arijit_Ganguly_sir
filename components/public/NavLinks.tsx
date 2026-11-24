'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';


export function NavLinks({ variant, items }: { variant: 'desktop' | 'mobile'; items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <ul>
      {items.map((l) => (
        <li key={l.href}>
          <Link href={l.href} className={variant === 'desktop' ? 'link-quiet' : undefined}
                aria-current={path === l.href ? 'page' : undefined}
                onClick={variant === 'mobile' ? (e) => e.currentTarget.closest('details')?.removeAttribute('open') : undefined}>
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
