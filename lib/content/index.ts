import 'server-only';
import { cache } from 'react';
import { withRole, type Tx } from '../db';
import { CONTENT, type ContentData, type ContentKey } from './schemas';

/** Parses stored data against the current schema; falls back to defaults if the stored shape is outdated. */
export function parseContent<K extends ContentKey>(key: K, data: unknown): ContentData<K> {
  const schema = CONTENT[key].schema;
  const r = schema.safeParse(data ?? {});
  return (r.success ? r.data : schema.parse({})) as ContentData<K>;
}

async function load(tx: Tx, key: ContentKey, draft: boolean) {
  const rows = draft
    ? await tx<{ data: unknown }[]>`select data from content_versions where key = ${key} and status in ('draft','published') order by created_at desc limit 1`
    : await tx<{ data: unknown }[]>`select data from content_versions where key = ${key} and status = 'published'`;
  return rows[0]?.data;
}

/** Published content for public pages. `draft` (preview) is only honoured for signed-in editors — see lib/public-data. */
export const getContent = cache(async <K extends ContentKey>(key: K, draft = false): Promise<ContentData<K>> => {
  const data = await withRole(draft ? 'editor' : 'public', null, (tx) => load(tx, key, draft));
  return parseContent(key, data);
});
