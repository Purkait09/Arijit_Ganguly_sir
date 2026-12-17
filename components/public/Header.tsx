import Link from 'next/link';
import { Wordmark } from './Wordmark';
import { NavLinks } from './NavLinks';

/**
 * Floating pill navigation. On small screens the menu is a <details> element that opens a
 * full-screen panel, so it works without JavaScript.
 */
export function Header({ tagline, items }: { tagline: string; items: { href: string; label: string }[] }) {
  return (
    <header className="site-header">
      <div className="hdr-bar">
        <Wordmark tagline={tagline} />
        <nav aria-label="Main" className="hdr-nav"><NavLinks variant="desktop" items={items} /></nav>
        <Link className="btn hdr-cta" href="/contact#enquiry">Enquire<span className="hdr-cta-long">{'\u00a0'}about classes</span></Link>
        <details className="hdr-mobile">
          <summary aria-label="Menu"><span className="burger" aria-hidden="true" /><span className="hdr-menu-t" aria-hidden="true" /></summary>
          <div className="hdr-panel">
            <nav aria-label="Main menu">
              <NavLinks variant="mobile" items={items} />
            </nav>
            <div className="hdr-panel-foot">
              <Link className="btn" href="/contact#enquiry">Enquire about classes</Link>
              <p className="label">Dakshineswar · West Bengal</p>
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
