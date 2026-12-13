-- =============================================================================
-- ሩሆቦት ሙሉ ወንጌል — የምዕመናን እና የአገልግሎት ዳታቤዝ (Ruhobot Mulu Wengel Church Database)
-- ይህንን ኮድ በSupabase SQL Editor ውስጥ ለጥፈው "Run" ይጫኑ።
-- =============================================================================

-- የጋራ updated_at ማዘመኛ ፈንክሽን
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =============================================================================
-- 1. የምዕመናን ሠንጠረዥ (members)
-- =============================================================================
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) > 0),
  phone text not null check (char_length(trim(phone)) > 0),
  address text not null default '',
  gender text not null check (gender in ('ወንድ', 'ሴት')),
  age_group text not null,
  department text not null,
  salvation_date text not null default '',
  water_baptism_date text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null default auth.uid()
);

-- ነባር ሠንጠረዥ ካለ አዲሶቹን አምዶች በራስ-ሰር ይጨምራል
alter table public.members add column if not exists salvation_date text not null default '';
alter table public.members add column if not exists water_baptism_date text not null default '';

create index if not exists idx_members_full_name on public.members using btree (full_name);
create index if not exists idx_members_phone on public.members using btree (phone);
create index if not exists idx_members_department on public.members using btree (department);

drop trigger if exists set_members_updated_at on public.members;
create trigger set_members_updated_at
  before update on public.members
  for each row execute function public.handle_updated_at();

alter table public.members enable row level security;

drop policy if exists "Authenticated users can view members" on public.members;
create policy "Authenticated users can view members"
  on public.members for select to authenticated using (auth.uid() is not null);

drop policy if exists "Authenticated users can insert members" on public.members;
create policy "Authenticated users can insert members"
  on public.members for insert to authenticated with check (auth.uid() is not null);

drop policy if exists "Authenticated users can update members" on public.members;
create policy "Authenticated users can update members"
  on public.members for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists "Authenticated users can delete members" on public.members;
create policy "Authenticated users can delete members"
  on public.members for delete to authenticated using (auth.uid() is not null);

-- =============================================================================
-- 2. የአገልግሎት ክፍል አባላት እና ተጠሪዎች (department_roster)
-- =============================================================================
create table if not exists public.department_roster (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) > 0),
  phone text not null check (char_length(trim(phone)) > 0),
  department text not null,
  role_title text not null,
  is_leader boolean not null default false,
  joined_date date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null default auth.uid()
);

create index if not exists idx_department_roster_dept on public.department_roster using btree (department);
create index if not exists idx_department_roster_leader on public.department_roster using btree (is_leader);

drop trigger if exists set_department_roster_updated_at on public.department_roster;
create trigger set_department_roster_updated_at
  before update on public.department_roster
  for each row execute function public.handle_updated_at();

alter table public.department_roster enable row level security;

drop policy if exists "Authenticated users can view department_roster" on public.department_roster;
create policy "Authenticated users can view department_roster"
  on public.department_roster for select to authenticated using (auth.uid() is not null);

drop policy if exists "Authenticated users can insert department_roster" on public.department_roster;
create policy "Authenticated users can insert department_roster"
  on public.department_roster for insert to authenticated with check (auth.uid() is not null);

drop policy if exists "Authenticated users can update department_roster" on public.department_roster;
create policy "Authenticated users can update department_roster"
  on public.department_roster for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists "Authenticated users can delete department_roster" on public.department_roster;
create policy "Authenticated users can delete department_roster"
  on public.department_roster for delete to authenticated using (auth.uid() is not null);

-- =============================================================================
-- 3. የአገልግሎት ክፍል ሪፖርት መቀበያ (department_reports)
-- =============================================================================
create table if not exists public.department_reports (
  id uuid primary key default gen_random_uuid(),
  department text not null,
  report_frequency text not null default 'ወርሃዊ',
  report_period text not null check (char_length(trim(report_period)) > 0),
  report_date date not null default current_date,
  submitted_by text not null check (char_length(trim(submitted_by)) > 0),
  submitter_phone text not null default '',
  participants_count integer not null default 0 check (participants_count >= 0),
  programs_held_count integer not null default 0 check (programs_held_count >= 0),
  new_souls_or_members_count integer not null default 0 check (new_souls_or_members_count >= 0),
  performance_score integer not null default 0 check (performance_score >= 0 and performance_score <= 100),
  planned_activities text not null default '',
  activities_summary text not null check (char_length(trim(activities_summary)) > 0),
  pending_activities text not null default '',
  budget_and_resources_note text not null default '',
  challenges_and_requests text not null default '',
  next_period_plan text not null default '',
  leadership_feedback text not null default '',
  status text not null default 'ቀርቧል',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null default auth.uid()
);

