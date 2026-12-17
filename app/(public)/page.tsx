import { getFaqs, getSite, getTestimonials } from '@/lib/public-data';
import { pageMetadata } from '@/lib/seo/meta';
import { HomeHero } from '@/components/public/HomeHero';
import { Experience } from '@/components/public/Experience';
import { ProgrammeScroller } from '@/components/public/ProgrammeScroller';
import { Approach } from '@/components/public/Approach';
import { Credentials } from '@/components/public/Credentials';
import { Testimonials } from '@/components/public/Testimonials';
import { FaqList } from '@/components/public/FaqList';
import { EnquiryCTA } from '@/components/public/EnquiryCTA';

export const revalidate = 3600;
export const generateMetadata = () => pageMetadata('home', '/');

export default async function Home() {
  const [site, faqs, testimonials] = await Promise.all([getSite(), getFaqs(), getTestimonials()]);
  const homeFaqs = faqs.filter((f) => f.show_on_home).slice(0, 5);
  let n = 0;
  const next = () => String(++n).padStart(2, '0');
  return (
    <>
      <HomeHero site={site} />
      <Experience years={site.experience.years} headline={site.experience.headline} statement={site.experience.statement} portrait={site.photos.portrait} />
      <ProgrammeScroller site={site} n={next()} />
      {site.approachVisible && <Approach site={site} n={next()} />}
      <Credentials site={site} n={next()} showIntro />
      {testimonials.length > 0 && <Testimonials items={testimonials} n={next()} />}
      <FaqList items={homeFaqs.length ? homeFaqs : faqs.slice(0, 5)} n={next()} showAllLink={faqs.length > 0} todo={site.todo} />
      <EnquiryCTA site={site} />
    </>
  );
}
