-- =============================================================================
-- ርሆቦት ሙሉ ወንጌል — የምዕመናን እና የአገልግሎት ዳታቤዝ (Rehobot Mulu Wengel Church Database)
-- ይህንን ኮድ በSupabase SQL Editor ውስጥ ለጥፈው "Run" ይጫኑ።
-- =============================================================================

-- የጋራ updated_at ማዘመኛ ፈንክሽን
create extension if not exists pgcrypto with schema extensions;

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
-- 0. የፖርታል መግቢያ እና የክፍል ፈቃዶች (portal_accounts)
-- ዋና መጋቢ (senior_pastor) ሁሉንም ይቆጣጠራል፤ የክፍል ተጠሪ የራሱን ክፍል ብቻ ያስተዳድራል።
-- =============================================================================
create table if not exists public.portal_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  email text not null unique,
  full_name text not null default '',
  role text not null check (role in ('senior_pastor', 'department_leader')),
  department text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint portal_accounts_role_department_check check (
    (role = 'senior_pastor' and department is null)
    or (role = 'department_leader' and department is not null and char_length(trim(department)) > 0)
  )
);

create index if not exists idx_portal_accounts_user_id on public.portal_accounts using btree (user_id);
create index if not exists idx_portal_accounts_email_lower on public.portal_accounts using btree (lower(email));
create index if not exists idx_portal_accounts_dept on public.portal_accounts using btree (department);

drop trigger if exists set_portal_accounts_updated_at on public.portal_accounts;
create trigger set_portal_accounts_updated_at
  before update on public.portal_accounts
  for each row execute function public.handle_updated_at();

-- Helper functions for RLS (SECURITY DEFINER to avoid recursive RLS lookups)
create or replace function public.current_portal_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select pa.role
  from public.portal_accounts pa
  where pa.user_id = auth.uid()
    and pa.is_active = true
  limit 1;
$$;

create or replace function public.current_portal_department()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select pa.department
  from public.portal_accounts pa
  where pa.user_id = auth.uid()
    and pa.is_active = true
  limit 1;
$$;

create or replace function public.is_senior_pastor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.portal_accounts pa
    where pa.user_id = auth.uid()
      and pa.role = 'senior_pastor'
      and pa.is_active = true
  );
$$;

create or replace function public.portal_has_senior_pastor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.portal_accounts pa
    where pa.role = 'senior_pastor'
      and pa.is_active = true
  );
$$;

-- Links a newly signed-in user to a pre-authorized portal_accounts row matching their verified JWT email
create or replace function public.link_my_portal_account()
returns public.portal_accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_account public.portal_accounts;
begin
  if v_uid is null or v_email = '' then
    return null;
  end if;

  select * into v_account
  from public.portal_accounts
  where user_id = v_uid
  limit 1;

  if found then
    return v_account;
  end if;

  update public.portal_accounts
  set user_id = v_uid
  where lower(email) = v_email
    and user_id is null
  returning * into v_account;

  return v_account;
end;
$$;

-- One-time atomic claim for the very first Senior Pastor (ዋና መጋቢ)
create or replace function public.claim_initial_senior_pastor(p_full_name text default 'ዋና መጋቢ')
returns public.portal_accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_account public.portal_accounts;
begin
  if v_uid is null or v_email = '' then
    raise exception 'Authentication required';
  end if;

  lock table public.portal_accounts in share row exclusive mode;

  if exists (select 1 from public.portal_accounts where role = 'senior_pastor') then
    raise exception 'የዋና መጋቢ መለያ ቀድሞውኑ ተመዝግቧል (Senior Pastor already configured)';
  end if;

  insert into public.portal_accounts (user_id, email, full_name, role, department, is_active)
  values (
    v_uid,
    v_email,
    coalesce(nullif(trim(p_full_name), ''), 'ዋና መጋቢ'),
    'senior_pastor',
    null,
    true
  )
  on conflict (email) do update
    set user_id = v_uid,
        role = 'senior_pastor',
        department = null,
        is_active = true,
        full_name = coalesce(nullif(trim(p_full_name), ''), public.portal_accounts.full_name)
  returning * into v_account;

  return v_account;
end;
$$;

