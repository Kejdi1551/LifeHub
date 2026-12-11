# User profiles and preferences

## Scope

The profile foundation stores a display name, interface locale, and default display currency for each authenticated account. Locale and currency are independent: for example, a user can choose Polish interface text with EUR as their preferred currency.

Supported initial locales: `en`, `pl`, `de`, `es`, `fr`, `it`.

Supported initial currencies: `PLN`, `USD`, `EUR`, `GBP`, `CHF`.

The preference helper validates values and falls back to English and USD. Currency formatting uses `Intl.NumberFormat`; it does not convert values or change the currency of an existing transaction.

## Database setup

1. Open the LifeHub project in Supabase.
2. Open **SQL Editor** and create a new query.
3. Paste and run `supabase/migrations/202612110001_profiles.sql`.
4. Confirm that `public.profiles` exists and that Row Level Security is enabled.

The migration creates one profile automatically when a new Supabase Auth user is inserted. It also backfills accounts that already existed when the migration is applied, using the display name from Auth metadata or the email prefix. The settings page remains read-only until the migration is present.

## Security model

- Profile primary key is the Auth user ID and cascades on account deletion.
- RLS permits authenticated users to select and update only their own row.
- Clients cannot insert or delete profile rows.
- Profile creation is handled by a narrowly scoped database trigger.
- No service-role key is used by the application.

## Current limitations

This migration and the account settings page provide the initial profile-preferences foundation. Applying the migration is still a manual Supabase step. The selected locale is stored but full interface translation is a later integration. The default currency is stored, but existing Finance records are not converted and module-wide currency formatting is not yet connected. Planner, Finance, Shopping, Habits, and Family records remain local to the browser.
