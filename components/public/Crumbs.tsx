import Link from 'next/link';
import { JsonLd } from './JsonLd';
import { breadcrumbs } from '@/lib/seo/jsonld';

/** Visible breadcrumb trail + matching BreadcrumbList JSON-LD (one source, so they never disagree). */
export function Crumbs({ items }: { items: { name: string; path: string }[] }) {
  const all = [{ name: 'Home', path: '/' }, ...items];
  return (
    <>
      <JsonLd data={breadcrumbs(items)} />
      <nav aria-label="Breadcrumb" className="crumbs container">
        <ol>
          {all.map((c, i) => (
            <li key={c.path}>
              {i < all.length - 1 ? <Link href={c.path}>{c.name}</Link> : <span aria-current="page">{c.name}</span>}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
