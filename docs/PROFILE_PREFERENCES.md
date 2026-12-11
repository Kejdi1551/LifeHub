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

The migration creates one profile automatically when a new Supabase Auth user is inserted. Existing accounts created before this migration will not receive a profile automatically; a separate, reviewed backfill is required before profile UI is enabled.

## Security model

- Profile primary key is the Auth user ID and cascades on account deletion.
- RLS permits authenticated users to select and update only their own row.
- Clients cannot insert or delete profile rows.
- Profile creation is handled by a narrowly scoped database trigger.
- No service-role key is used by the application.

## Current limitations

This migration is a database foundation, not a finished onboarding or translation system. It does not migrate Planner, Finance, Shopping, Habits, or Family records to the cloud. It does not convert transaction currencies. The UI must be added after the migration is applied and existing accounts have been safely backfilled.
