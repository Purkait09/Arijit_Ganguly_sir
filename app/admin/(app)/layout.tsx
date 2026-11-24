import { requireStaff, hasPermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { ADMIN_NAV } from '@/lib/admin-nav';
import { Shell } from '@/components/admin/Shell';

const ROLE_LABEL = { owner: 'Owner', admin: 'Administrator', editor: 'Content editor', teacher: 'Teacher' } as const;

export default async function AdminApp({ children }: { children: React.ReactNode }) {
  const u = await requireStaff();
  const nav = [];
  for (const g of ADMIN_NAV) {
    const items = [];
    for (const i of g.items) if (i.perm === null || (await hasPermission(u, i.perm))) items.push({ href: i.href, label: i.label, count: 0 });
    if (items.length) nav.push({ group: g.group, items });
  }
  if (await hasPermission(u, 'enquiry:read')) {
    const [r] = await withRole(u.role, u.userId, (tx) => tx<{ n: number }[]>`select count(*)::int as n from enquiries where status = 'new'`);
    const e = nav.flatMap((g) => g.items).find((i) => i.href === '/admin/enquiries');
    if (e) e.count = r?.n ?? 0;
  }
  return <Shell nav={nav} name={u.name} role={ROLE_LABEL[u.role]}>{children}</Shell>;
}
