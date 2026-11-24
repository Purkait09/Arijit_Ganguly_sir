import { ogCard, ogSize } from '@/lib/og/card';

export const alt = 'Arijit Ganguly Sir — Academic background and 24 years of teaching';
export const size = ogSize;
export const contentType = 'image/png';

export default function Image() {
  return ogCard({ kicker: 'About Sir', title: 'Academic background', accent: 'and 24 years of teaching' });
}
