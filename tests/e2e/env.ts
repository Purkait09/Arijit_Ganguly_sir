import { existsSync } from 'node:fs';

/** Test server environment: same secrets as .env.local, pointed at the isolated ags_test database. */
export function testEnv(): NodeJS.ProcessEnv {
  if (existsSync('.env.local')) process.loadEnvFile('.env.local');
  const e = process.env;
  if (!e.TEST_DATABASE_URL || !e.TEST_DATABASE_OWNER_URL) throw new Error('TEST_DATABASE_URL and TEST_DATABASE_OWNER_URL are required');
  return {
    ...e,
    DATABASE_URL: e.TEST_DATABASE_URL,
    DATABASE_OWNER_URL: e.TEST_DATABASE_OWNER_URL,
    APP_ENV: 'test',
    EMAIL_PROVIDER: 'console',
    STORAGE_PROVIDER: 'local',
    ADMISSIONS_NOTIFY_EMAIL: 'admissions@test.local',
  };
}
