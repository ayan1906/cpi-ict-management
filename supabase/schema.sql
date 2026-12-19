-- CPI ICT Club Management - Supabase Schema
-- Run this entire script in Supabase Dashboard -> SQL Editor (safe to re-run)

create extension if not exists pgcrypto;

-- 1. Monthly Donators
create table if not exists public.donors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  amount numeric not null default 0 check (amount >= 0),
  month text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists donors_month_idx on public.donors (month);

-- 2. Committee Members
create table if not exists public.committee_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  member_id text not null default '',
  role text not null default 'Member',
  email text not null default '',
  phone text not null default '',
  address text not null default '',
  status text not null default 'Active',
  avatar_url text not null default '',
  session text not null default '',
  created_at timestamptz not null default now()
);

alter table public.committee_members add column if not exists member_id text not null default '';
alter table public.committee_members add column if not exists address text not null default '';
alter table public.committee_members add column if not exists status text not null default 'Active';
alter table public.committee_members add column if not exists avatar_url text not null default '';

-- 3. Registered Club Members
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  designation text not null default 'General Member',
  student_id text not null default '',
  department text not null default '',
  semester text not null default '',
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  status text not null default 'Active',
  avatar_url text not null default '',
  created_at timestamptz not null default now()
);

alter table public.members add column if not exists designation text not null default 'General Member';
alter table public.members add column if not exists address text not null default '';
alter table public.members add column if not exists status text not null default 'Active';
alter table public.members add column if not exists avatar_url text not null default '';

-- 4. Activities
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default '',
  status text not null default 'planned' check (status in ('planned', 'active', 'ongoing', 'completed', 'cancelled')),
  scheduled_date date,
  actual_date date,
  responsible_person text not null default '',
  description text not null default '',
  created_at timestamptz not null default now()
);

alter table public.activities add column if not exists category text not null default '';
alter table public.activities add column if not exists actual_date date;
alter table public.activities add column if not exists responsible_person text not null default '';

create index if not exists activities_scheduled_date_idx on public.activities (scheduled_date);

-- 5. Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  assigned_to text not null default '',
  task_date date,
  due_date date,
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'completed', 'cancelled')),
  description text not null default '',
  created_at timestamptz not null default now()
);

alter table public.tasks add column if not exists task_date date;
alter table public.tasks add column if not exists priority text not null default 'Medium';
alter table public.tasks add column if not exists description text not null default '';

create index if not exists tasks_due_date_idx on public.tasks (due_date);

-- 6. Finance - Incomes (donation, club_fee, other)
create table if not exists public.finance_incomes (
  id uuid primary key default gen_random_uuid(),
  source text not null default 'other' check (source in ('donation', 'club_fee', 'other')),
  category text not null default 'Other Income',
  title text not null default '',
  amount numeric not null default 0 check (amount >= 0),
  party text not null default '',
  entry_date date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.finance_incomes add column if not exists category text not null default 'Other Income';
alter table public.finance_incomes add column if not exists party text not null default '';

-- 7. Finance - Expenses
create table if not exists public.finance_expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'General',
  title text not null default '',
  amount numeric not null default 0 check (amount >= 0),
  party text not null default '',
  entry_date date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.finance_expenses add column if not exists party text not null default '';

-- 8. Meetings
create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  meeting_date date,
  meeting_type text not null default 'General',
  agenda text not null,
  decisions text not null default '',
  follow_up_tasks text not null default '',
  next_meeting date,
  created_at timestamptz not null default now()
);

create index if not exists meetings_date_idx on public.meetings (meeting_date);

-- 9. Courses
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  course_name text not null,
  trainer text not null default '',
  target_semester text not null default '',
  start_date date,
  end_date date,
  schedule text not null default '',
  fee numeric not null default 0 check (fee >= 0),
  created_at timestamptz not null default now()
);

-- 10. Course Fees
create table if not exists public.course_fees (
  id uuid primary key default gen_random_uuid(),
  student_name text not null,
  course_name text not null,
  fee numeric not null default 0 check (fee >= 0),
  amount_paid numeric not null default 0 check (amount_paid >= 0),
  payment_status text not null default 'Pending' check (payment_status in ('Paid', 'Partial', 'Pending')),
  payment_date date,
  created_at timestamptz not null default now()
);

-- 11. Attendance
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  session_date date not null default current_date,
  course_activity_id text not null default '',
  topic text not null default '',
  member_id text not null default '',
  member_name text not null,
  department text not null default '',
  status text not null default 'Present' check (status in ('Present', 'Absent', 'Late')),
  created_at timestamptz not null default now()
);

create index if not exists attendance_session_date_idx on public.attendance (session_date);

-- 12. Club Settings
create table if not exists public.club_settings (
  id text primary key default 'default',
  club_name text not null default 'CPI ICT Club',
  tagline text not null default 'Club Management',
  session text not null default '2025-2026',
  email text not null default '',
  campus text not null default 'Chattogram Polytechnic Institute',
  updated_at timestamptz not null default now()
);

-- 13. Trainers
create table if not exists public.trainers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  specialty text not null default '',
  trainer_type text not null default 'Internal' check (trainer_type in ('Internal', 'Alumni', 'Guest', 'Industry')),
  organization text not null default '',
  email text not null default '',
  phone text not null default '',
  status text not null default 'Active' check (status in ('Active', 'On Leave', 'Inactive')),
  avatar_url text not null default '',
  bio text not null default '',
  created_at timestamptz not null default now()
);

-- 14. Assets
create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  asset_code text not null default '',
  category text not null default 'Hardware',
  quantity integer not null default 1 check (quantity >= 0),
  unit_value numeric not null default 0 check (unit_value >= 0),
  condition text not null default 'Good' check (condition in ('New', 'Good', 'Fair', 'Needs Repair', 'Damaged')),
  status text not null default 'Available' check (status in ('Available', 'In Use', 'Maintenance', 'Retired')),
  assigned_to text not null default '',
  location text not null default '',
  purchase_date date,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.donors enable row level security;
alter table public.committee_members enable row level security;
alter table public.members enable row level security;
alter table public.activities enable row level security;
alter table public.tasks enable row level security;
alter table public.finance_incomes enable row level security;
alter table public.finance_expenses enable row level security;
alter table public.meetings enable row level security;
alter table public.courses enable row level security;
alter table public.course_fees enable row level security;
alter table public.attendance enable row level security;
alter table public.club_settings enable row level security;
alter table public.trainers enable row level security;
alter table public.assets enable row level security;

-- Open admin policies for initial setup (replace with auth.role() = 'authenticated' once login is added)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'donors',
    'committee_members',
    'members',
    'activities',
    'tasks',
    'finance_incomes',
    'finance_expenses',
    'meetings',
    'courses',
    'course_fees',
    'attendance',
    'club_settings',
    'trainers',
    'assets'
  ]
  loop
    execute format('drop policy if exists "Allow full access on %I" on public.%I', tbl, tbl);
    execute format(
      'create policy "Allow full access on %I" on public.%I for all to anon, authenticated using (true) with check (true)',
      tbl,
      tbl
    );
  end loop;
end $$;

-- Enable Supabase Realtime on all club tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'donors',
    'committee_members',
    'members',
    'activities',
    'tasks',
    'finance_incomes',
    'finance_expenses',
    'meetings',
    'courses',
    'course_fees',
    'attendance',
    'club_settings',
    'trainers',
    'assets'
  ]
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;
