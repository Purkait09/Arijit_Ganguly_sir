#!/usr/bin/env bash
# Encrypted logical backup.
#   BACKUP_DATABASE_URL  read-only role with BYPASSRLS (see db/migrations/0002_backup_role.sql)
#   AGE_RECIPIENT        age public key (age1…). The private key is kept OFFLINE by the owner.
# Output: <dir>/ags-<timestamp>.dump.age — plaintext never touches disk.
set -euo pipefail
: "${BACKUP_DATABASE_URL:?set BACKUP_DATABASE_URL}"
: "${AGE_RECIPIENT:?set AGE_RECIPIENT (age public key)}"
OUT_DIR="${1:-./backups}"
mkdir -p "$OUT_DIR"
FILE="$OUT_DIR/ags-$(date -u +%Y%m%dT%H%M%SZ).dump.age"
pg_dump --format=custom --compress=6 --no-password "$BACKUP_DATABASE_URL" | age --encrypt --recipient "$AGE_RECIPIENT" --output "$FILE"
sha256sum "$FILE" > "$FILE.sha256"
echo "$FILE"
