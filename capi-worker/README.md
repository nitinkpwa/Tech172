# tech172-capi Worker (improved version)

This is a rewrite of the Worker behind `https://tech172-capi.tech172.workers.dev`. The deployed Worker's source was not available when this was written,
so **compare it with `src/index.ts` before deploying** (see "Deploy"). The browser contract is unchanged: `POST /event` with
`{ event_name, event_id, event_source_url, fbp, fbc }` and `GET /` health check.

## Routes
| Route | Who calls it | Purpose |
|---|---|---|
| `GET /` | anyone | health: `{ ok, service, api_version, test_mode, attribution_store, backend_events }` (flags only, no secrets) |
| `POST /event` | tech172.com pages (Origin must be allowed) | PageView, Contact, Lead, CompleteRegistration, ViewContent, Schedule |
| `POST /attribution` | tech172.com pages | store UTM/fbp/fbc/IP/UA against an enquiry `ref` (production: `ENQUIRY_KV`; preview: `PREVIEW_ENQUIRY_KV`) |
| `POST /backend/event` | **your WhatsApp AI / CRM only**, `Authorization: Bearer <BACKEND_API_KEY>` | QualifiedLead, Purchase |
| `GET /backend/auth-check` | backend only, same Bearer key | fingerprints only: `{ ok, match, configured_fingerprint, provided_fingerprint }` |
| `POST /backend/preview-test` | backend only, **preview/test_mode only** | send one QualifiedLead using `{ phone, event_id? }` |
Browsers can never send QualifiedLead or Purchase: `/event` rejects them with 403, and `/backend/event` needs the secret key.

## Configuration
Existing: secrets `META_DATASET_ID`, `META_CAPI_ACCESS_TOKEN`, optional `META_TEST_EVENT_CODE`. New and optional:
`BACKEND_API_KEY` (secret), `ENQUIRY_KV` (KV binding), `ALLOWED_ORIGINS` (comma list, default `https://tech172.com,https://www.tech172.com`),
`META_API_VERSION` (default v25.0). `META_TEST_EVENT_CODE` marks every event as a test event while it is set. `GET /` shows `test_mode`.
Production must leave `META_TEST_EVENT_CODE` unset. Preview versions may set it. Never promote a preview version that still has a test code. `--keep-vars` can copy a preview test code onto a later production candidate, so production uploads must not keep vars.
Preview/test mode never reads or writes `ENQUIRY_KV`. Bind a separate namespace as `PREVIEW_ENQUIRY_KV` before preview attribution or dedup can be stored.

## Backend contract: `POST /backend/event`
Headers: `Authorization: Bearer <BACKEND_API_KEY>`, `Content-Type: application/json`.
```json
// QualifiedLead (when the AI decides the enquiry meets your criteria)
{ "event_name": "QualifiedLead", "ref": "T172-AB2C3D", "user_data": { "phone": "+91 98765 43210" } }
// Purchase (only after payment is confirmed)
{ "event_name": "Purchase", "ref": "T172-AB2C3D", "user_data": { "phone": "+91 98765 43210" },
  "custom_data": { "value": 49999, "currency": "INR", "order_id": "ORD-1001" } }
```
- `ref`: the code in the visitor's first WhatsApp message (`Ref: T172-XXXXXX`, extract with `/T172-[A-Z2-9]{6}/`). It lets the Worker reuse the stored fbp, fbc, IP, user agent and landing page.
- `user_data.phone` / `user_data.email`: raw values are fine over HTTPS; the Worker normalizes and SHA-256 hashes them and never logs them. A bare 10-digit Indian number gets `91` added. At least one of `ref` (with stored attribution), phone or email is required.
- `event_id` (optional): defaults to `qualified-<ref>` for QualifiedLead, `purchase-<order_id>` for Purchase, so a retry can never count twice. Send your own only if you need several QualifiedLeads per ref.
- `event_time` (optional, unix seconds): must be within the last 7 days.
- Purchase requires `value > 0`, a 3-letter `currency`, and `order_id`. Never send Purchase for an unpaid enquiry.
- Responses: `200 { ok: true, event_id }`; `502 { ok: false, error: "meta_rejected" }` means Meta did not accept it, so retry later (safe, ids are stable); `400/401/403/503` are your errors.
- **Never send WhatsApp message contents.** Nothing in this contract accepts them.

