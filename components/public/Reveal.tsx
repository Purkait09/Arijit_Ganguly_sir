'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

declare global { interface Window { __motion?: { scan: () => void }; __models?: { scan: () => void } } }

/**
 * Scroll motion lives in /motion.js and the 3D models in /models.js (plain JavaScript, so the
 * static export runs them too). Mark the page as hydrated (models.js waits for this before adding
 * canvases), and after a client-side navigation ask both to pick up the new page.
 */
export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    document.documentElement.classList.add('js');
    document.documentElement.dataset.hydrated = '1';
    window.__motion?.scan();
    window.__models?.scan();
  }, [path]);
  return null;
}
