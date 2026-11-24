import 'server-only';
import type { Site } from '../public-data';

const base = () => process.env.NEXT_PUBLIC_SITE_URL!.replace(/\/$/, '');
const url = (p: string) => `${base()}${p}`;

/** WebSite + Person + organisation. LocalBusiness is added only once a real street address is confirmed. */
export function siteGraph(site: Site) {
  const c = site.contact;
  const hasAddress = !!(c.street && c.locality);
  const org: Record<string, unknown> = {
    '@type': hasAddress ? ['EducationalOrganization', 'LocalBusiness'] : 'EducationalOrganization',
    '@id': url('/#organization'),
    name: site.identity.centreName ?? 'Arijit Ganguly Sir — Academic Tuition',
    url: url('/'),
  };
  if (c.phone) org.telephone = c.phone.replace(/[^\d+]/g, '');
  if (site.identity.area) org.areaServed = site.identity.area;
  org.hasOfferCatalog = {
    '@type': 'OfferCatalog',
    name: 'Academic programmes',
    itemListElement: site.programmes.items.map((p) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Course', name: p.title, description: p.summary, provider: { '@id': url('/#organization') } },
    })),
  };
  if (c.email) org.email = c.email;
  if (c.mapLink) org.hasMap = c.mapLink;
  if (site.photos.exterior) org.image = new URL(site.photos.exterior.url, base()).href;
  if (hasAddress) {
    org.address = {
      '@type': 'PostalAddress', streetAddress: c.street, addressLocality: c.locality,
      addressRegion: 'West Bengal', addressCountry: 'IN', ...(c.postalCode ? { postalCode: c.postalCode } : {}),
    };
  }
  const cr = site.credentials;
  const person: Record<string, unknown> = {
    '@type': 'Person',
    '@id': url('/about#person'),
    name: 'Arijit Ganguly',
    jobTitle: 'Teacher',
    url: url('/about'),
    alumniOf: [
      { '@type': 'CollegeOrUniversity', name: 'Jadavpur University' },
      { '@type': 'CollegeOrUniversity', name: 'Baba Saheb Ambedkar Education University' },
      ...(cr.mscInstitution ? [{ '@type': 'CollegeOrUniversity', name: cr.mscInstitution }] : []),
    ],
    hasCredential: [
      { '@type': 'EducationalOccupationalCredential', name: cr.mscSubject ? `M.Sc. in ${cr.mscSubject}` : 'M.Sc.' },
      { '@type': 'EducationalOccupationalCredential', name: 'B.Ed.' },
      { '@type': 'EducationalOccupationalCredential', name: 'Postgraduate Diploma in Software Engineering' },
    ],
  };
  if (site.photos.portrait) person.image = new URL(site.photos.portrait.url, base()).href;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': url('/#website'), url: url('/'), name: 'Arijit Ganguly Sir', inLanguage: 'en-IN', publisher: { '@id': url('/#organization') } },
      org,
      person,
    ],
  };
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '/' }, ...items].map((it, i) => ({
      '@type': 'ListItem', position: i + 1, name: it.name, item: url(it.path),
    })),
  };
}
