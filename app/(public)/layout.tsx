import '@/styles/public-tokens.css';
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

const MOTION_BOOT =
  "(function(h){if(!window.matchMedia||matchMedia('(prefers-reduced-motion: reduce)').matches)return;h.classList.add('motion');" +
  "setTimeout(function(){if(!h.classList.contains('motion-ready'))h.classList.remove('motion')},2500)})(document.documentElement)";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (
    <div className="public-shell">
      {/* Hide animated elements before first paint; motion.js reveals them. If it never loads, the
          fallback timer shows everything again. Kept by the static export (data-static-keep). */}
      <script data-static-keep dangerouslySetInnerHTML={{ __html: MOTION_BOOT }} />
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
      <div className="ruler" aria-hidden="true" />
      <Reveal />
      <script src="/motion.js?v=2" defer data-static-keep />
      <script type="module" src="/models.js?v=1" data-static-keep />
      <Analytics />
      <JsonLd data={siteGraph(site)} />
    </div>
  );
}
