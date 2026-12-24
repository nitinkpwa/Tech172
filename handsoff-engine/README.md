# Hands-Off engine

This directory holds a source snapshot of the Hands-Off WhatsApp AI Worker.

| Item | Value |
| --- | --- |
| Source | `tech172-crm/worker (3).js` |
| Snapshot | `handsoff-engine/src/index.js` |
| Engine label in source | Handsoff Worker v8 |
| Original file | Left in place at `tech172-crm/worker (3).js` |

The snapshot is a byte-for-byte copy of the source file. This README documents what that source already contains. It does not add configuration, secrets, or deployment files.

## Current state

- The CRM frontend calls `https://engine.tech172.workers.dev`.
- Live Hands-Off hosts observed during the earlier audit: `https://engine.tech172.workers.dev` and `https://engine1.tech172.workers.dev`.
- This snapshot has not been deployed or uploaded.
- No Wrangler config, D1 database ID, Cloudflare binding, WhatsApp setting, or production secret is defined here.

## Authentication

Dashboard routes accept the CRM key as:

- Header `X-Access-Key`
- Query `?_` (used by media tags that cannot send headers)
- Query `?key`

The key is compared to `DASHBOARD_KEY`. A mismatch returns `401 Unauthorized`.

Exceptions:

- `POST /auth` checks the posted key and does not require `X-Access-Key`.
- Meta webhook verification uses `VERIFY_TOKEN`.
- `POST /calls/webhook` is verified with the ElevenLabs HMAC signature, not `X-Access-Key`.
- Incoming Meta message webhooks are accepted as `POST` bodies after the named dashboard routes.

`CAPI` test and purchase routes use `capiAuth()`, which still requires the dashboard key and also requires `DASHBOARD_KEY` to be at least 24 characters.

## Routes

Unmatched `GET` requests return `{ status: "Handsoff Worker v8 ✅" }`. CORS preflight is `OPTIONS`.

### Health, auth, and diagnostics

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/` | none | Health JSON when the request is not a Meta webhook verify |
| GET | `/` with `hub.mode` | `VERIFY_TOKEN` | Meta webhook verification |
| POST | unmatched `/` | Meta webhook body | Incoming WhatsApp messages and status updates |
| POST | `/auth` | posted key | CRM login check |
| GET | `/env-check` | dashboard key | Presence of required variables; secret values are hidden |
| GET | `/diagnostics` | dashboard key | Env, D1, and Meta Graph checks |
| GET | `/debug-send` | dashboard key | Send-path diagnostic |
| POST | `/migrate` | dashboard key | Add newer D1 columns to an older schema |

### Contacts and messages

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/contacts` | dashboard key | List contacts |
| GET | `/messages` | dashboard key | Conversation history |
| POST | `/send` | dashboard key | Send text or template; media-header templates accept `headerMediaUrl` |
| POST | `/send-media` | dashboard key | Send image, video, or document |
| GET | `/media-proxy` | dashboard key | Proxy WhatsApp media |
| PATCH | `/contacts/tag` | dashboard key | Update contact tag |
| DELETE | `/contacts/delete` | dashboard key | Delete a contact |
| PATCH | `/contacts/read` | dashboard key | Mark a contact as read |
| POST | `/contacts/bulk` | dashboard key | Bulk contact operations |
| GET | `/analytics` | dashboard key | CRM analytics |

### Templates and WhatsApp profile

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/templates` | dashboard key | List WABA templates, including `headerFormat`; pages through Meta results |
| POST | `/templates` | dashboard key | Create a template |
| POST | `/templates/upload-media` | dashboard key | Resumable upload for template media headers |
| GET | `/whatsapp-profile` | dashboard key | Read WhatsApp Business profile |
| POST | `/whatsapp-profile` | dashboard key | Update WhatsApp Business profile |
| GET | `/billing` | dashboard key | WABA billing and conversation analytics |

### AI, CRM settings, and reminders

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET, POST | `/ai-settings` | dashboard key | Load or save AI instructions, media triggers, and optional OpenAI key |
| GET, POST | `/qualifier-settings` | dashboard key | Load or save qualifier prompt and thresholds |
| POST | `/qualify-lead` | dashboard key | Score one contact |
| POST | `/ai-analytics` | dashboard key | AI campaign analysis |
| POST | `/summary` | dashboard key | AI conversation summary |
| GET, POST | `/crm-settings` | dashboard key | Internal CRM settings |
| GET | `/followup-status` | dashboard key | Follow-up status |
| GET, POST | `/auto-reminders` | dashboard key | Reminder settings and queue |
| POST | `/run-reminders` | dashboard key | Dry-run reminder preview |
| POST | `/run-reminders-now` | dashboard key | Send reminders immediately |
| GET | `/reminder-insights` | dashboard key | Reminder insights |
| GET | `/reminder-health` | dashboard key | Reminder health |

### Team alerts, notes, replies, campaigns

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET, POST, PATCH, DELETE | `/team-alerts` | dashboard key | Team alert members |
| POST | `/team-alerts/test` | dashboard key | Send a test team alert |
| GET | `/team-alerts/analytics` | dashboard key | Team alert analytics |
| GET, POST | `/call-log` | dashboard key | Manual call log |
| GET, POST, DELETE | `/notes` | dashboard key | Contact notes |
| GET | `/notes/search` | dashboard key | Search notes |
| GET, POST, DELETE | `/quick-replies` | dashboard key | Quick replies |
| GET, POST, DELETE | `/scheduled-campaigns` | dashboard key | Scheduled campaigns |

### Meta Conversions API

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/capi/status` | dashboard key | CAPI enabled/dry-run flags, key fingerprint, delivery counters |
| POST | `/capi/test` | `capiAuth()` | One test event; refuses unless the CAPI worker reports `test_mode: true` |
| POST | `/capi/purchase` | `capiAuth()` | Report a purchase for an existing contact |

