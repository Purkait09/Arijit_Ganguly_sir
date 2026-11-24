# QA and security test report

**Run:** 24 Nov 2026, latest pass (approved copy, breadcrumbs, Get Directions, GOV.UK-style error summary, approval gate for the teaching approach), against the local production build (`next build` + `next start`) and PostgreSQL 16.

**Status key**

| Status | Meaning |
|---|---|
| ✅ Tested | Implemented and verified by an automated test or a recorded check |
| 🟡 Implemented | Code is in place, but it can only be verified on live infrastructure |
| ⏳ Pending | Not built yet |
| ⛔ Blocked | Needs accounts or owner information |

## Automated suites

| Suite | Result |
|---|---|
| TypeScript (`tsc --noEmit`, app + tests) | ✅ 0 errors |
| Copy check (no marketing filler) | ✅ passed |
| Playwright end-to-end (`tests/e2e`, Chromium) | ✅ **43 / 43 passed** |
| Vitest unit + database RLS integration | ✅ **43 / 43 passed** |
| axe-core WCAG 2.2 AA: 9 public pages (375 px and 1280 px) + 18 admin/sign-in pages | ✅ 0 violations |
| `npm audit --omit=dev` | ✅ 0 vulnerabilities |
| Client bundle scan for secret values and secret variable names | ✅ clean |
| Encrypted backup → restore drill | ✅ row counts and RLS policies identical (see BACKUP-RECOVERY.md) |

## Lighthouse (mobile, simulated slow 4G, local server, latest pass)

| Page | Performance | Accessibility | Best practices | SEO* | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| / (3 runs) | 91–94 | 100 | 100 | 100 | 2.6–3.3 s | 0.003 | 60–100 ms |
| /about | 92 | 100 | 100 | 100 | 3.2 s | 0 | 70 ms |
| /programmes | 93 | 100 | 100 | 100 | 3.1 s | 0 | 60 ms |
| /neet | 98 | 100 | 100 | 100 | 2.4 s | 0 | 50 ms |
| /contact | 99 | 100 | 100 | 100 | 2.1 s | 0 | 70 ms |

\* SEO scored without "is-crawlable", because non-production hosts send `noindex`. In a production-mode build that header is absent and robots.txt allows crawling (verified with curl).

**LCP is not yet ≤ 2.5 s in the lab on Home, About and Programmes.**
- On Home and Programmes the LCP element is the opening paragraph, which waits for the web font. On About it is the portrait.
- Mitigations already in place: the body font uses `display: optional`, the italic font is not preloaded, and the portrait is requested at quality 70 with tight `sizes`.
- The 2.5 s target is a field metric at the 75th percentile, so measure it after launch. If field data is also over target, the next step is to switch the headline serif to `display: optional` as well.

## Public website

| Check | Status |
|---|---|
| All 9 public pages return 200 (including `/programmes` and `/neet`); `/classes` redirects with a 308 to `/programmes`; unknown URLs return 404 | ✅ |
| No horizontal scrolling at 375 / 768 / 1280 px | ✅ |
| Every page has a unique title, description and canonical URL, exactly one H1, an `og:image`, and no meta keywords | ✅ |
| JSON-LD parses, with no ratings, reviews, FAQPage, invented hours or coordinates | ✅ |
| `robots.txt` and the sitemap are correct; non-production sends `noindex`; `/admin` sends `noindex` and `no-store` | ✅ |
| An enquiry is stored with a reference, shown to the visitor, emailed to staff (reference only) and visible in the admin | ✅ |
| Validation errors are shown, and honeypot submissions are discarded | ✅ |
| Phone (`tel:+918583828715`) in the footer and on Contact; WhatsApp opens a pre-filled NEET message | ✅ |
| Homepage features all four programmes; NEET and undergraduate are distinct subsections | ✅ |
| Address identical in the footer and on Contact | ✅ |
| Portrait is the supplied photograph (watermark cropped, metadata stripped) | ✅ |
| Editor changes a programme description and it publishes; a NEET batch with timings appears on `/neet`; a class can be published without a board | ✅ |
| Google Maps embed | ⛔ waiting for the verified map pin |
| Get Directions (Contact + footer) opens Google Maps directions to the written address, with no invented coordinates; it switches to the verified pin when set | ✅ |
| Visible breadcrumbs on every inner page, matching the BreadcrumbList JSON-LD | ✅ |
| Approved copy: navigation labels, hero buttons, experience, programmes and qualifications headings, CTA "Contact Arijit Ganguly Sir" | ✅ |
| GOV.UK error summary: focus moves to it, heading "There is a problem", links focus their fields (first radio for radio groups), same wording inline | ✅ |
| Teaching approach hidden on the live site until Sir approves it (page 404, no nav, sitemap or homepage section); visible in development and staging | ✅ (production-mode build checked with curl + unit test) |
| No "To confirm" chips in a production build | ✅ (0 found across 5 pages) |
| Bengali font self-hosted, loaded only for `lang="bn"` text | 🟡 implemented; no Bengali copy exists yet to render |
| No fabricated claims: only the verified credentials are published; testimonials and notes are hidden until real ones exist | ✅ (by design and constraints) |
| Privacy policy available | ✅ draft; legal review ⛔ |
| Mobile content matches desktop | ✅ (same markup, responsive CSS only) |

