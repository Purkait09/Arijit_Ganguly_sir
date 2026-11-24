import '@/styles/admin.css';
import Link from 'next/link';

export default function Forbidden() {
  return (
    <div className="adm">
      <main className="forbidden" id="main">
        <p className="label">403</p>
        <h1>You don’t have access to this page</h1>
        <p className="muted">Your role does not include this area. If you need access, ask the owner of the site.</p>
        <p className="more"><Link className="link-arrow" href="/admin"><span>Back to the dashboard</span></Link></p>
      </main>
    </div>
  );
}
