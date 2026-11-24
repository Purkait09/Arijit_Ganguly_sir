import type { MetadataRoute } from 'next';

/**
 * robots.txt is crawler etiquette, not security: /admin is protected by authentication and
 * sends `X-Robots-Tag: noindex`. Non-production environments disallow everything.
 */
export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL!.replace(/\/$/, '');
  if (process.env.APP_ENV !== 'production') return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
