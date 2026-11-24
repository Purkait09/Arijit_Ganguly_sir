# Hosting and deployment

**Status: Blocked.** No Vercel, Supabase, domain or email accounts were available during the build. Everything below is configured in the code and documented, but none of it has been executed. Follow these steps once the accounts exist.

## 1. Supabase (one project per environment: staging and production)

1. **Create the project.** Pick the region **Mumbai (ap-south-1)** at creation time; it cannot be changed later. Use the Pro plan for daily backups.
2. **Create the roles.** In the SQL editor, run the role section of `scripts/dev-db.sh`:
   - `app_owner` runs migrations.
   - `app_server` is the runtime role: LOGIN, NOBYPASSRLS.
   - `app_backup` has LOGIN and BYPASSRLS, with SELECT only.
   - Generate each password with `openssl rand -hex 24` and store it in a password manager.
3. **Hand the schema to `app_owner`** with `grant all on schema public to app_owner;`, then run the migrations as `app_owner`:
   `DATABASE_OWNER_URL=… npm run db:migrate`
4. **Connect the app as `app_server`.**
   - Point `DATABASE_URL` at the transaction pooler (port 6543). The client already sets `prepare: false` for it.
   - Never use the `postgres` or `service_role` credentials in the app.
5. **Storage:** create the buckets `media-public` (public read) and `media-private` (private). Only the server writes to them, using `SUPABASE_SERVICE_ROLE_KEY`.
6. **Disable what isn't used:**
   - Supabase Auth email signups, because this app has its own authentication.
   - The Data API, or confirm that the `anon` and `authenticated` roles have no grants. Migration 0001 revokes them.
7. **Network restrictions:** allow only Vercel's egress, if your plan supports it.

## 2. Vercel

1. Import the GitHub repository. `vercel.json` already sets the function region to **`bom1` (Mumbai)**, next to the database, plus the retention cron.
2. Add environment variables for each environment (Production, Preview/Staging) from `.env.example`.
   - **Required for production:** `APP_ENV=production`, `NEXT_PUBLIC_SITE_URL=https://<domain>`, `DATABASE_URL`, `DATA_ENCRYPTION_KEY`, `SERVER_HMAC_KEY` and `CRON_SECRET`, each generated fresh.
   - **Also required:** `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM`, `ADMISSIONS_NOTIFY_EMAIL`, `STORAGE_PROVIDER=supabase`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
   - `APP_ENV` must be set at **build time**: security headers and `noindex` are decided during the build.
3. **Preview deployments** use the staging database, and Deployment Protection must be enabled.
4. **Firewall:** enable Vercel WAF's managed rules and Attack Challenge Mode during incidents. Optionally add a WAF rate rule on `POST /contact`.
5. **Domain:**
   - Add the apex domain and `www` to the project.
   - Make the apex canonical. Replace `REPLACE_WITH_DOMAIN` in `vercel.json`; `proxy.ts` also redirects www to the apex.
   - Vercel issues the TLS certificate and redirects HTTP to HTTPS automatically.

## 3. Pipeline: development → staging → production

- Every pull request runs `.github/workflows/ci.yml`:
  - gitleaks
  - `npm audit`
  - typecheck
  - build
  - 33 Playwright end-to-end tests, including the axe accessibility audits
  - unit tests and RLS tests against Postgres 16
- Protect `main`: require CI to pass and at least one review.
- Merging to `main` deploys to production. Preview deployments act as staging.
- Database migrations run manually or from a protected workflow, using `DATABASE_OWNER_URL`. They are never run from the running app.

## 4. Domain and email DNS (in Cloudflare DNS or your registrar)

| Record | Purpose |
|---|---|
| `A` / `CNAME` | Points to Vercel, as shown in the Vercel dashboard |
| `TXT` (`google-site-verification=…`) | Search Console domain property |
| `TXT` SPF, e.g. `v=spf1 include:<provider> -all` | Sender authorisation for Resend or your mailbox provider |
| `CNAME`/`TXT` DKIM | Provided by Resend; one per sending domain |
| `TXT _dmarc` `v=DMARC1; p=quarantine; rua=mailto:dmarc@<domain>; adkim=s; aspf=s` | Start at `p=none` for two weeks, then move to quarantine and finally reject |
| `CAA` `0 issue "letsencrypt.org"` | Optional. Limits which CA can issue certificates |

**Suggested mailboxes:** `hello@` (public), `admissions@` (enquiry notifications) and `admin@` (staff account email).

## 5. Post-deployment checks

- `curl -I https://<domain>/` must show HSTS, the CSP, and no `X-Robots-Tag: noindex`.
- `curl -I https://<domain>/admin/login` must show `X-Robots-Tag: noindex` and `Cache-Control: no-store`.
- `https://www.<domain>/` must redirect with a 308 to the apex.
- `https://<domain>/api/health` must return `{"ok":true}`.
- Send a test enquiry, confirm the notification email arrives, then mark the enquiry as Spam.
- Confirm the Launch readiness panel shows everything ✓.
