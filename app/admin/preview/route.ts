import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { currentUser, hasPermission } from '@/lib/auth/current';

const PATHS = new Set(['/', '/about', '/classes', '/teaching-approach', '/faq', '/contact']);

/** Enables draft preview for signed-in editors only, then opens the requested public page. */
export async function GET(req: Request) {
  const u = await currentUser();
  if (!u || !u.mfaPassed || !(await hasPermission(u, 'content:edit'))) return new Response('Forbidden', { status: 403 });
  const path = new URL(req.url).searchParams.get('path') ?? '/';
  (await draftMode()).enable();
  redirect(PATHS.has(path) ? path : '/');
}
