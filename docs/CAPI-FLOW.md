# TECH172 Meta tracking: event flow

```
Visitor lands (ad click: ?utm_*, fbclid)  --> Accept cookies --> attribution saved (campaign params only, 30 days)
  PageView  : browser fbq + POST /event, same event_id
  Contact   : click on a WhatsApp button / tel / mailto / contact CTA --> browser fbq + POST /event (+ attribution)
  Lead      : enquiry form valid --> browser fbq + POST /event, same event_id (+ attribution)
              --> ref "T172-XXXXXX" added as the last line of the WhatsApp message
              --> POST /attribution { ref, event_id, fbp, fbc, utm_*, landing_url }  (stored in KV with the visitor's IP and user agent)
  ViewContent : division page viewed --> browser fbq + POST /event, same event_id
  WhatsApp AI conversation (Hands-Off engine)
  QualifiedLead : AI decides --> POST /backend/event { ref, phone }          (server only, id qualified-<ref>)
  Purchase      : payment confirmed --> POST /backend/event { ref, value, INR, order_id }  (server only, id purchase-<order_id>)
```
Declined cookies: nothing is sent, stored or added to the WhatsApp message, and the WhatsApp links work exactly as before.

## What is not connected yet
CompleteRegistration is unwired because the site has no sign-up. Purchase stays disconnected until a real payment confirmation exists.
QualifiedLead is implemented in the Hands-Off engine and is gated by `CAPI_DRY_RUN`. This task does not change engine production source or configuration.

## Verify in Meta Events Manager
1. Events Manager, dataset **TECH172 Website**, Test events. Use test code `TEST44512` only on an isolated preview Worker that binds `PREVIEW_ENQUIRY_KV`. Never set `TEST44512` or `META_TEST_EVENT_CODE` on the production Worker `tech172-capi`.
2. Browser events on the live site: enter https://tech172.com in the Test events box, open the site from there, click Accept, then click a WhatsApp button. Expect **Contact** from Browser. Server copies from production CAPI appear in Overview, not as Test events, unless they were sent through the isolated preview Worker.
3. Isolated server test: upload a preview version with `wrangler.preview.jsonc` and `META_TEST_EVENT_CODE=TEST44512`, then send one QualifiedLead through `/backend/preview-test`. Expect **QualifiedLead** (custom event, Server only) in Test events.
4. After preview testing, confirm production `GET /` still shows `"test_mode":false`. Do not promote a preview version that still has a test code.
5. In Overview, check **Event match quality**, and that Lead shows both channels after real consented traffic.
