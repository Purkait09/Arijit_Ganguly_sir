import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { withRole } from '@/lib/db';
import { renderMarkdown } from '@/lib/markdown';
import { JsonLd } from '@/components/public/JsonLd';
import { Crumbs } from '@/components/public/Crumbs';
import { SectionMarker } from '@/components/public/SectionMarker';

export const revalidate = 3600;
export const dynamicParams = true;
export const generateStaticParams = async () => [];

const getNote = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  const [n] = await withRole('public', null, (tx) => tx<{ slug: string; title: string; summary: string; body_md: string; published_at: Date; reviewed_at: Date; reviewer: string | null }[]>`
    select a.slug, a.title, a.summary, a.body_md, a.published_at, a.reviewed_at, null::text as reviewer
    from notes_articles a where a.slug = ${slug} and a.status = 'published'`);
  return n ?? null;
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const n = await getNote((await params).slug);
  if (!n) return {};
  return { title: { absolute: `${n.title} | Notes from the Classroom` }, description: n.summary, alternates: { canonical: `/notes/${n.slug}` },
    openGraph: { type: 'article', title: n.title, description: n.summary, url: `/notes/${n.slug}` } };
}

export default async function Note({ params }: { params: Promise<{ slug: string }> }) {
  const n = await getNote((await params).slug);
  if (!n) notFound();
  const fmt = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <article className="doc">
      <Crumbs items={[{ name: 'Notes from the Classroom', path: '/notes' }, { name: n.title, path: `/notes/${n.slug}` }]} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Article', headline: n.title, description: n.summary,
        datePublished: n.published_at.toISOString() }} />
      <div className="container">
        <SectionMarker label="Notes from the Classroom" />
        <h1>{n.title}</h1>
        <p className="byline">Published {fmt(n.published_at)} · Reviewed {fmt(n.reviewed_at)}</p>
        <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(n.body_md) }} />
      </div>
    </article>
  );
}
