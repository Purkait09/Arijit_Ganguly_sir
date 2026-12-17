import Link from 'next/link';
import { T } from './T';
import { Address } from './Address';
import { FOOTER_EXTRA, navItems } from '@/lib/nav';
import { directionsHref, telHref } from '@/lib/links';
import type { Site } from '@/lib/public-data';

export function Footer({ site }: { site: Site }) {
  const { contact: c, identity: id, todo, experience } = site;
  return (
    <footer className="site-footer">
      <div className="ftr-inner">
        <div className="ftr-meta label">
          <span className="bracket">{id.tagline}</span>
          <span><span data-clock="">IST · Kolkata</span></span>
          <span>{id.area || id.city}, West Bengal</span>
        </div>
        <div className="ftr-grid">
          <div className="ftr-intro">
            <p className="ftr-statement">M.Sc. · B.Ed. · PGD in Software Engineering. {experience.years} years of teaching experience.</p>
          </div>
          <nav aria-label="Footer">
            <p className="label">Pages</p>
            <ul>{[...navItems(site.approachVisible), ...FOOTER_EXTRA].map((l) => <li key={l.href}><Link className="link-quiet" href={l.href}>{l.label}</Link></li>)}</ul>
          </nav>
          <div>
            <p className="label">Contact</p>
            <Address site={site} />
            {c.phone && <p className="ftr-tel"><a href={telHref(c.phone)} data-track="phone_click">{c.phone}</a></p>}
            {directionsHref(c) && <p className="ftr-tel"><a href={directionsHref(c)} target="_blank" rel="noopener" data-track="map_click">Get directions ↗</a></p>}
            {(c.hours || todo) && <p className="ftr-hours"><T v={c.hours} label="Contact hours" todo={todo} /></p>}
          </div>
        </div>
        <div className="ftr-mark" aria-hidden="true" data-split>{[...'Arijit Ganguly'].map((ch, i) => <span className="sc" key={i} style={{ ['--i' as string]: i }}>{ch === ' ' ? '\u00a0' : ch}</span>)}</div>
        <div className="ftr-base">
          <p>© {new Date().getFullYear()} Arijit Ganguly · {id.area || id.city}</p>
          <nav aria-label="Legal">
            <Link className="link-quiet" href="/privacy">Privacy policy</Link>
            <Link className="link-quiet" href="/terms">Terms</Link>
            <a className="link-quiet" href="#top">Back to top ↑</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
