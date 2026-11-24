/** Public URL of a stored media variant. Local storage is served by app/media/[...key]/route.ts. */
export function mediaUrl(storageKey: string): string {
  const supa = process.env.SUPABASE_URL;
  const bucket = process.env.SUPABASE_PUBLIC_BUCKET ?? 'media-public';
  if (process.env.STORAGE_PROVIDER === 'supabase' && supa) return `${supa}/storage/v1/object/public/${bucket}/${storageKey}`;
  return `/media/${storageKey}`;
}
