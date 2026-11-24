import '@/styles/public.css';
import Link from 'next/link';
import { getSite } from '@/lib/public-data';
import { Header } from '@/components/public/Header';
import { navItems } from '@/lib/nav';
import { Footer } from '@/components/public/Footer';
import { MobileBar } from '@/components/public/MobileBar';
import { Reveal } from '@/components/public/Reveal';
import { Analytics } from '@/components/public/Analytics';
import { JsonLd } from '@/components/public/JsonLd';
import { siteGraph } from '@/lib/seo/jsonld';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (
    <div className="public-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      {site.draft && (
        <div className="preview-bar" role="status">
          <span>Preview: showing unpublished drafts.</span>
          <Link href="/admin/preview/exit" prefetch={false}>Exit preview</Link>
        </div>
      )}
      <Header tagline={site.identity.tagline} items={navItems(site.approachVisible)} />
      <main id="main">{children}</main>
      <Footer site={site} />
      <MobileBar phone={site.contact.phone} whatsapp={site.contact.whatsapp} />
      <Reveal />
      <Analytics />
      <JsonLd data={siteGraph(site)} />
    </div>
  );
}