-- ነባር department_reports ሠንጠረዥ ካለ አዲሶቹን የስራ አፈጻጸም አምዶች በራስ-ሰር ይጨምራል
alter table public.department_reports add column if not exists report_frequency text not null default 'ወርሃዊ';
alter table public.department_reports add column if not exists programs_held_count integer not null default 0;
alter table public.department_reports add column if not exists new_souls_or_members_count integer not null default 0;
alter table public.department_reports add column if not exists performance_score integer not null default 0;
alter table public.department_reports add column if not exists planned_activities text not null default '';
alter table public.department_reports add column if not exists pending_activities text not null default '';
alter table public.department_reports add column if not exists budget_and_resources_note text not null default '';
alter table public.department_reports add column if not exists next_period_plan text not null default '';
alter table public.department_reports add column if not exists leadership_feedback text not null default '';

create index if not exists idx_department_reports_dept on public.department_reports using btree (department);
create index if not exists idx_department_reports_date on public.department_reports using btree (report_date desc);

drop trigger if exists set_department_reports_updated_at on public.department_reports;
create trigger set_department_reports_updated_at
  before update on public.department_reports
  for each row execute function public.handle_updated_at();

alter table public.department_reports enable row level security;

drop policy if exists "Authenticated users can view department_reports" on public.department_reports;
create policy "Authenticated users can view department_reports"
  on public.department_reports for select to authenticated using (auth.uid() is not null);

drop policy if exists "Authenticated users can insert department_reports" on public.department_reports;
create policy "Authenticated users can insert department_reports"
  on public.department_reports for insert to authenticated with check (auth.uid() is not null);

drop policy if exists "Authenticated users can update department_reports" on public.department_reports;
create policy "Authenticated users can update department_reports"
  on public.department_reports for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists "Authenticated users can delete department_reports" on public.department_reports;
create policy "Authenticated users can delete department_reports"
  on public.department_reports for delete to authenticated using (auth.uid() is not null);

-- =============================================================================
-- 4. የሙሉ ጊዜ፣ እራስ አገዝ እና ለሙሉ ጊዜ ያመለከቱ አገልጋዮች (ministers)
-- =============================================================================
create table if not exists public.ministers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) > 0),
  phone text not null check (char_length(trim(phone)) > 0),
  address text not null default '',
  gender text not null check (gender in ('ወንድ', 'ሴት')),
  minister_category text not null check (
    minister_category in ('የሙሉ ጊዜ አገልጋይ', 'እራስ አገዝ አገልጋይ', 'ለሙሉ ጊዜ አገልግሎት አመልካች')
  ),
  ministry_sector text not null,
  occupation_or_support text not null default '',
  application_status text not null default 'ንቁ አገልጋይ',
  start_or_application_date date,
  training_or_spiritual_note text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null default auth.uid()
);

create index if not exists idx_ministers_category on public.ministers using btree (minister_category);
create index if not exists idx_ministers_sector on public.ministers using btree (ministry_sector);

drop trigger if exists set_ministers_updated_at on public.ministers;
create trigger set_ministers_updated_at
  before update on public.ministers
  for each row execute function public.handle_updated_at();

alter table public.ministers enable row level security;

drop policy if exists "Authenticated users can view ministers" on public.ministers;
create policy "Authenticated users can view ministers"
  on public.ministers for select to authenticated using (auth.uid() is not null);

drop policy if exists "Authenticated users can insert ministers" on public.ministers;
create policy "Authenticated users can insert ministers"
  on public.ministers for insert to authenticated with check (auth.uid() is not null);

drop policy if exists "Authenticated users can update ministers" on public.ministers;
create policy "Authenticated users can update ministers"
  on public.ministers for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists "Authenticated users can delete ministers" on public.ministers;
create policy "Authenticated users can delete ministers"
  on public.ministers for delete to authenticated using (auth.uid() is not null);
