'use server';
import 'server-only';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { audit } from '../audit';
import { fdObj, revalidatePublic, staffAction, UserError, uuid } from '../admin/guard';
import type { ActionState } from './types';

const bool = z.preprocess((v) => v === 'on' || v === 'true', z.boolean());
const optUuid = uuid.optional().or(z.literal('').transform(() => undefined));

// ── FAQs ────────────────────────────────────────────────────────────────────
const faqSchema = z.object({
  id: optUuid,
  question: z.string().trim().min(3, 'Enter the question').max(300),
  answer: z.string().trim().min(1, 'Enter a confirmed answer').max(3000),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  published: bool, show_on_home: bool,
});

export async function saveFaq(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('faq:write', async ({ user, tx, ip }) => {
    const d = faqSchema.parse(fdObj(fd));
    const [r] = d.id
      ? await tx<{ id: string }[]>`update faqs set question=${d.question}, answer=${d.answer}, sort_order=${d.sort_order}, published=${d.published}, show_on_home=${d.show_on_home} where id=${d.id} returning id`
      : await tx<{ id: string }[]>`insert into faqs (question, answer, sort_order, published, show_on_home) values (${d.question}, ${d.answer}, ${d.sort_order}, ${d.published}, ${d.show_on_home}) returning id`;
    if (!r) throw new UserError('Not found.');
    await audit({ actorId: user.userId, action: d.id ? 'faq.updated' : 'faq.created', targetType: 'faq', targetId: r.id, ipHash: ip, meta: { published: d.published } }, tx);
    revalidatePublic(); revalidatePath('/admin/faqs');
    return { ok: true, message: 'FAQ saved.' };
  });
}

export async function deleteFaq(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('faq:write', async ({ user, tx, ip }) => {
    const id = uuid.parse(fd.get('id'));
    const [r] = await tx`delete from faqs where id = ${id} returning id`;
    if (!r) throw new UserError('Not found.');
    await audit({ actorId: user.userId, action: 'faq.deleted', targetType: 'faq', targetId: id, ipHash: ip }, tx);
    revalidatePublic(); revalidatePath('/admin/faqs');
    return { ok: true, message: 'FAQ deleted.' };
  });
}

// ── Testimonials ────────────────────────────────────────────────────────────
const tSchema = z.object({
  id: optUuid,
  quote: z.string().trim().min(10, 'Enter the testimonial exactly as given').max(1200),
  attribution: z.string().trim().min(1, 'Enter a first name or an anonymised attribution').max(120),
  context: z.string().trim().max(120).default(''),
  year: z.preprocess((v) => (v === '' ? null : v), z.coerce.number().int().min(1990).max(2100).nullable()),
  consent_recorded: bool,
  approve: bool,
  published: bool,
});

export async function saveTestimonial(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('testimonial:write', async ({ user, tx, ip }): Promise<ActionState> => {
    const d = tSchema.parse(fdObj(fd));
    if (d.published && !d.consent_recorded) return { ok: false, errors: { consent_recorded: 'A testimonial can only be published once written consent from the student or parent is recorded.' } };
    if (d.published && !d.approve) return { ok: false, errors: { approve: 'Approve the testimonial before publishing it.' } };
    const [r] = d.id
      ? await tx<{ id: string }[]>`update testimonials set quote=${d.quote}, attribution=${d.attribution}, context=${d.context}, year=${d.year},
          consent_recorded=${d.consent_recorded}, published=${d.published},
          approved_by = case when ${d.approve} then coalesce(approved_by, ${user.userId}::uuid) else null end,
          approved_at = case when ${d.approve} then coalesce(approved_at, now()) else null end
          where id=${d.id} returning id`
      : await tx<{ id: string }[]>`insert into testimonials (quote, attribution, context, year, consent_recorded, published, approved_by, approved_at)
          values (${d.quote}, ${d.attribution}, ${d.context}, ${d.year}, ${d.consent_recorded}, ${d.published}, ${d.approve ? user.userId : null}, ${d.approve ? new Date() : null}) returning id`;
    if (!r) throw new UserError('Not found.');
    await audit({ actorId: user.userId, action: d.id ? 'testimonial.updated' : 'testimonial.created', targetType: 'testimonial', targetId: r.id, ipHash: ip, meta: { published: d.published, consent: d.consent_recorded } }, tx);
    revalidatePublic(); revalidatePath('/admin/testimonials');
    return { ok: true, message: 'Testimonial saved.' };
  });
}

