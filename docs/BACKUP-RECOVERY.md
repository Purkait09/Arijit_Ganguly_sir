# Backup and recovery

## Layers

1. **Supabase daily backups** (Pro plan): 7 days of retention. Optionally add Point-in-Time Recovery. **Status: Blocked** until the project exists.
2. **Off-site encrypted backups** (`.github/workflows/backup.yml`, run nightly):
   - `pg_dump` connects as the read-only `app_backup` role.
   - The output is piped straight into `age` and encrypted to the owner's **public** key, so plaintext never touches disk.
   - The encrypted file and its SHA-256 checksum are uploaded to separate object storage (for example Cloudflare R2 or S3) with versioning and a lifecycle rule. Suggested lifecycle: keep 30 dailies and 12 monthlies.
   - **Status: Implemented. The scheduled run is Blocked** until its secrets are set.
3. **Media:** photographs are re-derivable from the originals the owner holds. Enable bucket versioning anyway.

## Keys

- Generate the key pair **offline**: `age-keygen -o ags-backup-key.txt`.
- Put only the `age1…` public key into the GitHub secret `AGE_RECIPIENT`.
- Keep the private key file in two offline places, for example an encrypted USB drive and a password manager. **Without it, backups cannot be restored**, and this is intentional.

## Restore procedure

1. Create an **empty** database with the extensions `pgcrypto`, `pg_trgm` and `citext`. Supabase includes them; on plain Postgres a superuser must create them.
2. Create the roles `app_owner`, `app_server` and `app_backup` (see DEPLOYMENT.md).
3. Download the backup file and its `.sha256`, then run:
   `./scripts/restore.sh ags-<timestamp>.dump.age ags-backup-key.txt postgres://app_owner:…@host/db`
   - The script verifies the checksum.
   - It refuses to run against a non-empty database.
   - It decrypts into a private temporary directory that is deleted afterwards.
   - It restores the schema, data, grants and RLS policies.
4. Point a **staging** deployment at the restored database and check that sign-in, enquiries and the public pages work. Only then switch production.

## Restore drill (tested)

The drill was run during the build on 23 Nov 2026 against the local database:

| Check | Result |
|---|---|
| Backup file is `age`-encrypted and unreadable by `pg_restore` without the key | ✓ |
| Restore into an empty database succeeds | ✓ (after fixing extension-ownership handling, which the drill uncovered) |
| Row counts match for users, enquiries, students, courses, batches, faqs, audit_logs, settings and schema_migrations | ✓ all equal |
| Restored database keeps 20 tables with forced RLS and 36 policies | ✓ |
| Restoring over a non-empty database is refused | ✓ |

**Repeat the drill quarterly** against production backups, restoring into a scratch Supabase project, and record the date here.
