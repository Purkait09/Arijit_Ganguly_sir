import { getCourses, getSite } from '@/lib/public-data';
import { pageMetadata } from '@/lib/seo/meta';
import { Crumbs } from '@/components/public/Crumbs';
import { SectionMarker } from '@/components/public/SectionMarker';
import { EnquiryForm } from '@/components/public/EnquiryForm';
import { ContactButtons } from '@/components/public/ContactButtons';
import { MapEmbed } from '@/components/public/MapEmbed';
import { T } from '@/components/public/T';
import { Address } from '@/components/public/Address';
import { directionsHref, telHref } from '@/lib/links';
import { Icon } from '@/components/public/Icon';
import { Split } from '@/components/public/Split';

export const revalidate = 3600;
export const generateMetadata = () => pageMetadata('contact', '/contact');

export default async function Contact() {
  const [site, courses] = await Promise.all([getSite(), getCourses()]);
  const { contact: c, todo } = site;
  const programmes = site.programmes.items.map((p) => ({ id: p.id, title: p.title }));
  void courses;
  return (
    <>
      <Crumbs items={[{ name: 'Contact & Admissions', path: '/contact' }]} />
      <section className="page-head">
        <div className="container">
          <SectionMarker n="01" label="Contact & admissions" />
          <Split as="h1" text="Get in touch." />
          <p className="lede">For enquiries about classes, subjects, NEET preparation and undergraduate tuition, contact Arijit Ganguly using the details below.</p>
        </div>
      </section>
      <section className="contact-body" id="enquiry">
        <div className="container contact-grid">
          <div className="contact-form-col">
            <h2 className="visually-hidden">Enquiry form</h2>
            <EnquiryForm programmes={programmes} whatsapp={c.whatsapp} />
          </div>
          <aside className="contact-details" aria-labelledby="details-title">
            <h2 id="details-title" className="label">Centre details</h2>
            <dl className="kv">
              <div><dt>Address</dt><dd><Address site={site} />{!c.postalCode && todo && <span className="todo">PIN code</span>}</dd></div>
              {(c.phone || todo) && <div><dt>Phone</dt><dd><T v={c.phone} label="Phone number" todo={todo}><a href={telHref(c.phone)} data-track="phone_click">{c.phone}</a></T></dd></div>}
              {(c.hours || todo) && <div><dt>Contact hours</dt><dd><T v={c.hours} label="Contact hours" todo={todo} /></dd></div>}
              {c.email && <div><dt>Email</dt><dd><a href={`mailto:${c.email}`}>{c.email}</a></dd></div>}
            </dl>
            <ContactButtons phone={c.phone} whatsapp={c.whatsapp} todo={todo} />
            {directionsHref(c) && (
              <p className="directions"><a className="btn btn-outline" href={directionsHref(c)} target="_blank" rel="noopener" data-track="map_click"><Icon name="pin" />Get Directions</a></p>
            )}
          </aside>
        </div>
      </section>
      {(c.mapEmbedUrl || c.mapLink || todo) && (
        <section className="map-section">
          <div className="container">
            <h2 className="label">Location</h2>
            <MapEmbed src={c.mapEmbedUrl} link={c.mapLink} todo={todo} />
            {!c.mapEmbedUrl && todo && <p className="hint-public">The exact map pin will be added once it is verified on Google Maps.</p>}
          </div>
        </section>
      )}
    </>
  );
}
