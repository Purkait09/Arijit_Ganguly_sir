-- Read-only access for the backup role (created outside migrations because roles are cluster-wide).
-- It has BYPASSRLS so that pg_dump captures every row, and SELECT only — it can never modify data.
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'app_backup') then
    execute 'grant usage on schema public to app_backup';
    execute 'grant select on all tables in schema public to app_backup';
    execute 'grant select on all sequences in schema public to app_backup';
    execute 'alter default privileges in schema public grant select on tables to app_backup';
  end if;
end $$;
