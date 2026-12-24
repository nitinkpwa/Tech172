// tech172-capi: Meta Conversions API relay for tech172.com.
// Secrets (already set): META_DATASET_ID, META_CAPI_ACCESS_TOKEN, optional META_TEST_EVENT_CODE.
// New and optional: BACKEND_API_KEY (enables /backend/event), ENQUIRY_KV (KV binding, enables /attribution + ref lookup).
// Preview/test versions must bind PREVIEW_ENQUIRY_KV and must never read or write ENQUIRY_KV.
type KV = { get(k: string): Promise<string | null>; put(k: string, v: string, o?: { expirationTtl?: number }): Promise<void> };
export interface Env {
  META_DATASET_ID: string; META_CAPI_ACCESS_TOKEN: string; META_TEST_EVENT_CODE?: string;
  BACKEND_API_KEY?: string; ENQUIRY_KV?: KV; PREVIEW_ENQUIRY_KV?: KV;
  ALLOWED_ORIGINS?: string; META_API_VERSION?: string;
}
type Obj = Record<string, unknown>;
const BROWSER_EVENTS = new Set(['PageView', 'Contact', 'Lead', 'CompleteRegistration', 'ViewContent', 'Schedule']);
const BACKEND_EVENTS = new Set(['QualifiedLead', 'Purchase']); // QualifiedLead is the one approved custom event
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const TTL = 60 * 60 * 24 * 30; // enquiry attribution kept 30 days
const DEDUP_TTL = 60 * 60 * 24 * 7; // Meta event_id dedup window
const PRODUCTION_HOST = 'tech172-capi.tech172.workers.dev';
const ORIGINS = (env: Env) => (env.ALLOWED_ORIGINS ? env.ALLOWED_ORIGINS.split(',').map(s => s.trim()) : ['https://tech172.com', 'https://www.tech172.com']);
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : undefined);
const ID = /^[A-Za-z0-9_-]{8,100}$/, REF = /^T172-[A-Z2-9]{6}$/;
const FBP = /^fb\.[0-2]\.\d{10,13}\.\d{1,20}$/, FBC = /^fb\.[0-2]\.\d{10,13}\.[A-Za-z0-9_-]{5,200}$/, FBCLID = /^[A-Za-z0-9_-]{5,200}$/;
class Bad extends Error { constructor(public status: number, public code: string, public extra: Obj = {}) { super(code); } }
const log = (o: Obj) => console.log(JSON.stringify(o)); // never pass tokens or personal data here
const isProductionHost = (req: Request) => new URL(req.url).hostname === PRODUCTION_HOST;
const testMode = (env: Env) => !!env.META_TEST_EVENT_CODE;
const kvStore = (env: Env) => testMode(env) ? env.PREVIEW_ENQUIRY_KV : env.ENQUIRY_KV; // preview never falls back to production KV
const kvKey = (env: Env, key: string) => testMode(env) ? 'p:' + key : key; // extra guard if a preview namespace is mis-bound
function runtimeEnv(req: Request, env: Env): Env {
  // Production hostname, or any version that does not bind preview KV, must stay on production storage and ignore a leaked test code.
  if (isProductionHost(req) || !env.PREVIEW_ENQUIRY_KV) {
    const { META_TEST_EVENT_CODE: _test, PREVIEW_ENQUIRY_KV: _previewKv, ...safe } = env;
    return safe;
  }
  const { ENQUIRY_KV: _prodKv, ...preview } = env; // preview versions never read or write production KV
  return preview;
}

