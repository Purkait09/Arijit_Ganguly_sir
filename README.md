# Arijit Ganguly Sir: website and administration platform

This repository holds three things:

- the public website for Arijit Ganguly Sir's tuition classes
- a private CMS and CRM at `/admin`
- the infrastructure configuration for both

| | |
|---|---|
| Framework | Next.js 16 (App Router), TypeScript, React 19 |
| Database | PostgreSQL 16, with row-level security on every table. Supabase is used in production (Mumbai, `ap-south-1`) |
| Auth | Built into this app: Argon2id passwords, TOTP two-step verification, recovery codes, database-backed sessions |
| Hosting | Vercel, in the `bom1` (Mumbai) region |
| Tests | Playwright end-to-end tests, axe-core accessibility audits, Vitest unit tests and RLS integration tests |

## Run locally

```bash
npm ci
APP_OWNER_PASSWORD=… APP_SERVER_PASSWORD=… npm run db:setup   # creates roles + ags_dev / ags_test
cp .env.example .env.local                                      # fill in the generated passwords and keys
npm run db:migrate && MIGRATE_TARGET=test npm run db:migrate
npm run db:seed                                                 # optional synthetic data (never in production)
npm run create-owner -- --email you@example.in --name "Your Name"   # prints a one-time setup link
npm run dev
```

## Tests

```bash
npm run build && npm run test:e2e     # 43 browser tests against the isolated ags_test database
npm test                              # unit tests + database-level RLS tests
```

## Where things live

| Path | What it holds |
|---|---|
| `app/(public)` | Public pages, statically generated and regenerated when content is published |
| `app/admin` | Admin pages: `(auth)` holds the sign-in pages, `(app)` the signed-in pages |
| `lib/auth`, `lib/rbac` | Sessions, MFA, rate limits and the permission matrix |
| `lib/actions` | Server actions. Every one checks the session and the permission on the server |
| `lib/content` | The CMS content model (zod schemas) and the editor field definitions |
| `db/migrations` | Schema, roles, grants and RLS policies |
| `docs/` | Design research, security, deployment, backup, SEO, analytics, privacy, the QA report and the owner checklist |

## Before launch

Read [`docs/OWNER-INFO-NEEDED.md`](docs/OWNER-INFO-NEEDED.md) first. The admin dashboard's Launch readiness panel lists every fact that is still missing.

**The site must not launch with placeholder business information.**
