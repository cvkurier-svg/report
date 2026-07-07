-- ============================================================
--  Funkcje pomocnicze, wyzwalacze (triggery), audyt, powiadomienia
-- ============================================================

-- ---------- HELPERY (SECURITY DEFINER, aby uniknąć rekursji RLS) ----------
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'administrator' from public.profiles where id = auth.uid()), false);
$$;

-- Kto może zarządzać zgłoszeniami (widzi wszystko): admin, logistyk, manager
create or replace function public.is_manager_level()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role in ('administrator','logistyk','manager') from public.profiles where id = auth.uid()), false);
$$;

-- ---------- TWORZENIE PROFILU PO REJESTRACJI ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, office_id)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'kurier'),
    (new.raw_user_meta_data->>'office_id')::uuid
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- NUMER + TERMIN PRZY TWORZENIU ZGŁOSZENIA ----------
create or replace function public.reports_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hours integer;
begin
  if new.number is null then
    new.number := 'ZG-' || to_char(now(), 'YYYY') || '-' ||
                  lpad(nextval('public.report_number_seq')::text, 5, '0');
  end if;

  -- termin liczony automatycznie na podstawie kategorii
  if new.deadline_at is null then
    select correction_hours into v_hours from public.categories where id = new.category_id;
    new.deadline_at := coalesce(new.created_at, now()) + make_interval(hours => coalesce(v_hours, 48));
  end if;

  return new;
end;
$$;

create trigger trg_reports_before_insert
  before insert on public.reports
  for each row execute function public.reports_before_insert();

-- ---------- LOGIKA STATUSU + OGRANICZENIE DLA KURIERA ----------
create or replace function public.reports_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.user_role;
begin
  new.updated_at := now();

  -- ustawianie / czyszczenie daty naprawy
  if new.status = 'naprawione' and (old.status is distinct from 'naprawione') then
    new.resolved_at := now();
  elsif new.status <> 'naprawione' then
    new.resolved_at := null;
  end if;

  -- kurier może zmienić WYŁĄCZNIE status na "naprawione" i nic więcej
  select role into v_role from public.profiles where id = auth.uid();
  if v_role = 'kurier' then
    if new.status <> 'naprawione' then
      raise exception 'Kurier może jedynie oznaczyć zgłoszenie jako naprawione.';
    end if;
    if new.courier_id     is distinct from old.courier_id
       or new.office_id   is distinct from old.office_id
       or new.category_id is distinct from old.category_id
       or new.description is distinct from old.description
       or new.priority    is distinct from old.priority
       or new.deadline_at is distinct from old.deadline_at then
      raise exception 'Kurier nie może zmieniać danych zgłoszenia poza statusem.';
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_reports_before_update
  before update on public.reports
  for each row execute function public.reports_before_update();

-- ============================================================
--  AUDYT + POWIADOMIENIA
-- ============================================================

