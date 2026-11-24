import 'server-only';
import { z } from 'zod';

const b64key = z.string().refine((v) => Buffer.from(v, 'base64').length === 32, 'must be 32 bytes, base64');

const schema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url(),
  APP_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  DATABASE_URL: z.string().min(1),
  DATA_ENCRYPTION_KEY: b64key,
  SERVER_HMAC_KEY: b64key,
  CRON_SECRET: z.string().min(24).optional(),
  EMAIL_PROVIDER: z.enum(['console', 'resend']).default('console'),
  EMAIL_FROM: z.string().default('Website <no-reply@example.in>'),
  RESEND_API_KEY: z.string().optional(),
  ADMISSIONS_NOTIFY_EMAIL: z.string().optional(),
  STORAGE_PROVIDER: z.enum(['local', 'supabase']).default('local'),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SUPABASE_PUBLIC_BUCKET: z.string().default('media-public'),
  SUPABASE_PRIVATE_BUCKET: z.string().default('media-private'),
  TURNSTILE_SECRET_KEY: z.string().optional(),
});

let cached: z.infer<typeof schema> | null = null;

/** Validated server configuration. Throws at first use if misconfigured (never logs values). */
export function env() {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(`Invalid server configuration: ${fields}`);
  }
  if (parsed.data.APP_ENV === 'production' && parsed.data.EMAIL_PROVIDER === 'console') {
    throw new Error('Invalid server configuration: EMAIL_PROVIDER must not be "console" in production');
  }
  cached = parsed.data;
  return cached;
}

export const isProduction = () => env().APP_ENV === 'production';
/** Placeholder chips are shown everywhere except production. */
export const showPlaceholders = () => env().APP_ENV !== 'production';
