import Link from 'next/link';
import type { CSSProperties } from 'react';
import { SectionMarker } from './SectionMarker';
import { Split } from './Split';
import { Form, PROGRAMME_FORM } from './Forms';
import { NEET_ENQUIRY, programmeEnquiry, whatsappHref } from '@/lib/links';
import type { Site } from '@/lib/public-data';

/**
 * Homepage programmes as a scroll-driven index: the four programmes are set in large type and,
 * as the page scrolls, an arrow moves down the list while the details of the current programme
 * show beside it (below it on phones). The section is pinned with CSS `position: sticky`, so
 * native scrolling is never taken over. Without JavaScript, or with reduced motion, it is a plain
 * list with every programme's details shown under its title.
 */
export function ProgrammeScroller({ site, n }: { site: Site; n: string }) {
  const { items, intro, headline } = site.programmes;
  const wa = site.contact.whatsapp;
  const list = items.filter(Boolean);
  const href = (id: string) => (id === 'neet' ? '/neet' : `/programmes#${id}`);
  const enquiry = (p: (typeof list)[number]) =>
    whatsappHref(wa, p.id === 'neet' ? NEET_ENQUIRY : programmeEnquiry(`${p.title} (${p.subjects.join(', ')})`)) ?? '/contact#enquiry';
  return (
    <section className="section pscroll" aria-labelledby="prog-title" data-pscroll data-active="0" style={{ '--count': list.length } as CSSProperties}>
      <div className="container section-head">
        <div>
          <SectionMarker n={n} label="Academic programmes" />
          <Split as="h2" id="prog-title" text={headline} />
        </div>
        <p className="muted">{intro}</p>
      </div>
      <div className="pscroll-track">
        <div className="pscroll-pin container">
          <ol className="pscroll-list">
            {list.map((p, i) => (
              <li key={p.id} className={`pscroll-item${i === 0 ? ' is-active' : ''}`} data-i={i} style={{ '--row': i + 1, '--d': i } as CSSProperties}>
                <h3 className="pscroll-title">
                  <Link href={href(p.id)}><span className="pscroll-arrow" aria-hidden="true">→</span>{p.title}</Link>
                </h3>
                <div className="pscroll-panel">
                  <p className="pscroll-n label"><span className="pill">0{i + 1}</span>{p.eyebrow}</p>
                  <ul className="pills" aria-label="Subjects">
                    {p.subjects.map((s) => <li key={s}>{s}</li>)}
                  </ul>
                  <p className="pscroll-summary">{p.summary}</p>
                  <div className="btn-row">
                    <a className="btn" href={enquiry(p)} data-track="whatsapp_click" {...(wa ? { target: '_blank', rel: 'noopener' } : {})}>
                      {p.id === 'neet' ? 'NEET enquiry' : 'Ask on WhatsApp'}
                    </a>
                    <Link className="link-arrow" href={href(p.id)}><span>Details</span></Link>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div className="pscroll-forms" aria-hidden="true">
            {list.map((p, i) => <Form key={p.id} kind={PROGRAMME_FORM[p.id] ?? 'orbit'} className={`pscroll-form pf-${i}`} speed={0.9} />)}
          </div>
          <div className="pscroll-meter" aria-hidden="true"><span /></div>
        </div>
      </div>
      <div className="container">
        <p className="more"><Link className="link-arrow" href="/programmes"><span>All programmes and batch details</span></Link></p>
      </div>
    </section>
  );
}
