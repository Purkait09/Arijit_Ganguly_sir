#!/usr/bin/env bash
# Restores an encrypted backup into an EMPTY target database (never over a live database by accident).
#   ./scripts/restore.sh <file.dump.age> <age-identity-file> <target-database-url>
# The target must already have the extensions pgcrypto, pg_trgm and citext (Supabase has them;
# see docs/BACKUP-RECOVERY.md). Extension entries are skipped because they need superuser rights.
set -euo pipefail
FILE="${1:?backup file}"; IDENTITY="${2:?age identity (private key) file}"; TARGET="${3:?target database URL}"
[ -f "$FILE.sha256" ] && (cd "$(dirname "$FILE")" && sha256sum --check --quiet "$(basename "$FILE").sha256")
if [ "$(psql "$TARGET" -tAc "select count(*) from information_schema.tables where table_schema = 'public'")" != "0" ]; then
  echo "Refusing to restore: the target database is not empty." >&2; exit 1
fi
umask 077
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT   # decrypted dump exists only for the duration of the restore
age --decrypt --identity "$IDENTITY" --output "$WORK/db.dump" "$FILE"
pg_restore -l "$WORK/db.dump" | grep -v -E ' EXTENSION | COMMENT - EXTENSION ' > "$WORK/list"
pg_restore --no-password --exit-on-error --use-list "$WORK/list" --dbname "$TARGET" "$WORK/db.dump"
echo "Restore complete."
