// First-party campaign attribution: only what the URL really contains (UTMs, fbclid) plus the landing page. Nothing is invented.
// Kept in memory until the visitor accepts cookies, then saved in localStorage for 30 days.
import { getConsent } from './consent';
const KEY = 'tech172-attribution', DAYS = 30 * 864e5;
const PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'] as const;
export type Attribution = Partial<Record<(typeof PARAMS)[number] | 'landing_url' | 'referrer', string>>;
let mem: Attribution | null = null;
export function captureAttribution() {
  if (typeof window === 'undefined') return;
  const q = new URLSearchParams(location.search); const found: Attribution = {}; let any = false;
  for (const k of PARAMS) { const v = q.get(k); if (v) { found[k] = v.slice(0, 200); any = true; } }
  if (!any && mem) return;
  if (any) { // a campaign click: record it with a clean landing URL that holds only the campaign parameters
    const keep = new URLSearchParams(); PARAMS.forEach(k => found[k] && keep.set(k, found[k]!));
    found.landing_url = (location.origin + location.pathname + '?' + keep).slice(0, 500);
    try { found.referrer = document.referrer ? new URL(document.referrer).origin : undefined; } catch { /* ignore */ }
    mem = found; persistAttribution(true); return;
  }
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && Date.now() - s.ts < DAYS) { mem = s.a; return; } } catch { /* ignore */ }
  mem = { landing_url: location.origin + location.pathname };
}
export function persistAttribution(onlyIfConsented = false) {
  if (!mem || (onlyIfConsented && getConsent() !== 'granted')) return;
  try { if (getConsent() === 'granted') localStorage.setItem(KEY, JSON.stringify({ a: mem, ts: Date.now() })); } catch { /* storage blocked */ }
}
export const getAttribution = (): Attribution => mem || {};
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no look-alike characters
export function makeRef() { const b = crypto.getRandomValues(new Uint8Array(6)); return 'T172-' + [...b].map(x => ALPHA[x % ALPHA.length]).join(''); }
// Page URL for server events: path plus campaign parameters only, so stray parameters (emails, ids) never leave the site.
export function cleanUrl() { const q = new URLSearchParams(location.search), keep = new URLSearchParams(); PARAMS.forEach(k => q.get(k) && keep.set(k, q.get(k)!.slice(0, 200))); const s = keep.toString(); return location.origin + location.pathname + (s ? '?' + s : ''); }
