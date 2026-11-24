import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getNotes } from '@/lib/public-data';
import { pageMetadata } from '@/lib/seo/meta';
import { Crumbs } from '@/components/public/Crumbs';
import { SectionMarker } from '@/components/public/SectionMarker';

export const revalidate = 3600;
export const generateMetadata = () => pageMetadata('notes', '/notes');

export default async function Notes() {
  const notes = await getNotes();
  if (notes.length === 0) notFound(); // the section appears only once reviewed articles exist
  return (
    <section className="doc">
      <Crumbs items={[{ name: 'Notes from the Classroom', path: '/notes' }]} />
      <div className="container">
        <SectionMarker label="Notes from the Classroom" />
        <h1>Notes from the Classroom</h1>
        <p className="lede">Explanations written for students, each one reviewed before publication.</p>
        <ul className="notes-list prose">
          {notes.map((n) => (
            <li key={n.slug}><h2><Link href={`/notes/${n.slug}`}>{n.title}</Link></h2><p>{n.summary}</p></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
