import type { MetadataRoute } from 'next';
import { getNotes, getSite } from '@/lib/public-data';

export const revalidate = 3600;

/** Canonical, publicly accessible URLs only. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL!.replace(/\/$/, '');
  const site = await getSite();
  const pages = ['', '/about', '/programmes', '/neet', ...(site.approachVisible ? ['/teaching-approach'] : []), '/faq', '/contact', '/privacy', '/terms'];
  const notes = await getNotes();
  return [
    ...pages.map((p) => ({ url: `${base}${p || '/'}`, changeFrequency: 'monthly' as const, priority: p === '' ? 1 : 0.7 })),
    ...(notes.length ? [{ url: `${base}/notes`, changeFrequency: 'weekly' as const, priority: 0.5 }] : []),
    ...notes.map((n) => ({ url: `${base}/notes/${n.slug}`, lastModified: n.published_at, priority: 0.5 })),
  ];
}
