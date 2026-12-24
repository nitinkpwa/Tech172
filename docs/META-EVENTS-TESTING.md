# Meta Pixel + Conversions API: how it works and how to test

## How events flow
1. Visitor clicks **Accept** on the cookie notice (stored as `tech172-consent` in localStorage). Before that, nothing is sent anywhere.
2. `lib/track.ts` creates one `event_id` per event and sends it twice:
   - Browser: `fbq('track', name, params, { eventID })` (and GA4 `gtag`).
   - Server copy: `POST https://tech172-capi.tech172.workers.dev/event` with JSON
     `{ event_name, event_id, event_source_url, fbp, fbc }` (fbp/fbc only when the cookies exist). The Worker adds client IP, user agent and time from the request.
3. Meta merges the two copies using `event_name` + `event_id`.
The Meta access token exists only inside the Worker. Nothing secret is in this site.

## Deduplication rules
- One `event_id` per action, used for both the browser `fbq` call and the Worker request (`lib/track.ts`, the only place `fbq('track')` is called).
- The Pixel snippet sets `fbq.disablePushState = true`, so Meta's own automatic route-change PageView (which has no event_id) is off.
- There is no PageView inside the base code. Do not add one.

## Events
| Event | Fires when |
|---|---|
| PageView | each page load and each in-site navigation (once per path) |
| Contact | click on any WhatsApp link (Let's Talk, floating button, chatbot, packages), `tel:`, `mailto:`, or a contact button such as Start a Project (repeat clicks on the same button within 3s ignored). The plain "Contact" menu link is not counted |
| Lead | enquiry form passes validation and hands off to WhatsApp (repeats within 10s ignored) |
| CompleteRegistration | `trackRegistration()` exists but is not wired: the site has no sign-up. Call it only after an account is created |
| ViewContent | division/service pages (`/tech172/`, `/intelligence/`, `/creative/`). Browser Pixel + CAPI, same `event_id`. If cookies are accepted after the page opens, ViewContent still fires once. A remount of the same visit does not send a second ViewContent; leaving and returning to the page records a new visit |
| Schedule | `trackSchedule()` exists but is not wired: the site has no booking flow |
The browser Pixel call for PageView, Contact, Lead and CompleteRegistration is `fbq('track', name, {}, { eventID })`. ViewContent also sends `content_name` and `content_category`. No name, phone, email or message text is ever sent.

## Test in the browser
1. Open tech172.com in a private window. In DevTools Console run `localStorage.setItem('tech172-debug','1')`, reload, click **Accept**.
2. Console shows `[tech172:track] event PageView <id>` then `CAPI PageView <id> 200`. Same id = deduplication will work. On a division page, ViewContent must also appear in the Pixel with the same id as its CAPI copy, including on a full page load.
3. Network tab, filter `capi`: each event is a POST with status 200. If you see a failed OPTIONS request, the Worker needs CORS headers (see below). The site retries once in a mode that still delivers the event.
4. Click the WhatsApp button, then submit the enquiry form with test text. Expect Contact and Lead.

## Test in Meta Events Manager
1. Events Manager, dataset **TECH172 Website**, tab **Test events**. Use test code `TEST44512` only on an isolated preview Worker that also binds `PREVIEW_ENQUIRY_KV`. Never put `TEST44512` on the production Worker `tech172-capi`.
2. Server events need that code to show in Test events: set `META_TEST_EVENT_CODE=TEST44512` on the preview version only, then remove it. Production hostname ignores a leaked test code.
3. Browser events: enter https://tech172.com in the Test events box and open the site from there.
4. Each event should show both **Browser** and **Server** and say it was **Deduplicated**. Check **Event match quality** after some traffic.

## If the Worker is called from the browser
It must answer `OPTIONS` and `POST` with `Access-Control-Allow-Origin: https://tech172.com`, `Access-Control-Allow-Methods: POST, OPTIONS`, `Access-Control-Allow-Headers: Content-Type`.

## Settings
`NEXT_PUBLIC_CAPI_URL` (Cloudflare build variable) overrides the Worker URL. Default is in `lib/track.ts`.
