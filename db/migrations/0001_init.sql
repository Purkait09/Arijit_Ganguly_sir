-- ════════════════════════════════════════════════════════════════════════════
-- 0001 — core schema, roles, row-level security
-- Runs as the schema owner (app_owner). The application connects as app_server,
-- which owns nothing, has no BYPASSRLS, and receives only the grants below.
-- Each request transaction sets:  app.role  (public|owner|admin|editor|teacher|system)
--                                 app.user_id (uuid of the staff member, if any)
-- ════════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;
create extension if not exists citext;

-- ── Helpers ────────────────────────────────────────────────────────────────
create or replace function app_role() returns text
  language sql stable as $$ select coalesce(nullif(current_setting('app.role', true), ''), 'none') $$;

create or replace function app_uid() returns uuid
  language sql stable as $$ select nullif(current_setting('app.user_id', true), '')::uuid $$;

create or replace function app_is(variadic roles text[]) returns boolean
  language sql stable as $$ select app_role() = any(roles) $$;

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

-- ── Enums ──────────────────────────────────────────────────────────────────
create type staff_role as enum ('owner', 'admin', 'editor', 'teacher');
create type staff_status as enum ('invited', 'active', 'disabled');
create type enquiry_status as enum ('new', 'contacted', 'follow_up', 'enrolled', 'closed', 'spam');
create type class_mode as enum ('offline', 'online', 'either');
create type publish_status as enum ('draft', 'published', 'archived');
create type student_status as enum ('active', 'paused', 'left');
create type token_purpose as enum ('password_reset', 'invite');

-- ── Staff & authentication ─────────────────────────────────────────────────
create table users (
  id               uuid primary key default gen_random_uuid(),
  email            citext not null unique,
  name             text not null check (length(name) between 1 and 120),
  role             staff_role not null,
  status           staff_status not null default 'invited',
  password_hash    text,                       -- Argon2id PHC string; null until invite accepted
  mfa_secret_enc   text,                       -- AES-256-GCM ciphertext of the TOTP secret
  mfa_enabled      boolean not null default false,
  mfa_last_step    bigint,                     -- last accepted TOTP time-step (replay protection)
  password_changed_at timestamptz,
  last_login_at    timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger users_touch before update on users for each row execute function touch_updated_at();

create table recovery_codes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  code_hash  text not null,                    -- HMAC-SHA256 of the code
  used_at    timestamptz,
  created_at timestamptz not null default now()
);
create index on recovery_codes (user_id);

create table sessions (
  id            uuid primary key default gen_random_uuid(),
  token_hash    text not null unique,          -- SHA-256 of the cookie value; raw token never stored
  user_id       uuid not null references users(id) on delete cascade,
  mfa_passed    boolean not null default false,
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now(),
  expires_at    timestamptz not null,          -- absolute limit (12 h)
  ip_hash       text,
  user_agent    text
);
create index on sessions (user_id);
create index on sessions (expires_at);

