-- ============================================================
--  Dane startowe: biura i kategorie błędów
-- ============================================================

insert into public.offices (id, name, code) values
  ('11111111-1111-1111-1111-111111111111', 'Biuro Warszawa', 'WAW'),
  ('22222222-2222-2222-2222-222222222222', 'Biuro Kraków',   'KRK')
on conflict (id) do nothing;

insert into public.categories (id, name, description, correction_hours) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Nieprawidłowy adres',        'Błędny lub niepełny adres dostawy',            24),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Uszkodzenie przesyłki',      'Paczka uszkodzona podczas doręczenia',         48),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'Opóźnienie doręczenia',      'Przesyłka doręczona po czasie',                72),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'Brak potwierdzenia odbioru', 'Brak podpisu / potwierdzenia odbioru',         24),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'Zagubienie przesyłki',       'Przesyłka zaginęła',                            8),
  ('aaaaaaaa-0000-0000-0000-000000000006', 'Błąd w dokumentacji',        'Nieprawidłowe lub brakujące dokumenty',        48)
on conflict (id) do nothing;
