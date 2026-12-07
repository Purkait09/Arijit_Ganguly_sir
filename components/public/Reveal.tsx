'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

declare global { interface Window { __motion?: { scan: () => void } } }

/**
 * Scroll motion lives in /motion.js (plain JavaScript, so the static export runs it too). After a
 * client-side navigation, ask it to pick up the new page's headings and sections.
 */
export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    document.documentElement.classList.add('js');
    window.__motion?.scan();
  }, [path]);
  return null;
}
