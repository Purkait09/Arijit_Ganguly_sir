import Link from 'next/link';
import { ContactButtons } from './ContactButtons';
import type { Site } from '@/lib/public-data';
import { Split } from './Split';
import { Model, type ModelKind } from './Model';

/**
 * Closing scene on near-black: a big question, a short line and the contact actions. A page can
 * set its own WhatsApp message, primary link and 3D model (NEET uses the DNA and its NEET message).
 */
export function EnquiryCTA({ site, title = 'Looking for academic guidance?', body = 'Get in touch to enquire about available programmes, subjects and batch arrangements.',
  message, primaryHref = '/contact', primaryLabel = 'Contact Arijit Ganguly', model = 'atom' }: {
  site: Site; title?: string; body?: string; message?: string; primaryHref?: string; primaryLabel?: string; model?: ModelKind;
}) {
  return (
    <section className="band cta" aria-labelledby="cta-title">
      <div className="cta-inner">
        <Model kinds={[model]} className="cta-model" sizes="(min-width: 900px) 22vw, 40vw" />
        <p className="label cta-kicker">Enquiries</p>
        <Split as="h2" id="cta-title" text={title} />
        <div className="cta-grid">
          <p>{body}</p>
          <div className="cta-actions">
            <p className="cta-primary"><Link className="btn" href={primaryHref}>{primaryLabel}</Link></p>
            <ContactButtons phone={site.contact.phone} whatsapp={site.contact.whatsapp} todo={site.todo} {...(message ? { message } : {})} />
          </div>
        </div>
      </div>
    </section>
  );
}
