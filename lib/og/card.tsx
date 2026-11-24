import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const ogSize = { width: 1200, height: 630 };

/** Original 1200×630 social image in the site's typography. No photographs or generated portraits. */
export async function ogCard({ kicker, title, accent, footer }: { kicker: string; title: string; accent?: string; footer?: string }) {
  const dir = join(process.cwd(), 'app/fonts/og');
  const [serif, serifItalic, sans] = await Promise.all([
    readFile(join(dir, 'Newsreader-Regular.woff')), readFile(join(dir, 'Newsreader-Italic.woff')), readFile(join(dir, 'DMSans-Medium.woff')),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        background: '#F5F1E8', padding: '72px 80px', borderBottom: '18px solid #1D3040' }}>
        <div style={{ fontFamily: 'DM Sans', fontSize: 20, letterSpacing: 3.5, textTransform: 'uppercase', color: '#5A6857' }}>{kicker}</div>
        <div style={{ display: 'flex', flexDirection: 'column', fontFamily: 'Newsreader', fontSize: title.length > 40 ? 64 : 84, lineHeight: 1.04, color: '#1D3040' }}>
          <span>{title}</span>
          {accent && <span style={{ fontStyle: 'italic', color: '#A34F40' }}>{accent}</span>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontFamily: 'Newsreader', fontSize: 40, color: '#1D3040' }}>Arijit Ganguly Sir</span>
          <span style={{ fontFamily: 'DM Sans', fontSize: 23, color: '#5E6264', marginTop: 8 }}>{footer ?? 'M.Sc. · B.Ed. · PGD in Software Engineering · 24 years of teaching'}</span>
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: 'Newsreader', data: serif, style: 'normal', weight: 400 },
        { name: 'Newsreader', data: serifItalic, style: 'italic', weight: 400 },
        { name: 'DM Sans', data: sans, style: 'normal', weight: 500 },
      ],
    },
  );
}
