-- =============================================================
--  MIGRATION: add settings table (run this once in SQL Editor)
--  Safe to run multiple times.
-- =============================================================

create table if not exists public.settings (
  id               int  primary key default 1,
  restaurant_name  text not null default 'Bistro',
  tagline          text not null default 'digital menu',
  hero_title       text not null default 'Our menu',
  hero_subtitle    text not null default 'Fresh ingredients, time-honoured recipes. Browse our selection by category.',
  theme            text not null default 'dark',
  background       text not null default 'gradient-gold',
  background_image text,
  accent_color     text not null default '#e8b86d',
  admin_title      text not null default 'Bistro Admin',
  check (id = 1)
);

insert into public.settings (id) values (1) on conflict (id) do nothing;

alter table public.settings enable row level security;

drop policy if exists "Public read settings" on public.settings;
create policy "Public read settings"
  on public.settings for select using (true);

drop policy if exists "Admin write settings" on public.settings;
create policy "Admin write settings"
  on public.settings for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');