import { hash } from '@node-rs/argon2';
import { asOwner, encrypt, hmac, ownerSql, PASSWORD, RECOVERY, sql, USERS } from './fixtures';

/** Resets the isolated test database to a known state with one staff member per role. Synthetic data only. */
export default async function globalSetup() {
  const pw = await hash(PASSWORD, { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1, outputLen: 32 });
  const owner = ownerSql();
  await owner`truncate users, recovery_codes, sessions, auth_tokens, rate_limits, courses, batches, teacher_batches, enquiries,
             enquiry_events, students, content_versions, faqs, testimonials, media, notes_articles, data_requests, audit_logs, mail_outbox restart identity cascade`;
  // settings is a singleton that references users, so the cascade above emptied it; recreate the row.
  await owner`alter table settings no force row level security`;
  await owner`insert into settings (id) values (true) on conflict do nothing`;
  await owner`alter table settings force row level security`;
  await owner.end();
  await asOwner(async (tx) => {
    await tx`update settings set students_enabled = true, retention_spam_days = 30, retention_closed_months = 24, legal_reviewed = false`;
    for (const u of Object.values(USERS)) {
      const [r] = await tx<{ id: string }[]>`insert into users (email, name, role, status, password_hash, mfa_secret_enc, mfa_enabled, password_changed_at)
        values (${u.email}, ${u.name}, ${u.role}, 'active', ${pw}, ${encrypt(u.secret)}, true, now()) returning id`;
      if (u.role === 'owner') for (const c of RECOVERY) await tx`insert into recovery_codes (user_id, code_hash) values (${r!.id}, ${hmac('rc:' + c.replace(/-/g, ''))})`;
    }
    const [teacher] = await tx<{ id: string }[]>`select id from users where email = ${USERS.teacher.email}`;
    const [c] = await tx<{ id: string }[]>`insert into courses (class_level, board, subjects, published) values ('Test Class X', 'TEST', ${['Test Physics']}, true) returning id`;
    const [b1] = await tx<{ id: string }[]>`insert into batches (course_id, name, published) values (${c!.id}, 'Batch Assigned', true) returning id`;
    const [b2] = await tx<{ id: string }[]>`insert into batches (course_id, name, published) values (${c!.id}, 'Batch Other', true) returning id`;
    await tx`insert into teacher_batches (user_id, batch_id) values (${teacher!.id}, ${b1!.id})`;
    await tx`insert into students (student_code, name, class_level, guardian_phone, batch_id) values ('STU-T1', 'Visible To Teacher', 'Test Class X', '+91 90000 00001', ${b1!.id})`;
    await tx`insert into students (student_code, name, class_level, guardian_phone, batch_id) values ('STU-T2', 'Hidden From Teacher', 'Test Class X', '+91 90000 00002', ${b2!.id})`;
  });
  await sql().end();
}
