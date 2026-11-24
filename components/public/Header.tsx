import Link from 'next/link';
import { Wordmark } from './Wordmark';
import { NavLinks } from './NavLinks';

export function Header({ tagline, items }: { tagline: string; items: { href: string; label: string }[] }) {
  return (
    <header className="site-header">
      <div className="container hdr-bar">
        <Wordmark tagline={tagline} />
        <nav aria-label="Main" className="hdr-nav"><NavLinks variant="desktop" items={items} /></nav>
        <Link className="btn hdr-cta" href="/contact#enquiry">Enquire About Classes</Link>
        <details className="hdr-mobile">
          <summary aria-label="Menu"><span className="burger" aria-hidden="true" /><span aria-hidden="true">Menu</span></summary>
          <nav aria-label="Main menu" className="hdr-panel">
            <NavLinks variant="mobile" items={items} />
            <Link className="btn" href="/contact#enquiry">Enquire About Classes</Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