function cors(req: Request, env: Env): Record<string, string> {
  const o = req.headers.get('Origin');
  return o && ORIGINS(env).includes(o) ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : { Vary: 'Origin' };
}
const reply = (body: Obj, status: number, extra: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra } });
async function sha(s: string) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join(''); }
export function normPhone(p: string) { let d = p.replace(/\D/g, '').replace(/^0+/, ''); if (d.length === 10 && /^[6-9]/.test(d)) d = '91' + d; return d.length >= 11 && d.length <= 15 ? d : null; } // assumes India for bare 10-digit numbers
const normEmail = (e: string) => { const v = e.trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null; };
const trimSecret = (v: unknown) => String(v ?? '').replace(/^\uFEFF/, '').trim();
// Same algorithm as Hands-Off engine: first 8 hex chars of SHA-256(UTF-8 bytes of String(secret)). No trimming here.
export async function secretFingerprint(secret: unknown) { if (secret === undefined || secret === null || secret === '') return null; return (await sha(String(secret))).slice(0, 8); }
function bearerToken(req: Request) {
  const h = req.headers.get('Authorization') || '';
  const m = h.match(/^Bearer\s+(\S[\s\S]*)$/i); // scheme is case-insensitive; require the Bearer prefix
  return m ? trimSecret(m[1]) : '';
}
function configuredKey(env: Env) { return trimSecret(env.BACKEND_API_KEY); }
function ctEq(a: string, b: string) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
async function keysMatch(provided: string, configured: string) { return ctEq(await sha(provided), await sha(configured)); } // hash first so length is never leaked by the compare
async function requireBackendAuth(req: Request, env: Env) {
  const configured = configuredKey(env);
  if (!configured) throw new Bad(503, 'backend_not_configured');
  const tok = bearerToken(req);
  if (!tok || !(await keysMatch(tok, configured))) {
    throw new Bad(401, 'unauthorized', {
      provided_fingerprint: tok ? await secretFingerprint(tok) : null,
      configured_fingerprint: await secretFingerprint(env.BACKEND_API_KEY),
      hint: 'Compare these SHA-256 prefixes with the Hands-Off /capi/status keyFingerprint. The secret itself is never returned.',
    });
  }
}
async function readJson(req: Request): Promise<Obj> {
  const t = await req.text(); if (t.length > 8192) throw new Bad(413, 'body_too_large');
  let j: unknown; try { j = JSON.parse(t); } catch { throw new Bad(400, 'invalid_json'); } // content-type is not required (no-cors retries send text/plain)
  if (!isObj(j)) throw new Bad(400, 'invalid_body'); return j;
}
function originOk(req: Request, env: Env) { const o = req.headers.get('Origin'); if (!o || !ORIGINS(env).includes(o)) throw new Bad(403, 'origin_not_allowed'); }
function siteUrl(v: unknown, env: Env) { // event_source_url must be on an approved TECH172 host
  try { const u = new URL(String(v)); if (u.protocol !== 'https:' || !ORIGINS(env).some(o => new URL(o).hostname === u.hostname)) throw 0; const keep = new URLSearchParams(); for (const k of [...UTM, 'fbclid']) { const v = u.searchParams.get(k); if (v) keep.set(k, v.slice(0, 200)); } return u.origin + u.pathname + (keep.size ? '?' + keep : ''); } catch { throw new Bad(400, 'invalid_event_source_url'); }
}
function attribution(v: unknown, env: Env) { // whitelisted, clipped, never invented
  const a = isObj(v) ? v : {}; const out: Obj = {};
  for (const k of UTM) { const s = str(a[k]); if (s) out[k] = s; }
  const fbclid = str(a.fbclid); if (fbclid && FBCLID.test(fbclid)) out.fbclid = fbclid;
  try { if (a.landing_url) out.landing_url = siteUrl(a.landing_url, env); } catch { /* drop bad landing url */ }
  const ref = str(a.referrer); if (ref) out.referrer = ref;
  return out;
}
async function toMeta(env: Env, event: Obj, route: string) {
  const payload: Obj = { data: [event], access_token: env.META_CAPI_ACCESS_TOKEN }; // token in body, never in the URL
  if (env.META_TEST_EVENT_CODE) payload.test_event_code = env.META_TEST_EVENT_CODE; // preview/test versions only; production must leave this unset
  const url = `https://graph.facebook.com/${env.META_API_VERSION || 'v25.0'}/${env.META_DATASET_ID}/events`;
  const base = { route, event: event.event_name, id: event.event_id, test_mode: !!env.META_TEST_EVENT_CODE };
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const j = (await res.json().catch(() => ({}))) as { events_received?: number; fbtrace_id?: string; error?: { code?: number; error_subcode?: number; type?: string } };
    if (!res.ok || !(Number(j.events_received) >= 1)) { log({ ...base, outcome: 'meta_rejected', http: res.status, code: j.error?.code, subcode: j.error?.error_subcode, type: j.error?.type, fbtrace: j.fbtrace_id }); return false; }
    log({ ...base, outcome: 'ok', fbtrace: j.fbtrace_id }); return true;
  } catch { log({ ...base, outcome: 'meta_unreachable' }); return false; }
}
const finish = (ok: boolean, id: unknown, h: Record<string, string>) => ok ? reply({ ok: true, event_id: id }, 200, h) : reply({ ok: false, error: 'meta_rejected' }, 502, h); // never report success if Meta refused
const dedupeKey = (name: unknown, id: unknown) => `evt:${name}:${id}`;

