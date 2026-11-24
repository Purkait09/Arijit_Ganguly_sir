# Security configuration

**Baseline:** OWASP ASVS 5.0.0, Level 2. Each control below links to its implementation and to the test that verifies it. QA-REPORT.md has the run results.

## 1. Authentication (ASVS V6, V7)

**Public registration**
- There is no public registration.
- The first owner is created from the command line with `npm run create-owner`. Everyone else joins by invitation (`/admin/users`). Invitation links are single-use and expire after 48 hours.

**Passwords**
- Hashed with Argon2id at m=19456, t=2, p=1 (`lib/auth/password.ts`).
- Length must be between 12 and 128 characters, and password managers work normally.
- Passwords are checked against a blocklist, and the email's local part is rejected.
- There are no composition rules, following NIST SP 800-63B.
- Plaintext passwords are never stored or logged.

**Two-step verification**
- Required for every account. No admin page loads until TOTP is enrolled (`/admin/setup-mfa`).
- TOTP secrets are stored encrypted with AES-256-GCM, using `DATA_ENCRYPTION_KEY`.
- A code is accepted within ±1 time step. Replay is blocked by storing the last accepted step.

**Recovery codes**
- 10 codes are issued, shown once, and stored only as HMAC-SHA256 hashes.
- Each code works once. Using one triggers an email alert.

**Generic responses**
- A wrong password, an unknown account and a disabled account all return the same message.
- Password-reset requests always return the same message.
- When the account doesn't exist, a dummy Argon2 hash is still computed so response times match.

**Rate limits** (`lib/auth/rate-limit.ts`)
- Limits are stored in Postgres, so they work across serverless instances.
- Login: 5 failures per account and 20 per IP within 15 minutes.
- Once a limit is exceeded the block doubles with each further attempt, up to a maximum of 24 hours.
- The same mechanism covers MFA codes, reset requests, enquiries and uploads.

**Password reset**
- Tokens carry 32 random bytes and only their SHA-256 hash is stored.
- A token is valid for 30 minutes and is consumed atomically.
- A reset revokes all of that user's sessions.

**Security notifications** are emailed when any of these happen:
- password changed or reset
- MFA turned on or reset
- recovery code used
- new recovery codes created
- role changed

**Passkeys (WebAuthn):** not implemented yet; this is **Pending (phase 2)**. TOTP is the required second factor.

## 2. Sessions (ASVS V7)

- **Cookie:** `__Host-ags_session` with `Secure`, `HttpOnly`, `SameSite=Lax` and `Path=/`. Because of the `__Host-` prefix, no other domain or subdomain can set or shadow it.
- **Storage:** the cookie value carries 32 random bytes. Only its SHA-256 hash is stored in the `sessions` table.
- **Timeouts:** 15 minutes idle and a 12-hour absolute limit, both enforced on the server. The UI warns 2 minutes before expiry.
- **Rotation:** a new session ID is issued on login, after MFA, and on password change. A role change, a disabled account or an MFA reset deletes every session for that user.
- **Logout:** deletes the session row. Replaying a stolen cookie after logout is tested and fails.
- **Visibility:** `/admin/sessions` lets each user see and end their own sessions. The owner sees everyone's.

## 3. Authorisation (ASVS V8)

- **Permission matrix** (`lib/rbac/permissions.ts`):
  - Default deny.
  - Roles: owner, admin, editor, teacher.
  - When the student module is switched off, `student:*` is denied to every role.
- **Server-side checks:** every page calls `requirePagePermission()` and every server action or route calls `staffAction()` or `requireActionPermission()`. The navigation menu is cosmetic only.
- **Row-level security** (`db/migrations/0001_init.sql`) is the second layer:
  - The app connects as `app_server`, which has no superuser rights, no BYPASSRLS and owns nothing.
  - Every transaction sets `app.role` and `app.user_id` (`lib/db/index.ts`).
  - Editors and teachers cannot read enquiries.
  - Teachers can read only students in their assigned batches.
  - The public context may insert enquiries but never read them.
- **BOLA / IDOR:** record pages look rows up under RLS, so a record outside the user's scope looks the same as a missing one (404, or 403 for the whole area).
- **Supabase API roles:** `anon` and `authenticated` get no grants, so the PostgREST API exposes nothing. Browsers never connect to the database.

## 4. Input, output and injection (ASVS V1, V2)

