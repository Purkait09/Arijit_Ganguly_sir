import Link from 'next/link';
import { Wordmark } from './Wordmark';
import { T } from './T';
import { Address } from './Address';
import { FOOTER_EXTRA, navItems } from '@/lib/nav';
import { directionsHref, telHref } from '@/lib/links';
import type { Site } from '@/lib/public-data';

export function Footer({ site }: { site: Site }) {
  const { contact: c, identity: id, todo, experience } = site;

  return (
    <footer className="site-footer">
      <div className="container ftr-grid">
        <div className="ftr-intro">
          <Wordmark tagline={id.tagline} onSlate />
          <p>M.Sc. · B.Ed. · PGD in Software Engineering<br />{experience.years} years of teaching experience</p>
        </div>
        <nav aria-label="Footer">
          <p className="label">Pages</p>
          <ul>{[...navItems(site.approachVisible), ...FOOTER_EXTRA].map((l) => <li key={l.href}><Link className="link-quiet" href={l.href}>{l.label}</Link></li>)}</ul>
        </nav>
        <div>
          <p className="label">Contact</p>
          <Address site={site} />
          {directionsHref(c) && <p className="ftr-tel"><a href={directionsHref(c)} target="_blank" rel="noopener" data-track="map_click">Get directions ↗</a></p>}
          {c.phone && <p className="ftr-tel"><a href={telHref(c.phone)} data-track="phone_click">{c.phone}</a></p>}
          {(c.hours || todo) && <p className="ftr-hours"><T v={c.hours} label="Contact hours" todo={todo} /></p>}
        </div>
      </div>
      <div className="container ftr-mark" aria-hidden="true" data-split>{[...'Arijit Ganguly'].map((c, i) => <span className="sc" key={i} style={{ ['--i' as string]: i }}>{c === ' ' ? '\u00a0' : c}</span>)}</div>
      <div className="container ftr-base">
        <p>© {new Date().getFullYear()} Arijit Ganguly · {id.area || id.city}</p>
        <nav aria-label="Legal">
          <Link className="link-quiet" href="/privacy">Privacy policy</Link>
          <Link className="link-quiet" href="/terms">Terms</Link>
          <a className="link-quiet bracket" href="#top">Back to top</a>
        </nav>
      </div>
    </footer>
  );
}
