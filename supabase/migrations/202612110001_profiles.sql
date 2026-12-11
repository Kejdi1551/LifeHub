-- Private user preferences and identity profile.
-- Apply this migration in the Supabase SQL Editor before enabling profile UI.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  locale text not null default 'en',
  default_currency text not null default 'USD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (char_length(display_name) <= 60),
  constraint profiles_locale_supported check (locale in ('en', 'pl', 'de', 'es', 'fr', 'it')),
  constraint profiles_currency_supported check (default_currency in ('PLN', 'USD', 'EUR', 'GBP', 'CHF'))
);

create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_profile_updated_at();

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_name text;
begin
  candidate_name := left(
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      split_part(coalesce(new.email, ''), '@', 1),
      ''
    ),
    60
  );

  insert into public.profiles (id, display_name)
  values (new.id, candidate_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function public.handle_new_user_profile();

-- Backfill accounts that existed before this migration was applied.
insert into public.profiles (id, display_name)
select
  users.id,
  left(coalesce(nullif(trim(users.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(users.email, ''), '@', 1), ''), 60)
from auth.users as users
on conflict (id) do nothing;

revoke all on function public.handle_new_user_profile() from public, anon, authenticated;
revoke all on function public.set_profile_updated_at() from public, anon, authenticated;

alter table public.profiles enable row level security;

create policy "Users can read their own profile"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

create policy "Users can update their own profile"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

revoke all on public.profiles from anon, authenticated;
grant select, update on public.profiles to authenticated;

-- Profile rows are created only by the trusted auth.users trigger.
-- Clients cannot insert or delete profile rows directly.