-- Allows the Senior Pastor to confirm department emails and create or reset portal passwords
drop function if exists public.admin_set_portal_password(text, text);
create or replace function public.admin_set_portal_password(p_email text, p_password text)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_uid uuid;
begin
  if not public.is_senior_pastor() then
    raise exception 'የዋና መጋቢ ፈቃድ ያስፈልጋል (Senior Pastor access required)';
  end if;

  if v_email = '' or position('@' in v_email) = 0 then
    raise exception 'ትክክለኛ የኢሜይል አድራሻ ያስፈልጋል (Valid email required)';
  end if;

  if char_length(coalesce(p_password, '')) < 6 then
    raise exception 'የይለፍ ቃል ቢያንስ 6 ፊደላት/ቁጥሮች መሆን አለበት';
  end if;

  update auth.users
  set encrypted_password = crypt(p_password, gen_salt('bf')),
      email_confirmed_at = coalesce(email_confirmed_at, now()),
      updated_at = now()
  where lower(email) = v_email
  returning id into v_uid;

  if v_uid is null then
    begin
      v_uid := gen_random_uuid();
      insert into auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        confirmation_token,
        recovery_token,
        email_change_token_new,
        email_change,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at
      ) values (
        '00000000-0000-0000-0000-000000000000',
        v_uid,
        'authenticated',
        'authenticated',
        v_email,
        crypt(p_password, gen_salt('bf')),
        now(),
        '',
        '',
        '',
        '',
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{}'::jsonb,
        now(),
        now()
      );

      insert into auth.identities (
        id,
        user_id,
        provider_id,
        identity_data,
        provider,
        last_sign_in_at,
        created_at,
        updated_at
      ) values (
        gen_random_uuid(),
        v_uid,
        v_uid::text,
        jsonb_build_object(
          'sub', v_uid::text,
          'email', v_email,
          'email_verified', true,
          'phone_verified', false
        ),
        'email',
        now(),
        now(),
        now()
      );
    exception when others then
      return null;
    end;
  end if;

  update public.portal_accounts
  set user_id = v_uid
  where lower(email) = v_email
    and (user_id is null or user_id = v_uid);

  return v_uid;
end;
$$;

grant execute on function public.portal_has_senior_pastor() to authenticated;
grant execute on function public.link_my_portal_account() to authenticated;
grant execute on function public.claim_initial_senior_pastor(text) to authenticated;
grant execute on function public.admin_set_portal_password(text, text) to authenticated;

alter table public.portal_accounts enable row level security;

drop policy if exists "Users can view own portal account or senior pastor views all" on public.portal_accounts;
create policy "Users can view own portal account or senior pastor views all"
  on public.portal_accounts for select to authenticated
  using (
    user_id = auth.uid()
    or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    or public.is_senior_pastor()
  );

drop policy if exists "Senior pastor can insert portal accounts" on public.portal_accounts;
create policy "Senior pastor can insert portal accounts"
  on public.portal_accounts for insert to authenticated
  with check (public.is_senior_pastor());

drop policy if exists "Senior pastor can update portal accounts" on public.portal_accounts;
create policy "Senior pastor can update portal accounts"
  on public.portal_accounts for update to authenticated
  using (public.is_senior_pastor())
  with check (public.is_senior_pastor());

drop policy if exists "Senior pastor can delete portal accounts" on public.portal_accounts;
create policy "Senior pastor can delete portal accounts"
  on public.portal_accounts for delete to authenticated
  using (public.is_senior_pastor());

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
  education_level text not null default '',
  department text not null default 'ሌላ / ምዕመን',
  salvation_date text not null default '',
  water_baptism_date text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null default auth.uid()
);

alter table public.members add column if not exists education_level text not null default '';
alter table public.members alter column department set default 'ሌላ / ምዕመን';
alter table public.members add column if not exists salvation_date text not null default '';
alter table public.members add column if not exists water_baptism_date text not null default '';
alter table public.members add column if not exists updated_at timestamptz not null default now();
alter table public.members add column if not exists created_by uuid references auth.users (id) on delete set null default auth.uid();

create index if not exists idx_members_full_name on public.members using btree (full_name);
create index if not exists idx_members_phone on public.members using btree (phone);
create index if not exists idx_members_department on public.members using btree (department);

drop trigger if exists set_members_updated_at on public.members;
create trigger set_members_updated_at
  before update on public.members
  for each row execute function public.handle_updated_at();

alter table public.members enable row level security;