async function browserEvent(req: Request, env: Env, h: Record<string, string>) {
  originOk(req, env); const b = await readJson(req);
  const name = str(b.event_name, 50) || '';
  if (BACKEND_EVENTS.has(name)) throw new Bad(403, 'event_not_allowed_from_browser');
  if (!BROWSER_EVENTS.has(name)) throw new Bad(400, 'unknown_event_name');
  const id = str(b.event_id, 100); if (!id || !ID.test(id)) throw new Bad(400, 'invalid_event_id');
  const att = attribution(b.attribution, env);
  const fbp = str(b.fbp), fbc = str(b.fbc);
  const user: Obj = { client_ip_address: req.headers.get('CF-Connecting-IP') || undefined, client_user_agent: req.headers.get('User-Agent') || undefined };
  if (fbp && FBP.test(fbp)) user.fbp = fbp;
  if (fbc && FBC.test(fbc)) user.fbc = fbc; else if (typeof att.fbclid === 'string') user.fbc = `fb.1.${Date.now()}.${att.fbclid}`; // official fbc format, only from a real fbclid
  const custom: Obj = {}; if (name === 'Contact' || name === 'Lead') for (const k of UTM) if (att[k]) custom[k] = att[k];
  if (name === 'ViewContent' && isObj(b.custom_data)) { // service/division labels only; never accept phone, email or message text
    const contentName = str(b.custom_data.content_name, 120), contentCategory = str(b.custom_data.content_category, 80);
    if (contentName) custom.content_name = contentName;
    if (contentCategory) custom.content_category = contentCategory;
  }
  const ev: Obj = { event_name: name, event_time: Math.floor(Date.now() / 1000), event_id: id, event_source_url: siteUrl(b.event_source_url, env), action_source: 'website', user_data: user };
  if (Object.keys(custom).length) ev.custom_data = custom;
  return finish(await toMeta(env, ev, '/event'), id, h);
}

async function saveAttribution(req: Request, env: Env, h: Record<string, string>) {
  originOk(req, env); const b = await readJson(req);
  const ref = str(b.ref, 20), id = str(b.event_id, 100);
  if (!ref || !REF.test(ref) || !id || !ID.test(id)) throw new Bad(400, 'invalid_ref_or_event_id');
  const kv = kvStore(env); if (!kv) return reply({ ok: false, error: testMode(env) ? 'preview_storage_not_configured' : 'storage_not_configured' }, 501, h);
  const key = kvKey(env, 'att:' + ref);
  if (await kv.get(key)) throw new Bad(409, 'ref_exists'); // refs are never overwritten
  const fbp = str(b.fbp), fbc = str(b.fbc);
  const rec = { event_id: id, fbp: fbp && FBP.test(fbp) ? fbp : undefined, fbc: fbc && FBC.test(fbc) ? fbc : undefined, ...attribution(b, env),
    ip: req.headers.get('CF-Connecting-IP') || undefined, ua: req.headers.get('User-Agent') || undefined, ts: Date.now() };
  await kv.put(key, JSON.stringify(rec), { expirationTtl: TTL });
  log({ route: '/attribution', outcome: 'stored', ref, preview: testMode(env) }); return reply({ ok: true }, 200, h);
}

async function backendAuthCheck(req: Request, env: Env) {
  await requireBackendAuth(req, env);
  return reply({ ok: true, match: true, configured_fingerprint: await secretFingerprint(env.BACKEND_API_KEY), provided_fingerprint: await secretFingerprint(bearerToken(req)) }, 200);
}

