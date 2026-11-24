import Link from 'next/link';
import { Photo } from './Photo';
import type { Site } from '@/lib/public-data';

export function Hero({ site }: { site: Site }) {
  const { hero, identity, todo, photos } = site;
  const creds = ['M.Sc.', 'B.Ed.', 'PGD in Software Engineering'];
  return (
    <section className="hero">
      <div className="container hero-grid">
        <div>
          <p className="label kicker">
            {identity.tagline} · {identity.area || identity.city}
          </p>
          <h1>{hero.headline}<br /><em>{hero.headlineAccent}</em></h1>
          <p className="lede">{hero.lede}</p>
          <p className="hero-creds" aria-label="Qualifications">
            {creds.map((c, i) => <span className="cred" key={c}>{c}{i < creds.length - 1 && <span className="dot" aria-hidden="true">·</span>}</span>)}
          </p>
          <div className="btn-row actions">
            <Link className="btn" href="/programmes">Explore Academic Programmes</Link>
            <Link className="link-arrow" href="/about"><span>Meet Arijit Ganguly Sir</span></Link>
          </div>
        </div>
        <Photo media={photos.portrait} placeholder="Professional portrait of Arijit Sir, in a teaching setting"
               caption="Arijit Ganguly — M.Sc., B.Ed." monogram priority todo={todo} sizes="(min-width: 1200px) 400px, (min-width: 900px) 34vw, 90vw" />
      </div>
    </section>
  );
}
