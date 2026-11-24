import Link from 'next/link';

export function Wordmark({ tagline, onSlate = false }: { tagline: string; onSlate?: boolean }) {
  return (
    <Link href="/" className={`wm${onSlate ? ' on-slate' : ''}`}>
      <span className="wm-name">Arijit Ganguly Sir</span>
      <span className="wm-sub">{tagline}</span>
    </Link>
  );
}
