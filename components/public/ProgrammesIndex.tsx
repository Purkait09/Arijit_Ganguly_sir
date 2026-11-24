import Link from 'next/link';
import { SectionMarker } from './SectionMarker';
import { NEET_ENQUIRY, programmeEnquiry, whatsappHref } from '@/lib/links';
import type { Site } from '@/lib/public-data';

/**
 * Homepage overview of the four programmes. School classes read as a quiet editorial list;
 * NEET and undergraduate tuition — different audiences — get their own framed subsections.
 */
export function ProgrammesIndex({ site, n }: { site: Site; n: string }) {
  const { items, intro } = site.programmes;
  const [school, hs, neet, ug] = items;
  const wa = site.contact.whatsapp;
  return (
    <section className="section prog" aria-labelledby="prog-title">
      <div className="container">
        <div className="section-head">
          <div>
            <SectionMarker n={n} label="Academic programmes" />
            <h2 id="prog-title">{site.programmes.headline}</h2>
          </div>
          <p className="muted">{intro}</p>
        </div>
        <div className="prog-grid">
          <div className="prog-school">
            <p className="label prog-group">School</p>
            <ol className="prog-list">
              {[school, hs].map((p, i) => p && (
                <li key={p.id}>
                  <span className="prog-n" aria-hidden="true">0{i + 1}</span>
                  <div>
                    <p className="label">{p.eyebrow}</p>
                    <h3><Link href={`/programmes#${p.id}`}>{p.title}</Link></h3>
                    <p className="prog-subjects">{p.subjects.join(' · ')}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="prog-beyond">
            <p className="label prog-group">Beyond school</p>
            {neet && (
              <article className="prog-feature prog-neet" aria-labelledby="pf-neet">
                <p className="label"><span className="prog-n" aria-hidden="true">03</span>{neet.eyebrow}</p>
                <h3 id="pf-neet">{neet.title}</h3>
                <p>{neet.summary}</p>
                <div className="btn-row">
                  <a className="btn" href={whatsappHref(wa, NEET_ENQUIRY) ?? '/contact#enquiry'} data-track="whatsapp_click" {...(wa ? { target: '_blank', rel: 'noopener' } : {})}>NEET enquiry</a>
                  <Link className="link-arrow" href="/neet"><span>About the NEET batch</span></Link>
                </div>
              </article>
            )}
            {ug && (
              <article className="prog-feature prog-ug" aria-labelledby="pf-ug">
                <p className="label"><span className="prog-n" aria-hidden="true">04</span>{ug.eyebrow}</p>
                <h3 id="pf-ug">{ug.title}</h3>
                <p className="prog-subjects">{ug.subjects.join(' · ')}</p>
                <p>{ug.summary}</p>
                <div className="btn-row">
                  <a className="btn btn-outline" href={whatsappHref(wa, programmeEnquiry(`college-level tuition (${ug.subjects.join(', ')})`)) ?? '/contact#enquiry'} data-track="whatsapp_click" {...(wa ? { target: '_blank', rel: 'noopener' } : {})}>Ask about college tuition</a>
                  <Link className="link-arrow" href="/programmes#undergraduate"><span>Details</span></Link>
                </div>
              </article>
            )}
          </div>
        </div>
        <p className="more"><Link className="link-arrow" href="/programmes"><span>All programmes and batch details</span></Link></p>
      </div>
    </section>
  );
}
