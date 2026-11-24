import { ogCard, ogSize } from '@/lib/og/card';

export const alt = 'Arijit Ganguly Sir — Understand the idea, then practise it.';
export const size = ogSize;
export const contentType = 'image/png';

export default function Image() {
  return ogCard({ kicker: 'Teaching approach', title: 'Understand the idea,', accent: 'then practise it.' });
}
