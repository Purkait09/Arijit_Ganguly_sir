import type { ContentKey } from './schemas';

export type Field =
  | { name: string; label: string; type: 'text' | 'textarea' | 'number' | 'checkbox' | 'tel' | 'email' | 'url' | 'media' | 'hidden'; hint?: string; max?: number; placeholder?: string }
  | { name: string; label: string; type: 'list'; of: Field[]; max: number; hint?: string };

/** Form layout for each CMS section. Fields map 1:1 onto the zod schemas in ./schemas. */
export const FIELDS: Record<ContentKey, { help: string; preview?: string; fields: Field[] }> = {
  'site.identity': { help: 'How the centre is named on the site and in search results. Use the real-world name exactly as on the Google Business Profile.', preview: '/', fields: [
    { name: 'centreName', label: 'Official centre name (if any)', type: 'text', max: 120 },
    { name: 'area', label: 'Neighbourhood / area in Kolkata', type: 'text', max: 80, hint: 'Used in page titles, e.g. “Tuition Classes in Behala, Kolkata”. Leave empty until confirmed.' },
    { name: 'city', label: 'City', type: 'text', max: 60 },
    { name: 'tagline', label: 'Tagline under the name', type: 'text', max: 60 },
  ] },
  'site.contact': { help: 'Verified contact details. These appear on every page and in structured data for Google.', preview: '/contact', fields: [
    { name: 'phone', label: 'Phone number', type: 'tel', placeholder: '+91 98300 00000' },
    { name: 'whatsapp', label: 'WhatsApp number', type: 'tel', placeholder: '+91 98300 00000' },
    { name: 'email', label: 'Public email address', type: 'email' },
    { name: 'street', label: 'Street address', type: 'text', max: 160 },
    { name: 'locality', label: 'Locality', type: 'text', max: 80 },
    { name: 'postalCode', label: 'PIN code', type: 'text', max: 6 },
    { name: 'landmark', label: 'Nearby landmark / directions', type: 'text', max: 200 },
    { name: 'hours', label: 'Contact hours', type: 'text', max: 160, placeholder: 'Monday–Saturday, 10 am – 8 pm' },
    { name: 'mapEmbedUrl', label: 'Google Maps embed link', type: 'url', hint: 'Google Maps → Share → Embed a map → copy only the https://www.google.com/maps/embed?… address.' },
    { name: 'mapLink', label: 'Google Maps / Business Profile link', type: 'url' },
  ] },
  'home.hero': { help: 'The first thing visitors read on the homepage.', preview: '/', fields: [
    { name: 'headline', label: 'Headline (first line)', type: 'text', max: 80 },
    { name: 'headlineAccent', label: 'Headline (second line, in italics)', type: 'text', max: 80 },
    { name: 'lede', label: 'Supporting sentence', type: 'textarea', max: 300 },
  ] },
  'home.experience': { help: 'The large figure and statement on the homepage.', preview: '/', fields: [
    { name: 'years', label: 'Years of teaching', type: 'number' },
    { name: 'statement', label: 'Statement', type: 'textarea', max: 200 },
  ] },
  'about.credentials': { help: 'Qualifications exactly as on the certificates. Do not add anything that cannot be verified.', preview: '/about', fields: [
    { name: 'mscSubject', label: 'M.Sc. subject', type: 'text', max: 120 },
    { name: 'mscInstitution', label: 'M.Sc. university (and year)', type: 'text', max: 160 },
    { name: 'nicedRole', label: 'Research role at NICED (department, area, dates)', type: 'textarea', max: 400 },
    { name: 'items', label: 'Qualifications', type: 'list', max: 8, of: [
      { name: 'title', label: 'Qualification', type: 'text', max: 80 },
      { name: 'detail', label: 'Detail', type: 'text', max: 120 },
      { name: 'institution', label: 'Institution', type: 'text', max: 160 },
      { name: 'note', label: 'Context note (optional)', type: 'textarea', max: 400 },
    ] },
  ] },
  'about.main': { help: 'Biography and philosophy — ideally in his own words.', preview: '/about', fields: [
    { name: 'introduction', label: 'Introduction', type: 'textarea', max: 800 },
    { name: 'subjectsTaught', label: 'Subjects taught (one sentence)', type: 'text', max: 300 },
    { name: 'biography', label: 'Biography', type: 'textarea', max: 3000 },
    { name: 'philosophy', label: 'On learning (philosophy)', type: 'textarea', max: 1500 },
    { name: 'career', label: 'Teaching career', type: 'list', max: 12, of: [
      { name: 'years', label: 'Years', type: 'text', max: 40, placeholder: '2001–2008' },
      { name: 'text', label: 'Role and institution', type: 'text', max: 400 },
    ] },
  ] },
  'programmes.main': { help: 'The four academic programmes shown on the homepage, the Academic Programmes page and the NEET page. Publish only confirmed subjects — no boards, fees, schedules or results until confirmed. Batch timings and availability are edited under Batches.', preview: '/programmes', fields: [
    { name: 'intro', label: 'Introduction', type: 'textarea', max: 300 },
    { name: 'items', label: 'Programmes (01 School · 02 Higher secondary · 03 NEET · 04 Undergraduate)', type: 'list', max: 4, of: [
      { name: 'id', label: 'id', type: 'hidden' },
      { name: 'eyebrow', label: 'Label', type: 'text', max: 40 },
      { name: 'title', label: 'Title', type: 'text', max: 80 },
      { name: 'level', label: 'Level line', type: 'text', max: 80 },
      { name: 'subjects', label: 'Subjects / courses (comma-separated)', type: 'text', max: 400 },
      { name: 'summary', label: 'Summary', type: 'textarea', max: 400 },
      { name: 'detail', label: 'More detail (programme page)', type: 'textarea', max: 1200 },
      { name: 'pending', label: 'Still to be confirmed (shown only outside production)', type: 'text', max: 200 },
    ] },
  ] },
  'approach.main': { help: 'Publish as Arijit Ganguly’s method only after he confirms it describes how he actually teaches.', preview: '/teaching-approach', fields: [
    { name: 'confirmedBySir', label: 'Arijit Ganguly has confirmed this describes his teaching', type: 'checkbox' },
    { name: 'intro', label: 'Introduction', type: 'textarea', max: 400 },
    { name: 'steps', label: 'Steps', type: 'list', max: 8, of: [
      { name: 'title', label: 'Title', type: 'text', max: 80 },
      { name: 'body', label: 'Summary', type: 'textarea', max: 300 },
      { name: 'detail', label: 'More detail (Teaching Approach page)', type: 'textarea', max: 600 },
    ] },
  ] },
  'site.photos': { help: 'Real photographs only — no stock or AI-generated images. Upload them under Photographs first.', preview: '/', fields: [
    { name: 'portrait', label: 'Professional portrait of Arijit Ganguly', type: 'media' },
    { name: 'classroom', label: 'Teaching environment', type: 'media' },
    { name: 'explaining', label: 'Arijit Ganguly explaining a concept', type: 'media' },
    { name: 'notes', label: 'Handwritten notes', type: 'media' },
    { name: 'materials', label: 'Books and materials', type: 'media' },
    { name: 'exterior', label: 'Centre exterior', type: 'media' },
  ] },
  'seo.pages': { help: 'Optional overrides for search titles (≤ 60 characters) and descriptions (≤ 155). Leave empty to use the defaults.', fields:
    (['home', 'about', 'classes', 'neet', 'approach', 'faq', 'contact'] as const).flatMap((p) => [
      { name: `${p}.title`, label: `${p} — title`, type: 'text' as const, max: 70 },
      { name: `${p}.description`, label: `${p} — description`, type: 'textarea' as const, max: 170 },
    ]) },
};

/** Turns flat form names (a.b, items.0.title) into nested objects/arrays; drops empty list rows. */
export function formToObject(fd: FormData, fields: Field[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const get = (n: string) => { const v = fd.get(n); return typeof v === 'string' ? v : undefined; };
  const set = (path: string, value: unknown) => {
    const parts = path.split('.');
    let o = out as Record<string, unknown>;
    parts.slice(0, -1).forEach((p) => { o[p] ??= {}; o = o[p] as Record<string, unknown>; });
    o[parts.at(-1)!] = value;
  };
  for (const f of fields) {
    if (f.type === 'list') {
      const rows: Record<string, unknown>[] = [];
      for (let i = 0; i < f.max; i++) {
        const row: Record<string, unknown> = {};
        for (const sub of f.of) row[sub.name] = get(`${f.name}.${i}.${sub.name}`) ?? '';
        if (Object.values(row).some((v) => String(v).trim())) rows.push(row);
      }
      set(f.name, rows);
    } else if (f.type === 'checkbox') set(f.name, get(f.name) === 'on');
    else set(f.name, get(f.name) ?? '');
  }
  return out;
}
