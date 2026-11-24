'use server';
import 'server-only';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { audit } from '../audit';
import { fdObj, revalidatePublic, staffAction, UserError, uuid } from '../admin/guard';
import type { ActionState } from './types';

const t = (max: number) => z.string().trim().max(max).default('');
const bool = z.preprocess((v) => v === 'on' || v === 'true', z.boolean());
const optUuid = uuid.optional().or(z.literal('').transform(() => undefined));
const optDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('').transform(() => undefined));

// ── Courses (classes) ───────────────────────────────────────────────────────
const courseSchema = z.object({
  id: optUuid,
  class_level: z.string().trim().min(1, 'Enter the class, e.g. Class X').max(60),
  programme: z.enum(['school', 'higher_secondary', 'neet', 'undergraduate'], { error: 'Choose the programme' }),
  board: t(60), // optional: publish only a confirmed board
  subjects: z.string().trim().max(400).transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 12)),
  description: t(4000), syllabus: t(4000), language: t(120), fee_note: t(300),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  published: bool, active: bool,
});

export async function saveCourse(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('course:write', async ({ user, tx, ip }) => {
    const d = courseSchema.parse(fdObj(fd));
    let id = d.id;
    if (id) {
      const [r] = await tx`update courses set programme=${d.programme}, class_level=${d.class_level}, board=${d.board}, subjects=${d.subjects}, description=${d.description},
        syllabus=${d.syllabus}, language=${d.language}, fee_note=${d.fee_note}, sort_order=${d.sort_order}, published=${d.published}, active=${d.active}
        where id=${id} returning id`;
      if (!r) throw new UserError('Not found.');
    } else {
      const [r] = await tx<{ id: string }[]>`insert into courses (programme, class_level, board, subjects, description, syllabus, language, fee_note, sort_order, published, active)
        values (${d.programme}, ${d.class_level}, ${d.board}, ${d.subjects}, ${d.description}, ${d.syllabus}, ${d.language}, ${d.fee_note}, ${d.sort_order}, ${d.published}, ${d.active}) returning id`;
      id = r!.id;
    }
    await audit({ actorId: user.userId, action: d.id ? 'course.updated' : 'course.created', targetType: 'course', targetId: id, ipHash: ip, meta: { published: d.published, programme: d.programme } }, tx);
    revalidatePublic(); revalidatePath('/admin/classes');
    return { ok: true, message: d.published ? 'Saved and published on the website.' : 'Saved (not published).', data: { id } };
  });
}

export async function deleteCourse(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('course:write', async ({ user, tx, ip }) => {
    const id = uuid.parse(fd.get('id'));
    const [used] = await tx`select 1 from students s join batches b on b.id = s.batch_id where b.course_id = ${id} limit 1`.catch(() => []);
    if (used) throw new UserError('Students are assigned to batches of this class. Mark it inactive instead.');
    const [r] = await tx`delete from courses where id = ${id} returning id`;
    if (!r) throw new UserError('Not found.');
    await audit({ actorId: user.userId, action: 'course.deleted', targetType: 'course', targetId: id, ipHash: ip }, tx);
    revalidatePublic(); revalidatePath('/admin/classes');
    return { ok: true, message: 'Class deleted.' };
  });
}

// ── Batches ─────────────────────────────────────────────────────────────────
const batchSchema = z.object({
  id: optUuid,
  course_id: uuid,
  name: z.string().trim().min(1, 'Name the batch, e.g. Weekday evening').max(120),
  schedule: t(200),
  mode: z.enum(['offline', 'online', 'either']),
  group_type: z.enum(['group', 'individual']),
  capacity: z.preprocess((v) => (v === '' ? null : v), z.coerce.number().int().min(1).max(500).nullable()),
  availability: t(120),
  start_date: optDate,
  published: bool, active: bool,
  teachers: z.preprocess((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]), z.array(uuid).max(20)),
});

