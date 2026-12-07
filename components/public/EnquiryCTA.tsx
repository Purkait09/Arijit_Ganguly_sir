import Link from 'next/link';
import { ContactButtons } from './ContactButtons';
import type { Site } from '@/lib/public-data';
import { Split } from './Split';

export function EnquiryCTA({ site, title = 'Looking for academic guidance?', body = 'Get in touch to enquire about available programmes, subjects and batch arrangements.' }: { site: Site; title?: string; body?: string }) {
  return (
    <section className="band cta" aria-labelledby="cta-title">
      <div className="container cta-grid">
        <div>
          <Split as="h2" id="cta-title" text={title} />
          <p>{body}</p>
        </div>
        <div className="cta-actions">
          <p className="cta-primary"><Link className="btn" href="/contact">Contact Arijit Ganguly</Link></p>
          <ContactButtons phone={site.contact.phone} whatsapp={site.contact.whatsapp} todo={site.todo} />
        </div>
      </div>
    </section>
  );
}
