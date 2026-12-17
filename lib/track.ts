// Single event layer for GA4 + Meta Pixel. Nothing is sent without consent. No personal data in params.
// Every event gets an event_id (shared by both platforms) so a future Cloudflare-side Meta CAPI call can deduplicate.
export const PIXEL_ID = '1896996128317743';
// GA4 Measurement ID (public, not a secret). A Cloudflare build variable NEXT_PUBLIC_GA4_ID overrides it.
const ga = process.env.NEXT_PUBLIC_GA4_ID || 'G-WSGDXHCR00';
export const GA4_ID = /^G-[A-Z0-9]{6,}$/.test(ga) ? ga : '';
type P = Record<string, string | number | boolean>;
type Item = { meta: string; ga: string; p: P; id: string };
type W = { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void };
const KEY = 'tech172-consent';
let queue: Item[] = [];
let lastPath = '';
const w = () => window as unknown as W;
export const getConsent = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export function setConsent(v: 'granted' | 'denied') {
  try { localStorage.setItem(KEY, v); } catch { /* storage blocked: choice lasts this visit only */ }
  if (v === 'denied') queue = [];
  lastPath = '';
}
const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
function send(i: Item) {
  w().fbq?.('track', i.meta, i.p, { eventID: i.id });
  w().gtag?.('event', i.ga, { ...i.p, event_id: i.id });
}
function emit(i: Item) {
  if (getConsent() !== 'granted') return;
  if (w().fbq) send(i); else queue.push(i);
}
export const flush = () => { const q = queue; queue = []; q.forEach(send); };
// metaName: Meta standard event. gaName: GA4 event name.
export const track = (metaName: string, gaName: string, p: P = {}) => emit({ meta: metaName, ga: gaName, p, id: uid() });
export function pageview(path: string) { if (path === lastPath) return; lastPath = path; emit({ meta: 'PageView', ga: 'page_view', p: {}, id: uid() }); }
export const trackContact = (method: 'whatsapp' | 'phone' | 'email') => track('Contact', 'contact', { method, page_path: window.location.pathname });
export const trackLead = (p: P) => track('Lead', 'generate_lead', p);
export const trackViewContent = (name: string, category: string) => track('ViewContent', 'view_service', { content_name: name, content_category: category });
// No booking feature exists yet. Call this only after a booking is confirmed.
export const trackSchedule = (p: P = {}) => track('Schedule', 'schedule', p);
