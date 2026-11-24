/**
 * Applies db/migrations/*.sql in order, once each, inside a transaction per file.
 * Must run with the schema-owner connection (DATABASE_OWNER_URL), never the app role.
 *   npm run db:migrate            → dev database
 *   MIGRATE_TARGET=test npm run db:migrate
 */
import './env';
import postgres from 'postgres';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const url = process.env.MIGRATE_TARGET === 'test' ? process.env.TEST_DATABASE_OWNER_URL : process.env.DATABASE_OWNER_URL;
if (!url) throw new Error('DATABASE_OWNER_URL is not set');

const sql = postgres(url, { max: 1, onnotice: () => {} });
const dir = join(process.cwd(), 'db/migrations');

try {
  await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
  const applied = new Set((await sql<{ name: string }[]>`select name from schema_migrations`).map((r) => r.name));
  const files = readdirSync(dir).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort();
  let n = 0;
  for (const f of files) {
    if (applied.has(f)) continue;
    const body = readFileSync(join(dir, f), 'utf8');
    await sql.begin(async (tx) => {
      await tx.unsafe(body); // trusted, version-controlled migration files only
      await tx`insert into schema_migrations (name) values (${f})`;
    });
    console.log(`✓ applied ${f}`);
    n++;
  }
  console.log(n ? `${n} migration(s) applied.` : 'Database is up to date.');
} finally {
  await sql.end();
}
