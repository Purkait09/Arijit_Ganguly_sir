import 'server-only';
import type { Metadata } from 'next';
import { getSite } from '../public-data';

export type PageKey = 'home' | 'about' | 'classes' | 'neet' | 'approach' | 'faq' | 'contact' | 'privacy' | 'terms' | 'notes';

/** Default titles/descriptions from the brief. "[AREA]" phrases are dropped when the area is not yet confirmed. */
function defaults(key: PageKey, area?: string) {
  const at = area ? ` in ${area}` : '';
  switch (key) {
    case 'home': return {
      title: `Arijit Ganguly Sir | Tuition & NEET Coaching${at}`,
      description: `Academic tuition by Arijit Ganguly Sir, backed by 24 years of teaching experience. Classes VI–X, XI–XII, NEET preparation and undergraduate Computer Science tuition${at}.`,
    };
    case 'about': return {
      title: 'About Arijit Ganguly Sir | 24 Years of Teaching Experience',
      description: 'Arijit Ganguly Sir’s qualifications — M.Sc., B.Ed. and PGD in Software Engineering (Jadavpur University) — his research experience at NICED, ICMR, and 24 years of teaching.',
    };
    case 'classes': return {
      title: 'School & College Tuition | Arijit Ganguly Sir',
      description: 'Tuition for Classes VI–X (Physics, Chemistry, Biology, Mathematics, Computer), Classes XI–XII (Biology, Computer), a NEET batch and B.Tech., B.Sc. and BCA Computer Science.',
    };
    case 'neet': return {
      title: `NEET Preparation${at} | Arijit Ganguly Sir`,
      description: 'A dedicated NEET batch with Biology-focused preparation, taught by Arijit Ganguly Sir (M.Sc., former Research Assistant at NICED, ICMR). Enquire about batch timings.',
    };
    case 'approach': return {
      title: 'Teaching Approach | Arijit Ganguly Sir',
      description: 'How Arijit Ganguly Sir teaches: conceptual understanding first, then guided problem-solving, independent practice, assessment and revision.',
    };
    case 'faq': return {
      title: 'Frequently Asked Questions | Arijit Ganguly Sir',
      description: 'Answers to common questions from parents and students about programmes, batches and admissions with Arijit Ganguly Sir.',
    };
    case 'contact': return {
      title: `Contact Arijit Ganguly Sir${area ? ` | ${area}` : ''}`,
      description: `Call or WhatsApp Arijit Ganguly Sir to ask about school, NEET and college tuition. Classes at R.K.P. Deb Road, May Dibas Pally${at}.`,
    };
    case 'privacy': return {
      title: 'Privacy Policy | Arijit Ganguly Sir',
      description: 'How enquiry and student information is collected, used, kept and protected, and how to exercise your rights.',
    };
    case 'terms': return {
      title: 'Terms and Conditions | Arijit Ganguly Sir',
      description: 'Terms for using this website and enquiring about tuition classes with Arijit Ganguly Sir.',
    };
    case 'notes': return {
      title: 'Notes from the Classroom | Arijit Ganguly Sir',
      description: 'Teacher-reviewed explanations and study notes from Arijit Ganguly Sir’s classes.',
    };
  }
}

const OVERRIDABLE = ['home', 'about', 'classes', 'neet', 'approach', 'faq', 'contact'] as const;

export async function pageMetadata(key: PageKey, path: string): Promise<Metadata> {
  const site = await getSite();
  const d = defaults(key, site.identity.area);
  const o: { title?: string; description?: string } = (OVERRIDABLE as readonly string[]).includes(key) ? site.seo[key as (typeof OVERRIDABLE)[number]] : {};
  const title = o.title ?? d.title;
  const description = o.description ?? d.description;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', locale: 'en_IN', siteName: 'Arijit Ganguly Sir', title, description, url: path },
    twitter: { card: 'summary_large_image', title, description },
  };
}