CAPI is enabled only when `CAPI_BACKEND_API_KEY` is a non-empty string. The destination is hardcoded in the engine source:

- `https://tech172-capi.tech172.workers.dev/backend/event`
- `https://tech172-capi.tech172.workers.dev/` for the CAPI health check used by `/capi/test`

`CAPI_DRY_RUN` is fail-safe: any non-empty value other than `false`, `0`, `off`, or `no` keeps automatic events in dry-run.

### Voice calls

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/calls/webhook` | ElevenLabs HMAC | Post-call transcription webhook |
| GET | `/calls/status` | dashboard key | Call integration status |
| GET | `/calls` | dashboard key | List AI calls |
| GET | `/calls/transcript` | dashboard key | Call transcript |
| POST | `/calls/followup` | dashboard key | Mark a call follow-up done or pending |
| POST | `/calls/reanalyse` | dashboard key | Re-run GPT analysis on a stored call |

## Scheduled work

The source comments expect a Cloudflare Cron Trigger of `0 * * * *`. The `scheduled()` handler runs only when the UTC minute is 0–4, then:

- `runFollowUps`
- `runAiReminders`
- `retryFailedCapiEvents`

## Integrations

| Integration | How the source uses it |
| --- | --- |
| Meta WhatsApp Cloud API | `https://graph.facebook.com` v19.0 for messaging, media, templates, profile, billing, and diagnostics. Typing indicators use v25.0. |
| Meta Resumable Upload API | `POST /{APP_ID}/uploads` to obtain a `header_handle` for image, video, or document template headers. |
| OpenAI | `https://api.openai.com/v1/chat/completions` with `gpt-4o-mini` for replies, scoring, summaries, and call analysis. |
| Cloudflare D1 | Binding name `DB`. Contacts, messages, AI settings, reminders, CAPI events, and call tables live here. |
| TECH172 CAPI Worker | Hardcoded production CAPI host. The engine sends `CAPI_BACKEND_API_KEY`; that value must match `BACKEND_API_KEY` on the CAPI Worker. |
| ElevenLabs | Incoming `POST /calls/webhook` with `ElevenLabs-Signature`. |
| Hands-Off CRM | Browser dashboard; pointed at `https://engine.tech172.workers.dev`. |

## Required environment variables and bindings

Names only. No values are stored in this directory.

### Required for normal request handling

These are checked on every path except `/auth` and `/env-check`:

- `PHONE_ID`
- `ACCESS_TOKEN`
- `WABA_ID`
- `DASHBOARD_KEY`
- D1 binding `DB`

### Required or used by specific features

| Name | Role in the source |
| --- | --- |
| `VERIFY_TOKEN` | Meta webhook verification |
| `APP_ID` | Template media-header resumable uploads |
| `OPENAI_API_KEY` | OpenAI calls; AI settings can also store a key in D1 |
| `FOLLOWUP_TEMPLATE` | Follow-up template name; source default is `followup` if unset |
| `ELEVENLABS_WEBHOOK_SECRET` | HMAC verification for `/calls/webhook` |
| `CAPI_BACKEND_API_KEY` | Shared secret with the CAPI Worker; CAPI stays off if missing |
| `CAPI_DRY_RUN` | Fail-safe dry-run switch for automatic CAPI events |
| `TYPING_EFFECT` | Set to `off` to disable WhatsApp typing indicators |

`GET /env-check` reports presence for: `PHONE_ID`, `ACCESS_TOKEN`, `WABA_ID`, `DASHBOARD_KEY`, `OPENAI_API_KEY`, `VERIFY_TOKEN`, `APP_ID`, `FOLLOWUP_TEMPLATE`, `ELEVENLABS_WEBHOOK_SECRET`, `CAPI_BACKEND_API_KEY`, `CAPI_DRY_RUN`.

The source comments mention a D1 database name and a placeholder database ID. Those comments are part of the copied engine file. This README does not assign a production database ID.

## What this step did not change

- Engine source code
- `tech172-crm/worker (3).js`
- CRM API URL
- Website Worker
- CAPI Worker
- D1, Cloudflare settings, WhatsApp configuration, or production secrets
- Deployments or uploads
