-- =============================================================
--  DIGITAL MENU — SUPABASE SCHEMA
-- =============================================================
--  Run this in: Supabase Dashboard → SQL Editor → New query
--  Then create your admin user under Authentication → Users.
-- =============================================================

-- ---------- 1. CATEGORIES ----------
create table if not exists public.categories (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  description   text,
  display_order int  not null default 0,
  created_at    timestamptz not null default now()
);

-- ---------- 2. MENU ITEMS ----------
create table if not exists public.menu_items (
  id            uuid primary key default gen_random_uuid(),
  category_id   uuid not null references public.categories(id) on delete cascade,
  name          text not null,
  description   text,
  price         numeric(10,2) not null default 0,
  image_url     text,
  is_available  boolean not null default true,
  is_featured   boolean not null default false,
  display_order int  not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists idx_menu_items_category on public.menu_items(category_id);
create index if not exists idx_menu_items_order    on public.menu_items(display_order);

-- ---------- 3. SETTINGS (single-row table for site-wide config) ----------
create table if not exists public.settings (
  id               int  primary key default 1,
  restaurant_name  text not null default 'Bistro',
  tagline          text not null default 'digital menu',
  hero_title       text not null default 'Our menu',
  hero_subtitle    text not null default 'Fresh ingredients, time-honoured recipes. Browse our selection by category.',
  theme            text not null default 'dark',           -- 'dark' | 'light'
  background       text not null default 'gradient-gold',  -- template id
  background_image text,                                   -- custom image URL
  accent_color     text not null default '#e8b86d',
  admin_title      text not null default 'Bistro Admin',
  check (id = 1)
);

-- seed default settings row if missing
insert into public.settings (id) values (1) on conflict (id) do nothing;

-- ---------- 4. AUTO-UPDATE updated_at ----------
create or replace function public.tg_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_menu_items_updated_at on public.menu_items;
create trigger trg_menu_items_updated_at
before update on public.menu_items
for each row execute function public.tg_set_updated_at();

-- =============================================================
--  ROW-LEVEL SECURITY
-- =============================================================
alter table public.categories  enable row level security;
alter table public.menu_items   enable row level security;
alter table public.settings     enable row level security;

-- Anyone (including anonymous visitors) can READ the menu
drop policy if exists "Public read categories"  on public.categories;
create policy "Public read categories"
  on public.categories for select
  using (true);

drop policy if exists "Public read menu_items"   on public.menu_items;
create policy "Public read menu_items"
  on public.menu_items for select
  using (true);

drop policy if exists "Public read settings"      on public.settings;
create policy "Public read settings"
  on public.settings for select
  using (true);

-- Only authenticated users (your admin) can WRITE
drop policy if exists "Admin write categories"   on public.categories;
create policy "Admin write categories"
  on public.categories for all
  using  (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin write menu_items"   on public.menu_items;
create policy "Admin write menu_items"
  on public.menu_items for all
  using  (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin write settings"      on public.settings;
create policy "Admin write settings"
  on public.settings for all
  using  (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- =============================================================
--  STORAGE BUCKET FOR MENU IMAGES
-- =============================================================
-- Run these statements separately if your project has the
-- storage extension; otherwise create the bucket from the UI:
--   Storage → New bucket → name: "menu-images" → Public: ON
-- =============================================================
insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read menu-images"   on storage.objects;
create policy "Public read menu-images"
  on storage.objects for select
  using (bucket_id = 'menu-images');

drop policy if exists "Admin upload menu-images"  on storage.objects;
create policy "Admin upload menu-images"
  on storage.objects for insert
  with check (bucket_id = 'menu-images' and auth.role() = 'authenticated');

drop policy if exists "Admin update menu-images"  on storage.objects;
create policy "Admin update menu-images"
  on storage.objects for update
  using (bucket_id = 'menu-images' and auth.role() = 'authenticated');

drop policy if exists "Admin delete menu-images"  on storage.objects;
create policy "Admin delete menu-images"
  on storage.objects for delete
  using (bucket_id = 'menu-images' and auth.role() = 'authenticated');

-- =============================================================
--  SAMPLE DATA (optional — delete the inserts you don't want)
-- =============================================================
insert into public.categories (name, description, display_order) values
  ('Starters',  'Light bites to begin',         1),
  ('Mains',     'Hearty signature dishes',      2),
  ('Desserts',  'Sweet finishes',               3),
  ('Drinks',    'Hot, cold & everything in between', 4)
on conflict do nothing;

insert into public.menu_items (category_id, name, description, price, is_featured, display_order)
select c.id, m.name, m.description, m.price, m.is_featured, m.display_order
from (values
  ('Starters','Bruschetta','Toasted bread, tomato, basil, garlic',     7.50, true,  1),
  ('Starters','Calamari',  'Crispy fried squid with lemon aioli',     9.00, false, 2),
  ('Mains',   'Ribeye Steak','250g prime cut, herb butter, fries',   28.00, true,  1),
  ('Mains',   'Salmon',    'Pan-seared, dill sauce, seasonal veg',   22.00, false, 2),
  ('Mains',   'Pasta Carbonara','Guanciale, pecorino, egg yolk',     16.00, true,  3),
  ('Desserts','Tiramisu',  'Classic Italian, mascarpone, espresso',   8.00,  true,  1),
  ('Desserts','Cheesecake','NY-style with berry compote',              7.50, false, 2),
  ('Drinks',  'Espresso',  'Double shot, single origin',              3.00, false, 1),
  ('Drinks',  'House Lemonade','Fresh lemon, mint, sparkling water',  5.00, false, 2)
) as m(cat, name, description, price, is_featured, display_order)
join public.categories c on c.name = m.cat
on conflict do nothing;