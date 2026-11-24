import 'server-only';
import { headers } from 'next/headers';
import { hmac } from './crypto';

/** Client IP as seen by the platform. On Vercel, x-forwarded-for is set by the edge and cannot be spoofed. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || '0.0.0.0';
}

/** Pseudonymous IP for logs and rate limits — raw IPs are never stored. */
export async function ipHash(): Promise<string> {
  return hmac(`ip:${await clientIp()}`).slice(0, 32);
}

export async function userAgent(): Promise<string> {
  const ua = (await headers()).get('user-agent') ?? '';
  return ua.slice(0, 200);
}
