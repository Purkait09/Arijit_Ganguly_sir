import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import '@/styles/tokens.css';
import '@/styles/global.css';

// Public website: Inter Tight (OFL), one variable file for every weight. Preloaded.
const interTight = localFont({
  src: [{ path: './fonts/inter-tight-latin-wght-normal.woff2', style: 'normal', weight: '100 900' }],
  variable: '--font-inter-tight',
  display: 'swap',
  fallback: ['Helvetica Neue', 'Arial', 'system-ui', 'sans-serif'],
});

// Newsreader and DM Sans are used by the admin panel only, so they are not preloaded.
const newsreader = localFont({
  src: [{ path: './fonts/newsreader-latin-wght-normal.woff2', style: 'normal', weight: '200 800' }],
  variable: '--font-newsreader',
  display: 'swap',
  preload: false,
  fallback: ['Iowan Old Style', 'Palatino Linotype', 'Georgia', 'serif'],
});
// Italic is used only for accents; it is not preloaded so it never competes with first paint.
const newsreaderItalic = localFont({
  src: [{ path: './fonts/newsreader-latin-wght-italic.woff2', style: 'italic', weight: '200 800' }],
  variable: '--font-newsreader-italic',
  display: 'swap',
  preload: false,
});
const dmSans = localFont({
  src: [{ path: './fonts/dm-sans-latin-wght-normal.woff2', style: 'normal', weight: '100 1000' }],
  variable: '--font-dmsans',
  display: 'swap',
  preload: false,
  fallback: ['system-ui', 'Segoe UI', 'sans-serif'],
});

// Bengali (Noto Sans Bengali, Bengali subset only). Not preloaded: it is fetched only if a page
// actually contains Bengali text marked with lang="bn".
const notoBengali = localFont({
  src: [
    { path: './fonts/noto-sans-bengali-bengali-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/noto-sans-bengali-bengali-500-normal.woff2', weight: '500', style: 'normal' },
  ],
  variable: '--font-noto-bengali',
  display: 'swap',
  preload: false,
});

// Geist Mono (OFL) for small uppercase labels and metadata. Not preloaded.
const geistMono = localFont({
  src: [
    { path: './fonts/geist-mono-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/geist-mono-latin-500-normal.woff2', weight: '500', style: 'normal' },
  ],
  variable: '--font-geist-mono',
  display: 'swap',
  preload: false,
  fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  applicationName: 'Arijit Ganguly',
  formatDetection: { telephone: false },
  robots: process.env.APP_ENV === 'production' ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#f3f2ee', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning className={`${interTight.variable} ${newsreader.variable} ${newsreaderItalic.variable} ${dmSans.variable} ${notoBengali.variable} ${geistMono.variable}`}>
      <body id="top">{children}</body>
    </html>
  );
}
