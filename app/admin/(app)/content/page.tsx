import Link from 'next/link';
import { requirePagePermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { CONTENT, CONTENT_KEYS } from '@/lib/content/schemas';
import { FIELDS } from '@/lib/content/fields';
import { Badge, PageHead, fmtDateTime } from '@/components/admin/ui';

export const metadata = { title: 'Content' };

export default async function ContentIndex() {
  const u = await requirePagePermission('content:edit');
  const rows = await withRole(u.role, u.userId, (tx) => tx<{ key: string; status: string; created_at: Date }[]>`
    select distinct on (key) key, status::text, created_at from content_versions order by key, created_at desc`);
  const pub = await withRole(u.role, u.userId, (tx) => tx<{ key: string }[]>`select key from content_versions where status = 'published'`);
  return (
    <>
      <PageHead title="Website content" sub="Edit text section by section. Save a draft, preview it on the site, then publish. Every version is kept and can be restored." />
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Section</th><th>What it controls</th><th>State</th><th>Last edited</th></tr></thead>
          <tbody>
            {CONTENT_KEYS.map((k) => {
              const latest = rows.find((r) => r.key === k);
              const isPub = pub.some((p) => p.key === k);
              return (
                <tr key={k}>
                  <th scope="row"><Link href={`/admin/content/${k}`}>{CONTENT[k].label}</Link></th>
                  <td>{FIELDS[k].help}</td>
                  <td className="nowrap">{!latest ? <Badge kind="draft">Using defaults</Badge> : latest.status === 'draft' ? <Badge kind="draft">Unpublished draft</Badge> : isPub ? <Badge kind="published">Published</Badge> : <Badge kind="archived">—</Badge>}</td>
                  <td className="nowrap">{fmtDateTime(latest?.created_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
