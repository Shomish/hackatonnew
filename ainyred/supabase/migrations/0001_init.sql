-- =============================================================================
-- Ainyred (app id: ainyred) — Phase 1 schema
-- PostgreSQL + PostGIS + Supabase Auth / RLS
-- Apply with: supabase db push   (or psql -f 0001_init.sql)
-- =============================================================================

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enumerations
-- ---------------------------------------------------------------------------
create type public.subscription_status as enum ('activa', 'pendiente', 'vencida', 'cancelada', 'prueba');
create type public.plan_id as enum ('normal', 'premium');
create type public.incident_type as enum (
  'derrumbe', 'huaico', 'inundacion', 'accidente', 'bloqueo',
  'deslizamiento', 'restringida', 'habilitada', 'climatica', 'otra'
);
create type public.incident_status as enum (
  'pendiente', 'comunidad', 'confirmada', 'validada', 'resuelta', 'desactualizada'
);
create type public.severity as enum ('baja', 'media', 'alta');
create type public.transport_status as enum (
  'abierta', 'con_ofertas', 'asignada', 'en_curso', 'entregada', 'cancelada'
);
create type public.offer_status as enum ('pendiente', 'aceptada', 'rechazada');
create type public.trip_status as enum ('asignado', 'en_curso', 'entregado', 'cancelado');
create type public.document_status as enum ('pendiente', 'aprobado', 'rechazado');
create type public.vehicle_type as enum ('camioneta', 'camion', 'furgon', 'bus', 'moto', 'trailer');
create type public.message_kind as enum ('text', 'image', 'audio', 'location', 'emergency');
create type public.message_status as enum ('pendiente', 'enviado', 'entregado', 'fallido');
create type public.conversation_type as enum ('direct', 'group', 'order');
create type public.request_status as enum ('nueva', 'cotizada', 'contratada', 'cerrada');
create type public.commercial_request_status as enum ('abierta', 'en_negociacion', 'cerrada');
create type public.dispute_status as enum ('abierta', 'en_revision', 'resuelta');
create type public.dispute_kind as enum ('denuncia_usuario', 'informacion_falsa', 'reclamo_servicio');
create type public.media_compression as enum ('alta', 'estandar', 'original');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------
create table public.sectors (
  id text primary key,
  name text not null,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roles (
  key text primary key,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table public.plans (
  id public.plan_id primary key,
  name text not null,
  price numeric(10, 2) not null default 0 check (price >= 0),
  currency char(3) not null default 'PEN',
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.driver_levels (
  level smallint primary key check (level between 0 and 5),
  name text not null,
  km_required integer not null default 0 check (km_required >= 0),
  trips_required integer not null default 0 check (trips_required >= 0),
  min_rating numeric(2, 1) not null default 0 check (min_rating between 0 and 5),
  updated_at timestamptz not null default now()
);

create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references auth.users (id),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Identity and companies
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  phone text,
  locale text not null default 'es' check (locale in ('es', 'qu', 'en')),
  avatar_tone smallint not null default 0,
  gps_consent boolean not null default false,
  emergency_notifications boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null references public.roles (key),
  granted_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id) on delete set null,
  name text not null,
  sector_id text not null references public.sectors (id),
  description text,
  location geography(point, 4326),
  address text,
  phone text,
  email text,
  logo_path text,
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Drivers, vehicles and reputation (km and level validated server-side)
-- ---------------------------------------------------------------------------
create table public.drivers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  company_id uuid references public.companies (id) on delete set null,
  level smallint not null default 0 references public.driver_levels (level),
  km_verified numeric(10, 2) not null default 0 check (km_verified >= 0),
  trips_completed integer not null default 0 check (trips_completed >= 0),
  rating numeric(2, 1) not null default 0 check (rating between 0 and 5),
  reviews_count integer not null default 0,
  available boolean not null default false,
  verified boolean not null default false,
  base geography(point, 4326),
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers (id) on delete cascade,
  type public.vehicle_type not null,
  plate text not null,
  capacity_kg integer not null check (capacity_kg > 0),
  volume_m3 numeric(6, 2) check (volume_m3 > 0),
  refrigerated boolean not null default false,
  model_year integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (plate)
);

create table public.driver_documents (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers (id) on delete cascade,
  document_type text not null,
  storage_path text not null,
  status public.document_status not null default 'pendiente',
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.driver_level_history (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers (id) on delete cascade,
  from_level smallint,
  to_level smallint not null,
  reason text not null,
  changed_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Transport and logistics
-- ---------------------------------------------------------------------------
create table public.transport_requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  company_id uuid references public.companies (id) on delete set null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  sector_id text not null references public.sectors (id),
  origin geography(point, 4326) not null,
  destination geography(point, 4326) not null,
  origin_label text not null,
  destination_label text not null,
  scheduled_at timestamptz not null,
  cargo_type text not null,
  weight_kg numeric(10, 2) check (weight_kg > 0),
  volume_m3 numeric(8, 2) check (volume_m3 > 0),
  passengers integer not null default 0 check (passengers >= 0),
  offered_price numeric(10, 2) not null check (offered_price > 0),
  distance_km numeric(8, 2),
  shared boolean not null default false,
  description text,
  status public.transport_status not null default 'abierta',
  assigned_driver_id uuid references public.drivers (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.transport_offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.transport_requests (id) on delete cascade,
  driver_id uuid not null references public.drivers (id) on delete cascade,
  price numeric(10, 2) not null check (price > 0),
  eta_minutes integer check (eta_minutes > 0),
  note text,
  status public.offer_status not null default 'pendiente',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.transport_requests (id) on delete cascade,
  driver_id uuid not null references public.drivers (id),
  status public.trip_status not null default 'asignado',
  started_at timestamptz,
  completed_at timestamptz,
  distance_km numeric(8, 2) not null default 0 check (distance_km >= 0),
  started_odometer integer,
  finished_odometer integer,
  evidence_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.trip_coordinates (
  id bigint generated always as identity primary key,
  trip_id uuid not null references public.trips (id) on delete cascade,
  position geography(point, 4326) not null,
  accuracy_m numeric(6, 2),
  source text not null default 'gps',
  recorded_at timestamptz not null default now()
);

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  confirmed_by uuid references public.profiles (id),
  confirmed_at timestamptz,
  evidence_path text,
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Providers, market and marketing marketplace
-- ---------------------------------------------------------------------------
create table public.providers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete cascade,
  sector_id text not null references public.sectors (id),
  specialty text not null,
  price_from numeric(10, 2) check (price_from >= 0),
  price_unit text,
  years_experience integer not null default 0,
  services_completed integer not null default 0,
  rating numeric(2, 1) not null default 0 check (rating between 0 and 5),
  reviews_count integer not null default 0,
  verified boolean not null default false,
  available boolean not null default true,
  sponsored boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.provider_documents (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  document_type text not null,
  storage_path text not null,
  status public.document_status not null default 'pendiente',
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.provider_services (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  title text not null,
  description text,
  price numeric(10, 2),
  price_unit text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  sector_id text not null references public.sectors (id),
  title text not null,
  category text not null,
  description text,
  price numeric(10, 2) not null check (price >= 0),
  currency char(3) not null default 'PEN',
  unit text not null,
  quantity_available numeric(10, 2) not null default 0 check (quantity_available >= 0),
  location geography(point, 4326),
  image_path text,
  available boolean not null default true,
  sponsored boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.commercial_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  sector_id text not null references public.sectors (id),
  title text not null,
  description text,
  quantity text,
  budget numeric(10, 2) check (budget >= 0),
  deadline date,
  status public.commercial_request_status not null default 'abierta',
  location geography(point, 4326),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.marketing_specialists (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles (id) on delete cascade,
  display_name text not null,
  specialty text not null,
  categories text[] not null default '{}',
  experience_years integer not null default 0,
  price_from numeric(10, 2) check (price_from >= 0),
  modality text check (modality in ('remoto', 'presencial', 'mixto')),
  sectors text[] not null default '{}',
  bio text,
  rating numeric(2, 1) not null default 0 check (rating between 0 and 5),
  reviews_count integer not null default 0,
  completed_jobs integer not null default 0,
  available boolean not null default true,
  sponsored boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.marketing_services (
  id uuid primary key default gen_random_uuid(),
  specialist_id uuid not null references public.marketing_specialists (id) on delete cascade,
  title text not null,
  description text,
  price numeric(10, 2) check (price >= 0),
  price_unit text,
  delivery_days integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.portfolios (
  id uuid primary key default gen_random_uuid(),
  specialist_id uuid not null references public.marketing_specialists (id) on delete cascade,
  title text not null,
  description text,
  metric text,
  media_path text,
  external_url text,
  created_at timestamptz not null default now()
);

create table public.marketing_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  specialist_id uuid references public.marketing_specialists (id) on delete set null,
  need text not null,
  budget numeric(10, 2) check (budget >= 0),
  status public.request_status not null default 'nueva',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  buyer_company_id uuid references public.companies (id) on delete set null,
  specialist_id uuid references public.marketing_specialists (id) on delete set null,
  request_id uuid references public.marketing_requests (id) on delete set null,
  amount numeric(10, 2) not null check (amount >= 0),
  commission_rate numeric(5, 2) not null default 0,
  status text not null default 'pendiente',
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Incidents and weather
-- ---------------------------------------------------------------------------
create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  type public.incident_type not null,
  title text not null,
  description text not null,
  route text,
  place text,
  location geography(point, 4326) not null,
  severity public.severity not null default 'media',
  status public.incident_status not null default 'pendiente',
  reporter_id uuid references public.profiles (id) on delete set null,
  official boolean not null default false,
  votes integer not null default 0 check (votes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.incident_media (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents (id) on delete cascade,
  storage_path text not null,
  compression public.media_compression not null default 'estandar',
  size_kb integer check (size_kb > 0),
  uploaded_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.incident_validations (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents (id) on delete cascade,
  validator_id uuid references public.profiles (id) on delete set null,
  organization text,
  status public.incident_status not null,
  comment text,
  created_at timestamptz not null default now()
);

create table public.weather_alerts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  area text not null,
  level text not null check (level in ('amarillo', 'naranja', 'rojo')),
  source text not null,
  source_url text,
  location geography(point, 4326),
  valid_from timestamptz,
  valid_until timestamptz,
  is_official boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Communication
-- ---------------------------------------------------------------------------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  type public.conversation_type not null default 'direct',
  title text,
  sector_id text references public.sectors (id),
  route text,
  order_ref text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  kind public.message_kind not null default 'text',
  body text,
  location geography(point, 4326),
  payload jsonb,
  client_id text,
  status public.message_status not null default 'enviado',
  sent_at timestamptz not null default now(),
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (conversation_id, client_id)
);

-- ---------------------------------------------------------------------------
-- Reviews, notifications, billing, moderation and audit
-- ---------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  subject_type text not null check (subject_type in ('driver', 'provider', 'specialist', 'trip')),
  subject_id uuid not null,
  trip_id uuid references public.trips (id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  plan public.plan_id not null default 'normal',
  status public.subscription_status not null default 'activa',
  trial_ends_at timestamptz,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.subscriptions (id) on delete set null,
  company_id uuid references public.companies (id) on delete set null,
  gateway text not null,
  gateway_reference text,
  amount numeric(10, 2) not null check (amount >= 0),
  currency char(3) not null default 'PEN',
  status text not null default 'pendiente',
  receipt_url text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  kind public.dispute_kind not null,
  reporter_id uuid references public.profiles (id) on delete set null,
  target text not null,
  reason text not null,
  status public.dispute_status not null default 'abierta',
  resolved_by uuid references public.profiles (id),
  resolved_at timestamptz,
  resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  target_type text not null,
  target_id uuid,
  reason text not null,
  status text not null default 'abierto',
  reviewed_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index companies_sector_idx on public.companies (sector_id);
create index companies_location_gix on public.companies using gist (location);
create index drivers_available_idx on public.drivers (available) where available;
create index drivers_base_gix on public.drivers using gist (base);
create index transport_requests_status_idx on public.transport_requests (status, created_at desc);
create index transport_requests_origin_gix on public.transport_requests using gist (origin);
create index transport_requests_destination_gix on public.transport_requests using gist (destination);
create index transport_offers_request_idx on public.transport_offers (request_id);
create index trips_driver_idx on public.trips (driver_id, created_at desc);
create index trip_coordinates_trip_idx on public.trip_coordinates (trip_id, recorded_at);
create index incidents_status_idx on public.incidents (status, created_at desc);
create index incidents_type_idx on public.incidents (type);
create index incidents_location_gix on public.incidents using gist (location);
create index weather_alerts_valid_idx on public.weather_alerts (valid_until);
create index weather_alerts_location_gix on public.weather_alerts using gist (location);
create index messages_conversation_idx on public.messages (conversation_id, sent_at);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index subscriptions_company_idx on public.subscriptions (company_id, status);
create index payments_company_idx on public.payments (company_id, created_at desc);
create index disputes_status_idx on public.disputes (status, created_at desc);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index products_sector_idx on public.products (sector_id, available);
create index products_location_gix on public.products using gist (location);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare
  target text;
  targets text[] := array[
    'sectors', 'plans', 'driver_levels', 'app_settings', 'profiles', 'companies',
    'drivers', 'vehicles', 'driver_documents', 'transport_requests', 'transport_offers',
    'trips', 'providers', 'provider_documents', 'provider_services', 'products',
    'commercial_requests', 'marketing_specialists', 'marketing_services',
    'marketing_requests', 'contracts', 'incidents', 'weather_alerts',
    'conversations', 'messages', 'subscriptions', 'payments', 'disputes', 'reports'
  ];
begin
  foreach target in array targets loop
    execute format(
      'create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      target, target
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Authorization helpers
-- ---------------------------------------------------------------------------
create or replace function public.has_role(required_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = required_role
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_role('admin');
$$;

create or replace function public.is_conversation_member(target_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = target_conversation and user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.sectors enable row level security;
alter table public.roles enable row level security;
alter table public.plans enable row level security;
alter table public.driver_levels enable row level security;
alter table public.app_settings enable row level security;
alter table public.companies enable row level security;
alter table public.drivers enable row level security;
alter table public.vehicles enable row level security;
alter table public.driver_documents enable row level security;
alter table public.driver_level_history enable row level security;
alter table public.transport_requests enable row level security;
alter table public.transport_offers enable row level security;
alter table public.trips enable row level security;
alter table public.trip_coordinates enable row level security;
alter table public.deliveries enable row level security;
alter table public.providers enable row level security;
alter table public.provider_documents enable row level security;
alter table public.provider_services enable row level security;
alter table public.products enable row level security;
alter table public.commercial_requests enable row level security;
alter table public.marketing_specialists enable row level security;
alter table public.marketing_services enable row level security;
alter table public.portfolios enable row level security;
alter table public.marketing_requests enable row level security;
alter table public.contracts enable row level security;
alter table public.incidents enable row level security;
alter table public.incident_media enable row level security;
alter table public.incident_validations enable row level security;
alter table public.weather_alerts enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.disputes enable row level security;
alter table public.reports enable row level security;
alter table public.audit_logs enable row level security;

-- Public reference data
create policy "reference read" on public.sectors for select using (true);
create policy "reference read" on public.roles for select using (true);
create policy "reference read" on public.plans for select using (true);
create policy "reference read" on public.driver_levels for select using (true);
create policy "reference read" on public.app_settings for select using (true);
create policy "admin writes sectors" on public.sectors for all using (public.is_admin()) with check (public.is_admin());
create policy "admin writes plans" on public.plans for all using (public.is_admin()) with check (public.is_admin());
create policy "admin writes levels" on public.driver_levels for all using (public.is_admin()) with check (public.is_admin());
create policy "admin writes settings" on public.app_settings for all using (public.is_admin()) with check (public.is_admin());

-- Profiles
create policy "read own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "insert own profile" on public.profiles for insert with check (id = auth.uid());
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "admin updates profiles" on public.profiles for update using (public.is_admin()) with check (public.is_admin());

-- Roles
create policy "read own roles" on public.user_roles for select using (user_id = auth.uid() or public.is_admin());
create policy "admin manages roles" on public.user_roles for all using (public.is_admin()) with check (public.is_admin());

-- Companies and directory
create policy "authenticated read companies" on public.companies for select to authenticated using (true);
create policy "owner manages company" on public.companies for all using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());
create policy "read providers" on public.providers for select to authenticated using (true);
create policy "admin manages providers" on public.providers for all using (public.is_admin()) with check (public.is_admin());
create policy "read provider services" on public.provider_services for select to authenticated using (true);
create policy "admin manages provider services" on public.provider_services for all using (public.is_admin()) with check (public.is_admin());

-- Drivers (public commercial profile; private documents)
create policy "read drivers" on public.drivers for select to authenticated using (true);
create policy "driver updates own record" on public.drivers for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "admin manages drivers" on public.drivers for all using (public.is_admin()) with check (public.is_admin());
create policy "read vehicles" on public.vehicles for select to authenticated using (true);
create policy "driver manages vehicles" on public.vehicles for all
  using (exists (select 1 from public.drivers d where d.id = driver_id and d.profile_id = auth.uid()) or public.is_admin())
  with check (exists (select 1 from public.drivers d where d.id = driver_id and d.profile_id = auth.uid()) or public.is_admin());
create policy "driver reads own documents" on public.driver_documents for select
  using (public.is_admin() or exists (select 1 from public.drivers d where d.id = driver_id and d.profile_id = auth.uid()));
create policy "driver uploads own documents" on public.driver_documents for insert
  with check (exists (select 1 from public.drivers d where d.id = driver_id and d.profile_id = auth.uid()) or public.is_admin());
create policy "admin reviews documents" on public.driver_documents for update using (public.is_admin()) with check (public.is_admin());
create policy "driver reads own level history" on public.driver_level_history for select
  using (public.is_admin() or exists (select 1 from public.drivers d where d.id = driver_id and d.profile_id = auth.uid()));

-- Transport
create policy "authenticated read transport" on public.transport_requests for select to authenticated using (true);
create policy "create own transport request" on public.transport_requests for insert with check (created_by = auth.uid());
create policy "owner updates request" on public.transport_requests for update using (created_by = auth.uid() or public.is_admin()) with check (created_by = auth.uid() or public.is_admin());
create policy "read offers" on public.transport_offers for select to authenticated using (true);
create policy "driver creates offer" on public.transport_offers for insert
  with check (exists (select 1 from public.drivers d where d.id = driver_id and d.profile_id = auth.uid()));
create policy "requester accepts offers" on public.transport_offers for update
  using (public.is_admin() or exists (select 1 from public.transport_requests r where r.id = request_id and r.created_by = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.transport_requests r where r.id = request_id and r.created_by = auth.uid()));
create policy "trip parties read" on public.trips for select
  using (public.is_admin() or exists (select 1 from public.transport_requests r where r.id = request_id and r.created_by = auth.uid())
    or exists (select 1 from public.drivers d where d.id = driver_id and d.profile_id = auth.uid()));
create policy "driver manages trip" on public.trips for all
  using (public.is_admin() or exists (select 1 from public.drivers d where d.id = driver_id and d.profile_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.drivers d where d.id = driver_id and d.profile_id = auth.uid()));
create policy "trip parties read coordinates" on public.trip_coordinates for select
  using (public.is_admin() or exists (
    select 1 from public.trips t
    join public.transport_requests r on r.id = t.request_id
    join public.drivers d on d.id = t.driver_id
    where t.id = trip_id and (r.created_by = auth.uid() or d.profile_id = auth.uid())
  ));
create policy "driver adds coordinates" on public.trip_coordinates for insert
  with check (exists (
    select 1 from public.trips t join public.drivers d on d.id = t.driver_id
    where t.id = trip_id and d.profile_id = auth.uid()
  ));
create policy "trip parties read deliveries" on public.deliveries for select
  using (public.is_admin() or exists (
    select 1 from public.trips t
    join public.transport_requests r on r.id = t.request_id
    join public.drivers d on d.id = t.driver_id
    where t.id = trip_id and (r.created_by = auth.uid() or d.profile_id = auth.uid())
  ));
create policy "parties confirm deliveries" on public.deliveries for insert
  with check (public.is_admin() or exists (
    select 1 from public.trips t
    join public.transport_requests r on r.id = t.request_id
    where t.id = trip_id and r.created_by = auth.uid()
  ));

-- Market and marketing
create policy "read products" on public.products for select to authenticated using (true);
create policy "seller manages products" on public.products for all
  using (created_by = auth.uid() or public.is_admin())
  with check (created_by = auth.uid() or public.is_admin());
create policy "read commercial requests" on public.commercial_requests for select to authenticated using (true);
create policy "buyer manages commercial request" on public.commercial_requests for all
  using (created_by = auth.uid() or public.is_admin())
  with check (created_by = auth.uid() or public.is_admin());
create policy "read specialists" on public.marketing_specialists for select to authenticated using (true);
create policy "specialist manages profile" on public.marketing_specialists for all
  using (profile_id = auth.uid() or public.is_admin())
  with check (profile_id = auth.uid() or public.is_admin());
create policy "read marketing services" on public.marketing_services for select to authenticated using (true);
create policy "specialist manages services" on public.marketing_services for all
  using (public.is_admin() or exists (
    select 1 from public.marketing_specialists s where s.id = specialist_id and s.profile_id = auth.uid()
  ))
  with check (public.is_admin() or exists (
    select 1 from public.marketing_specialists s where s.id = specialist_id and s.profile_id = auth.uid()
  ));
create policy "read portfolios" on public.portfolios for select to authenticated using (true);
create policy "read marketing requests" on public.marketing_requests for select
  using (public.is_admin() or created_by = auth.uid()
    or exists (select 1 from public.marketing_specialists s where s.id = specialist_id and s.profile_id = auth.uid()));
create policy "create marketing request" on public.marketing_requests for insert with check (created_by = auth.uid());
create policy "parties update marketing request" on public.marketing_requests for update
  using (public.is_admin() or created_by = auth.uid()
    or exists (select 1 from public.marketing_specialists s where s.id = specialist_id and s.profile_id = auth.uid()))
  with check (public.is_admin() or created_by = auth.uid()
    or exists (select 1 from public.marketing_specialists s where s.id = specialist_id and s.profile_id = auth.uid()));
create policy "contract parties read" on public.contracts for select
  using (public.is_admin() or exists (select 1 from public.companies c where c.id = buyer_company_id and c.owner_id = auth.uid())
    or exists (select 1 from public.marketing_specialists s where s.id = specialist_id and s.profile_id = auth.uid()));

-- Incidents and weather
create policy "read incidents" on public.incidents for select using (true);
create policy "authenticated creates incident" on public.incidents for insert to authenticated with check (reporter_id = auth.uid());
create policy "community confirms incident" on public.incidents for update to authenticated
  using (status in ('pendiente', 'comunidad') or public.is_admin() or public.has_role('entidad'))
  with check (true);
create policy "read incident media" on public.incident_media for select to authenticated using (true);
create policy "uploader adds media" on public.incident_media for insert to authenticated with check (uploaded_by = auth.uid());
create policy "read validations" on public.incident_validations for select using (true);
create policy "institutions validate incidents" on public.incident_validations for insert
  with check (public.has_role('entidad') or public.is_admin());
create policy "read weather" on public.weather_alerts for select using (true);
create policy "institutions publish weather" on public.weather_alerts for all
  using (public.has_role('entidad') or public.is_admin())
  with check (public.has_role('entidad') or public.is_admin());

-- Communication
create policy "members read conversations" on public.conversations for select
  using (public.is_conversation_member(id) or public.is_admin());
create policy "authenticated creates conversations" on public.conversations for insert with check (created_by = auth.uid());
create policy "members read membership" on public.conversation_members for select
  using (user_id = auth.uid() or public.is_conversation_member(conversation_id));
create policy "authenticated joins conversation" on public.conversation_members for insert with check (user_id = auth.uid());
create policy "members read messages" on public.messages for select
  using (public.is_conversation_member(conversation_id) or public.is_admin());
create policy "members send messages" on public.messages for insert
  with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));
create policy "senders update message status" on public.messages for update
  using (sender_id = auth.uid()) with check (sender_id = auth.uid());

-- Reviews, notifications, billing
create policy "read reviews" on public.reviews for select to authenticated using (true);
create policy "create own review" on public.reviews for insert with check (author_id = auth.uid());
create policy "own notifications" on public.notifications for select using (user_id = auth.uid() or public.is_admin());
create policy "update own notifications" on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "read own subscription" on public.subscriptions for select
  using (user_id = auth.uid() or public.is_admin()
    or exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid()));
create policy "read own payments" on public.payments for select
  using (public.is_admin() or exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid()));

-- Moderation and audit
create policy "create disputes" on public.disputes for insert to authenticated with check (reporter_id = auth.uid());
create policy "read own disputes" on public.disputes for select using (reporter_id = auth.uid() or public.is_admin());
create policy "admin resolves disputes" on public.disputes for update using (public.is_admin()) with check (public.is_admin());
create policy "create reports" on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "admin reads reports" on public.reports for select using (public.is_admin());
create policy "admin manages reports" on public.reports for update using (public.is_admin()) with check (public.is_admin());
create policy "admin reads audit" on public.audit_logs for select using (public.is_admin());
create policy "admin writes audit" on public.audit_logs for insert with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage buckets (run once in the Supabase dashboard or via CLI)
-- ---------------------------------------------------------------------------
-- insert into storage.buckets (id, name, public) values
--   ('avatars', 'avatars', true),
--   ('incident-media', 'incident-media', true),
--   ('provider-documents', 'provider-documents', false),
--   ('driver-documents', 'driver-documents', false),
--   ('portfolios', 'portfolios', true)
-- on conflict (id) do nothing;
--
-- Private documents must be served through short-lived signed URLs.
-- Never expose driver-documents or provider-documents through public URLs.
