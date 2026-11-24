/**
 * Database-level defence in depth, tested against the real Postgres test database as the
 * restricted runtime role (app_server). Run after the e2e global setup has seeded data.
 */
import { afterAll, describe, expect, it } from 'vitest';
import postgres from 'postgres';
import { existsSync } from 'node:fs';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const app = postgres(process.env.TEST_DATABASE_URL!, { max: 1, onnotice: () => {} });
afterAll(() => app.end());

const as = <T>(role: string, uid: string | null, fn: (tx: postgres.TransactionSql) => Promise<T>) =>
  app.begin(async (tx) => { await tx`select set_config('app.role', ${role}, true), set_config('app.user_id', ${uid ?? ''}, true)`; return fn(tx); }) as Promise<T>;

describe('row-level security', () => {
  it('the runtime role is not a superuser and cannot bypass RLS', async () => {
    const [r] = await app`select rolsuper, rolbypassrls from pg_roles where rolname = current_user`;
    expect(r).toMatchObject({ rolsuper: false, rolbypassrls: false });
  });

  it('with no role set, nothing private is visible', async () => {
    const n = async (t: string) => (await app.unsafe(`select count(*)::int as n from ${t}`))[0]!.n;
    for (const t of ['users', 'sessions', 'enquiries', 'students', 'audit_logs', 'recovery_codes', 'auth_tokens']) expect(await n(t), t).toBe(0);
  });

  it('the public context may insert enquiries but never read them back', async () => {
    const rows = await as('public', null, (tx) => tx`select * from enquiries`);
    expect(rows.length).toBe(0);
    await expect(as('public', null, (tx) => tx`update enquiries set status = 'spam'`)).resolves.toHaveProperty('count', 0);
    await expect(as('public', null, (tx) => tx`select * from users`)).resolves.toHaveLength(0);
  });

  it('editors see no enquiries or students; admins do', async () => {
    expect(await as('editor', null, (tx) => tx`select id from enquiries`)).toHaveLength(0);
    expect(await as('editor', null, (tx) => tx`select id from students`)).toHaveLength(0);
    expect((await as('admin', null, (tx) => tx`select id from students`)).length).toBeGreaterThan(0);
  });

  it('a teacher sees only students in batches assigned to them', async () => {
    const [t] = await as('owner', null, (tx) => tx<{ id: string }[]>`select id from users where email = 'teacher@test.local'`);
    const names = (await as('teacher', t!.id, (tx) => tx<{ name: string }[]>`select name from students`)).map((r) => r.name);
    expect(names).toContain('Visible To Teacher');
    expect(names).not.toContain('Hidden From Teacher');
    const other = await as('teacher', '00000000-0000-4000-8000-000000000000', (tx) => tx`select id from students`);
    expect(other).toHaveLength(0);
  });

  it('audit logs are append-only for the application', async () => {
    await expect(as('owner', null, (tx) => tx`update audit_logs set action = 'x.y'`)).rejects.toThrow(/permission denied/);
    await expect(as('owner', null, (tx) => tx`delete from audit_logs`)).rejects.toThrow(/permission denied/);
    await expect(as('owner', null, (tx) => tx`truncate audit_logs`)).rejects.toThrow(/permission denied/);
  });

  it('the runtime role cannot change the schema', async () => {
    await expect(app`create table evil (id int)`).rejects.toThrow(/permission denied/);
    await expect(app`alter table users disable row level security`).rejects.toThrow(/must be owner/);
    await expect(app`drop table enquiries`).rejects.toThrow(/must be owner/);
  });

  it('only published content is visible publicly', async () => {
    await as('owner', null, (tx) => tx`insert into faqs (question, answer, published) values ('Draft Q?', 'Draft A', false)`);
    const pub = await as('public', null, (tx) => tx<{ question: string }[]>`select question from faqs`);
    expect(pub.map((r) => r.question)).not.toContain('Draft Q?');
    await as('owner', null, (tx) => tx`delete from faqs where question = 'Draft Q?'`);
  });

  it('constraints prevent publishing unreviewed notes or unconsented testimonials', async () => {
    await expect(as('editor', null, (tx) => tx`insert into notes_articles (slug, title, summary, body_md, status) values ('x', 'Title', 'A summary here', 'b', 'published')`)).rejects.toThrow(/notes_publish_requires_review/);
    await expect(as('editor', null, (tx) => tx`insert into testimonials (quote, attribution, published) values ('A genuine quote here', 'A', true)`)).rejects.toThrow(/testimonial_publish_requires_consent/);
  });
});
