'use client';
import Link from 'next/link';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { captureAttribution, persistAttribution } from '@/lib/attribution';
import { GA4_ID, PIXEL_ID, contactMethod, flush, getConsent, pageview, setConsent, trackContact } from '@/lib/track';
// Official Meta Pixel base code. No automatic PageView, and disablePushState stops Meta's own PageView on route changes
// (those carry no event_id and cannot be deduplicated). Every PageView is sent by lib/track.ts with an event_id.
// (no PageView in the snippet: route changes are tracked below) + optional GA4 stub, in one inline script.
const boot = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq.disablePushState=true;fbq('init','${PIXEL_ID}');`
  + (GA4_ID ? `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA4_ID}',{send_page_view:false});` : '');
export default function Tracking() {
  const path = usePathname();
  const [consent, setC] = useState<string | null>('pending');
  useEffect(() => setC(getConsent()), []);
  useEffect(() => { captureAttribution(); if (consent === 'granted') { persistAttribution(); pageview(path); } }, [consent, path]);
  useEffect(() => { // Pixel stub can appear after the first queued events; flush once fbq exists
    if (consent !== 'granted') return;
    const t = window.setInterval(() => { if ((window as unknown as { fbq?: unknown }).fbq) { flush(); window.clearInterval(t); } }, 50);
    const stop = window.setTimeout(() => window.clearInterval(t), 5000);
    return () => { window.clearInterval(t); window.clearTimeout(stop); };
  }, [consent]);
  useEffect(() => { // one delegated listener covers every WhatsApp, phone and email link, now and later
    if (consent !== 'granted') return;
    const h = (e: MouseEvent) => { const a = (e.target as Element).closest?.('a') ?? null; const m = contactMethod(a); if (m) trackContact(m, a?.getAttribute('href') || ''); }; // per-button duplicate guard
    document.addEventListener('click', h);
    return () => document.removeEventListener('click', h);
  }, [consent]);
  const choose = (v: 'granted' | 'denied') => { setConsent(v); setC(v); };
  return <>
    {consent === 'granted' && <>
      <Script id="tracking-init" strategy="afterInteractive" onReady={flush}>{boot}</Script>
      {GA4_ID && <Script id="gtag-lib" src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`} strategy="afterInteractive" />}
    </>}
    {consent === null && <div role="dialog" aria-label="Cookie preferences" data-companion-avoid className="cookie-sheet text-sm text-mute">
      <p>We use Google Analytics and Meta Pixel to understand visits and measure our ads. Allow them? See our <Link href="/privacy/" className="text-paper underline">privacy notice</Link>.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => choose('granted')} className="btn btn-acid min-h-11 flex-1 !px-4 sm:flex-none">Accept</button>
        <button type="button" onClick={() => choose('denied')} className="btn btn-ghost min-h-11 flex-1 !px-4 sm:flex-none">Decline</button>
      </div>
    </div>}
  </>;
}
