export const SUPABASE_SCHEMA_SQL = `-- =============================================================================
-- ሩሆቦት ሙሉ ወንጌል — የምዕመናን እና የአገልግሎት ዳታቤዝ (Ruhobot Mulu Wengel Church Database)
-- ይህንን ኮድ በSupabase SQL Editor ውስጥ ለጥፈው "Run" ይጫኑ።
-- =============================================================================

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) > 0),
  phone text not null check (char_length(trim(phone)) > 0),
  address text not null default '',
  gender text not null check (gender in ('ወንድ', 'ሴት')),
  age_group text not null,
  department text not null,
  confession_or_baptism_note text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null default auth.uid()
);

create index if not exists idx_members_full_name
  on public.members using btree (full_name);

create index if not exists idx_members_phone
  on public.members using btree (phone);

create index if not exists idx_members_department
  on public.members using btree (department);

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_members_updated_at on public.members;
create trigger set_members_updated_at
  before update on public.members
  for each row
  execute function public.handle_updated_at();

alter table public.members enable row level security;

drop policy if exists "Authenticated users can view members" on public.members;
create policy "Authenticated users can view members"
  on public.members
  for select
  to authenticated
  using (auth.uid() is not null);

drop policy if exists "Authenticated users can insert members" on public.members;
create policy "Authenticated users can insert members"
  on public.members
  for insert
  to authenticated
  with check (auth.uid() is not null);

drop policy if exists "Authenticated users can update members" on public.members;
create policy "Authenticated users can update members"
  on public.members
  for update
  to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

drop policy if exists "Authenticated users can delete members" on public.members;
create policy "Authenticated users can delete members"
  on public.members
  for delete
  to authenticated
  using (auth.uid() is not null);`;
