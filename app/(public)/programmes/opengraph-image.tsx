import { ogCard, ogSize } from '@/lib/og/card';

export const alt = 'Arijit Ganguly Sir — School and college tuition';
export const size = ogSize;
export const contentType = 'image/png';

export default function Image() {
  return ogCard({ kicker: 'Academic programmes', title: 'School and', accent: 'college tuition' });
}