create table auth_tokens (
  id          uuid primary key default gen_random_uuid(),
  token_hash  text not null unique,
  user_id     uuid not null references users(id) on delete cascade,
  purpose     token_purpose not null,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index on auth_tokens (user_id, purpose);

create table rate_limits (
  bucket       text primary key,               -- e.g. login:acct:<hmac>  /  enquiry:ip:<hmac>
  count        integer not null default 0,
  window_start timestamptz not null default now(),
  blocked_until timestamptz
);

-- ── Classes & batches ──────────────────────────────────────────────────────
create table courses (
  id           uuid primary key default gen_random_uuid(),
  class_level  text not null check (length(class_level) between 1 and 60),
  board        text not null check (length(board) between 1 and 60),
  subjects     text[] not null default '{}',
  description  text not null default '' check (length(description) <= 4000),
  syllabus     text not null default '' check (length(syllabus) <= 4000),
  language     text not null default '' check (length(language) <= 120),
  fee_note     text not null default '' check (length(fee_note) <= 300),
  sort_order   integer not null default 0,
  published    boolean not null default false,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create trigger courses_touch before update on courses for each row execute function touch_updated_at();

create table batches (
  id           uuid primary key default gen_random_uuid(),
  course_id    uuid not null references courses(id) on delete cascade,
  name         text not null check (length(name) between 1 and 120),
  schedule     text not null default '' check (length(schedule) <= 200),
  mode         class_mode not null default 'offline',
  group_type   text not null default 'group' check (group_type in ('group', 'individual')),
  capacity     integer check (capacity is null or capacity between 1 and 500),
  availability text not null default '' check (length(availability) <= 120),
  start_date   date,
  published    boolean not null default false,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create trigger batches_touch before update on batches for each row execute function touch_updated_at();
create index on batches (course_id);

create table teacher_batches (
  user_id  uuid not null references users(id) on delete cascade,
  batch_id uuid not null references batches(id) on delete cascade,
  primary key (user_id, batch_id)
);

-- ── Enquiries (CRM) ────────────────────────────────────────────────────────
create sequence enquiry_ref_seq;

create table enquiries (
  id                 uuid primary key default gen_random_uuid(),
  reference          text not null unique,     -- AGS-YYYY-NNNNN
  student_name       text not null check (length(student_name) between 1 and 120),
  contact_phone      text not null check (length(contact_phone) between 8 and 20),
  submitted_by       text not null check (submitted_by in ('guardian', 'student')),
  class_level        text not null check (length(class_level) between 1 and 60),
  subject            text not null check (length(subject) between 1 and 120),
  mode               class_mode not null,
  message            text not null default '' check (length(message) <= 1000),
  status             enquiry_status not null default 'new',
  follow_up_at       date,
  assigned_to        uuid references users(id) on delete set null,
  notice_version     text not null,            -- privacy notice version shown at submission
  processing_ack_at  timestamptz not null,     -- acknowledgement of necessary processing
  marketing_consent  boolean not null default false,
  marketing_consent_at timestamptz,
  source             text not null default 'website',
  anonymised_at      timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create trigger enquiries_touch before update on enquiries for each row execute function touch_updated_at();
create index on enquiries (status, created_at desc);
create index on enquiries (follow_up_at) where follow_up_at is not null;
create index enquiries_search_idx on enquiries
  using gin ((student_name || ' ' || reference || ' ' || contact_phone || ' ' || subject) gin_trgm_ops);

create table enquiry_events (
  id          uuid primary key default gen_random_uuid(),
  enquiry_id  uuid not null references enquiries(id) on delete cascade,
  actor_id    uuid references users(id) on delete set null,
  kind        text not null check (kind in ('status', 'note', 'assign', 'follow_up', 'created')),
  from_status enquiry_status,
  to_status   enquiry_status,
  note        text check (note is null or length(note) <= 2000),
  created_at  timestamptz not null default now()
);
create index on enquiry_events (enquiry_id, created_at);

-- ── Students (optional module) ─────────────────────────────────────────────
create sequence student_code_seq;

create table students (
  id             uuid primary key default gen_random_uuid(),
  student_code   text not null unique,         -- STU-NNNNN
  name           text not null check (length(name) between 1 and 120),
  class_level    text not null check (length(class_level) between 1 and 60),
  board          text not null default '' check (length(board) <= 60),
  subjects       text[] not null default '{}',
  guardian_phone text not null check (length(guardian_phone) between 8 and 20),
  batch_id       uuid references batches(id) on delete set null,
  admission_date date,
  status         student_status not null default 'active',
  enquiry_id     uuid references enquiries(id) on delete set null,
  anonymised_at  timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger students_touch before update on students for each row execute function touch_updated_at();
create index on students (batch_id);

-- ── CMS ────────────────────────────────────────────────────────────────────
create table content_versions (
  id          uuid primary key default gen_random_uuid(),
  key         text not null check (key ~ '^[a-z0-9_.-]{1,64}$'),   -- e.g. home.hero, about.bio, seo.home
  data        jsonb not null,
  status      publish_status not null default 'draft',
  author_id   uuid references users(id) on delete set null,
  note        text check (note is null or length(note) <= 300),
  created_at  timestamptz not null default now(),
  published_at timestamptz
);
create index on content_versions (key, created_at desc);
create unique index content_one_published on content_versions (key) where status = 'published';

create table faqs (
  id          uuid primary key default gen_random_uuid(),
  question    text not null check (length(question) between 3 and 300),
  answer      text not null check (length(answer) between 1 and 3000),
  sort_order  integer not null default 0,
  published   boolean not null default false,
  show_on_home boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger faqs_touch before update on faqs for each row execute function touch_updated_at();

create table testimonials (
  id             uuid primary key default gen_random_uuid(),
  quote          text not null check (length(quote) between 10 and 1200),
  attribution    text not null check (length(attribution) between 1 and 120),  -- first name or anonymised
  context        text not null default '' check (length(context) <= 120),     -- e.g. "Parent, Class X"
  year           integer check (year is null or year between 1990 and 2100),
  consent_recorded boolean not null default false,
  approved_by    uuid references users(id) on delete set null,
  approved_at    timestamptz,
  published      boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint testimonial_publish_requires_consent
    check (not published or (consent_recorded and approved_at is not null))
);
create trigger testimonials_touch before update on testimonials for each row execute function touch_updated_at();

create table media (
  id          uuid primary key default gen_random_uuid(),
  storage_key text not null unique,            -- random, never derived from the upload filename
  mime        text not null check (mime in ('image/webp', 'image/avif', 'image/jpeg')),
  width       integer not null,
  height      integer not null,
  bytes       integer not null,
  sha256      text not null,
  alt         text not null check (length(alt) between 3 and 300),
  variants    jsonb not null default '[]',
  uploaded_by uuid references users(id) on delete set null,
  created_at  timestamptz not null default now()
);

create table notes_articles (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  title        text not null check (length(title) between 3 and 160),
  summary      text not null check (length(summary) between 10 and 300),
  body_md      text not null check (length(body_md) <= 60000),
  author_id    uuid references users(id) on delete set null,
  reviewer_id  uuid references users(id) on delete set null,
  reviewed_at  timestamptz,
  status       publish_status not null default 'draft',
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint notes_publish_requires_review
    check (status <> 'published' or (reviewer_id is not null and reviewed_at is not null))
);
create trigger notes_touch before update on notes_articles for each row execute function touch_updated_at();

-- ── Settings (singleton) ───────────────────────────────────────────────────
create table settings (
  id                     boolean primary key default true check (id),
  data                   jsonb not null default '{}',   -- contact details, area, map links (validated in app)
  students_enabled       boolean not null default true,
  retention_spam_days    integer not null default 30 check (retention_spam_days between 1 and 365),
  retention_closed_months integer not null default 24 check (retention_closed_months between 1 and 120),
  privacy_notice_version text not null default '2026-11-draft',
  legal_reviewed         boolean not null default false,
  updated_at             timestamptz not null default now(),
  updated_by             uuid references users(id) on delete set null
);
insert into settings (id) values (true);

-- ── DPDP data-principal requests ───────────────────────────────────────────
create table data_requests (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('access', 'correction', 'erasure', 'withdraw_consent')),
  subject_ref  text not null check (length(subject_ref) <= 120),  -- enquiry reference / student code
  details      text not null default '' check (length(details) <= 2000),
  status       text not null default 'open' check (status in ('open', 'completed', 'rejected')),
  handled_by   uuid references users(id) on delete set null,
  created_at   timestamptz not null default now(),
  completed_at timestamptz
);

-- ── Audit log (append-only for the app) ────────────────────────────────────
create table audit_logs (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  actor_id    uuid references users(id) on delete set null,
  actor_label text,                             -- 'public', 'system', or staff email at the time
  action      text not null check (action ~ '^[a-z_]+\.[a-z_.]+$'),
  target_type text,
  target_id   text,
  ip_hash     text,
  meta        jsonb not null default '{}'       -- ids / field names only, never personal data
);
create index on audit_logs (at desc);
create index on audit_logs (action);
create index on audit_logs (actor_id);

-- ── Outbound mail log (dev provider + delivery tracking; no bodies kept in prod) ──
create table mail_outbox (
  id         bigint generated always as identity primary key,
  to_email   citext not null,
  subject    text not null,
  body_text  text,                              -- populated only by the console provider (dev/test)
  provider   text not null,
  created_at timestamptz not null default now()
);

-- ════════════════════════════════════════════════════════════════════════════
-- Privileges: least privilege for app_server
-- ════════════════════════════════════════════════════════════════════════════
revoke all on all tables in schema public from public;
revoke all on all sequences in schema public from public;

grant usage on schema public to app_server;
grant select, insert, update, delete on
  users, recovery_codes, sessions, auth_tokens, rate_limits,
  courses, batches, teacher_batches, enquiries, enquiry_events, students,
  content_versions, faqs, testimonials, media, notes_articles, data_requests, mail_outbox
  to app_server;
grant select, update on settings to app_server;
grant select, insert on audit_logs to app_server;              -- no UPDATE / DELETE: append-only
grant usage on sequence enquiry_ref_seq, student_code_seq to app_server;
grant usage on all sequences in schema public to app_server;

-- Supabase API roles (exist only on Supabase): no access at all.
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on all tables in schema public from anon, authenticated';
    execute 'revoke all on all sequences in schema public from anon, authenticated';
    execute 'revoke all on all functions in schema public from anon, authenticated';
  end if;
end $$;

-- ════════════════════════════════════════════════════════════════════════════
-- Row-level security. Enabled on every table; app_server is not the owner, so
-- policies always apply to it. Tables with no policy for a role deny everything.
-- ════════════════════════════════════════════════════════════════════════════
do $$ declare t text; begin
  foreach t in array array['users','recovery_codes','sessions','auth_tokens','rate_limits','courses',
    'batches','teacher_batches','enquiries','enquiry_events','students','content_versions','faqs',
    'testimonials','media','notes_articles','settings','data_requests','audit_logs','mail_outbox']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
  end loop;
end $$;

-- Authentication tables: reached only through lib/auth (role 'auth') or by signed-in staff.
create policy auth_all on users          to app_server using (app_is('auth','owner','admin','editor','teacher','system')) with check (app_is('auth','owner','admin','editor','teacher','system'));
create policy auth_all on recovery_codes to app_server using (app_is('auth','owner','admin','editor','teacher','system')) with check (app_is('auth','owner','admin','editor','teacher','system'));
create policy auth_all on sessions       to app_server using (app_is('auth','owner','admin','editor','teacher','system')) with check (app_is('auth','owner','admin','editor','teacher','system'));
create policy auth_all on auth_tokens    to app_server using (app_is('auth','owner','admin','editor','teacher','system')) with check (app_is('auth','owner','admin','editor','teacher','system'));
create policy rl_all   on rate_limits    to app_server using (true) with check (true);
create policy mail_all on mail_outbox    to app_server using (true) with check (true);

-- Public content: published rows readable by anyone; staff editors see everything.
create policy read_pub on courses to app_server using (published and active or app_is('owner','admin','editor','teacher','system'));
create policy write_staff on courses for all to app_server using (app_is('owner','admin','editor')) with check (app_is('owner','admin','editor'));
create policy read_pub on batches to app_server using (published and active or app_is('owner','admin','editor','teacher','system'));
create policy write_staff on batches for all to app_server using (app_is('owner','admin','editor')) with check (app_is('owner','admin','editor'));
create policy read_pub on faqs to app_server using (published or app_is('owner','admin','editor'));
create policy write_staff on faqs for all to app_server using (app_is('owner','admin','editor')) with check (app_is('owner','admin','editor'));
create policy read_pub on testimonials to app_server using (published or app_is('owner','admin','editor'));
create policy write_staff on testimonials for all to app_server using (app_is('owner','admin','editor')) with check (app_is('owner','admin','editor'));
create policy read_pub on notes_articles to app_server using (status = 'published' or app_is('owner','admin','editor'));
create policy write_staff on notes_articles for all to app_server using (app_is('owner','admin','editor')) with check (app_is('owner','admin','editor'));
create policy read_pub on content_versions to app_server using (status = 'published' or app_is('owner','admin','editor'));
create policy write_staff on content_versions for all to app_server using (app_is('owner','admin','editor')) with check (app_is('owner','admin','editor'));
create policy read_all on media to app_server using (true);
create policy write_staff on media for all to app_server using (app_is('owner','admin','editor')) with check (app_is('owner','admin','editor'));
create policy read_all on settings to app_server using (true);
create policy write_staff on settings for update to app_server using (app_is('owner','admin')) with check (app_is('owner','admin'));
create policy read_staff on teacher_batches to app_server using (app_is('owner','admin') or user_id = app_uid());
create policy write_staff on teacher_batches for all to app_server using (app_is('owner','admin')) with check (app_is('owner','admin'));

-- Enquiries: the public may only INSERT (no read-back). Owner/admin manage. Editors/teachers: nothing.
create policy pub_insert on enquiries for insert to app_server with check (app_is('public','owner','admin') and status = 'new');
create policy staff_read on enquiries for select to app_server using (app_is('owner','admin','system'));
create policy staff_update on enquiries for update to app_server using (app_is('owner','admin','system')) with check (app_is('owner','admin','system'));
create policy staff_delete on enquiries for delete to app_server using (app_is('owner','system'));
create policy pub_insert on enquiry_events for insert to app_server with check (app_is('public','owner','admin','system'));
create policy staff_read on enquiry_events for select to app_server using (app_is('owner','admin','system'));
create policy staff_delete on enquiry_events for delete to app_server using (app_is('owner','system'));

-- Students: owner/admin all; teachers only students in batches assigned to them.
create policy staff_all on students for all to app_server using (app_is('owner','admin','system')) with check (app_is('owner','admin','system'));
create policy teacher_read on students for select to app_server using (
  app_is('teacher') and batch_id in (select batch_id from teacher_batches where user_id = app_uid()));

-- DPDP requests: owner/admin.
create policy staff_all on data_requests for all to app_server using (app_is('owner','admin')) with check (app_is('owner','admin'));

-- Audit: anyone may append; only owner/admin may read.
create policy append on audit_logs for insert to app_server with check (true);
create policy read_staff on audit_logs for select to app_server using (app_is('owner','admin'));
