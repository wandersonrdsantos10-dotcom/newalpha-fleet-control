-- NEWALPHA FLEET CONTROL / PostgreSQL / Supabase
create extension if not exists pgcrypto;
create type public.app_role as enum ('MASTER','OPERACIONAL','FINANCEIRO');
create type public.vehicle_status as enum ('OPERACAO','DISPONIVEL','PARADO','MANUTENCAO');
create type public.fuel_fill_type as enum ('CHEIO','PARCIAL');
create type public.toll_status as enum ('PENDENTE','PARCIAL','RECEBIDO','DIVERGENTE');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null,
 role public.app_role not null default 'OPERACIONAL',
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create table public.vehicles (
 id uuid primary key default gen_random_uuid(),
 plate text not null unique,
 make text, model text, year int,
 vehicle_type text not null,
 ownership text not null check (ownership in ('PROPRIO','AGREGADO')),
 status public.vehicle_status not null default 'DISPONIVEL',
 consumption_target numeric(7,3) not null check(consumption_target > 0),
 notes text,
 created_at timestamptz not null default now()
);
create table public.drivers (
 id uuid primary key default gen_random_uuid(),
 full_name text not null, cpf text unique, phone text,
 cnh text, cnh_category text, cnh_expiry date,
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create table public.clients (
 id uuid primary key default gen_random_uuid(),
 company_name text not null, cnpj text unique, contact_name text,
 phone text, email text, address text,
 created_at timestamptz not null default now()
);
create table public.trips (
 id uuid primary key default gen_random_uuid(),
 trip_number text not null unique,
 trip_date date not null,
 client_id uuid references public.clients(id),
 origin text not null, destination text not null,
 vehicle_id uuid not null references public.vehicles(id),
 driver_id uuid not null references public.drivers(id),
 km_start numeric(12,1), km_end numeric(12,1),
 status text not null default 'PROGRAMADA',
 notes text, created_at timestamptz not null default now(),
 check(km_end is null or km_start is null or km_end >= km_start)
);
create table public.fuel_entries (
 id uuid primary key default gen_random_uuid(),
 vehicle_id uuid not null references public.vehicles(id),
 driver_id uuid references public.drivers(id),
 filled_at timestamptz not null,
 odometer numeric(12,1) not null,
 liters numeric(12,3) not null check(liters > 0),
 price_per_liter numeric(12,4) not null check(price_per_liter > 0),
 total_value numeric(14,2) generated always as (round(liters*price_per_liter,2)) stored,
 station text, fuel_type text,
 fill_type public.fuel_fill_type not null,
 notes text, created_at timestamptz not null default now()
);
create index fuel_entries_vehicle_date_idx on public.fuel_entries(vehicle_id,filled_at,odometer);
create table public.tolls (
 id uuid primary key default gen_random_uuid(),
 trip_id uuid not null references public.trips(id) on delete cascade,
 toll_date date not null,
 plaza text,
 expected_amount numeric(14,2) not null default 0 check(expected_amount>=0),
 actual_amount numeric(14,2) not null default 0 check(actual_amount>=0),
 reimbursed_amount numeric(14,2) not null default 0 check(reimbursed_amount>=0),
 due_date date,
 payment_method text,
 status public.toll_status not null default 'PENDENTE',
 notes text, created_at timestamptz not null default now(),
 check(reimbursed_amount <= actual_amount)
);
create table public.reward_reviews (
 id uuid primary key default gen_random_uuid(),
 vehicle_id uuid not null references public.vehicles(id),
 driver_id uuid not null references public.drivers(id),
 period_start date not null, period_end date not null,
 measured_km_l numeric(8,3), target_km_l numeric(8,3),
 proposed_amount numeric(14,2) not null default 0,
 status text not null default 'AGUARDANDO_VALIDACAO',
 approved_by uuid references public.profiles(id),
 approved_at timestamptz,
 notes text, created_at timestamptz not null default now()
);
create table public.audit_log (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references public.profiles(id),
 action text not null, entity text not null, entity_id text,
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create or replace function public.current_app_role()
returns public.app_role language sql stable security definer set search_path=public
as $$ select role from public.profiles where id=auth.uid() and active=true $$;
create or replace function public.is_master()
returns boolean language sql stable security definer set search_path=public
as $$ select coalesce(public.current_app_role()='MASTER',false) $$;
alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.drivers enable row level security;
alter table public.clients enable row level security;
alter table public.trips enable row level security;
alter table public.fuel_entries enable row level security;
alter table public.tolls enable row level security;
alter table public.reward_reviews enable row level security;
alter table public.audit_log enable row level security;
create policy "profiles self or master read" on public.profiles for select using(id=auth.uid() or public.is_master());
create policy "master manages profiles" on public.profiles for all using(public.is_master()) with check(public.is_master());
create policy "authenticated fleet read" on public.vehicles for select to authenticated using(public.current_app_role() is not null);
create policy "master and operational manage vehicles" on public.vehicles for all to authenticated using(public.current_app_role() in ('MASTER','OPERACIONAL')) with check(public.current_app_role() in ('MASTER','OPERACIONAL'));
create policy "authenticated driver read" on public.drivers for select to authenticated using(public.current_app_role() is not null);
create policy "operational driver manage" on public.drivers for all to authenticated using(public.current_app_role() in ('MASTER','OPERACIONAL')) with check(public.current_app_role() in ('MASTER','OPERACIONAL'));
create policy "authenticated client read" on public.clients for select to authenticated using(public.current_app_role() is not null);
create policy "operational client manage" on public.clients for all to authenticated using(public.current_app_role() in ('MASTER','OPERACIONAL')) with check(public.current_app_role() in ('MASTER','OPERACIONAL'));
create policy "authenticated trips read" on public.trips for select to authenticated using(public.current_app_role() is not null);
create policy "operational trips manage" on public.trips for all to authenticated using(public.current_app_role() in ('MASTER','OPERACIONAL')) with check(public.current_app_role() in ('MASTER','OPERACIONAL'));
create policy "fuel read operational finance master" on public.fuel_entries for select to authenticated using(public.current_app_role() in ('MASTER','OPERACIONAL','FINANCEIRO'));
create policy "operational fuel manage" on public.fuel_entries for all to authenticated using(public.current_app_role() in ('MASTER','OPERACIONAL')) with check(public.current_app_role() in ('MASTER','OPERACIONAL'));
create policy "tolls read finance ops master" on public.tolls for select to authenticated using(public.current_app_role() in ('MASTER','OPERACIONAL','FINANCEIRO'));
create policy "tolls manage finance ops master" on public.tolls for all to authenticated using(public.current_app_role() in ('MASTER','OPERACIONAL','FINANCEIRO')) with check(public.current_app_role() in ('MASTER','OPERACIONAL','FINANCEIRO'));
create policy "rewards read finance master" on public.reward_reviews for select to authenticated using(public.current_app_role() in ('MASTER','FINANCEIRO'));
create policy "operational creates reward proposals" on public.reward_reviews for insert to authenticated with check(public.current_app_role() in ('MASTER','OPERACIONAL'));
create policy "finance approves rewards" on public.reward_reviews for update to authenticated using(public.current_app_role() in ('MASTER','FINANCEIRO')) with check(public.current_app_role() in ('MASTER','FINANCEIRO'));
create policy "master audit read" on public.audit_log for select to authenticated using(public.is_master());
create policy "authenticated audit insert" on public.audit_log for insert to authenticated with check(actor_id=auth.uid());
