/**
 * CMS content model. Every editable section is a versioned JSON document validated by one
 * of these schemas — staff edit fields, never HTML. Defaults hold only VERIFIED facts and the
 * agreed copy; anything unknown is left undefined so the site shows a placeholder (dev/staging)
 * or nothing (production), and Launch Readiness lists it.
 */
import { z } from 'zod';

const text = (max: number) => z.string().trim().max(max);
const opt = (max: number) => text(max).optional().transform((v) => (v ? v : undefined));
const phone = z.string().trim().regex(/^\+?[0-9 ()-]{8,20}$/, 'Enter a valid phone number').optional().or(z.literal('').transform(() => undefined));
const httpsUrl = z.string().trim().url().refine((u) => u.startsWith('https://'), 'Must start with https://').optional().or(z.literal('').transform(() => undefined));
const mediaId = z.string().uuid().optional().or(z.literal('').transform(() => undefined));

export const identitySchema = z.object({
  centreName: opt(120),
  area: text(80).default('Dakshineswar'),
  city: text(60).default('Kolkata'),
  tagline: text(60).default('Academic Tuition'),
});

export const contactSchema = z.object({
  phone: phone.default('+91 85838 28715'),
  whatsapp: phone.default('+91 85838 28715'),
  email: z.string().trim().email().optional().or(z.literal('').transform(() => undefined)),
  street: text(160).default('10/12 R.K.P. Deb Road'),
  locality: text(120).default('May Dibas Pally, Dakshineswar, South Dumdum'),
  postalCode: z.string().trim().regex(/^\d{6}$/, 'Six-digit PIN code').optional().or(z.literal('').transform(() => undefined)),
  landmark: text(200).default('Beside the Military Gate fruit vendor'),
  hours: opt(160),       // human-readable, e.g. "Monday–Saturday, 10 am – 8 pm"
  mapEmbedUrl: httpsUrl.refine((u) => !u || u.startsWith('https://www.google.com/maps/embed'), 'Use the "Embed a map" link from Google Maps'),
  mapLink: httpsUrl,
});

export const heroSchema = z.object({
  headline: text(80).default('Understanding first.'),
  headlineAccent: text(80).default('Excellence follows.'),
  lede: text(400).default(
    'Good teaching begins with a clear understanding of the subject. With 24 years of teaching experience, Arijit Ganguly Sir provides academic guidance across school education, higher secondary studies, NEET preparation and undergraduate programmes.',
  ),
});

export const experienceSchema = z.object({
  years: z.coerce.number().int().min(1).max(60).default(24),
  headline: text(120).default('24 years in the classroom. A commitment to understanding.'),
  statement: text(400).default('Teaching is more than completing a syllabus. It means explaining difficult ideas clearly, helping students become confident in what they understand, and encouraging them to approach problems on their own.'),
});

export const credentialSchema = z.object({
  title: text(80),
  detail: text(120),
  institution: opt(160),
  note: opt(400),
});

export const credentialsSchema = z.object({
  headline: text(120).default('An academic background beyond the classroom.'),
  intro: text(600).default('Arijit Ganguly Sir holds an M.Sc., a B.Ed. from BSAEU (formerly WBUTTEPA) and a postgraduate diploma in Software Engineering from Jadavpur University. He has also worked as a Research Assistant at NICED, under the Indian Council of Medical Research.'),
  items: z.array(credentialSchema).max(12).prefault([
    { title: 'M.Sc.', detail: 'Master of Science' },
    { title: 'B.Ed.', detail: 'Bachelor of Education', institution: 'BSAEU (formerly WBUTTEPA)' },
    { title: 'PGD in Software Engineering', detail: 'Postgraduate Diploma', institution: 'Jadavpur University' },
    {
      title: 'Former Research Assistant',
      detail: 'NICED',
      institution: 'Indian Council of Medical Research (ICMR)',
      note: 'NICED, the National Institute of Cholera and Enteric Diseases in Kolkata, is a research institute of the Indian Council of Medical Research.',
    },
  ]),
  mscSubject: opt(120),
  mscInstitution: opt(160),
  nicedRole: opt(400),
});

export const aboutSchema = z.object({
  introduction: text(800).default(
    'With 24 years of teaching experience, Arijit Ganguly Sir brings together an academic background in science, teacher education and software engineering.',
  ),
  subjectsTaught: opt(300),
  biography: opt(3000),
  philosophy: opt(1500),
  career: z.array(z.object({ years: text(40), text: text(400) })).max(20).default([]),
});

