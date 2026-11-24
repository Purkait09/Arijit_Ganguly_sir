import 'server-only';
import postgres from 'postgres';
import { env } from '../env';

export type DbRole = 'public' | 'auth' | 'system' | 'owner' | 'admin' | 'editor' | 'teacher';
export type Tx = postgres.TransactionSql;

const g = globalThis as unknown as { __agsSql?: postgres.Sql };

/** Connection pool for the restricted runtime role (app_server). */
export function db(): postgres.Sql {
  if (!g.__agsSql) {
    g.__agsSql = postgres(env().DATABASE_URL, {
      max: Number(process.env.DB_POOL_MAX ?? 5),
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false, // compatible with Supabase's transaction pooler (Supavisor)
      onnotice: () => {},
    });
  }
  return g.__agsSql;
}

/**
 * Runs `fn` in a transaction whose row-level-security context is `role` / `userId`.
 * Every query in the app goes through this; RLS policies read app.role and app.user_id.
 * set_config(..., true) is transaction-local, so the setting cannot leak between requests.
 */
export async function withRole<T>(role: DbRole, userId: string | null, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db().begin(async (tx) => {
    await tx`select set_config('app.role', ${role}, true), set_config('app.user_id', ${userId ?? ''}, true)`;
    return fn(tx);
  }) as Promise<T>;
}
