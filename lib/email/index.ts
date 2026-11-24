import 'server-only';
import { env } from '../env';
import { withRole } from '../db';

/**
 * Transactional email. "console" (dev/test) records the message in mail_outbox so tests can read
 * links; "resend" sends through the provider's HTTPS API. Bodies are stored only by the console provider.
 */
export async function sendEmail(to: string, subject: string, text: string): Promise<void> {
  const e = env();
  if (e.EMAIL_PROVIDER === 'console') {
    await withRole('system', null, (tx) =>
      tx`insert into mail_outbox (to_email, subject, body_text, provider) values (${to}, ${subject}, ${text}, 'console')`);
    if (e.APP_ENV === 'development') console.info(`[mail] to=${to} subject="${subject}"\n${text}\n`);
    return;
  }
  if (!e.RESEND_API_KEY) throw new Error('Email provider is not configured');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${e.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: e.EMAIL_FROM, to: [to], subject, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Email delivery failed (${res.status})`);
  await withRole('system', null, (tx) =>
    tx`insert into mail_outbox (to_email, subject, provider) values (${to}, ${subject}, 'resend')`);
}

export const siteUrl = (path = '') => new URL(path, process.env.NEXT_PUBLIC_SITE_URL).href;
