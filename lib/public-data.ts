import 'server-only';
import { cache } from 'react';
import { draftMode } from 'next/headers';
import { withRole } from './db';
import { getContent } from './content';
import { getSettings } from './settings';
import { currentUser, hasPermission } from './auth/current';
import { mediaUrl } from './media/url';
import { isProduction, showPlaceholders } from './env';
import { showApproach } from './visibility';

export interface PublicMedia { url: string; width: number; height: number; alt: string }
export interface PublicBatch { id: string; name: string; schedule: string; mode: string; groupType: string; capacity: number | null; availability: string; startDate: string | null }
export interface PublicCourse {
  id: string; programme: string; classLevel: string; board: string; subjects: string[]; description: string; syllabus: string;
  language: string; feeNote: string; batches: PublicBatch[];
}

/** Preview of drafts is honoured only for a signed-in staff member with content:edit. */
export const isPreview = cache(async (): Promise<boolean> => {
  if (!(await draftMode()).isEnabled) return false;
  const u = await currentUser();
  return !!u && u.mfaPassed && (await hasPermission(u, 'content:edit'));
});

export const getSite = cache(async () => {
  const draft = await isPreview();
  const [identity, contact, hero, experience, credentials, about, approach, photos, seo, settings, programmes] = await Promise.all([
    getContent('site.identity', draft), getContent('site.contact', draft), getContent('home.hero', draft),
    getContent('home.experience', draft), getContent('about.credentials', draft), getContent('about.main', draft),
    getContent('approach.main', draft), getContent('site.photos', draft), getContent('seo.pages', draft), getSettings(),
    getContent('programmes.main', draft),
  ]);
  const ids = Object.values(photos).filter(Boolean) as string[];
  const mediaRows = ids.length
    ? await withRole('public', null, (tx) => tx<{ id: string; storage_key: string; width: number; height: number; alt: string }[]>`
        select id, storage_key, width, height, alt from media where id = any(${ids}::uuid[])`)
    : [];
  const media = (id?: string): PublicMedia | undefined => {
    const m = mediaRows.find((r) => r.id === id);
    return m ? { url: mediaUrl(m.storage_key), width: m.width, height: m.height, alt: m.alt } : undefined;
  };
  return {
    draft,
    todo: showPlaceholders(),
    approachVisible: showApproach(approach.confirmedBySir, isProduction()),
    identity, contact, hero, experience, credentials, about, approach, seo, settings, programmes,
    photos: {
      portrait: media(photos.portrait) ?? DEFAULT_PORTRAIT, classroom: media(photos.classroom), explaining: media(photos.explaining),
      notes: media(photos.notes), materials: media(photos.materials), exterior: media(photos.exterior),
    },
  };
});
export type Site = Awaited<ReturnType<typeof getSite>>;

export const getCourses = cache(async (): Promise<PublicCourse[]> => {
  return withRole('public', null, async (tx) => {
    const courses = await tx<{ id: string; programme: string; class_level: string; board: string; subjects: string[]; description: string; syllabus: string; language: string; fee_note: string }[]>`
      select id, programme, class_level, board, subjects, description, syllabus, language, fee_note
      from courses where published and active order by sort_order, class_level`;
    const batches = await tx<{ id: string; course_id: string; name: string; schedule: string; mode: string; group_type: string; capacity: number | null; availability: string; start_date: string | null }[]>`
      select id, course_id, name, schedule, mode::text, group_type, capacity, availability, to_char(start_date, 'DD Mon YYYY') as start_date
      from batches where published and active order by start_date nulls last, name`;
    return courses.map((c) => ({
      id: c.id, programme: c.programme, classLevel: c.class_level, board: c.board, subjects: c.subjects, description: c.description,
      syllabus: c.syllabus, language: c.language, feeNote: c.fee_note,
      batches: batches.filter((b) => b.course_id === c.id).map((b) => ({
        id: b.id, name: b.name, schedule: b.schedule, mode: b.mode, groupType: b.group_type,
        capacity: b.capacity, availability: b.availability, startDate: b.start_date,
      })),
    }));
  });
});

export const getFaqs = cache(() =>
  withRole('public', null, (tx) => tx<{ id: string; question: string; answer: string; show_on_home: boolean }[]>`
    select id, question, answer, show_on_home from faqs where published order by sort_order, created_at`));

export const getTestimonials = cache(() =>
  withRole('public', null, (tx) => tx<{ id: string; quote: string; attribution: string; context: string; year: number | null }[]>`
    select id, quote, attribution, context, year from testimonials where published order by approved_at desc`));

export const getNotes = cache(() =>
  withRole('public', null, (tx) => tx<{ slug: string; title: string; summary: string; published_at: Date }[]>`
    select slug, title, summary, published_at from notes_articles where status = 'published' order by published_at desc`));

/** Bundled genuine portrait (cropped, metadata removed); a CMS upload replaces it. */
export const DEFAULT_PORTRAIT: PublicMedia = { url: '/images/arijit-ganguly-portrait.webp', width: 853, height: 1066, alt: 'Arijit Ganguly Sir' };

/** Maps programme content ids to the course.programme values staff assign in Admin → Classes. */
export const PROGRAMME_KEY: Record<string, string> = { school: 'school', 'higher-secondary': 'higher_secondary', neet: 'neet', undergraduate: 'undergraduate' };

export const MODE_LABEL: Record<string, string> = { offline: 'Offline (in person)', online: 'Online', either: 'Offline or online' };
