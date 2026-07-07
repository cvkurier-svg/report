-- ============================================================
--  System zarządzania błędami kurierów
--  Schemat bazy danych: enumy, tabele, indeksy
-- ============================================================

-- ---------- ENUMY ----------
create type public.user_role as enum ('administrator', 'logistyk', 'kurier', 'manager');
create type public.report_priority as enum ('niski', 'sredni', 'wysoki', 'krytyczny');
create type public.report_status as enum ('nowe', 'w_trakcie', 'naprawione', 'przeterminowane');

-- ---------- BIURA / ODDZIAŁY ----------
create table public.offices (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  code        text unique,
  created_at  timestamptz not null default now()
);

-- ---------- PROFILE UŻYTKOWNIKÓW ----------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  email       text,
  role        public.user_role not null default 'kurier',
  office_id   uuid references public.offices(id) on delete set null,
  phone       text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- KATEGORIE BŁĘDÓW ----------
-- correction_hours -> liczba godzin na poprawę (podstawa wyliczania terminu)
create table public.categories (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  description       text,
  correction_hours  integer not null default 48,
  created_at        timestamptz not null default now()
);

-- ---------- SEKWENCJA NUMERÓW ZGŁOSZEŃ ----------
create sequence public.report_number_seq;

-- ---------- ZGŁOSZENIA ----------
create table public.reports (
  id              uuid primary key default gen_random_uuid(),
  number          text unique not null,
  courier_id      uuid not null references public.profiles(id) on delete restrict,
  office_id       uuid not null references public.offices(id) on delete restrict,
  category_id     uuid not null references public.categories(id) on delete restrict,
  title           text,
  description     text not null,
  priority        public.report_priority not null default 'sredni',
  status          public.report_status not null default 'nowe',
  deadline_at     timestamptz not null,
  created_by      uuid references public.profiles(id) on delete set null,
  resolved_at     timestamptz,
  reminder_sent_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index reports_courier_idx  on public.reports (courier_id);
create index reports_office_idx   on public.reports (office_id);
create index reports_category_idx on public.reports (category_id);
create index reports_status_idx   on public.reports (status);
create index reports_deadline_idx on public.reports (deadline_at);

-- ---------- KOMENTARZE ----------
create table public.comments (
  id          uuid primary key default gen_random_uuid(),
  report_id   uuid not null references public.reports(id) on delete cascade,
  author_id   uuid references public.profiles(id) on delete set null,
  body        text not null,
  created_at  timestamptz not null default now()
);
create index comments_report_idx on public.comments (report_id);

-- ---------- ZAŁĄCZNIKI ----------
create table public.attachments (
  id            uuid primary key default gen_random_uuid(),
  report_id     uuid not null references public.reports(id) on delete cascade,
  uploaded_by   uuid references public.profiles(id) on delete set null,
  storage_path  text not null,
  file_name     text not null,
  mime_type     text,
  size_bytes    bigint,
  created_at    timestamptz not null default now()
);
create index attachments_report_idx on public.attachments (report_id);

-- ---------- HISTORIA / AUDYT ----------
create table public.report_history (
  id          uuid primary key default gen_random_uuid(),
  report_id   uuid references public.reports(id) on delete cascade,
  actor_id    uuid references public.profiles(id) on delete set null,
  action      text not null,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index report_history_report_idx on public.report_history (report_id);
create index report_history_created_idx on public.report_history (created_at);

-- ---------- POWIADOMIENIA ----------
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  report_id   uuid references public.reports(id) on delete cascade,
  type        text not null,
  title       text not null,
  body        text,
  read_at     timestamptz,
  email_sent  boolean not null default false,
  created_at  timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, read_at);
create index notifications_email_idx on public.notifications (email_sent);
