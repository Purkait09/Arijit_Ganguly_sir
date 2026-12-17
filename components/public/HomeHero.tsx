import Link from 'next/link';
import { Split } from './Split';
import { Model } from './Model';
import { telHref } from '@/lib/links';
import type { Site } from '@/lib/public-data';

/**
 * Homepage opening scene: the headline is split across the width ("Understanding first." on the
 * left, "Excellence follows." on the right) with one large 3D centrepiece between the lines that
 * cycles through the five subjects. Small copy blocks are staggered underneath; a mono metadata
 * row frames the top.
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

      <Model kinds={['atom', 'benzene', 'dna', 'surface', 'chip']} mode="cycle" labels priority className="hh-model"
             sizes="(min-width: 900px) min(30vw, 460px), 290px" />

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
