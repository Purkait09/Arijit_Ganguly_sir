import { ogCard, ogSize } from '@/lib/og/card';

export const alt = 'Arijit Ganguly Sir — Terms and conditions';
export const size = ogSize;
export const contentType = 'image/png';

export default function Image() {
  return ogCard({ kicker: 'Terms', title: 'Terms and', accent: 'conditions' });
}
