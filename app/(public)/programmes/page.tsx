import Link from 'next/link';
import { getCourses, getSite, PROGRAMME_KEY, type PublicCourse } from '@/lib/public-data';
import { pageMetadata } from '@/lib/seo/meta';
import { NEET_ENQUIRY, programmeEnquiry, telHref, whatsappHref } from '@/lib/links';
import { Crumbs } from '@/components/public/Crumbs';
import { SectionMarker } from '@/components/public/SectionMarker';
import { BatchTable } from '@/components/public/BatchTable';
import { EnquiryCTA } from '@/components/public/EnquiryCTA';
import { Icon } from '@/components/public/Icon';
import { Split } from '@/components/public/Split';

export const revalidate = 3600;
export const generateMetadata = () => pageMetadata('classes', '/programmes');

function Ask({ wa, msg, label, outline = false }: { wa?: string; msg: string; label: string; outline?: boolean }) {
  const href = whatsappHref(wa, msg);
  return (
    <a className={`btn${outline ? ' btn-outline' : ''}`} href={href ?? '/contact#enquiry'} data-track="whatsapp_click" {...(href ? { target: '_blank', rel: 'noopener' } : {})}>
      <Icon name="whatsapp" />{label}
    </a>
  );
}

export default async function Programmes() {
  const [site, courses] = await Promise.all([getSite(), getCourses()]);
  const { items } = site.programmes;
  const [school, hs, neet, ug] = items;
  const wa = site.contact.whatsapp;
  const of = (id: string): PublicCourse[] => courses.filter((c) => c.programme === PROGRAMME_KEY[id]);
  return (
    <>
      <Crumbs items={[{ name: 'Academic Programmes', path: '/programmes' }]} />
      <section className="page-head">
        <div className="container">
          <SectionMarker label="Academic programmes" />
          <Split as="h1" text={site.programmes.pageHeadline} />
          <p className="lede">{site.programmes.pageIntro}</p>
          <ol className="jump" aria-label="Programmes on this page">
            {items.map((p, i) => <li key={p.id}><a href={p.id === 'neet' ? '#neet' : `#${p.id}`}><span className="prog-n">0{i + 1}</span>{p.title}</a></li>)}
          </ol>
        </div>
      </section>

      <section className="section" id="school-programmes" aria-labelledby="school-title">
        <div className="container split">
          <div className="split-head">
            <SectionMarker n="01–02" label="School" />
            <h2 id="school-title">School classes</h2>
            <p>Subjects are listed exactly as taught. Boards, timings and fees are shared on enquiry.</p>
          </div>
          <div className="prog-detail-list">
            {[school, hs].map((p) => p && (
              <article key={p.id} id={p.id} className="prog-detail" aria-labelledby={`h-${p.id}`}>
                <p className="label">{p.eyebrow}</p>
                <h3 id={`h-${p.id}`}>{p.title}</h3>
                <ul className="subject-list" aria-label="Subjects">{p.subjects.map((s) => <li key={s}>{s}</li>)}</ul>
                <p>{p.summary}</p>
                {p.detail && <p className="muted">{p.detail}</p>}
                <BatchTable courses={of(p.id)} />
                <Ask wa={wa} msg={programmeEnquiry(`${p.title} tuition`)} label={`Ask about ${p.title}`} outline />
              </article>
            ))}
          </div>
        </div>
      </section>

      {neet && (
        <section className="section band-quiet prog-band-neet" id="neet" aria-labelledby="h-neet">
          <div className="container split">
            <div className="split-head">
              <SectionMarker n="03" label={neet.eyebrow} />
              <h2 id="h-neet">{neet.title}</h2>
              <p>{neet.level}</p>
            </div>
            <div>
              <p className="lede">{neet.summary}</p>
              {neet.detail && <p className="prog-detail-text">{neet.detail}</p>}
              <BatchTable courses={of('neet')} />
              <div className="btn-row prog-actions">
                <Ask wa={wa} msg={NEET_ENQUIRY} label="NEET enquiry" />
                <Link className="link-arrow" href="/neet"><span>More about the NEET batch</span></Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {ug && (
        <section className="section band prog-band-ug" id="undergraduate" aria-labelledby="h-ug">
          <div className="container split">
            <div className="split-head">
              <SectionMarker n="04" label={ug.eyebrow} />
              <h2 id="h-ug">{ug.title}</h2>
            </div>
            <div>
              <ul className="ug-courses" aria-label="Courses">{ug.subjects.map((s) => <li key={s}>{s}</li>)}</ul>
              <p className="lede">{ug.summary}</p>
              {ug.detail && <p className="prog-detail-text">{ug.detail}</p>}
              <p className="batch-note">Exact subjects and semester coverage for each degree are discussed on enquiry.</p>
              {ug.pending && site.todo && <p><span className="todo">{ug.pending}</span></p>}
              <BatchTable courses={of('undergraduate')} />
              <div className="btn-row prog-actions">
                <Ask wa={wa} msg={programmeEnquiry(`college-level tuition (${ug.subjects.join(', ')})`)} label="Ask about college tuition" />
                {telHref(site.contact.phone) && <a className="btn btn-outline" href={telHref(site.contact.phone)} data-track="phone_click"><Icon name="phone" />Call</a>}
              </div>
            </div>
          </div>
        </section>
      )}

      <EnquiryCTA site={site} title="Not sure which programme fits?" body="Send the student’s class or course and subject, and he will advise on the right batch." />
    </>
  );
}
