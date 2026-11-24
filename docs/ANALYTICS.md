# Analytics (Google Analytics 4)

**Status: Implemented. Configuration is Blocked** until a GA4 property exists.

## How it works

- GA loads **only after the visitor clicks "Allow"** on a small consent banner (`components/public/Analytics.tsx`).
  - Consent Mode v2 starts with everything denied, and ad storage and ad personalisation stay denied permanently.
  - Google signals and ad-personalisation signals are disabled.
  - If `NEXT_PUBLIC_GA_ID` is not set, no banner appears and nothing loads.
- **Events** (`lib/analytics/events.ts`), with an allow-list of names and parameters:

| Event | Fired when |
|---|---|
| `page_view` | Automatically by GA |
| `form_start` | The first keystroke in the enquiry form |
| `generate_lead` | The enquiry was stored successfully (the reference number is not sent) |
| `whatsapp_click` | Any WhatsApp link or button |
| `phone_click` | Any Call link |
| `map_click` | "Show map" or "Open in Google Maps" |
| `view_classes` | A visit to `/classes` |

- **Allowed parameters:** only `page_path` and `link_location`, and only short values that pass a safe-character check. Student names, phone numbers, messages, classes and references are **never** sent. A unit test enforces this.
- The CSP allows Google's hosts only when a GA ID is configured.

## Setup

1. Create a GA4 property with time zone Asia/Kolkata and currency INR. Turn off Google signals.
2. Set data retention to 14 months, or less.
3. Mark `generate_lead` as a key event.
4. Set `NEXT_PUBLIC_GA_ID=G-XXXXXXX` in Vercel and redeploy (it is needed at build time).
5. Check in DebugView that no event carries personal data.
