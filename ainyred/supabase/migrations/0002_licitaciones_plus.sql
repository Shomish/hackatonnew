-- =============================================================================
-- Ainyred — Licitaciones, RNP, formalización e historial empresarial (Plan Plus)
-- Migración incremental sobre 0001_init.sql
-- =============================================================================

-- Plan Plus
alter type public.plan_id add value if not exists 'plus';

-- Formalización de empresas/marcas
alter table public.companies
  add column if not exists formality_status text not null default 'informal'
    check (formality_status in ('informal', 'en_proceso', 'formal')),
  add column if not exists formalized_at timestamptz,
  add column if not exists brand_name text;

create table if not exists public.company_rnp_records (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  rnp_number text not null,
  status text not null default 'no_inscrito'
    check (status in ('no_inscrito', 'en_tramite', 'vigente', 'observado', 'vencido')),
  valid_until date,
  certificate_path text,
  verified_by uuid references public.profiles (id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, rnp_number)
);

create table if not exists public.company_history_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null check (kind in ('registro', 'rnp', 'formalizacion', 'licitacion', 'adjudicacion')),
  title text not null,
  detail text,
  created_at timestamptz not null default now()
);

create table if not exists public.tenders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  entity text not null,
  title text not null,
  description text,
  sector_id text not null references public.sectors (id),
  budget numeric(12, 2) not null check (budget >= 0),
  currency char(3) not null default 'PEN',
  deadline timestamptz not null,
  published_at timestamptz,
  status text not null default 'borrador'
    check (status in ('borrador', 'publicada', 'en_evaluacion', 'adjudicada', 'cerrada', 'desierta')),
  requirements text[] not null default '{}',
  rnp_required boolean not null default true,
  plan_required text not null default 'plus' check (plan_required in ('plus')),
  location text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tender_bids (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid not null references public.tenders (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  submitted_by uuid references public.profiles (id) on delete set null,
  amount numeric(12, 2) not null check (amount > 0),
  technical_score numeric(5, 2),
  status text not null default 'recibida'
    check (status in ('recibida', 'en_evaluacion', 'observada', 'adjudicada', 'no_adjudicada', 'retirada')),
  note text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tender_id, company_id)
);

create table if not exists public.tender_documents (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid not null references public.tenders (id) on delete cascade,
  bid_id uuid references public.tender_bids (id) on delete cascade,
  storage_path text not null,
  document_type text not null,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists tenders_status_idx on public.tenders (status, deadline);
create index if not exists tenders_sector_idx on public.tenders (sector_id);
create index if not exists tender_bids_tender_idx on public.tender_bids (tender_id);
create index if not exists tender_bids_company_idx on public.tender_bids (company_id);
create index if not exists rnp_company_idx on public.company_rnp_records (company_id, status);
create index if not exists company_history_company_idx on public.company_history_events (company_id, created_at desc);
create index if not exists companies_formality_idx on public.companies (formality_status);

create trigger company_rnp_set_updated_at
  before update on public.company_rnp_records
  for each row execute function public.set_updated_at();
create trigger tenders_set_updated_at
  before update on public.tenders
  for each row execute function public.set_updated_at();
create trigger tender_bids_set_updated_at
  before update on public.tender_bids
  for each row execute function public.set_updated_at();

alter table public.company_rnp_records enable row level security;
alter table public.company_history_events enable row level security;
alter table public.tenders enable row level security;
alter table public.tender_bids enable row level security;
alter table public.tender_documents enable row level security;

-- Lectura pública autenticada de licitaciones y empresas
create policy "authenticated read tenders" on public.tenders for select to authenticated using (true);
create policy "admin manages tenders" on public.tenders for all using (public.is_admin()) with check (public.is_admin());
create policy "authenticated read bids" on public.tender_bids for select to authenticated using (true);
create policy "company submits bid" on public.tender_bids for insert to authenticated
  with check (
    submitted_by = auth.uid()
    and exists (
      select 1 from public.companies c
      where c.id = company_id
        and c.owner_id = auth.uid()
        and c.formality_status = 'formal'
    )
  );
create policy "admin manages bids" on public.tender_bids for update using (public.is_admin()) with check (public.is_admin());
create policy "read rnp" on public.company_rnp_records for select to authenticated using (true);
create policy "owner or admin writes rnp" on public.company_rnp_records for all
  using (public.is_admin() or exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid()));
create policy "read company history" on public.company_history_events for select to authenticated using (true);
create policy "admin writes company history" on public.company_history_events for insert with check (public.is_admin());
create policy "read tender documents" on public.tender_documents for select to authenticated using (true);
create policy "uploader adds tender document" on public.tender_documents for insert to authenticated with check (uploaded_by = auth.uid());

-- Nota: la validación real del Plan Plus y del RNP debe ejecutarse en el backend
-- (Edge Function/RPC) antes de aceptar una postulación. Las políticas anteriores
-- son una base mínima para el prototipo.
