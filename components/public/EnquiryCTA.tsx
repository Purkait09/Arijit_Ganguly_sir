import Link from 'next/link';
import { ContactButtons } from './ContactButtons';
import type { Site } from '@/lib/public-data';
import { Split } from './Split';
import { Form, type FormKind } from './Forms';

/**
 * Closing scene on near-black: a big question, a short line and the contact actions. A page can
 * set its own WhatsApp message, primary link and drawing (NEET uses the helix and its NEET message).
 */
export function EnquiryCTA({ site, title = 'Looking for academic guidance?', body = 'Get in touch to enquire about available programmes, subjects and batch arrangements.',
  message, primaryHref = '/contact', primaryLabel = 'Contact Arijit Ganguly', form = 'orbit' }: {
  site: Site; title?: string; body?: string; message?: string; primaryHref?: string; primaryLabel?: string; form?: FormKind;
}) {
  return (
    <section className="band cta" aria-labelledby="cta-title">
      <div className="cta-inner">
        <Form kind={form} className="cta-form" depth={14} speed={0.7} />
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