- **SQL:** every query uses the `postgres` tagged template, which is always parameterised. Dynamic filters are built from parameterised fragments, and sort orders come from an allow-list. `tx.unsafe` is used only to apply version-controlled migration files.
- **Validation:** every input goes through a zod schema with length limits.
- **Output:** React escapes all output.
  - CMS text is rendered as plain text.
  - Notes are rendered from Markdown with HTML disabled. Links are limited to http(s), mailto, tel and relative paths, and images are disabled.
  - JSON-LD escapes `<`.
- **CSV exports** escape formula injection by prefixing cells that start with `= + - @`, tab or CR (`lib/csv.ts`).
- **No raw HTML or JavaScript editing:** no role, including the owner, can edit raw HTML or JavaScript.

## 5. CSRF (ASVS V3)

- Server Actions verify that `Origin` matches `Host`, which is built into Next.js.
- `proxy.ts` also rejects any non-GET request to `/admin` or `/api` whose Origin doesn't match. The exception is `/api/cron/*`, which uses a bearer secret instead.
- Session cookies are `SameSite=Lax`.

## 6. Browser security headers

| Header | Value |
|---|---|
| Content-Security-Policy (admin) | Per-request nonce, `'strict-dynamic'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, `form-action 'self'` |
| Content-Security-Policy (public) | `script-src 'self' 'unsafe-inline'` (see the trade-off below), `object-src 'none'`, `frame-ancestors 'none'`, and so on |
| Strict-Transport-Security | `max-age=63072000; includeSubDomains; preload` |
| X-Content-Type-Options | `nosniff` |
| Referrer-Policy | `strict-origin-when-cross-origin` (token pages use `no-referrer`) |
| X-Frame-Options | `DENY` |
| Permissions-Policy | camera, microphone, geolocation, payment and usb all disabled |
| Cache-Control on /admin and /api | `private, no-store` |
| X-Robots-Tag | `noindex` on /admin, and on every page outside production |

**Accepted trade-off on the public CSP.** Statically generated pages contain inline React Server Component scripts. Those can't carry a per-request nonce, so `'unsafe-inline'` is needed for scripts on public pages only.

The residual risk is low because:
- Public pages render no user-supplied HTML.
- CMS text is escaped.
- `object-src`, `base-uri` and `frame-ancestors` are locked down.

The admin pages, where personal data lives, use the strict nonce policy.

## 7. File uploads (ASVS V5)

- **Allowed types:** JPEG, PNG, WebP and AVIF only, detected from the actual bytes (`file-type`). The filename and the browser's declared type are ignored.
- **Rejected outright:** SVG, renamed scripts and polyglot files. All of these are tested.
- **Size:** up to 10 MB and 40 megapixels.
- **Processing:**
  - Every image is re-encoded to WebP with `sharp`, which removes EXIF data (including GPS) and anything embedded in the file.
  - The original upload is not kept.
  - Images are stored under random names; uploaded filenames are never used in paths.
- **Local serving:** the local media route accepts only server-generated keys, so path traversal is tested to fail. In production, files are served from Supabase Storage.

## 8. Secrets

- Secrets live only in server environment variables, and `server-only` imports stop server modules from being bundled for the browser.
- The only public variables are `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GA_ID` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
- The client bundle is scanned for secret values and names as part of QA.
- `.env.example` lists variable names only. CI runs gitleaks.

## 9. Logging and monitoring (ASVS V16)

**`audit_logs` table**
- Append-only for the app: `app_server` has no UPDATE, DELETE or TRUNCATE rights, and this is tested.
- Each entry records who did what, when, to which record, and a pseudonymous (HMAC) IP.
- The `meta` field is scrubbed of anything resembling a password, token, code, phone number, email, message or name.

**What gets logged**
- logins, both failed and successful
- MFA failures and recovery-code use
- logouts
- invitations, role changes, account disabling and MFA resets
- enquiry creation, views, status changes, exports, anonymisation and deletion
- content publish, draft and restore
- media uploads, deletions and rejected uploads
- settings changes and DPDP requests
- retention runs

**Errors**
- Users see generic error pages, and server logs never include form bodies.
- **Error monitoring: Pending.** The `SENTRY_DSN` variable is reserved, but no Sentry SDK is installed yet. When it is added, configure `beforeSend` to drop request bodies, cookies and query strings. Until then, rely on Vercel runtime logs (generic, no request bodies) and `/api/health` for uptime checks.

## 10. Dependencies

- `npm audit --omit=dev` reported 0 vulnerabilities at build time.
- Dependabot runs weekly.
- CI fails on high-severity advisories.

## 11. Environments

- Development, staging and production use separate databases and separate secrets.
- Staging uses synthetic seed data only. `scripts/seed-dev.ts` refuses to run when `APP_ENV=production`.
- Staging is `noindex` and should sit behind Vercel Deployment Protection.