-- Tworzy powiadomienia dla wskazanych odbiorców (pomija autora akcji)
create or replace function public.notify_users(
  p_user_ids uuid[],
  p_report_id uuid,
  p_type text,
  p_title text,
  p_body text
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
begin
  foreach v_uid in array p_user_ids loop
    if v_uid is not null and v_uid is distinct from auth.uid() then
      insert into public.notifications (user_id, report_id, type, title, body)
      values (v_uid, p_report_id, p_type, p_title, p_body);
    end if;
  end loop;
end;
$$;

-- Zbiera odbiorców powiadomień dla zgłoszenia: kurier, twórca, wszyscy admini
create or replace function public.report_recipients(p_report public.reports)
returns uuid[]
language sql
stable
security definer
set search_path = public
as $$
  select array(
    select distinct id from public.profiles
    where id = p_report.courier_id
       or id = p_report.created_by
       or role = 'administrator'
  );
$$;

-- Historia + powiadomienia po utworzeniu zgłoszenia
create or replace function public.reports_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.report_history (report_id, actor_id, action, details)
  values (new.id, auth.uid(), 'created',
          jsonb_build_object('status', new.status, 'priority', new.priority, 'number', new.number));

  perform public.notify_users(
    public.report_recipients(new),
    new.id,
    'report_created',
    'Nowe zgłoszenie ' || new.number,
    'Utworzono nowe zgłoszenie błędu (priorytet: ' || new.priority || ').'
  );
  return new;
end;
$$;

create trigger trg_reports_after_insert
  after insert on public.reports
  for each row execute function public.reports_after_insert();

-- Historia + powiadomienia po aktualizacji zgłoszenia
create or replace function public.reports_after_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    insert into public.report_history (report_id, actor_id, action, details)
    values (new.id, auth.uid(), 'status_changed',
            jsonb_build_object('from', old.status, 'to', new.status));

    perform public.notify_users(
      public.report_recipients(new),
      new.id,
      'status_changed',
      'Zmiana statusu ' || new.number,
      'Status zmieniony z „' || old.status || '” na „' || new.status || '”.'
    );
  end if;

  -- log zmian pozostałych pól
  if new.priority is distinct from old.priority
     or new.category_id is distinct from old.category_id
     or new.description is distinct from old.description
     or new.courier_id is distinct from old.courier_id
     or new.deadline_at is distinct from old.deadline_at then
    insert into public.report_history (report_id, actor_id, action, details)
    values (new.id, auth.uid(), 'updated',
            jsonb_build_object(
              'priority', case when new.priority is distinct from old.priority then jsonb_build_object('from', old.priority, 'to', new.priority) end,
              'deadline', case when new.deadline_at is distinct from old.deadline_at then jsonb_build_object('from', old.deadline_at, 'to', new.deadline_at) end
            ));
  end if;

  return new;
end;
$$;

create trigger trg_reports_after_update
  after update on public.reports
  for each row execute function public.reports_after_update();

-- Historia + powiadomienia po dodaniu komentarza
create or replace function public.comments_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_report public.reports;
begin
  select * into v_report from public.reports where id = new.report_id;

  insert into public.report_history (report_id, actor_id, action, details)
  values (new.report_id, new.author_id, 'comment_added',
          jsonb_build_object('comment_id', new.id));

  perform public.notify_users(
    public.report_recipients(v_report),
    new.report_id,
    'comment_added',
    'Nowy komentarz w ' || v_report.number,
    left(new.body, 140)
  );
  return new;
end;
$$;

create trigger trg_comments_after_insert
  after insert on public.comments
  for each row execute function public.comments_after_insert();

-- Historia po dodaniu załącznika
create or replace function public.attachments_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.report_history (report_id, actor_id, action, details)
  values (new.report_id, new.uploaded_by, 'attachment_added',
          jsonb_build_object('file_name', new.file_name));
  return new;
end;
$$;

create trigger trg_attachments_after_insert
  after insert on public.attachments
  for each row execute function public.attachments_after_insert();

-- ============================================================
--  ZADANIA CYKLICZNE (wywoływane z /api/cron)
-- ============================================================

-- Oznacza przeterminowane zgłoszenia (uruchamiane cyklicznie)
create or replace function public.mark_overdue_reports()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  with updated as (
    update public.reports
    set status = 'przeterminowane', updated_at = now()
    where status in ('nowe', 'w_trakcie')
      and deadline_at < now()
    returning id, courier_id, created_by, number
  )
  select count(*) into v_count from updated;
  return v_count;
end;
$$;

-- Przypomnienia przed upływem terminu (domyślnie 24h wcześniej)
create or replace function public.send_deadline_reminders(p_hours integer default 24)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.reports;
  v_count integer := 0;
begin
  for r in
    select * from public.reports
    where status in ('nowe', 'w_trakcie')
      and reminder_sent_at is null
      and deadline_at > now()
      and deadline_at <= now() + make_interval(hours => p_hours)
  loop
    insert into public.notifications (user_id, report_id, type, title, body)
    select p.id, r.id, 'deadline_soon',
           'Zbliża się termin ' || r.number,
           'Termin poprawy upływa ' || to_char(r.deadline_at, 'YYYY-MM-DD HH24:MI') || '.'
    from public.profiles p
    where p.id = r.courier_id or p.id = r.created_by or p.role = 'administrator';

    update public.reports set reminder_sent_at = now() where id = r.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
