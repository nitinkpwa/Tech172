// Runs the REAL site tracking code (lib/track.ts) and routes its fetch() calls into the REAL Worker, with Meta mocked.
import * as W from '../src/index.ts';
const M: any = W; const worker = M.default?.fetch ? M.default : M.default.default;
const g = globalThis as any; const store = new Map<string, string>(); const ls: Record<string, string> = {};
g.localStorage = { getItem: (k: string) => ls[k] ?? null, setItem: (k: string, v: string) => { ls[k] = v; } };
g.window = g; g.document = { cookie: '_fbp=fb.1.1700000000000.123456789', referrer: 'https://l.facebook.com/' };
g.location = { origin: 'https://tech172.com', pathname: '/contact/', search: '?utm_source=meta&utm_campaign=spring&fbclid=ABCDE12345&email=a%40b.com', href: '' };
const kv = { get: async (k: string) => store.get(k) ?? null, put: async (k: string, v: string) => { store.set(k, v); } };
const env = (x: object = {}) => ({ META_DATASET_ID: '1896996128317743', META_CAPI_ACCESS_TOKEN: 'TOKEN', ENQUIRY_KV: kv, BACKEND_API_KEY: 'KEY', ...x }) as any;
let E: any = env(); const meta: any[] = []; const pixel: string[] = []; let blockJson = false; const origLog = console.log; console.log = () => {};
g.fbq = (...a: any[]) => pixel.push(`${a[1]}:${a[3].eventID}`); g.gtag = () => {};
g.fetch = async (url: string, o: any) => {
  if (String(url).startsWith('https://graph.facebook.com')) { meta.push({ url: String(url), body: JSON.parse(o.body) }); return new Response('{"events_received":1}', { status: 200 }); }
  if (blockJson && o.headers?.['Content-Type'] === 'application/json') throw new TypeError('CORS preflight failed'); // simulates a browser blocked by CORS
  return worker.fetch(new Request(url, { method: o.method, headers: { ...o.headers, Origin: 'https://tech172.com', 'CF-Connecting-IP': '203.0.113.9', 'User-Agent': 'Chrome/150' }, body: o.body }), E);
};
const t = await import('../../lib/track.ts'); const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0; const ok = (n: string, c: boolean) => { c ? pass++ : fail++; origLog((c ? 'PASS ' : 'FAIL ') + n); };
const last = () => meta.at(-1)!.body.data[0];
// capture ads attribution exactly as the site would
const A: any = await import('../../lib/attribution.ts'); A.captureAttribution();
t.setConsent('granted'); await sleep(5);
t.setConsent('denied'); t.pageview('/denied/'); await sleep(50);
ok('declined consent sends no Pixel or CAPI event', meta.length === 0 && pixel.length === 0);
t.setConsent('granted');
t.pageview('/contact/'); await sleep(800);
ok('site PageView accepted by Worker, Meta gets same event_id as browser Pixel', meta.length === 1 && pixel.includes(`PageView:${last().event_id}`) && last().event_name === 'PageView');
ok('PageView user_data: fbp from cookie, IP + UA from request, website source', last().user_data.fbp === 'fb.1.1700000000000.123456789' && last().user_data.client_ip_address === '203.0.113.9' && last().user_data.client_user_agent === 'Chrome/150' && last().action_source === 'website');
ok('stray URL param (email) never reaches Meta; campaign params kept', !JSON.stringify(meta).includes('a%40b') && last().event_source_url === 'https://tech172.com/contact/?utm_source=meta&utm_campaign=spring&fbclid=ABCDE12345');
t.trackViewContent('TECH172: Technology & Marketing', 'Service'); await sleep(800);
ok('ViewContent accepted by Worker with same Pixel event_id and service labels', last().event_name === 'ViewContent' && pixel.includes(`ViewContent:${last().event_id}`) && last().custom_data.content_name === 'TECH172: Technology & Marketing' && last().custom_data.content_category === 'Service');
const viewBefore = meta.length; t.trackViewContent('TECH172: Technology & Marketing', 'Service'); await sleep(50);
ok('repeat ViewContent on the same page is ignored', meta.length === viewBefore && t.trackViewContent('TECH172: Technology & Marketing', 'Service') === '');
g.location.pathname = '/about/'; t.pageview('/about/'); await sleep(800);
g.location.pathname = '/contact/'; t.trackViewContent('TECH172: Technology & Marketing', 'Service'); await sleep(800);
ok('returning to the same service page records ViewContent again', last().event_name === 'ViewContent' && meta.length === viewBefore + 2);
{
  const savedFbq = g.fbq; const pixelBefore = pixel.length; const metaBefore = meta.length;
  delete g.fbq; g.location.pathname = '/intelligence/';
  const queuedId = t.trackViewContent('TECH172 Intelligence: AI & Automation', 'Service'); t.flush(); await sleep(50);
  ok('events queued before Pixel loads are not dropped and are not sent yet', !!queuedId && pixel.length === pixelBefore && meta.length === metaBefore);
  g.fbq = savedFbq; t.flush(); await sleep(800);
  ok('queued ViewContent is sent to Pixel and CAPI with the same event_id after flush', last().event_name === 'ViewContent' && last().event_id === queuedId && pixel.includes(`ViewContent:${queuedId}`));
}
t.trackContact('whatsapp', 'https://wa.me/917658886030?text=x'); await sleep(800);
ok('Contact accepted, same id, UTMs in custom_data, fbc derived from real fbclid', last().event_name === 'Contact' && pixel.includes(`Contact:${last().event_id}`) && last().custom_data.utm_source === 'meta' && /^fb\.1\.\d+\.ABCDE12345$/.test(last().user_data.fbc));
const contactBefore = meta.length; t.trackContact('whatsapp', 'https://wa.me/917658886030?text=x'); await sleep(50);
ok('repeat Contact on the same target within 3s is ignored', meta.length === contactBefore);
const leadId = t.trackLead({ content_name: 'Enquiry form' }); await sleep(800);
ok('Lead accepted, id returned to the form equals Meta + Pixel id', !!leadId && last().event_name === 'Lead' && last().event_id === leadId && pixel.includes(`Lead:${leadId}`));
ok('repeat Lead within 10s is ignored', t.trackLead({ content_name: 'Enquiry form' }) === '');
await t.saveEnquiry('T172-AB2C3D', leadId);
const rec = JSON.parse(store.get('att:T172-AB2C3D') || 'null');
ok('saveEnquiry stored via /attribution: event_id, fbp, utm; no PII keys', rec && rec.event_id === leadId && rec.utm_campaign === 'spring' && rec.fbp && rec.ip === '203.0.113.9' && !/phone|email|name|message/i.test(Object.keys(rec).join()));
const before = meta.length; E = env({ ENQUIRY_KV: undefined }); await t.saveEnquiry('T172-ZZ2C3D', leadId); E = env();
ok('Worker without KV (501) is swallowed, site unaffected', meta.length === before);
blockJson = true; t.pageview('/work/'); await sleep(900); blockJson = false;
ok('CORS-blocked JSON -> site retries as text/plain, Worker still accepts it', last().event_name === 'PageView' && last().event_source_url.includes('/contact/') === false || meta.length === before + 1);
// legacy / extra payload shapes must not be rejected
const post = (b: any) => worker.fetch(new Request('https://x/event', { method: 'POST', headers: { Origin: 'https://tech172.com', 'Content-Type': 'application/json' }, body: JSON.stringify(b) }), E).then((r: Response) => r.status);
const base = { event_name: 'PageView', event_id: 'legacy-0001-abcd', event_source_url: 'https://tech172.com/' };
ok('minimal 3-field payload accepted (fbp/fbc optional)', await post(base) === 200);
ok('earlier payload shape (event_time, action_source, custom_data) accepted, extras ignored', await post({ ...base, event_time: 1, action_source: 'website', custom_data: { a: 1 } }) === 200 && !('custom_data' in last()));
// support matrix
const bk = (b: any) => worker.fetch(new Request('https://x/backend/event', { method: 'POST', headers: { Authorization: 'Bearer KEY' }, body: JSON.stringify(b) }), E).then((r: Response) => r.status);
const rows: [string, number][] = [['PageView  /event', await post(base)], ['Contact   /event', await post({ ...base, event_name: 'Contact' })], ['Lead      /event', await post({ ...base, event_name: 'Lead' })],
  ['CompleteRegistration /event', await post({ ...base, event_name: 'CompleteRegistration' })], ['ViewContent /event', await post({ ...base, event_name: 'ViewContent', event_id: 'view-matrix-0001', custom_data: { content_name: 'TECH172', content_category: 'Service' } })], ['QualifiedLead /event (must be refused)', await post({ ...base, event_name: 'QualifiedLead' })], ['Purchase  /event (must be refused)', await post({ ...base, event_name: 'Purchase' })],
  ['QualifiedLead /backend/event', await bk({ event_name: 'QualifiedLead', ref: 'T172-AB2C3D' })], ['Purchase  /backend/event', await bk({ event_name: 'Purchase', ref: 'T172-AB2C3D', custom_data: { value: 100, currency: 'INR', order_id: 'O1' } })]];
