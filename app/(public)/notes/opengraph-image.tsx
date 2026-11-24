import { ogCard, ogSize } from '@/lib/og/card';

export const alt = 'Arijit Ganguly Sir — Notes from the Classroom';
export const size = ogSize;
export const contentType = 'image/png';

export default function Image() {
  return ogCard({ kicker: 'Notes from the Classroom', title: 'Notes from', accent: 'the Classroom' });
}
