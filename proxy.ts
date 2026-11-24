import { NextResponse, type NextRequest } from 'next/server';

/**
 * Runs before every matched request:
 *  • canonical host (www → apex) redirect in production
 *  • CSRF defence in depth: non-GET requests to /admin or /api must come from our own origin
 *  • strict per-request nonce CSP for /admin (dynamically rendered)
 * Authentication itself is NOT decided here — every page, action and route handler verifies
 * the session and permissions against the database.
 */
export function proxy(request: NextRequest) {
  const url = request.nextUrl;
  const host = request.headers.get('host') ?? '';
  const site = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : null;

  if (process.env.APP_ENV === 'production' && site && host === `www.${site.host}`) {
    const to = new URL(url.pathname + url.search, site);
    return NextResponse.redirect(to, 308);
  }

  const isPrivate = url.pathname.startsWith('/admin') || url.pathname.startsWith('/api');
  const method = request.method.toUpperCase();
  if (isPrivate && !['GET', 'HEAD', 'OPTIONS'].includes(method) && !url.pathname.startsWith('/api/cron/')) {
    const origin = request.headers.get('origin');
    const expected = `${url.protocol}//${host}`;
    if (!origin || (origin !== expected && origin !== site?.origin)) {
      return new NextResponse('Cross-origin request blocked', { status: 403 });
    }
  }

  if (!url.pathname.startsWith('/admin')) return NextResponse.next();

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const isDev = process.env.NODE_ENV === 'development';
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    `style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    `img-src 'self' data: blob:${process.env.SUPABASE_URL ? ` ${process.env.SUPABASE_URL}` : ''}`,
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(['staging', 'production'].includes(process.env.APP_ENV ?? '') ? ['upgrade-insecure-requests'] : []),
  ].join('; ');

  const reqHeaders = new Headers(request.headers);
  reqHeaders.set('x-nonce', nonce);
  reqHeaders.set('Content-Security-Policy', csp);
  const res = NextResponse.next({ request: { headers: reqHeaders } });
  res.headers.set('Content-Security-Policy', csp);
  return res;
}

export const config = {
  matcher: [
    {
      source: '/((?!_next/static|_next/image|favicon.ico|fonts/).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
