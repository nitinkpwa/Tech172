// Single event layer for GA4 + Meta Pixel. Nothing is sent without consent. No personal data in params.
// Every event gets an event_id (shared by both platforms) so a future Cloudflare-side Meta CAPI call can deduplicate.
export const PIXEL_ID = '1896996128317743';
// GA4 Measurement ID (public, not a secret). A Cloudflare build variable NEXT_PUBLIC_GA4_ID overrides it.
const ga = process.env.NEXT_PUBLIC_GA4_ID || 'G-WSGDXHCR00';
export const GA4_ID = /^G-[A-Z0-9]{6,}$/.test(ga) ? ga : '';
type P = Record<string, string | number | boolean>;
type Item = { meta: string; ga: string; p: P; id: string };
type W = { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void };
import { cleanUrl, getAttribution } from './attribution';
import { getConsent, setConsentValue } from './consent';
export { getConsent };
// Meta Conversions API Worker. The access token lives only in that Worker, never in this site.
const CAPI_URL = process.env.NEXT_PUBLIC_CAPI_URL || 'https://tech172-capi.tech172.workers.dev/event';
const debug = () => { try { return process.env.NODE_ENV !== 'production' || localStorage.getItem('tech172-debug') === '1'; } catch { return false; } };
const log = (...a: unknown[]) => { if (debug()) console.debug('[tech172:track]', ...a); };
const cookie = (n: string) => document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)'))?.[1];
const fbc = () => { const c = cookie('_fbc'); if (c) return c; const id = new URLSearchParams(location.search).get('fbclid'); return id ? `fb.1.${Date.now()}.${id}` : undefined; };
const seen = new Map<string, number>();
const dup = (k: string, ms: number) => { if (getConsent() !== 'granted') return true; const n = Date.now(); if ((seen.get(k) || 0) + ms > n) return true; seen.set(k, n); return false; };
let queue: Item[] = [];
let lastPath = '';
let lastView = '';
let lastViewPath = '';
const w = () => window as unknown as W;
const pathNow = () => (typeof location !== 'undefined' ? location.pathname : '');
const syncViewPath = () => { const p = pathNow(); if (p !== lastViewPath) { lastViewPath = p; lastView = ''; } };
export function setConsent(v: 'granted' | 'denied') {
  setConsentValue(v);
  if (v === 'denied') queue = [];
  lastPath = '';
  lastView = '';
  lastViewPath = '';
  try { window.dispatchEvent(new Event('tech172-consent')); } catch { /* non-browser */ }
}
const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
// Server copy of the same event, same event_id, so Meta merges it with the browser Pixel event. Never throws.
const CAPI_EVENTS = ['PageView', 'Contact', 'Lead', 'CompleteRegistration', 'ViewContent'];
async function server(i: Item) {
  if (!CAPI_EVENTS.includes(i.meta)) return; // Schedule stays browser-only until a real booking flow exists
  for (let n = 0; n < 6 && !cookie('_fbp'); n++) await new Promise(r => setTimeout(r, 100)); // brief wait for the Pixel to set _fbp; short so a visitor leaving the page can't orphan the browser event
  const extra = i.meta === 'Contact' || i.meta === 'Lead' ? { attribution: getAttribution() }
    : i.meta === 'ViewContent' ? { custom_data: { content_name: i.p.content_name, content_category: i.p.content_category } } : {};
  const body = JSON.stringify({ event_name: i.meta, event_id: i.id, event_source_url: cleanUrl(), fbp: cookie('_fbp'), fbc: fbc(), ...extra }); // undefined fbp/fbc are dropped
  const init = { method: 'POST', body, keepalive: true };
  try { const r = await fetch(CAPI_URL, { ...init, headers: { 'Content-Type': 'application/json' } }); log('CAPI', i.meta, i.id, r.status); }
  catch { // CORS preflight not allowed or network error: retry once as a simple request (request is delivered; response is not readable)
    try { await fetch(CAPI_URL, { ...init, mode: 'no-cors', headers: { 'Content-Type': 'text/plain' } }); log('CAPI (no-cors retry)', i.meta, i.id); }
    catch (e) { log('CAPI failed, browser event unaffected', i.meta, i.id, e); }
  }
}
function send(i: Item) {
  const fbq = w().fbq;
  if (!fbq) { queue.push(i); return; } // Pixel stub not ready yet: keep the event so the browser copy is not dropped
  log('event', i.meta, i.id, i.p);
  fbq('track', i.meta, i.meta === 'ViewContent' ? i.p : (CAPI_EVENTS.includes(i.meta) ? {} : i.p), { eventID: i.id });
  w().gtag?.('event', i.ga, { ...i.p, event_id: i.id });
  server(i).catch(() => {});
}
function emit(i: Item) {
  if (getConsent() !== 'granted') return false;
  if (w().fbq) send(i); else queue.push(i);
  return true;
}
export const flush = () => { if (!w().fbq) return; const q = queue; queue = []; q.forEach(send); };
// metaName: Meta standard event. gaName: GA4 event name.
// Returns the event_id actually used (or '' if nothing was sent), so callers can keep it, e.g. across the WhatsApp handoff.
export const track = (metaName: string, gaName: string, p: P = {}) => { const id = uid(); return emit({ meta: metaName, ga: gaName, p, id }) ? id : ''; };
export function pageview(path: string) { if (path === lastPath) return; lastPath = path; syncViewPath(); emit({ meta: 'PageView', ga: 'page_view', p: {}, id: uid() }); }
// Which kind of contact action is this link? WhatsApp (incl. Let's Talk), phone, email, or a contact CTA button.
export function contactMethod(a: Element | null): 'whatsapp' | 'phone' | 'email' | 'cta' | '' {
  const href = a?.getAttribute('href') || '';
  if (href.startsWith('https://wa.me/')) return 'whatsapp';
  if (href.startsWith('tel:')) return 'phone';
  if (href.startsWith('mailto:')) return 'email';
  if (/^\/contact\/?(\?|#|$)/.test(href) && /\bbtn\b/.test(a?.className || '')) return 'cta'; // buttons like "Start a Project", not the plain menu link
  return '';
}
export const trackContact = (method: 'whatsapp' | 'phone' | 'email' | 'cta', target = '') => !dup('contact:' + (target || method), 3000) && track('Contact', 'contact', { method, page_path: window.location.pathname });
export const trackLead = (p: P) => (dup('lead', 10000) ? '' : track('Lead', 'generate_lead', p));
// No sign-up feature exists yet. Call only after an account is actually created.
export const trackRegistration = (p: P = {}) => track('CompleteRegistration', 'sign_up', p);
export const trackViewContent = (name: string, category: string) => {
  syncViewPath();
  const key = `${pathNow()}|${name}|${category}`;
  if (key === lastView) return '';
  lastView = key;
  return track('ViewContent', 'view_service', { content_name: name, content_category: category });
};
// No booking feature exists yet. Call this only after a booking is confirmed.
export const trackSchedule = (p: P = {}) => track('Schedule', 'schedule', p);

// Stores the visit's attribution against the enquiry reference that goes into the WhatsApp message, so the WhatsApp AI / backend can later
// send QualifiedLead or Purchase with the right fbp/fbc. Consent-gated, never throws, contains no name, phone or message text.
export async function saveEnquiry(ref: string, leadEventId: string) {
  if (getConsent() !== 'granted') return;
  try {
    const r = await fetch(CAPI_URL.replace(/\/event$/, '/attribution'), { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref, event_id: leadEventId, fbp: cookie('_fbp'), fbc: fbc(), ...getAttribution() }) });
    log(r.ok ? 'attribution saved' : 'attribution NOT saved (Worker answered ' + r.status + ')', ref);
  } catch (e) { log('attribution not saved', ref, e); }
}