export const approachSchema = z.object({
  confirmedBySir: z.boolean().default(false),
  headline: text(120).default('Understanding the subject, not just memorising the answer.'),
  intro: text(500).default(
    'An effective learning process gives students the chance to understand concepts, work through problems and practise what they have learnt. The aim is a sound grasp of the subject rather than reliance on memorisation.',
  ),
  steps: z.array(z.object({ title: text(80), body: text(300), detail: text(600) })).min(1).max(8).default([
    { title: 'Conceptual understanding', body: 'Develop an understanding of the underlying concept before approaching questions.',
      detail: 'A topic begins with the idea behind it — what it means, where it comes from and how it connects to what the student already knows.' },
    { title: 'Guided problem-solving', body: 'Work through examples and understand why a particular method works.',
      detail: 'Problems are solved together, step by step, so that the reasoning behind each method is clear and can be reused.' },
    { title: 'Independent practice', body: 'Apply the concepts through questions and exercises.',
      detail: 'Students then work on questions on their own, which shows both the student and the teacher what has been understood.' },
    { title: 'Assessment and revision', body: 'Identify gaps in understanding and revisit topics where necessary.',
      detail: 'Regular checks bring weak areas to the surface early, and those topics are revisited before examinations.' },
  ]),
});

const programmeSchema = z.object({
  id: z.enum(['school', 'higher-secondary', 'neet', 'undergraduate']),
  eyebrow: text(40),
  title: text(80),
  level: text(80),
  subjects: z.preprocess((v) => (typeof v === 'string' ? v.split(',').map((x) => x.trim()).filter(Boolean) : v), z.array(text(60)).max(12)),
  summary: text(400),
  detail: text(1200).default(''),
  pending: opt(200),
});

export const programmesSchema = z.object({
  headline: text(120).default('Academic guidance across different stages of education.'),
  intro: text(400).default('From foundational school subjects to higher secondary Biology, NEET preparation and undergraduate Computer Science, explore the academic programmes offered by Arijit Ganguly Sir.'),
  pageHeadline: text(120).default('Find the right academic programme.'),
  pageIntro: text(500).default('Academic requirements change as students move through school, prepare for competitive examinations and enter higher education. The programmes here cover each of those stages.'),
  items: z.array(programmeSchema).length(4).prefault([
    { id: 'school', eyebrow: 'School Education', title: 'Classes VI – X', level: 'Middle and secondary school',
      subjects: ['Physics', 'Chemistry', 'Biology', 'Mathematics', 'Computer'],
      summary: 'Tuition for Classes VI–X covering Physics, Chemistry, Biology, Mathematics and Computer.' },
    { id: 'higher-secondary', eyebrow: 'Higher Secondary', title: 'Classes XI – XII', level: 'Higher secondary',
      subjects: ['Biology', 'Computer'],
      summary: 'Biology and Computer tuition for higher secondary students.' },
    { id: 'neet', eyebrow: 'Medical Entrance', title: 'NEET Preparation', level: 'Dedicated NEET preparation batches',
      subjects: ['Biology'],
      summary: 'Dedicated academic preparation for students pursuing the National Eligibility cum Entrance Test.' },
    { id: 'undergraduate', eyebrow: 'Undergraduate', title: 'Undergraduate Education', level: 'B.Tech. · B.Sc. · BCA · Computer Science',
      subjects: ['B.Tech.', 'B.Sc.', 'BCA', 'Computer Science'],
      summary: 'Academic tuition for students pursuing B.Tech., B.Sc., BCA and Computer Science programmes.',
      pending: 'Exact subjects and semester coverage for each degree' },
  ]),
});

export const photosSchema = z.object({
  portrait: mediaId,
  classroom: mediaId,
  explaining: mediaId,
  notes: mediaId,
  materials: mediaId,
  exterior: mediaId,
});

const seoPage = z.object({ title: opt(70), description: opt(170) });
export const seoSchema = z.object({
  home: seoPage.prefault({}), about: seoPage.prefault({}), classes: seoPage.prefault({}),
  approach: seoPage.prefault({}), faq: seoPage.prefault({}), contact: seoPage.prefault({}), neet: seoPage.prefault({}),
});

export const CONTENT = {
  'site.identity': { label: 'Centre identity', schema: identitySchema },
  'site.contact': { label: 'Contact details', schema: contactSchema },
  'home.hero': { label: 'Homepage introduction', schema: heroSchema },
  'home.experience': { label: 'Experience statement', schema: experienceSchema },
  'about.credentials': { label: 'Qualifications & research', schema: credentialsSchema },
  'about.main': { label: 'Biography & philosophy', schema: aboutSchema },
  'programmes.main': { label: 'Academic programmes', schema: programmesSchema },
  'approach.main': { label: 'Teaching approach', schema: approachSchema },
  'site.photos': { label: 'Photographs', schema: photosSchema },
  'seo.pages': { label: 'Search titles & descriptions', schema: seoSchema },
} as const;

export type ContentKey = keyof typeof CONTENT;
export type ContentData<K extends ContentKey> = z.output<(typeof CONTENT)[K]['schema']>;
export const CONTENT_KEYS = Object.keys(CONTENT) as ContentKey[];
export const isContentKey = (k: string): k is ContentKey => k in CONTENT;
