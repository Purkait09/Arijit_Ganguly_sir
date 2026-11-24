import '@/styles/public.css';
import Link from 'next/link';
import { Header } from '@/components/public/Header';
import { NAV } from '@/lib/nav';

export const metadata = { title: 'Page not found · Arijit Ganguly Sir', robots: { index: false } };

export default function NotFound() {
  return (
    <>
      <Header tagline="Academic Tuition" items={NAV} />
      <main id="main" className="doc">
        <div className="container">
          <p className="label">404</p>
          <h1>That page could not be found.</h1>
          <p className="lede nf-lede">The page may have moved. These links lead to every section of the site.</p>
          <p className="more"><Link className="link-arrow" href="/"><span>Back to the homepage</span></Link></p>
        </div>
      </main>
    </>
  );
}
