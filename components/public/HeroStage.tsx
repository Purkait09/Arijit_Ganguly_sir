import Image from 'next/image';
import Link from 'next/link';
import { StageClock } from './StageClock';
import { telHref } from '@/lib/links';
import type { Site } from '@/lib/public-data';
import { Split } from './Split';

const TONE: Record<string, string> = { school: 'cover--cream', 'higher-secondary': 'cover--sage', neet: 'cover--terracotta', undergraduate: 'cover--slate' };

/**
 * Homepage opening: a dark framed "stage". The four programmes are set as fanned book-cover
 * cards around Arijit Ganguly's portrait, with small mono labels in the corners. Decorative motion is
 * limited to hover, and disabled for reduced motion.
 */
export function HeroStage({ site }: { site: Site }) {
  const { hero, identity, photos, programmes, contact, experience } = site;
  const [school, hs, neet, ug] = programmes.items;
  const fan = [
    { p: school, pos: -2 }, { p: hs, pos: -1 }, null, { p: neet, pos: 1 }, { p: ug, pos: 2 },
  ];
  const tel = telHref(contact.phone);
  return (
    <section className="stage" aria-labelledby="stage-title">
      <div className="stage-screen">
        <div className="stage-row stage-top label">
          <span className="bracket">{identity.tagline}</span>
          <span className="stage-est">Est. {experience.years} yrs of teaching</span>
          <span>{identity.area || identity.city}<span className="stage-region">, West Bengal</span></span>
        </div>

        <div className="fan" role="list" aria-label="Academic programmes">
          {fan.map((f, i) => f === null ? (
            <div key="portrait" className="cover cover--portrait" style={{ ['--pos' as string]: 0 }} role="listitem">
              {photos.portrait && <Image src={photos.portrait.url} alt={photos.portrait.alt} fill priority quality={70}
                sizes="(min-width: 900px) 300px, 46vw" />}
              <span className="cover-cap label">Arijit Ganguly · M.Sc., B.Ed.</span>
            </div>
          ) : f.p && (
            <Link key={f.p.id} href={f.p.id === 'neet' ? '/neet' : `/programmes#${f.p.id}`}
                  className={`cover ${TONE[f.p.id]}${Math.abs(f.pos) === 2 ? ' cover--outer' : ''}`} style={{ ['--pos' as string]: f.pos }} role="listitem">
              <span className="cover-top label"><span>Vol. 0{i < 2 ? i + 1 : i}</span><span>AGS</span></span>
              <span className="cover-eyebrow label">{f.p.eyebrow}</span>
              <span className="cover-title">{f.p.title}</span>
              <span className="cover-subjects label">{f.p.subjects.join(' · ')}</span>
            </Link>
          ))}
        </div>

        <p className="fan-hint label" aria-hidden="true">Swipe for programmes →</p>

        <div className="stage-copy">
          <Split as="h1" id="stage-title" parts={[{ text: hero.headline }, { text: hero.headlineAccent, em: true }]} />
          <p className="stage-lede">{hero.lede}</p>
          <div className="btn-row stage-actions">
            <Link className="btn btn-stage" href="/programmes">Explore Academic Programmes</Link>
            <Link className="link-arrow stage-link" href="/about"><span>Meet Arijit Ganguly</span></Link>
          </div>
        </div>

        <div className="stage-row stage-bottom label">
          <StageClock />
          <span className="stage-mid">School · NEET · Undergraduate</span>
          {tel ? <a href={tel} data-track="phone_click">Call {contact.phone}</a> : <Link href="/contact">Contact</Link>}
        </div>
      </div>
    </section>
  );
}
