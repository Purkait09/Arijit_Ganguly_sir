import type { ReactNode } from 'react';

export function AuthCard({ title, sub, children }: { title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <main className="auth">
      <div className="auth-card">
        <span className="wm-name">Arijit Ganguly</span>
        <span className="wm-sub">Administration</span>
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
        {children}
        <p className="auth-note">Authorised staff only. All access is recorded. Unauthorised access or attempts to access this system are prohibited.</p>
      </div>
    </main>
  );
}
