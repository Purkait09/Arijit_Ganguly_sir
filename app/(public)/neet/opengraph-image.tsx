import { ogCard, ogSize } from '@/lib/og/card';

export const alt = 'NEET Preparation in Dakshineswar — Arijit Ganguly Sir';
export const size = ogSize;
export const contentType = 'image/png';

export default function Image() {
  return ogCard({ kicker: 'Medical entrance · Dakshineswar', title: 'NEET Preparation', accent: 'Biology-focused batch' });
}
