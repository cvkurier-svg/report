-- ============================================================
--  Row Level Security (RLS)
-- ============================================================

alter table public.offices        enable row level security;
alter table public.profiles       enable row level security;
alter table public.categories     enable row level security;
alter table public.reports        enable row level security;
alter table public.comments       enable row level security;
alter table public.attachments    enable row level security;
alter table public.report_history enable row level security;
alter table public.notifications  enable row level security;

-- ---------- OFFICES ----------
create policy "offices_select_all" on public.offices
  for select to authenticated using (true);
create policy "offices_admin_write" on public.offices
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- CATEGORIES ----------
create policy "categories_select_all" on public.categories
  for select to authenticated using (true);
create policy "categories_admin_write" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- PROFILES ----------
create policy "profiles_select_all" on public.profiles
  for select to authenticated using (true);
create policy "profiles_update_self" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());
create policy "profiles_admin_insert" on public.profiles
  for insert to authenticated with check (public.is_admin());
create policy "profiles_admin_delete" on public.profiles
  for delete to authenticated using (public.is_admin());

-- ---------- REPORTS ----------
-- Kurier widzi tylko swoje; admin/logistyk/manager widzą wszystko
create policy "reports_select" on public.reports
  for select to authenticated
  using (public.is_manager_level() or courier_id = auth.uid());

-- Tworzenie zgłoszeń: logistyk lub administrator
create policy "reports_insert" on public.reports
  for insert to authenticated
  with check (public.current_user_role() in ('logistyk','administrator'));

-- Aktualizacja: manager-level (pełna) lub kurier na swoim zgłoszeniu
-- (zakres zmian kuriera dodatkowo pilnuje trigger reports_before_update)
create policy "reports_update" on public.reports
  for update to authenticated
  using (public.current_user_role() in ('logistyk','administrator') or courier_id = auth.uid())
  with check (public.current_user_role() in ('logistyk','administrator') or courier_id = auth.uid());

create policy "reports_delete" on public.reports
  for delete to authenticated using (public.is_admin());

-- ---------- COMMENTS ----------
-- widoczne, jeśli użytkownik widzi zgłoszenie
create policy "comments_select" on public.comments
  for select to authenticated
  using (exists (select 1 from public.reports r where r.id = report_id));
create policy "comments_insert" on public.comments
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and exists (select 1 from public.reports r where r.id = report_id)
  );

-- ---------- ATTACHMENTS ----------
create policy "attachments_select" on public.attachments
  for select to authenticated
  using (exists (select 1 from public.reports r where r.id = report_id));
create policy "attachments_insert" on public.attachments
  for insert to authenticated
  with check (
    uploaded_by = auth.uid()
    and exists (select 1 from public.reports r where r.id = report_id)
  );
create policy "attachments_delete" on public.attachments
  for delete to authenticated
  using (uploaded_by = auth.uid() or public.is_admin());

-- ---------- REPORT HISTORY ----------
create policy "history_select" on public.report_history
  for select to authenticated
  using (exists (select 1 from public.reports r where r.id = report_id));

-- ---------- NOTIFICATIONS ----------
create policy "notifications_select_own" on public.notifications
  for select to authenticated using (user_id = auth.uid());
create policy "notifications_update_own" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============================================================
--  STORAGE: bucket na załączniki
-- ============================================================
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', false)
on conflict (id) do nothing;

-- odczyt/zapis dla zalogowanych (kontrola dostępu do metadanych przez tabelę attachments)
create policy "attachments_storage_select" on storage.objects
  for select to authenticated using (bucket_id = 'attachments');
create policy "attachments_storage_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'attachments');
create policy "attachments_storage_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'attachments');
