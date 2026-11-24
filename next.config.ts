import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';
const ga = process.env.NEXT_PUBLIC_GA_ID ? ' https://www.googletagmanager.com' : '';
const gaConnect = process.env.NEXT_PUBLIC_GA_ID
  ? ' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com' : '';
const turnstile = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? ' https://challenges.cloudflare.com' : '';
const storage = process.env.SUPABASE_URL ? ` ${process.env.SUPABASE_URL}` : '';

/**
 * CSP for statically generated public pages. Next.js inlines RSC payload scripts in static HTML,
 * which cannot carry a per-request nonce, so script-src needs 'unsafe-inline' here. Public pages
 * render no user-supplied HTML (React escaping only; CMS text is plain text / sanitised Markdown).
 * Admin pages get a strict nonce-based CSP from proxy.ts instead.
 */
const publicCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}${ga}${turnstile}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${storage}${gaConnect}`,
  "font-src 'self'",
  `connect-src 'self'${gaConnect}${turnstile}`,
  `frame-src https://www.google.com${turnstile}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(['staging', 'production'].includes(process.env.APP_ENV ?? '') ? ['upgrade-insecure-requests'] : []),
].join('; ');

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
];

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  typedRoutes: false,
  serverExternalPackages: ['@node-rs/argon2', 'sharp'],
  experimental: {
    authInterrupts: true,
    proxyClientMaxBodySize: '12mb', // proxy.ts must not truncate upload bodies
    serverActions: { bodySizeLimit: '12mb' }, // media uploads: the app rejects > 10 MB itself with a clear message
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [70, 75],
    remotePatterns: process.env.SUPABASE_URL ? [new URL(`${process.env.SUPABASE_URL}/storage/v1/object/public/**`)] : [],
  },
  async redirects() {
    return [{ source: '/classes', destination: '/programmes', permanent: true }];
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/((?!admin|api).*)', headers: [{ key: 'Content-Security-Policy', value: publicCsp }] },
      {
        source: '/(admin|api)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        ],
      },
      ...(process.env.APP_ENV === 'production'
        ? []
        : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]),
    ];
  },
};

export default config;
