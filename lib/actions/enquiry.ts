'use server';
import 'server-only';
import { withRole } from '../db';
import { audit } from '../audit';
import { hit, isLimited, LIMITS } from '../auth/rate-limit';
import { clientIp, ipHash } from '../request';
import { readSettings } from '../settings';
import { sendEmail, siteUrl } from '../email';
import { env } from '../env';
import { enquirySchema, normalisePhone, PROGRAMME_LABEL, type EnquiryState } from '../enquiry-schema';

async function turnstileOk(token: string | null): Promise<boolean> {
  const secret = env().TURNSTILE_SECRET_KEY;
  if (!secret || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) return true;
  if (!token) return false;
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token, remoteip: await clientIp() }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  const json = (await res?.json().catch(() => null)) as { success?: boolean } | null;
  return json?.success === true;
}

export async function submitEnquiry(_prev: EnquiryState, form: FormData): Promise<EnquiryState> {
  const values = Object.fromEntries(
    ['student_name', 'submitted_by', 'contact_phone', 'programme', 'class_level', 'subject', 'mode', 'message']
      .map((k) => [k, String(form.get(k) ?? '').slice(0, 1000)]),
  );

  // Bot traps: hidden field must stay empty and the form must take at least 3 seconds to fill.
  const started = Number(form.get('started_at'));
  if (form.get('website') || !Number.isFinite(started) || Date.now() - started < 3000) {
    return { status: 'ok', reference: null };
  }

  const ip = await ipHash();
  if (await isLimited(LIMITS.enquiryIp, ip)) {
    return { status: 'error', message: 'Too many enquiries have been sent from this connection. Try again in an hour, or call or WhatsApp instead.', values };
  }

  const parsed = enquirySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
    return { status: 'error', message: 'There is a problem', fields, values };
  }
  if (!(await turnstileOk(form.get('cf-turnstile-response') as string | null))) {
    return { status: 'error', message: 'Complete the verification, then send the enquiry again.', values };
  }
  await hit(LIMITS.enquiryIp, ip);

  const d = parsed.data;
  const reference = await withRole('public', null, async (tx) => {
    const s = await readSettings(tx);
    const seq = await tx<{ n: string }[]>`select nextval('enquiry_ref_seq')::text as n`;
    const n = seq[0]!.n;
    const ref = `AGS-${new Date().getFullYear()}-${n.padStart(5, '0')}`;
    const id = crypto.randomUUID();
    await tx`
      insert into enquiries (id, reference, student_name, contact_phone, submitted_by, class_level, subject, mode, message,
                             notice_version, processing_ack_at, marketing_consent, marketing_consent_at)
      values (${id}, ${ref}, ${d.student_name}, ${normalisePhone(d.contact_phone)}, ${d.submitted_by}, ${`${PROGRAMME_LABEL[d.programme]} · ${d.class_level}`},
              ${d.subject}, ${d.mode}, ${d.message}, ${s.privacyNoticeVersion}, now(),
              ${!!d.marketing_consent}, ${d.marketing_consent ? new Date() : null})`;
    await tx`insert into enquiry_events (enquiry_id, kind, to_status) values (${id}, 'created', 'new')`;
    await audit({ actorLabel: 'public', action: 'enquiry.created', targetType: 'enquiry', targetId: id, ipHash: ip, meta: { reference: ref } }, tx);
    return ref;
  });

  // Staff notification carries only the reference — personal details stay inside the admin panel.
  const notify = env().ADMISSIONS_NOTIFY_EMAIL;
  if (notify) {
    await sendEmail(notify, `New enquiry ${reference}`,
      `A new enquiry (${reference}) has been received.\n\nView it in the admin panel: ${siteUrl('/admin/enquiries')}\n`).catch(() => {});
  }
  return { status: 'ok', reference };
}
