import type { Metadata } from 'next';
import '@/styles/admin.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: { default: 'Admin · Arijit Ganguly Sir', template: '%s · Admin' },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="adm">{children}</div>;
}
