import Link from 'next/link';
import { Split } from './Split';
import { Form } from './Forms';
import { telHref } from '@/lib/links';
import type { Site } from '@/lib/public-data';

/**
 * Homepage opening scene: the headline is split across the width ("Understanding first." on the
 * left, "Excellence follows." on the right) with a constellation of the five subject forms
 * between the lines. Small copy blocks are staggered underneath; a mono metadata row frames the top.
 */
export function HomeHero({ site }: { site: Site }) {
  const { hero, identity, contact, experience } = site;
  const tel = telHref(contact.phone);
  return (
    <section className="hh" aria-labelledby="hh-title">
      <div className="hh-meta label">
        <span className="bracket">{identity.tagline}</span>
        <span className="hh-meta-est">Est. {experience.years} yrs of teaching</span>
        <span className="hh-meta-place">{identity.area || identity.city}, West Bengal</span>
        <span className="hh-meta-clock" data-clock="">IST · Kolkata</span>
      </div>

      <Split as="h1" id="hh-title" className="hh-title" parts={[
        { text: hero.headline, className: 'hh-l' },
        { text: hero.headlineAccent, className: 'hh-r', em: true },
      ]} />

      <div className="hh-forms" aria-hidden="true">
        {([['orbit', 'Physics', 26, 1], ['lattice', 'Chemistry', -18, 0.8], ['helix', 'Biology', 34, 1], ['field', 'Mathematics', -22, 0.9], ['graph', 'Computer', 16, 1.1]] as const)
          .map(([kind, subject, depth, speed], k) => (
            <span key={kind} className={`hh-f hh-f${k + 1}`} style={{ ['--k' as string]: k }}>
              <Form kind={kind} depth={depth} speed={speed} />
              <span className="hh-cap label">({subject})</span>
            </span>
          ))}
      </div>

      <div className="hh-foot">
        <p className="hh-lede">{hero.lede}</p>
        <div className="hh-actions">
          <Link className="btn" href="/programmes">Explore Academic Programmes</Link>
          <Link className="link-arrow" href="/about"><span>Meet Arijit Ganguly</span></Link>
        </div>
        <p className="hh-note label">
          School · NEET · Undergraduate
          {tel && <><br /><a href={tel} data-track="phone_click">Call {contact.phone}</a></>}
        </p>
      </div>
    </section>
  );
}
