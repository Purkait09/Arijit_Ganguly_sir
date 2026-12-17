import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const ogSize = { width: 1200, height: 630 };

/**
 * Original 1200×630 share image in the site's off-white mono style: Inter Tight, near-black type,
 * one signal-orange dot and the rendered 3D atom. No photographs or generated portraits.
 */
export async function ogCard({ kicker, title, accent, footer }: { kicker: string; title: string; accent?: string; footer?: string }) {
  const dir = join(process.cwd(), 'app/fonts/og');
  const [regular, medium, atomPng] = await Promise.all([
    readFile(join(dir, 'inter-tight-latin-400-normal.woff')), readFile(join(dir, 'inter-tight-latin-500-normal.woff')),
    readFile(join(process.cwd(), 'public/models/atom.png')), // rendered by scripts/render-posters.mjs
  ]);
  const atom = `data:image/png;base64,${atomPng.toString('base64')}`;
  const big = (title.length + (accent?.length ?? 0)) > 44;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        background: '#F3F2EE', padding: '64px 72px', fontFamily: 'Inter Tight', color: '#111111', position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 20, letterSpacing: 2.5, textTransform: 'uppercase', color: '#5B5B57' }}>
          <span>[ {kicker} ]</span>
          <span>School · NEET · Undergraduate</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered by ImageResponse, not the browser */}
        <img src={atom} width={300} height={300} alt="" style={{ position: 'absolute', right: 40, top: 70 }} />
        <div style={{ display: 'flex', flexDirection: 'column', fontWeight: 500, fontSize: big ? 76 : 100, lineHeight: 0.92, letterSpacing: big ? -3 : -4.5, maxWidth: 900 }}>
          <span>{title}</span>
          {accent && <span style={{ fontWeight: 400, color: '#5B5B57' }}>{accent}</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1.5px solid rgba(17,17,17,0.2)', paddingTop: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ width: 16, height: 16, borderRadius: 8, background: '#FF4D1A', marginRight: 14 }} />
            <span style={{ fontWeight: 500, fontSize: 34, letterSpacing: -1 }}>Arijit Ganguly</span>
          </div>
          <span style={{ fontSize: 21, color: '#5B5B57' }}>{footer ?? 'M.Sc. · B.Ed. · PGD in Software Engineering · 24 years of teaching'}</span>
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: 'Inter Tight', data: regular, style: 'normal', weight: 400 },
        { name: 'Inter Tight', data: medium, style: 'normal', weight: 500 },
      ],
    },
  );
}
