'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { isEvent, sanitizeParams, type AnalyticsEvent } from '@/lib/analytics/events';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const KEY = 'ags-analytics-consent';
type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };

function read(): string | null { try { return localStorage.getItem(KEY); } catch { return null; } }
function write(v: string) { try { localStorage.setItem(KEY, v); } catch { /* storage unavailable */ } }

/** Sends an allow-listed event with sanitised parameters, only when analytics is loaded with consent. */
export function track(event: AnalyticsEvent, params: Record<string, unknown> = {}) {
  const w = window as W;
  if (!GA_ID || !w.gtag || read() !== 'granted') return;
  w.gtag('event', event, sanitizeParams(params));
}

function load() {
  const w = window as W;
  if (!GA_ID || w.gtag) return;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() { w.dataLayer!.push(arguments); }; // eslint-disable-line prefer-rest-params
  w.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  w.gtag('js', new Date());
  // Page paths only; no user IDs, no ad features, IP anonymised by GA4 by default.
  w.gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(s);
}

/** Minimal consent banner (shown only if GA is configured) + delegated click tracking via data-track. */
export function Analytics() {
  const [ask, setAsk] = useState(false);
  const path = usePathname();

  useEffect(() => {
    if (!GA_ID) return;
    const c = read();
    if (c === 'granted') load();
    else if (c !== 'denied') setAsk(true);
  }, []);

  useEffect(() => { if (path === '/classes') track('view_classes', { page_path: '/classes' }); }, [path]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest<HTMLElement>('[data-track]');
      const ev = a?.dataset.track;
      if (ev && isEvent(ev)) track(ev, { page_path: location.pathname });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  if (!ask) return null;
  return (
    <div className="consent" role="dialog" aria-label="Analytics preference">
      <p>May we use Google Analytics to count visits and see which pages are useful? No names, phone numbers or enquiry details are ever shared. <Link href="/privacy">Privacy policy</Link></p>
      <div className="btn-row">
        <button type="button" className="btn" onClick={() => { write('granted'); setAsk(false); load(); }}>Allow</button>
        <button type="button" className="btn btn-outline" onClick={() => { write('denied'); setAsk(false); }}>No thanks</button>
      </div>
    </div>
  );
}
