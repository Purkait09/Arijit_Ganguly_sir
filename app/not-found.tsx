import '@/styles/public-tokens.css';
import '@/styles/public.css';
import Link from 'next/link';
import { Header } from '@/components/public/Header';
import { FOOTER_EXTRA, navItems } from '@/lib/nav';
import { getSite } from '@/lib/public-data';

export const metadata = { title: 'Page not found · Arijit Ganguly', robots: { index: false } };

export default async function NotFound() {
  // Same published navigation as every other page: no link to the teaching-approach page until it is approved.
  const approachVisible = await getSite().then((s) => s.approachVisible).catch(() => false);
  const items = navItems(approachVisible);
  const links = [...items, ...FOOTER_EXTRA];
  return (
    <div className="public-shell">
      <Header tagline="Academic Tuition" items={items} />
      <main id="main" className="doc nf">
        <div className="container">
          <p className="label">Error 404</p>
          <h1>That page could not be found.</h1>
          <p className="lede nf-lede">The page may have moved. These links lead to every section of the site.</p>
          <ul className="nf-links">
            {links.map((l, i) => (
              <li key={l.href}>
                <Link className="menu-link" href={l.href}><span className="menu-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