## Admin

| Check | Status |
|---|---|
| Login works (password + TOTP), including the full invite → password → MFA enrolment flow | ✅ |
| Unauthenticated access to every admin page and private API is blocked | ✅ |
| Enquiries appear; search, filters, sort and pagination work; follow-up dates, notes and status history are saved | ✅ |
| CMS: draft → preview → publish → restore, with versions kept | ✅ |
| Staff roles get different permissions (editor 403 on personal data; admin limited export; teacher limited to their batch) | ✅ |
| Restricted users cannot reach student data (RLS + RBAC); the module toggle blocks every role | ✅ |
| Audit log captures significant actions without personal data, and the app cannot alter it | ✅ |
| Student records: create from an enquiry, edit, anonymise | ✅ manually exercised via screenshots; 🟡 no dedicated e2e test for the edit form |
| Notes workflow (draft → review by a different person → publish) | 🟡 DB constraint tested; UI not e2e-tested |
| DPDP data-request log, and erasure via anonymise | 🟡 Anonymise is implemented; the request log UI is not e2e-tested |

## Security

| Check | Status |
|---|---|
| MFA enforced for every admin account; TOTP replay blocked; recovery codes single-use | ✅ |
| Passwords stored as Argon2id only (verified by hash format in the DB) | ✅ |
| Reset tokens are single-use, expire, and revoke existing sessions; responses are generic | ✅ |
| Failed logins are rate-limited and locked (correct password refused while locked) with no account enumeration | ✅ |
| Idle (15 min) and absolute (12 h) expiry; logout invalidates the session server-side (replayed cookie refused) | ✅ |
| Session cookie is `__Host-`, HttpOnly, Secure and SameSite=Lax; the ID rotates after MFA | ✅ |
| SQL injection payloads in search, status and sort are harmless; tables intact | ✅ |
| XSS: payloads in enquiries, CMS text and Markdown are rendered inert | ✅ |
| CSRF: cross-origin and Origin-less POSTs rejected | ✅ |
| BOLA/IDOR: out-of-scope or random IDs give 404/403, never data | ✅ |
| Malicious uploads (renamed PHP, SVG with script, > 10 MB) rejected and audited; path traversal refused | ✅ |
| Secrets not exposed to the frontend | ✅ |
| Strict nonce CSP on admin and hardened CSP on public pages; HSTS and other headers present | ✅ |
| Runtime DB role: no superuser, no BYPASSRLS, cannot alter the schema or audit history | ✅ |
| Encrypted backups configured | 🟡 Scripts and workflow done; scheduled run ⛔ |
| Backup restoration tested | ✅ locally; production drill ⛔ |
| Passkeys / WebAuthn | ⏳ Pending (phase 2) |
| Error monitoring (Sentry) | ⏳ Pending |
| External penetration test | ⏳ Recommended before launch |

## Google SEO and infrastructure

| Check | Status |
|---|---|
| Search Console domain verification and sitemap submission | ⛔ needs the domain |
| Business Profile | ⛔ needs eligibility confirmation and the real address |
| Production domain, HTTPS, HTTP→HTTPS and www→apex redirects | 🟡 configured (`vercel.json`, `proxy.ts`); ⛔ not deployed |
| Email DNS (SPF, DKIM, DMARC) | ⛔ |
| Database in Mumbai; staging and production separate | 🟡 documented; ⛔ not created |
| Monitoring | 🟡 `/api/health` for uptime checks; Vercel logs; ⏳ Sentry |
| Field Core Web Vitals | ⛔ after launch |

## Design research

See `docs/DESIGN-RESEARCH.md`. The GOV.UK Design System and Typewolf pages were fetched and applied. SiteInspire (429), Land-book (403) and Awwwards (connection refused) blocked automated access, so the requested study of 3–5 reference websites is **⏳ Pending**, waiting for links or a manual review.

## Defects found by testing and fixed during the build

| Defect | Fix |
|---|---|
| `pendingTotpSecret` was exported from a `'use server'` file, which would have made it a public endpoint | Moved to a server-only module |
| Password reset cleared every account's lockout | Now clears only the reset account's lockout |
| MFA enrolment page redirected after success, so the one-time recovery codes vanished | The page keeps the same layout after success, so the codes stay on screen |
| Proxy truncated upload bodies over 10 MB, causing a server error | `proxyClientMaxBodySize` raised to 12 MB |
| Rejected-upload audit entries were lost on transaction rollback | Now written in their own transaction |
| Long unbroken strings widened the mobile layout | Wrap rules added to the base styles |
| Restore failed on extension ownership | `restore.sh` now skips extension entries |
| `restore.sh` printed the database URL, including the password | Removed |
