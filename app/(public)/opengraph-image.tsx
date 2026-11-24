import { ogCard, ogSize } from '@/lib/og/card';

export const alt = 'Arijit Ganguly Sir — Understanding first. Excellence follows.';
export const size = ogSize;
export const contentType = 'image/png';

export default function Image() {
  return ogCard({ kicker: 'Academic Tuition · Kolkata', title: 'Understanding first.', accent: 'Excellence follows.' });
}