Journey B (direct WhatsApp button): the message text is intentionally unchanged, so it carries no `ref`. QualifiedLead/Purchase for those chats can only be matched by phone or email hash. If you want a ref there too, the button message would need a `Ref:` line, which changes the text your AI sees.

## Deploy (only after approval, and only after comparing with the live Worker)
Use a staged version so production keeps running the old code until you promote the new one.
Production uploads must use `wrangler.jsonc`. Preview uploads must use `wrangler.preview.jsonc`.
1. Read-only checks: note the live Worker's variables, secrets, bindings, triggers and observability settings, and run `npx wrangler secret list --name tech172-capi`.
2. Production config must keep Worker name `tech172-capi`, dataset `1896996128317743`, and `ENQUIRY_KV` id `0fb033315b1141f99b1d3482f84ba1c1`. It must not include `META_TEST_EVENT_CODE` or `PREVIEW_ENQUIRY_KV`.
3. Preview version: `cd capi-worker`, then `npx wrangler versions upload -c wrangler.preview.jsonc --var META_TEST_EVENT_CODE:YOURCODE`. This does not change production.
4. Clean production version upload, after approval: `npx wrangler versions upload -c wrangler.jsonc`. Production `keep_vars` is false so a preview `META_TEST_EVENT_CODE` cannot be inherited. Do not pass `--keep-vars`.
5. Promote only after approval: `npx wrangler versions deploy`. Roll back with `npx wrangler rollback`.
6. Check both `GET https://tech172-capi.tech172.workers.dev/` and the new version preview URL. Both must show `"test_mode":false` and `"attribution_store":true`.

## Preview KV isolation
Production namespace: `ENQUIRY_KV` (`0fb033315b1141f99b1d3482f84ba1c1`). Preview namespace: `PREVIEW_ENQUIRY_KV` (`ae87180337714cf19888cfcf0f29225e`).
`wrangler.jsonc` is production-only and must keep `ENQUIRY_KV` unchanged. `wrangler.preview.jsonc` binds `PREVIEW_ENQUIRY_KV` only.
Do not add `PREVIEW_ENQUIRY_KV` to the live production deployment. Do not run `versions deploy` until approved.

## Preview test (does not touch production)
1. Confirm preview health: `GET https://8ba068be-tech172-capi.tech172.workers.dev/` must show `test_mode: true`.
2. From `capi-worker`, run `powershell -File test/preview-test.ps1`. The script posts to `/backend/preview-test` on the preview URL only.
3. Enter `BACKEND_API_KEY` at the secure prompt. Do not paste it into chat or logs.
4. Enter a test phone number you control. The script sends exactly one QualifiedLead and does not retry if the outcome is uncertain.
5. Compare the printed key fingerprint with Hands-Off `GET /capi/status` → `keyFingerprint`. Matching prefixes mean the two Workers share the same secret.

If fingerprints differ, do **not** rotate blindly. First confirm both sides used the same value, with no trailing spaces. If rotation is required:

```
# generate a new 32-byte key locally; do not paste it into chat
# PowerShell:
#   $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
npx wrangler secret put BACKEND_API_KEY --name tech172-capi
# then set the same value on the engine Worker as CAPI_BACKEND_API_KEY
npx wrangler secret put CAPI_BACKEND_API_KEY --name engine
```

Secret changes apply to the Worker. They do not promote preview code to production. Keep `CAPI_DRY_RUN=true` on the engine until testing is complete.

## Tests
From `capi-worker`: `npx tsx test/worker.test.mts`, `npx tsx test/site-integration.test.mts`, and `npx tsx test/handsoff-capi-contract.test.mts`.
Isolated Meta Test Events use `TEST44512` only with preview KV. Do not set that code on production.