origLog('\nSUPPORT MATRIX'); rows.forEach(([n, s]) => origLog('  ' + n.padEnd(42) + s));
ok('matrix: Contact/Lead/ViewContent/QualifiedLead/Purchase supported on the right routes only', rows.map(r => r[1]).join() === '200,200,200,200,200,403,403,200,200');
const ids = meta.map(m => m.body.data[0].event_id); ok('no event_id reused across different actions', new Set(ids.filter(i => !i.startsWith('legacy') && !i.startsWith('qualified') && !i.startsWith('purchase'))).size === ids.filter(i => !i.startsWith('legacy') && !i.startsWith('qualified') && !i.startsWith('purchase')).length);
E = env({ META_TEST_EVENT_CODE: 'TEST999' }); meta.length = 0; await post(base); const leaked = meta[0].body.test_event_code; const leakedHealth = await (await worker.fetch(new Request('https://x/'), E)).json();
ok('inherited test code without preview KV stays off', leaked === undefined && leakedHealth.test_mode === false);
E = env({ META_TEST_EVENT_CODE: 'TEST999', PREVIEW_ENQUIRY_KV: kv }); meta.length = 0; await post(base); const tm = meta[0].body.test_event_code; const h = await (await worker.fetch(new Request('https://x/'), E)).json();
E = env(); meta.length = 0; await post(base); ok('test_mode: preview KV + code set -> flag + test_event_code; unset -> neither', tm === 'TEST999' && h.test_mode === true && meta[0].body.test_event_code === undefined);
ok('browser Pixel events stay on /event; QualifiedLead still refused from the browser', await post({ ...base, event_name: 'QualifiedLead' }) === 403 && await post({ ...base, event_id: 'browser-protect-01' }) === 200);
console.log = origLog; origLog(`\n${pass} passed, ${fail} failed`); if (fail) process.exit(1);
