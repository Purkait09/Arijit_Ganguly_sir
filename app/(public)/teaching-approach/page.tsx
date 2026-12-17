import { notFound } from 'next/navigation';
import { getSite } from '@/lib/public-data';
import { pageMetadata } from '@/lib/seo/meta';
import { Crumbs } from '@/components/public/Crumbs';
import { Approach } from '@/components/public/Approach';
import { Photo } from '@/components/public/Photo';
import { EnquiryCTA } from '@/components/public/EnquiryCTA';
import { PageHero } from '@/components/public/PageHero';

export const revalidate = 3600;
export const generateMetadata = () => pageMetadata('approach', '/teaching-approach');

export default async function TeachingApproach() {
  const site = await getSite();
  if (!site.approachVisible) notFound(); // published only once Arijit Ganguly approves the wording
  const { photos, todo, approach } = site;
  const gallery = [
    { m: photos.notes, p: 'Handwritten class notes' },
    { m: photos.materials, p: 'Books and materials used in class' },
    { m: photos.explaining, p: 'Arijit Ganguly explaining a concept' },
  ].filter((g) => g.m || todo);
  return (
    <>
      <Crumbs items={[{ name: 'Teaching Approach', path: '/teaching-approach' }]} />
      <PageHero n="01" label="Teaching approach" title="Understand the idea, then practise it." intro={approach.intro} model="surface" />
      {(photos.classroom || todo) && (
        <section className="ap-photo">
          <div className="container"><Photo media={photos.classroom} ratio="3-2" priority placeholder="Photograph of the actual classroom or teaching space" todo={todo} sizes="(min-width: 900px) 60vw, 100vw" /></div>
        </section>
      )}
      <Approach site={site} n="02" detailed showPhoto={false} />
      {gallery.length > 0 && (
        <section className="section band-quiet" aria-label="From the classroom">
          <div className="container gallery" data-reveal>
            {gallery.map((g) => <Photo key={g.p} media={g.m} ratio="1-1" placeholder={g.p} todo={todo} sizes="(min-width: 900px) 33vw, 100vw" />)}
          </div>
        </section>
      )}
      <EnquiryCTA site={site} />
    </>
  );
}
