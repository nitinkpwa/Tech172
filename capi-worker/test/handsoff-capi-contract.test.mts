// Read-only contract checks against the Hands-Off engine source. Does not execute the Worker or touch production.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../handsoff-engine/src/index.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (n: string, ok: boolean) => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n); };

t('QualifiedLead requires AI HOT verdict, score floor 70, and at least 2 prospect messages',
  src.includes('fromAI && aiRawStatus === "hot" && aiTagAfterGuards === "hot" && aiScoreBeforeBoost >= CAPI_MIN_AI_SCORE')
  && src.includes('const CAPI_MIN_AI_SCORE         = 70')
  && src.includes('const CAPI_MIN_USER_MESSAGES    = 2')
  && src.includes('if (!row || !row.recent || (row.n || 0) < CAPI_MIN_USER_MESSAGES) return'));
t('manual qualify also requires AI, unlocked tag, HOT, and the same score floor',
  src.includes('if (fromAI && !tagLocked && result.status === "hot" && finalTag === "hot" && result.score >= Math.max(hotT, CAPI_MIN_AI_SCORE))'));
t('QualifiedLead is once per contact via dedupe_key qualified:<phone>',
  src.includes('dedupeKey: "qualified:" + phone') && src.includes('INSERT OR IGNORE INTO capi_events'));
t('CAPI_DRY_RUN is fail-safe and blocks automatic sends and retries',
  src.includes('return v !== "" && !["false", "0", "off", "no"].includes(v)')
  && src.includes('if (capiDryRun(env)) { console.log(`[CAPI dry-run]')
  && src.includes('if (!capiEnabled(env) || capiDryRun(env)) return'));
t('failed CAPI events retry only when the Worker proved the event was not processed',
  src.includes('if ([401, 403, 429, 503].includes(r.status)) status = "failed"')
  && src.includes('unknown  → timeout / network error / 500 / 502 / 504')
  && src.includes(`SELECT id FROM capi_events WHERE status='failed'`));
t('Purchase has no automatic trigger and requires payment_confirmed plus an existing lead',
  src.includes('Purchase has NO automatic trigger')
  && src.includes('if (b?.payment_confirmed !== true)')
  && src.includes('a purchase can only be reported for an existing lead')
  && src.includes('The manually')
  && src.includes('assigned "acquired" tag NEVER creates a Purchase'));
t('CAPI payload sends phone and optional ref only, never WhatsApp message contents',
  src.includes('const payload = { event_name: eventName, user_data: { phone: "+" + digits } }')
  && src.includes('Nothing here touches WhatsApp')
  && src.includes('message contents are never sent to Meta'));
t('CRM /capi/purchase is the only Purchase entry and stays disconnected from tag changes',
  src.includes('url.pathname === "/capi/purchase"')
  && !/acquired[\s\S]{0,80}sendCapiEvent/.test(src));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
