-- =============================================================================
-- ListoBox PWA — Migración Inicial de Esquema Relacional y RLS (Fase P2 · T-07.1)
-- Compatible con Supabase PostgreSQL 15+
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Función utilitaria para timestamps (search_path seguro)
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. Perfil de Usuario y Dirección de Entrega (1:1 con auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.users_profile (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  auth_method text not null default 'email'
    check (auth_method in ('google', 'email', 'whatsapp', 'phone')),
  address_line_1 text not null default '',
  address_line_2 text not null default '',
  city text not null default 'Bogotá D.C.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_users_profile_updated_at
  before update on public.users_profile
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. Perfil Dietético y Alérgenos Vetados (Fuente de Verdad Médica)
-- -----------------------------------------------------------------------------
create table if not exists public.dietary_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  vetoed_allergens text[] not null default '{}',
  protein_affinities text[] not null default '{}',
  max_cooking_time text not null default '15-20'
    check (max_cooking_time in ('15-20', '25-35')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_dietary_valid_allergens check (
    vetoed_allergens <@ array['mariscos', 'mani', 'lactosa', 'gluten', 'soya', 'huevo']::text[]
  ),
  constraint chk_dietary_valid_proteins check (
    protein_affinities <@ array['pollo-pastoreo', 'pescados-sostenibles', 'res-madurada', 'plant-based']::text[]
  )
);

create trigger trg_dietary_profiles_updated_at
  before update on public.dietary_profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Catálogo Autoritativo de Recetas (Lectura pública Guest-First)
-- -----------------------------------------------------------------------------
create table if not exists public.recipes_catalog (
  id text primary key,
  title text not null,
  short_name text not null,
  description text not null,
  image_url text not null,
  prep_time_minutes integer not null check (prep_time_minutes > 0),
  kcal integer not null check (kcal > 0),
  protein_grams integer not null check (protein_grams >= 0),
  portions integer not null default 2 check (portions > 0),
  category_label text not null,
  dietary_categories text[] not null default '{}',
  allergens text[] not null default '{}',
  safe_alternative_recipe_id text references public.recipes_catalog(id) on delete set null,
  default_protein_id text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_recipe_valid_allergens check (
    allergens <@ array['mariscos', 'mani', 'lactosa', 'gluten', 'soya', 'huevo']::text[]
  )
);

create trigger trg_recipes_catalog_updated_at
  before update on public.recipes_catalog
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Suscripciones Semanales (Plan 1-6 personas · 3-5 recetas/semana)
-- -----------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'draft'
    check (status in ('draft', 'active', 'paused', 'cancelled')),
  people_count integer not null default 2
    check (people_count in (1, 2, 4, 6)),
  meals_per_week integer not null default 4
    check (meals_per_week in (3, 4, 5)),
  base_price_per_portion_cop integer not null default 16500
    check (base_price_per_portion_cop > 0),
  delivery_day text not null default 'martes-24',
  preferred_payment_method text not null default 'tarjeta'
    check (preferred_payment_method in ('tarjeta', 'pse', 'nequi', 'daviplata')),
  wompi_payment_source_id text,
  next_delivery_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_user_id on public.subscriptions(user_id);

create trigger trg_subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Cajas Semanales (Soporte Skip Week $0 COP y totales en COP)
-- -----------------------------------------------------------------------------
create table if not exists public.weekly_boxes (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  week_iso text not null,
  is_skipped boolean not null default false,
  coupon_code text,
  discount_percent integer not null default 0
    check (discount_percent >= 0 and discount_percent <= 100),
  subtotal_cop integer not null default 0 check (subtotal_cop >= 0),
  discount_cop integer not null default 0 check (discount_cop >= 0),
  total_cop integer not null default 0 check (total_cop >= 0),
  order_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_weekly_boxes_subscription_week unique (subscription_id, week_iso)
);

create index if not exists idx_weekly_boxes_subscription_id on public.weekly_boxes(subscription_id);
create index if not exists idx_weekly_boxes_user_id on public.weekly_boxes(user_id);

create trigger trg_weekly_boxes_updated_at
  before update on public.weekly_boxes
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. Recetas Seleccionadas por Caja (Slots y Swaps de Proteína/Guarnición)
-- -----------------------------------------------------------------------------
create table if not exists public.weekly_box_slots (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references public.weekly_boxes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id text not null references public.recipes_catalog(id) on delete restrict,
  selected_protein_id text not null,
  selected_side_swap_id text not null default 'yuca-actual',
  extra_cost_cop integer not null default 0 check (extra_cost_cop >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_weekly_box_slots_box_recipe unique (box_id, recipe_id)
);

create index if not exists idx_weekly_box_slots_box_id on public.weekly_box_slots(box_id);
create index if not exists idx_weekly_box_slots_user_id on public.weekly_box_slots(user_id);
create index if not exists idx_weekly_box_slots_recipe_id on public.weekly_box_slots(recipe_id);

create trigger trg_weekly_box_slots_updated_at
  before update on public.weekly_box_slots
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. Transacciones de Pago Idempotentes (Wompi Colombia · PCI Scope Zero)
-- -----------------------------------------------------------------------------
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references public.weekly_boxes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  reference text not null unique,
  wompi_tx_id text unique,
  payment_method text not null
    check (payment_method in ('tarjeta', 'pse', 'nequi', 'daviplata')),
  currency text not null default 'COP' check (currency = 'COP'),
  amount_in_cents bigint not null check (amount_in_cents > 0),
  status text not null default 'PENDING'
    check (status in ('PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR')),
  webhook_checksum text,
  provider_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payment_transactions_box_id on public.payment_transactions(box_id);
create index if not exists idx_payment_transactions_user_id on public.payment_transactions(user_id);

create trigger trg_payment_transactions_updated_at
  before update on public.payment_transactions
  for each row execute function public.set_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) — Principio de Mínimo Privilegio
-- Uso de (select auth.uid()) para evaluación única por consulta (initPlan).
-- =============================================================================

alter table public.users_profile enable row level security;
alter table public.dietary_profiles enable row level security;
alter table public.recipes_catalog enable row level security;
alter table public.subscriptions enable row level security;
alter table public.weekly_boxes enable row level security;
alter table public.weekly_box_slots enable row level security;
alter table public.payment_transactions enable row level security;

-- 1. users_profile: solo el propietario lee/crea/actualiza su perfil
create policy "users_profile_select_own"
  on public.users_profile for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "users_profile_insert_own"
  on public.users_profile for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "users_profile_update_own"
  on public.users_profile for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 2. dietary_profiles: solo el propietario gestiona sus alérgenos y gustos
create policy "dietary_profiles_select_own"
  on public.dietary_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "dietary_profiles_insert_own"
  on public.dietary_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "dietary_profiles_update_own"
  on public.dietary_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 3. recipes_catalog: lectura pública Guest-First; escritura solo servidor (service_role)
create policy "recipes_catalog_select_public"
  on public.recipes_catalog for select
  to anon, authenticated
  using (is_active = true);

-- 4. subscriptions: solo el propietario accede a su suscripción
create policy "subscriptions_select_own"
  on public.subscriptions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "subscriptions_insert_own"
  on public.subscriptions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "subscriptions_update_own"
  on public.subscriptions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 5. weekly_boxes: solo el propietario gestiona sus cajas semanales
create policy "weekly_boxes_select_own"
  on public.weekly_boxes for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "weekly_boxes_insert_own"
  on public.weekly_boxes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "weekly_boxes_update_own"
  on public.weekly_boxes for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 6. weekly_box_slots: solo el propietario gestiona sus slots
create policy "weekly_box_slots_select_own"
  on public.weekly_box_slots for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "weekly_box_slots_insert_own"
  on public.weekly_box_slots for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "weekly_box_slots_update_own"
  on public.weekly_box_slots for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "weekly_box_slots_delete_own"
  on public.weekly_box_slots for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 7. payment_transactions: el usuario solo puede consultar sus recibos;
--    inserción y actualización reservadas exclusivamente a service_role (Webhooks/BFF).
create policy "payment_transactions_select_own"
  on public.payment_transactions for select
  to authenticated
  using ((select auth.uid()) = user_id);
