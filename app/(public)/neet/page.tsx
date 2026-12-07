import Link from 'next/link';
import { getCourses, getSite } from '@/lib/public-data';
import { pageMetadata } from '@/lib/seo/meta';
import { NEET_ENQUIRY, telHref, whatsappHref } from '@/lib/links';
import { Crumbs } from '@/components/public/Crumbs';
import { SectionMarker } from '@/components/public/SectionMarker';
import { BatchTable } from '@/components/public/BatchTable';
import { Icon } from '@/components/public/Icon';
import { Split } from '@/components/public/Split';

export const revalidate = 3600;
export const generateMetadata = () => pageMetadata('neet', '/neet');

export default async function Neet() {
  const [site, courses] = await Promise.all([getSite(), getCourses()]);
  const neet = site.programmes.items.find((p) => p.id === 'neet');
  const wa = whatsappHref(site.contact.whatsapp, NEET_ENQUIRY);
  const tel = telHref(site.contact.phone);
  return (
    <>
      <Crumbs items={[{ name: 'NEET Preparation', path: '/neet' }]} />
      <section className="page-head neet-head">
        <div className="container">
          <SectionMarker label="Medical entrance" />
          <Split as="h1" text="NEET Preparation" />
          <p className="lede">A separate batch for students preparing for the National Eligibility cum Entrance Test, with the teaching centred on Biology.</p>
          <div className="btn-row neet-actions">
            <a className="btn" href={wa ?? '/contact?programme=neet#enquiry'} data-track="whatsapp_click" {...(wa ? { target: '_blank', rel: 'noopener' } : {})}><Icon name="whatsapp" />NEET enquiry on WhatsApp</a>
            {tel && <a className="btn btn-outline" href={tel} data-track="phone_click"><Icon name="phone" />Call {site.contact.phone}</a>}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="neet-about">
        <div className="container split">
          <div className="split-head">
            <SectionMarker n="01" label="The batch" />
            <h2 id="neet-about">A dedicated NEET batch</h2>
          </div>
          <div className="prose">
            <p className="lede">{neet?.summary}</p>
            {neet?.detail && <p>{neet.detail}</p>}
            <h3>Batch timings and availability</h3>
            <BatchTable courses={courses.filter((c) => c.programme === 'neet')} />
          </div>
        </div>
      </section>

      <section className="section band-quiet" aria-labelledby="neet-teacher">
        <div className="container split">
          <div className="split-head">
            <SectionMarker n="02" label="Taught by" />
            <h2 id="neet-teacher">Arijit Ganguly</h2>
          </div>
          <div>
            <ul className="neet-creds">
              <li><strong>M.Sc.</strong> · Master of Science</li>
              <li><strong>Former Research Assistant</strong> · NICED, Indian Council of Medical Research</li>
              <li><strong>B.Ed.</strong> · BSAEU (formerly WBUTTEPA)</li>
              <li><strong>{site.experience.years} years</strong> of teaching experience</li>
            </ul>
            <p className="more"><Link className="link-arrow" href="/about"><span>About Arijit Ganguly</span></Link></p>
          </div>
        </div>
      </section>

      <section className="band cta" aria-labelledby="neet-cta">
        <div className="container cta-grid">
          <div>
            <h2 id="neet-cta">Ask about the NEET batch</h2>
            <p>Share the student’s current class and the year they plan to appear for NEET. He will reply with batch timings and availability.</p>
          </div>
          <div className="cta-actions">
            <div className="btn-row">
              <a className="btn" href={wa ?? '/contact?programme=neet#enquiry'} data-track="whatsapp_click" {...(wa ? { target: '_blank', rel: 'noopener' } : {})}><Icon name="whatsapp" />WhatsApp</a>
              {tel && <a className="btn btn-outline" href={tel} data-track="phone_click"><Icon name="phone" />Call Now</a>}
            </div>
            <Link className="link-quiet more-link" href="/contact?programme=neet#enquiry">Or send a written enquiry →</Link>
          </div>
        </div>
      </section>
    </>
  );
}