export async function saveBatch(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('course:write', async ({ user, tx, ip }) => {
    const d = batchSchema.parse(fdObj(fd));
    let id = d.id;
    if (id) {
      const [r] = await tx`update batches set course_id=${d.course_id}, name=${d.name}, schedule=${d.schedule}, mode=${d.mode}, group_type=${d.group_type},
        capacity=${d.capacity}, availability=${d.availability}, start_date=${d.start_date ?? null}, published=${d.published}, active=${d.active}
        where id=${id} returning id`;
      if (!r) throw new UserError('Not found.');
    } else {
      const [r] = await tx<{ id: string }[]>`insert into batches (course_id, name, schedule, mode, group_type, capacity, availability, start_date, published, active)
        values (${d.course_id}, ${d.name}, ${d.schedule}, ${d.mode}, ${d.group_type}, ${d.capacity}, ${d.availability}, ${d.start_date ?? null}, ${d.published}, ${d.active}) returning id`;
      id = r!.id;
    }
    // Teacher assignment changes who can see which students — owner/admin only (enforced again by RLS).
    if (user.role === 'owner' || user.role === 'admin') {
      await tx`delete from teacher_batches where batch_id = ${id!}`;
      for (const tId of d.teachers) {
        const [ok] = await tx`select 1 from users where id = ${tId} and role = 'teacher'`;
        if (ok) await tx`insert into teacher_batches (user_id, batch_id) values (${tId}, ${id!})`;
      }
    }
    await audit({ actorId: user.userId, action: d.id ? 'batch.updated' : 'batch.created', targetType: 'batch', targetId: id, ipHash: ip, meta: { published: d.published, teachers: d.teachers.length } }, tx);
    revalidatePublic(); revalidatePath('/admin/batches');
    return { ok: true, message: 'Batch saved.', data: { id } };
  });
}

export async function deleteBatch(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('course:write', async ({ user, tx, ip }) => {
    const id = uuid.parse(fd.get('id'));
    const [r] = await tx`delete from batches where id = ${id} returning id`;
    if (!r) throw new UserError('Not found.');
    await audit({ actorId: user.userId, action: 'batch.deleted', targetType: 'batch', targetId: id, ipHash: ip }, tx);
    revalidatePublic(); revalidatePath('/admin/batches');
    return { ok: true, message: 'Batch deleted.' };
  });
}

// ── Students ────────────────────────────────────────────────────────────────
const studentSchema = z.object({
  id: optUuid,
  name: z.string().trim().min(1, 'Enter the student’s name').max(120),
  class_level: z.string().trim().min(1, 'Enter the class').max(60),
  board: t(60),
  subjects: z.string().trim().max(400).transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 12)),
  guardian_phone: z.string().trim().regex(/^\+?[0-9 ()-]{8,20}$/, 'Enter a valid phone number'),
  batch_id: optUuid,
  admission_date: optDate,
  status: z.enum(['active', 'paused', 'left']),
  enquiry_id: optUuid,
});

export async function saveStudent(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('student:write', async ({ user, tx, ip }) => {
    const d = studentSchema.parse(fdObj(fd));
    let id = d.id;
    if (id) {
      const [r] = await tx`update students set name=${d.name}, class_level=${d.class_level}, board=${d.board}, subjects=${d.subjects},
        guardian_phone=${d.guardian_phone}, batch_id=${d.batch_id ?? null}, admission_date=${d.admission_date ?? null}, status=${d.status}
        where id=${id} and anonymised_at is null returning id`;
      if (!r) throw new UserError('Not found.');
    } else {
      const seq = await tx<{ n: string }[]>`select nextval('student_code_seq')::text as n`;
      const code = `STU-${seq[0]!.n.padStart(5, '0')}`;
      const [r] = await tx<{ id: string }[]>`insert into students (student_code, name, class_level, board, subjects, guardian_phone, batch_id, admission_date, status, enquiry_id)
        values (${code}, ${d.name}, ${d.class_level}, ${d.board}, ${d.subjects}, ${d.guardian_phone}, ${d.batch_id ?? null}, ${d.admission_date ?? null}, ${d.status}, ${d.enquiry_id ?? null}) returning id`;
      id = r!.id;
      if (d.enquiry_id) {
        const [prev] = await tx<{ status: string }[]>`select status::text from enquiries where id = ${d.enquiry_id}`;
        if (prev && prev.status !== 'enrolled') {
          await tx`update enquiries set status = 'enrolled' where id = ${d.enquiry_id}`;
          await tx`insert into enquiry_events (enquiry_id, actor_id, kind, from_status, to_status) values (${d.enquiry_id}, ${user.userId}, 'status', ${prev.status}, 'enrolled')`;
        }
      }
    }
    await audit({ actorId: user.userId, action: d.id ? 'student.updated' : 'student.created', targetType: 'student', targetId: id, ipHash: ip }, tx);
    revalidatePath('/admin/students');
    return { ok: true, message: 'Student record saved.', data: { id } };
  });
}

export async function anonymiseStudent(_p: ActionState, fd: FormData): Promise<ActionState> {
  return staffAction('student:write', async ({ user, tx, ip }) => {
    const id = uuid.parse(fd.get('id'));
    const [r] = await tx`update students set name='[erased]', guardian_phone='00000000', status='left', anonymised_at=now() where id=${id} and anonymised_at is null returning id`;
    if (!r) throw new UserError('Already erased, or not found.');
    await audit({ actorId: user.userId, action: 'student.anonymised', targetType: 'student', targetId: id, ipHash: ip }, tx);
    revalidatePath('/admin/students');
    return { ok: true, message: 'Personal details erased.' };
  });
}