export async function deleteTestimonial(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('testimonial:write', async ({ user, tx, ip }) => {
    const id = uuid.parse(fd.get('id'));
    const [r] = await tx`delete from testimonials where id = ${id} returning id`;
    if (!r) throw new UserError('Not found.');
    await audit({ actorId: user.userId, action: 'testimonial.deleted', targetType: 'testimonial', targetId: id, ipHash: ip }, tx);
    revalidatePublic(); revalidatePath('/admin/testimonials');
    return { ok: true, message: 'Deleted.' };
  });
}

// ── Notes from the Classroom ────────────────────────────────────────────────
const noteSchema = z.object({
  id: optUuid,
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase words separated by hyphens').max(100),
  title: z.string().trim().min(3).max(160),
  summary: z.string().trim().min(10, 'Write a one- or two-sentence summary').max(300),
  body_md: z.string().max(60000),
  intent: z.enum(['draft', 'review', 'publish', 'unpublish']).default('draft'),
});

export async function saveNote(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('notes:write', async ({ user, tx, ip }) => {
    const d = noteSchema.parse(fdObj(fd));
    let id = d.id;
    if (id) {
      // Any edit to reviewed text clears the review: published content must be the reviewed content.
      const [r] = await tx`update notes_articles set slug=${d.slug}, title=${d.title}, summary=${d.summary},
        reviewer_id = case when body_md = ${d.body_md} and title = ${d.title} then reviewer_id else null end,
        reviewed_at = case when body_md = ${d.body_md} and title = ${d.title} then reviewed_at else null end,
        status = case when (body_md <> ${d.body_md} or title <> ${d.title}) and status = 'published' then 'draft'::publish_status else status end,
        body_md=${d.body_md} where id=${id} returning id`;
      if (!r) throw new UserError('Not found.');
    } else {
      const [r] = await tx<{ id: string }[]>`insert into notes_articles (slug, title, summary, body_md, author_id) values (${d.slug}, ${d.title}, ${d.summary}, ${d.body_md}, ${user.userId}) returning id`;
      id = r!.id;
    }
    let message = 'Draft saved.';
    if (d.intent === 'review') {
      const [a] = await tx<{ author_id: string | null }[]>`select author_id from notes_articles where id = ${id}`;
      if (a?.author_id === user.userId && user.role !== 'owner') throw new UserError('An article must be reviewed by someone other than its author.');
      if (user.role !== 'owner' && user.role !== 'editor') throw new UserError('You cannot review articles.');
      await tx`update notes_articles set reviewer_id = ${user.userId}, reviewed_at = now() where id = ${id}`;
      message = 'Marked as reviewed. It can now be published.';
    }
    if (d.intent === 'publish') {
      const [r] = await tx`update notes_articles set status = 'published', published_at = coalesce(published_at, now()) where id = ${id} and reviewer_id is not null returning id`;
      if (!r) throw new UserError('This article must be reviewed before it can be published.');
      message = 'Published.';
    }
    if (d.intent === 'unpublish') { await tx`update notes_articles set status = 'draft' where id = ${id}`; message = 'Unpublished.'; }
    await audit({ actorId: user.userId, action: `notes.${d.intent === 'draft' ? (d.id ? 'updated' : 'created') : d.intent === 'review' ? 'reviewed' : d.intent === 'publish' ? 'published' : 'unpublished'}`, targetType: 'note', targetId: id, ipHash: ip }, tx);
    revalidatePublic(); revalidatePath('/admin/notes');
    return { ok: true, message, data: { id } };
  });
}
