import { notFound } from 'next/navigation';
import { getSite } from '@/lib/public-data';
import { pageMetadata } from '@/lib/seo/meta';
import { Crumbs } from '@/components/public/Crumbs';
import { SectionMarker } from '@/components/public/SectionMarker';
import { Approach } from '@/components/public/Approach';
import { Photo } from '@/components/public/Photo';
import { EnquiryCTA } from '@/components/public/EnquiryCTA';
import { Split } from '@/components/public/Split';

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
      <section className="ap-head">
        <div className="container ap-grid">
          <div>
            <SectionMarker n="01" label="Teaching approach" />
            <Split as="h1" text="Understand the idea, then practise it." />
            <p className="lede">{approach.intro}</p>
          </div>
          <Photo media={photos.classroom} ratio="4-3" priority placeholder="Photograph of the actual classroom or teaching space" todo={todo} />
        </div>
      </section>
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
