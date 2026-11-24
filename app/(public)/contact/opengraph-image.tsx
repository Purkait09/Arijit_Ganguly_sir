import { ogCard, ogSize } from '@/lib/og/card';

export const alt = 'Arijit Ganguly Sir — Enquire about classes';
export const size = ogSize;
export const contentType = 'image/png';

export default function Image() {
  return ogCard({ kicker: 'Contact & admissions', title: 'Enquire about', accent: 'classes' });
}