async function backendEvent(req: Request, env: Env) {
  await requireBackendAuth(req, env);
  const b = await readJson(req); const name = str(b.event_name, 50) || '';
  if (!BACKEND_EVENTS.has(name)) throw new Bad(400, 'unknown_event_name');
  const ref = str(b.ref, 20); if (ref && !REF.test(ref)) throw new Bad(400, 'invalid_ref');
  const cd = isObj(b.custom_data) ? b.custom_data : {}; const custom: Obj = {};
  const value = cd.value === undefined ? undefined : Number(cd.value);
  if (value !== undefined) { if (!Number.isFinite(value) || value <= 0) throw new Bad(400, 'invalid_value'); }
  const order = str(cd.order_id, 80);
  if (name === 'Purchase') {
    if (value === undefined) throw new Bad(400, 'purchase_requires_value');
    const cur = str(cd.currency, 3); if (!cur || !/^[A-Z]{3}$/.test(cur)) throw new Bad(400, 'purchase_requires_currency');
    if (!order || !/^[\w.-]+$/.test(order)) throw new Bad(400, 'purchase_requires_order_id');
    custom.value = value; custom.currency = cur; custom.order_id = order;
  } else if (value !== undefined) {
    const cur = str(cd.currency, 3) || 'INR'; if (!/^[A-Z]{3}$/.test(cur)) throw new Bad(400, 'invalid_currency');
    custom.value = value; custom.currency = cur;
  }
  let id = str(b.event_id, 100) || (name === 'Purchase' ? `purchase-${order}` : ref ? `qualified-${ref}` : crypto.randomUUID()); // deterministic per order/ref so retries cannot double count
  if (!ID.test(id)) throw new Bad(400, 'invalid_event_id');
  const t = Number(b.event_time) || Math.floor(Date.now() / 1000), now = Math.floor(Date.now() / 1000);
  if (t > now + 300 || t < now - 7 * 86400) throw new Bad(400, 'event_time_out_of_range'); // Meta accepts the last 7 days only
  const kv = kvStore(env);
  if (kv && await kv.get(kvKey(env, dedupeKey(name, id)))) {
    log({ route: '/backend/event', event: name, id, outcome: 'duplicate', preview: testMode(env) });
    return reply({ ok: true, event_id: id, duplicate: true }, 200);
  }
  const rec = ref && kv ? (JSON.parse((await kv.get(kvKey(env, 'att:' + ref))) || 'null') as Obj | null) : null;
  const ud = isObj(b.user_data) ? b.user_data : {}; const user: Obj = {};
  const ph = typeof ud.phone === 'string' ? normPhone(ud.phone) : null, em = typeof ud.email === 'string' ? normEmail(ud.email) : null;
  if (ph) user.ph = [await sha(ph)]; if (em) user.em = [await sha(em)];
  if (rec) { for (const k of ['fbp', 'fbc'] as const) if (rec[k]) user[k] = rec[k]; if (rec.ip) user.client_ip_address = rec.ip; if (rec.ua) user.client_user_agent = rec.ua; }
  if (!Object.keys(user).length) throw new Bad(400, 'no_match_keys'); // Meta needs at least one customer identifier
  if (ud.phone && !ph) throw new Bad(400, 'invalid_phone');
  if (ud.email && !em) throw new Bad(400, 'invalid_email');
  const web = !!(rec && rec.ua && rec.landing_url);
  const ev: Obj = { event_name: name, event_time: t, event_id: id, action_source: web ? 'website' : 'chat', user_data: user };
  if (web) ev.event_source_url = rec!.landing_url; if (Object.keys(custom).length) ev.custom_data = custom;
  const ok = await toMeta(env, ev, '/backend/event');
  if (ok && kv) await kv.put(kvKey(env, dedupeKey(name, id)), '1', { expirationTtl: DEDUP_TTL });
  return finish(ok, id, {});
}

async function previewTest(req: Request, env: Env) {
  if (isProductionHost(req) || !testMode(env)) throw new Bad(403, 'preview_only'); // never run this route on the production hostname
  await requireBackendAuth(req, env);
  const b = await readJson(req);
  const phone = typeof b.phone === 'string' ? b.phone : (isObj(b.user_data) && typeof b.user_data.phone === 'string' ? b.user_data.phone : '');
  if (!normPhone(phone)) throw new Bad(400, 'invalid_phone');
  const id = str(b.event_id, 100) || `preview-${crypto.randomUUID()}`;
  if (!ID.test(id)) throw new Bad(400, 'invalid_event_id');
  const fwd = new Request(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify({ event_name: 'QualifiedLead', event_id: id, user_data: { phone } }) });
  return backendEvent(fwd, env); // sends to Meta Graph API from this Worker only; never calls the production CAPI URL
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    env = runtimeEnv(req, env);
    const p = new URL(req.url).pathname.replace(/\/+$/, '') || '/'; const h = cors(req, env);
    try {
      if (req.method === 'GET' && p === '/') return reply({ ok: true, service: 'tech172-capi', api_version: env.META_API_VERSION || 'v25.0', test_mode: testMode(env), attribution_store: !!kvStore(env), backend_events: !!configuredKey(env) }, 200);
      if (req.method === 'GET' && p === '/backend/auth-check') return await backendAuthCheck(req, env);
      if (req.method === 'OPTIONS') return h['Access-Control-Allow-Origin'] ? new Response(null, { status: 204, headers: h }) : reply({ ok: false, error: 'origin_not_allowed' }, 403);
      if (req.method !== 'POST') return reply({ ok: false, error: ['/event', '/attribution', '/backend/event', '/backend/preview-test', '/backend/auth-check'].includes(p) ? 'method_not_allowed' : 'not_found' }, p === '/' || ['/event', '/attribution', '/backend/event', '/backend/preview-test', '/backend/auth-check'].includes(p) ? 405 : 404);
      if (p === '/event') return await browserEvent(req, env, h);
      if (p === '/attribution') return await saveAttribution(req, env, h);
      if (p === '/backend/event') return await backendEvent(req, env);
      if (p === '/backend/preview-test') return await previewTest(req, env);
      return reply({ ok: false, error: 'not_found' }, 404);
    } catch (e) {
      if (e instanceof Bad) { log({ route: p, outcome: 'rejected', reason: e.code }); return reply({ ok: false, error: e.code, ...e.extra }, e.status, h); }
      log({ route: p, outcome: 'internal_error' }); return reply({ ok: false, error: 'internal_error' }, 500, h);
    }
  },
};
