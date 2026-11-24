import 'server-only';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { env } from '../env';

/** Writes a processed (re-encoded, metadata-free) public image variant. */
export async function putPublic(key: string, body: Buffer, contentType: string): Promise<void> {
  const e = env();
  if (e.STORAGE_PROVIDER === 'supabase') {
    if (!e.SUPABASE_URL || !e.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Storage is not configured');
    const res = await fetch(`${e.SUPABASE_URL}/storage/v1/object/${e.SUPABASE_PUBLIC_BUCKET}/${key}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${e.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': contentType, 'Cache-Control': 'max-age=31536000', 'x-upsert': 'false' },
      body: new Uint8Array(body),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`Storage upload failed (${res.status})`);
    return;
  }
  const path = join(process.cwd(), 'storage/public', key);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, body, { flag: 'wx' });
}

export async function removePublic(prefix: string): Promise<void> {
  const e = env();
  if (e.STORAGE_PROVIDER === 'supabase') {
    await fetch(`${e.SUPABASE_URL}/storage/v1/object/${e.SUPABASE_PUBLIC_BUCKET}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${e.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefixes: [prefix] }),
    }).catch(() => {});
    return;
  }
  if (/^[0-9a-f-]{36}\/\d{2,4}\.webp$/.test(prefix)) await rm(join(process.cwd(), 'storage/public', dirname(prefix)), { recursive: true, force: true });
}
