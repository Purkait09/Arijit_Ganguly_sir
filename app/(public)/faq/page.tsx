import { getFaqs, getSite } from '@/lib/public-data';
import { pageMetadata } from '@/lib/seo/meta';
import { Crumbs } from '@/components/public/Crumbs';
import { FaqList } from '@/components/public/FaqList';
import { EnquiryCTA } from '@/components/public/EnquiryCTA';

export const revalidate = 3600;
export const generateMetadata = () => pageMetadata('faq', '/faq');

export default async function Faq() {
  const [site, faqs] = await Promise.all([getSite(), getFaqs()]);
  return (
    <>
      <Crumbs items={[{ name: 'FAQs', path: '/faq' }]} />
      <div className="faq-page"><FaqList items={faqs} n="01" headingLevel={1} todo={site.todo} /></div>
      <EnquiryCTA site={site} />
    </>
  );
}
