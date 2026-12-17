import { getFaqs, getSite } from '@/lib/public-data';
import { pageMetadata } from '@/lib/seo/meta';
import { Crumbs } from '@/components/public/Crumbs';
import { FaqList } from '@/components/public/FaqList';
import { EnquiryCTA } from '@/components/public/EnquiryCTA';
import { PageHero } from '@/components/public/PageHero';

export const revalidate = 3600;
export const generateMetadata = () => pageMetadata('faq', '/faq');

export default async function Faq() {
  const [site, faqs] = await Promise.all([getSite(), getFaqs()]);
  return (
    <>
      <Crumbs items={[{ name: 'FAQs', path: '/faq' }]} />
      <PageHero label="Questions" title="Frequently asked questions" model="benzene" intro="If your question isn’t answered here, please get in touch directly." />
      <FaqList items={faqs} n="01" heading="All questions" bare todo={site.todo} />
      <EnquiryCTA site={site} />
    </>
  );
}
