import 'server-only';
import type { Tx } from './db';
import { parseContent } from './content';
import { readSettings } from './settings';

export interface Check { label: string; ok: boolean; where: string }

/** Everything that must be real before launch. Used by the dashboard and `npm run launch-readiness`. */
export async function launchChecks(tx: Tx): Promise<Check[]> {
  const pub = async <K extends Parameters<typeof parseContent>[0]>(k: K) => {
    const [r] = await tx<{ data: unknown }[]>`select data from content_versions where key = ${k} and status = 'published'`;
    return parseContent(k, r?.data);
  };
  const [identity, contact, creds, about, approach, photos, programmes] = await Promise.all([
    pub('site.identity'), pub('site.contact'), pub('about.credentials'), pub('about.main'), pub('approach.main'), pub('site.photos'), pub('programmes.main'),
  ]);
  const s = await readSettings(tx);
  const count = async (q: Promise<{ n: number }[]>) => ((await q)[0]?.n ?? 0);
  const courses = await count(tx`select count(*)::int as n from courses where published and active`);
  const faqs = await count(tx`select count(*)::int as n from faqs where published`);
  const owners = await count(tx`select count(*)::int as n from users where role = 'owner' and status = 'active' and mfa_enabled`);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? '';
  return [
    { label: 'Area / neighbourhood confirmed', ok: !!identity.area, where: 'Content → Centre identity' },
    { label: 'Phone number', ok: !!contact.phone, where: 'Content → Contact details' },
    { label: 'WhatsApp number', ok: !!contact.whatsapp, where: 'Content → Contact details' },
    { label: 'Street address', ok: !!(contact.street && contact.locality), where: 'Content → Contact details' },
    { label: 'PIN code', ok: !!contact.postalCode, where: 'Content → Contact details' },
    { label: 'Contact hours', ok: !!contact.hours, where: 'Content → Contact details' },
    { label: 'Verified Google Maps pin (embed link)', ok: !!contact.mapEmbedUrl, where: 'Content → Contact details' },
    { label: 'Portrait of Arijit Ganguly', ok: true, where: 'Bundled photograph (replace under Content → Photographs)' },
    { label: 'Undergraduate subjects and semester coverage', ok: !programmes.items.find((p) => p.id === 'undergraduate')?.pending, where: 'Content → Academic programmes (clear the “still to be confirmed” field)' },
    { label: 'Classroom photograph uploaded', ok: !!photos.classroom, where: 'Photographs, then Content → Photographs' },
    { label: 'M.Sc. subject and university', ok: !!(creds.mscSubject && creds.mscInstitution), where: 'Content → Qualifications' },
    { label: 'NICED research role and dates', ok: !!creds.nicedRole, where: 'Content → Qualifications' },
    { label: 'Biography in his own words', ok: !!about.biography, where: 'Content → Biography' },
    { label: 'Teaching approach confirmed by Arijit Ganguly', ok: approach.confirmedBySir, where: 'Content → Teaching approach' },
    { label: 'At least one class published', ok: courses > 0, where: 'Classes' },
    { label: 'FAQs published', ok: faqs > 0, where: 'FAQs' },
    { label: 'Privacy policy and terms legally reviewed', ok: s.legalReviewed, where: 'Settings' },
    { label: 'An owner with two-step verification', ok: owners > 0, where: 'Staff' },
    { label: 'Real email delivery configured', ok: process.env.EMAIL_PROVIDER === 'resend' && !!process.env.RESEND_API_KEY, where: 'Hosting environment variables' },
    { label: 'Production storage configured', ok: process.env.STORAGE_PROVIDER === 'supabase', where: 'Hosting environment variables' },
    { label: 'Production domain set', ok: site.startsWith('https://') && !site.includes('localhost'), where: 'NEXT_PUBLIC_SITE_URL' },
    { label: 'APP_ENV is production', ok: process.env.APP_ENV === 'production', where: 'Hosting environment variables' },
  ];
}
