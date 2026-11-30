'use client';
import { useEffect, useState } from 'react';

/** Live India time in the stage corner. Static HTML shows "IST · Kolkata" until it hydrates. */
export function StageClock() {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => {
    const fmt = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
    setT(fmt());
    const id = setInterval(() => setT(fmt()), 30_000);
    return () => clearInterval(id);
  }, []);
  return <span suppressHydrationWarning>{t ? `${t} IST` : 'IST · Kolkata'}</span>;
}
