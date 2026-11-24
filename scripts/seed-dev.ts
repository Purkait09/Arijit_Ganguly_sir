/**
 * Synthetic data for development and staging ONLY. Every record is obviously fictional
 * ("Sample", "Test Student") and must never reach production. Refuses to run when APP_ENV=production.
 */
import './env';
import postgres from 'postgres';

if (process.env.APP_ENV === 'production') { console.error('Refusing to seed a production database.'); process.exit(1); }
const sql = postgres(process.env.SEED_DATABASE_URL ?? process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
try {
  await sql.begin(async (tx) => {
    await tx`select set_config('app.role', 'owner', true)`;
    const [c1] = await tx<{ id: string }[]>`insert into courses (programme, class_level, board, subjects, description, language, fee_note, published, sort_order)
      values ('school', 'Sample Class IX', 'SAMPLE BOARD', ${['Sample Subject A']}, 'Synthetic course for development. Not a real class.', 'English', 'Shared on enquiry', true, 1) returning id`;
    const [c2] = await tx<{ id: string }[]>`insert into courses (programme, class_level, board, subjects, description, published, sort_order)
      values ('neet', 'Sample NEET course', '', ${['Sample Subject B', 'Sample Subject C']}, 'Synthetic course for development. Not a real class.', true, 2) returning id`;
    const [b1] = await tx<{ id: string }[]>`insert into batches (course_id, name, schedule, mode, capacity, availability, published)
      values (${c1!.id}, 'Sample weekday batch', 'Sample: Mon · Wed, 5–7 pm', 'offline', 12, 'Sample availability', true) returning id`;
    await tx`insert into batches (course_id, name, schedule, mode, group_type, published) values (${c2!.id}, 'Sample online batch', 'Sample: Sat, 10 am', 'online', 'individual', true)`;
    for (let i = 1; i <= 14; i++) {
      const ref = `AGS-TEST-${String(i).padStart(5, '0')}`;
      const status = ['new', 'new', 'contacted', 'follow_up', 'enrolled', 'closed', 'spam'][i % 7]!;
      await tx`insert into enquiries (reference, student_name, contact_phone, submitted_by, class_level, subject, mode, message, status, follow_up_at, notice_version, processing_ack_at, created_at)
        values (${ref}, ${`Test Student ${String(i).padStart(2, '0')}`}, ${`+91 90000 000${String(i).padStart(2, '0')}`}, 'guardian', 'Sample Class IX', 'Sample Subject A', 'either',
                'Synthetic enquiry for development.', 'new', ${status === 'follow_up' ? new Date(Date.now() + (i - 8) * 86400000) : null}, 'seed', now(), now() - make_interval(days => ${i}))`;
      // RLS only allows new rows with status 'new'; staff then move them along, as in real use.
      if (status !== 'new') await tx`update enquiries set status = ${status} where reference = ${ref}`;
    }
    for (let i = 1; i <= 3; i++) {
      await tx`insert into students (student_code, name, class_level, board, subjects, guardian_phone, batch_id, admission_date)
        values (${`STU-TEST-${i}`}, ${`Test Enrolled ${i}`}, 'Sample Class IX', 'SAMPLE BOARD', ${['Sample Subject A']}, '+91 90000 00100', ${b1!.id}, current_date)`;
    }
    await tx`insert into faqs (question, answer, published, show_on_home) values ('Sample question (development data)?', 'Sample answer — replace with a confirmed answer before launch.', true, true)`;
  });
  console.log('Synthetic development data inserted.');
} finally {
  await sql.end();
}
