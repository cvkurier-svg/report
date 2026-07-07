# System zarządzania błędami kurierów

Aplikacja webowa do zgłaszania i obsługi błędów kurierów dla dwóch biur logistycznych.
Zbudowana w **Next.js 16 (App Router) + React + Tailwind CSS + Supabase**.

## Funkcje

- **Role**: Administrator, Logistyk, Kurier, Manager (uprawnienia egzekwowane przez RLS w bazie).
- **Zgłoszenia błędów**: numer (auto), kurier, biuro, kategoria, opis, priorytet,
  **termin poprawy liczony automatycznie na podstawie kategorii**, komentarze, załączniki, historia zmian.
- **Kurier** widzi wyłącznie swoje zgłoszenia, może komentować, dodawać pliki/zdjęcia
  i oznaczyć zgłoszenie jako „Naprawione”.
- **Statusy z kolorami**: Nowe (pomarańczowy), W trakcie poprawy (żółty),
  Naprawione (zielony), Przeterminowane (czerwony – ustawiany automatycznie po terminie).
- **Licznik na żywo** do końca terminu (dni, godziny, minuty, sekundy) przy każdym zgłoszeniu.
- **Dashboard** (Administrator/Manager/Logistyk): liczba zgłoszeń wg statusów, filtry
  (biuro, kurier, kategoria, data, priorytet), raporty (błędy na kuriera, średni czas naprawy,
  zgłoszenia po terminie, ranking kurierów i oddziałów) oraz **eksport do Excela**.
- **Powiadomienia** w aplikacji (na żywo) oraz e-mail przy: utworzeniu zgłoszenia,
  zmianie statusu, dodaniu komentarza i **24 h przed terminem**.
- **Historia audytowa** wszystkich działań.
- Responsywny interfejs (komputer, tablet, telefon).

## Uruchomienie lokalne

Wymagania: Node 20.19+/22, Docker (dla lokalnego Supabase).

```bash
npm install

# 1) lokalny Supabase (Docker)
npx supabase start
npx supabase db reset          # migracje + dane startowe (biura, kategorie)

# 2) skopiuj klucze z `npx supabase status` do .env.local (wzór: .env.example)
cp .env.example .env.local

# 3) konta testowe (role + biura)
node scripts/seed-users.mjs

# 4) aplikacja
npm run dev
```

Aplikacja: http://127.0.0.1:3000 · podgląd e-maili (Mailpit): http://127.0.0.1:54324

### Konta testowe (hasło: `haslo123`)

| Rola          | E-mail                |
| ------------- | --------------------- |
| Administrator | admin@gls.local       |
| Logistyk      | logistyk@gls.local    |
| Manager       | manager@gls.local     |
| Kurier        | kurier1@gls.local     |
| Kurier        | kurier2@gls.local     |

## Zadania cykliczne

Endpoint `GET/POST /api/cron` (chroniony `CRON_SECRET`):
- oznacza zgłoszenia przeterminowane,
- wysyła przypomnienia 24 h przed terminem,
- wysyła zaległe e-maile.

Wywołuj np. przez Vercel Cron lub zewnętrzny scheduler:
`Authorization: Bearer <CRON_SECRET>` albo `?secret=<CRON_SECRET>`.

## Wdrożenie (darmowe limity)

- **Supabase Free** – baza, logowanie, storage. Migracje: `npx supabase db push` do projektu w chmurze.
- **Vercel Free** – hosting Next.js + Vercel Cron dla `/api/cron`.
- **Resend Free** – wysyłka e-maili (SMTP w zmiennych środowiskowych).

## Struktura

- `supabase/migrations` – schemat, enumy, triggery (numer/termin/audyt/powiadomienia), RLS, storage.
- `supabase/seed.sql` – biura i kategorie.
- `src/lib/supabase` – klienci (browser/server/admin) + wygenerowane typy.
- `src/app/(app)` – panel po zalogowaniu (dashboard, zgłoszenia, powiadomienia).
- `src/app/api` – `cron` (zadania) i `export` (Excel).
- `proxy.ts` – odświeżanie sesji i ochrona tras (Next.js 16, dawniej `middleware`).