drop policy if exists "Authenticated users can view members" on public.members;
drop policy if exists "Portal scoped view members" on public.members;
create policy "Portal scoped view members"
  on public.members for select to authenticated
  using (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

drop policy if exists "Authenticated users can insert members" on public.members;
drop policy if exists "Portal scoped insert members" on public.members;
create policy "Portal scoped insert members"
  on public.members for insert to authenticated
  with check (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

drop policy if exists "Authenticated users can update members" on public.members;
drop policy if exists "Portal scoped update members" on public.members;
create policy "Portal scoped update members"
  on public.members for update to authenticated
  using (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  )
  with check (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

drop policy if exists "Authenticated users can delete members" on public.members;
drop policy if exists "Portal scoped delete members" on public.members;
create policy "Portal scoped delete members"
  on public.members for delete to authenticated
  using (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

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
drop policy if exists "Portal scoped view department_roster" on public.department_roster;
create policy "Portal scoped view department_roster"
  on public.department_roster for select to authenticated
  using (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

drop policy if exists "Authenticated users can insert department_roster" on public.department_roster;
drop policy if exists "Portal scoped insert department_roster" on public.department_roster;
create policy "Portal scoped insert department_roster"
  on public.department_roster for insert to authenticated
  with check (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

drop policy if exists "Authenticated users can update department_roster" on public.department_roster;
drop policy if exists "Portal scoped update department_roster" on public.department_roster;
create policy "Portal scoped update department_roster"
  on public.department_roster for update to authenticated
  using (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  )
  with check (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

drop policy if exists "Authenticated users can delete department_roster" on public.department_roster;
drop policy if exists "Portal scoped delete department_roster" on public.department_roster;
create policy "Portal scoped delete department_roster"
  on public.department_roster for delete to authenticated
  using (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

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

alter table public.department_reports add column if not exists report_frequency text not null default 'ወርሃዊ';
alter table public.department_reports add column if not exists programs_held_count integer not null default 0;
alter table public.department_reports add column if not exists new_souls_or_members_count integer not null default 0;
alter table public.department_reports add column if not exists performance_score integer not null default 0;
alter table public.department_reports add column if not exists planned_activities text not null default '';
alter table public.department_reports add column if not exists pending_activities text not null default '';
alter table public.department_reports add column if not exists budget_and_resources_note text not null default '';
alter table public.department_reports add column if not exists next_period_plan text not null default '';
alter table public.department_reports add column if not exists leadership_feedback text not null default '';
alter table public.department_reports add column if not exists updated_at timestamptz not null default now();
alter table public.department_reports add column if not exists created_by uuid references auth.users (id) on delete set null default auth.uid();

create index if not exists idx_department_reports_dept on public.department_reports using btree (department);
create index if not exists idx_department_reports_date on public.department_reports using btree (report_date desc);

drop trigger if exists set_department_reports_updated_at on public.department_reports;
create trigger set_department_reports_updated_at
  before update on public.department_reports
  for each row execute function public.handle_updated_at();

alter table public.department_reports enable row level security;

drop policy if exists "Authenticated users can view department_reports" on public.department_reports;
drop policy if exists "Portal scoped view department_reports" on public.department_reports;
create policy "Portal scoped view department_reports"
  on public.department_reports for select to authenticated
  using (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

drop policy if exists "Authenticated users can insert department_reports" on public.department_reports;
drop policy if exists "Portal scoped insert department_reports" on public.department_reports;
create policy "Portal scoped insert department_reports"
  on public.department_reports for insert to authenticated
  with check (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

drop policy if exists "Authenticated users can update department_reports" on public.department_reports;
drop policy if exists "Portal scoped update department_reports" on public.department_reports;
create policy "Portal scoped update department_reports"
  on public.department_reports for update to authenticated
  using (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  )
  with check (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

drop policy if exists "Authenticated users can delete department_reports" on public.department_reports;
drop policy if exists "Portal scoped delete department_reports" on public.department_reports;
create policy "Portal scoped delete department_reports"
  on public.department_reports for delete to authenticated
  using (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

-- =============================================================================
-- 4. የሙሉ ጊዜ፣ እራስ አገዝ እና ለሙሉ ጊዜ ያመለከቱ አገልጋዮች (ministers) — ለዋና መጋቢ ብቻ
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
drop policy if exists "Senior pastor manages ministers" on public.ministers;
create policy "Senior pastor manages ministers"
  on public.ministers for all to authenticated
  using (public.is_senior_pastor())
  with check (public.is_senior_pastor());

-- =============================================================================
-- 5. የደህንነት እና የደቀመዝሙርነት ተማሪዎች እና የመምህራን ቡድኖች (discipleship_groups & discipleship_students)
-- =============================================================================
create table if not exists public.discipleship_groups (
  id uuid primary key default gen_random_uuid(),
  program_type text not null check (program_type in ('የደህንነት ትምህርት', 'የደቀመዝሙርነት ትምህርት')),
  group_name text not null check (char_length(trim(group_name)) > 0),
  teacher_name text not null check (char_length(trim(teacher_name)) > 0),
  teacher_phone text not null default '',
  department text not null default 'የስብከተ ወንጌል ክፍል',
  schedule text not null default '',
  start_date date,
  manual_student_count integer not null default 0 check (manual_student_count >= 0),
  status text not null default 'በመማር ላይ',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null default auth.uid()
);

create index if not exists idx_discipleship_groups_program on public.discipleship_groups using btree (program_type);
create index if not exists idx_discipleship_groups_dept on public.discipleship_groups using btree (department);

drop trigger if exists set_discipleship_groups_updated_at on public.discipleship_groups;
create trigger set_discipleship_groups_updated_at
  before update on public.discipleship_groups
  for each row execute function public.handle_updated_at();

alter table public.discipleship_groups enable row level security;

drop policy if exists "Portal scoped view discipleship_groups" on public.discipleship_groups;
create policy "Portal scoped view discipleship_groups"
  on public.discipleship_groups for select to authenticated
  using (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

drop policy if exists "Portal scoped insert discipleship_groups" on public.discipleship_groups;
create policy "Portal scoped insert discipleship_groups"
  on public.discipleship_groups for insert to authenticated
  with check (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

drop policy if exists "Portal scoped update discipleship_groups" on public.discipleship_groups;
create policy "Portal scoped update discipleship_groups"
  on public.discipleship_groups for update to authenticated
  using (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  )
  with check (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

drop policy if exists "Portal scoped delete discipleship_groups" on public.discipleship_groups;
create policy "Portal scoped delete discipleship_groups"
  on public.discipleship_groups for delete to authenticated
  using (
    public.is_senior_pastor()
    or (public.current_portal_role() = 'department_leader' and department = public.current_portal_department())
  );

create table if not exists public.discipleship_students (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.discipleship_groups (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) > 0),
  phone text not null default '',
  gender text not null default 'ወንድ' check (gender in ('ወንድ', 'ሴት')),
  enrolled_date date,
  lesson_progress text not null default '',
  status text not null default 'በመማር ላይ',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null default auth.uid()
);

create index if not exists idx_discipleship_students_group on public.discipleship_students using btree (group_id);

drop trigger if exists set_discipleship_students_updated_at on public.discipleship_students;
create trigger set_discipleship_students_updated_at
  before update on public.discipleship_students
  for each row execute function public.handle_updated_at();

alter table public.discipleship_students enable row level security;

drop policy if exists "Portal scoped view discipleship_students" on public.discipleship_students;
create policy "Portal scoped view discipleship_students"
  on public.discipleship_students for select to authenticated
  using (
    public.is_senior_pastor()
    or exists (
      select 1 from public.discipleship_groups g
      where g.id = group_id
        and public.current_portal_role() = 'department_leader'
        and g.department = public.current_portal_department()
    )
  );

drop policy if exists "Portal scoped insert discipleship_students" on public.discipleship_students;
create policy "Portal scoped insert discipleship_students"
  on public.discipleship_students for insert to authenticated
  with check (
    public.is_senior_pastor()
    or exists (
      select 1 from public.discipleship_groups g
      where g.id = group_id
        and public.current_portal_role() = 'department_leader'
        and g.department = public.current_portal_department()
    )
  );

drop policy if exists "Portal scoped update discipleship_students" on public.discipleship_students;
create policy "Portal scoped update discipleship_students"
  on public.discipleship_students for update to authenticated
  using (
    public.is_senior_pastor()
    or exists (
      select 1 from public.discipleship_groups g
      where g.id = group_id
        and public.current_portal_role() = 'department_leader'
        and g.department = public.current_portal_department()
    )
  )
  with check (
    public.is_senior_pastor()
    or exists (
      select 1 from public.discipleship_groups g
      where g.id = group_id
        and public.current_portal_role() = 'department_leader'
        and g.department = public.current_portal_department()
    )
  );

drop policy if exists "Portal scoped delete discipleship_students" on public.discipleship_students;
create policy "Portal scoped delete discipleship_students"
  on public.discipleship_students for delete to authenticated
  using (
    public.is_senior_pastor()
    or exists (
      select 1 from public.discipleship_groups g
      where g.id = group_id
        and public.current_portal_role() = 'department_leader'
        and g.department = public.current_portal_department()
    )
  );

notify pgrst, 'reload schema';
