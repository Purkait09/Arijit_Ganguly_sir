#!/usr/bin/env bash
# Local development / CI database bootstrap.
# Creates two roles mirroring production:
#   app_owner  — owns the schema, runs migrations (never used by the running app)
#   app_server — runtime role: LOGIN, NOSUPERUSER, NOBYPASSRLS, no ownership
# Passwords come from the environment so nothing secret is committed.
set -euo pipefail
: "${PG_SUPERUSER_CMD:=sudo -u postgres psql -v ON_ERROR_STOP=1 -q}"
OWNER_PW="${APP_OWNER_PASSWORD:?set APP_OWNER_PASSWORD}"
SERVER_PW="${APP_SERVER_PASSWORD:?set APP_SERVER_PASSWORD}"
BACKUP_PW="${APP_BACKUP_PASSWORD:-}"
DBS="${DB_NAMES:-ags_dev ags_test}"

$PG_SUPERUSER_CMD <<SQL
do \$\$ begin
  if not exists (select 1 from pg_roles where rolname = 'app_owner') then
    create role app_owner login nosuperuser nobypassrls password '${OWNER_PW}';
  end if;
  if not exists (select 1 from pg_roles where rolname = 'app_server') then
    create role app_server login nosuperuser nobypassrls nocreatedb nocreaterole password '${SERVER_PW}';
  end if;
end \$\$;
SQL

# Optional read-only backup role. BYPASSRLS is required so pg_dump sees every row; it has SELECT only.
if [ -n "$BACKUP_PW" ]; then
  $PG_SUPERUSER_CMD -c "do \$\$ begin if not exists (select 1 from pg_roles where rolname = 'app_backup') then create role app_backup login nosuperuser bypassrls password '${BACKUP_PW}'; end if; end \$\$;"
fi

for db in $DBS; do
  if ! $PG_SUPERUSER_CMD -tAc "select 1 from pg_database where datname='${db}'" | grep -q 1; then
    $PG_SUPERUSER_CMD -c "create database ${db} owner app_owner"
  fi
  # Extensions need superuser on vanilla Postgres (Supabase pre-installs them).
  $PG_SUPERUSER_CMD -d "$db" -c "create extension if not exists pgcrypto; create extension if not exists pg_trgm; create extension if not exists citext; revoke create on schema public from public; alter schema public owner to app_owner;"
done
echo "Databases ready: $DBS"
