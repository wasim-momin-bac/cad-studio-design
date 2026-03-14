create extension if not exists "pgcrypto";

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('admin', 'engineer', 'viewer');
  end if;
  if not exists (select 1 from pg_type where typname = 'task_status') then
    create type public.task_status as enum ('todo', 'in_progress', 'blocked', 'done');
  end if;
  if not exists (select 1 from pg_type where typname = 'simulation_type') then
    create type public.simulation_type as enum ('structural', 'thermal', 'modal', 'motion');
  end if;
  if not exists (select 1 from pg_type where typname = 'file_kind') then
    create type public.file_kind as enum ('model', 'drawing', 'export', 'simulation_result', 'attachment');
  end if;
end $$;

create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique not null,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  name text not null,
  description text not null default '',
  timeline jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  role public.app_role not null default 'viewer',
  can_export boolean not null default false,
  can_comment boolean not null default true,
  created_at timestamptz not null default now(),
  unique (project_id, user_id)
);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  description text not null default '',
  due_date timestamptz,
  created_by uuid not null references public.users (id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  milestone_id uuid references public.milestones (id) on delete set null,
  title text not null,
  description text not null default '',
  assignee_id uuid references public.users (id) on delete set null,
  status public.task_status not null default 'todo',
  priority smallint not null default 2,
  due_date timestamptz,
  created_by uuid not null references public.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.models (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null,
  model_json jsonb not null default '{}'::jsonb,
  parameters jsonb not null default '{}'::jsonb,
  history jsonb not null default '[]'::jsonb,
  created_by uuid not null references public.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assemblies (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null,
  assembly_json jsonb not null default '{}'::jsonb,
  created_by uuid not null references public.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.constraints (
  id uuid primary key default gen_random_uuid(),
  assembly_id uuid not null references public.assemblies (id) on delete cascade,
  constraint_type text not null check (constraint_type in ('mate', 'align', 'distance', 'revolute', 'slider')),
  part_a text not null,
  part_b text not null,
  axis text check (axis in ('x', 'y', 'z')),
  distance numeric(14,4),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  density numeric(12,4) not null,
  tensile_strength numeric(14,4) not null,
  thermal_conductivity numeric(14,4) not null,
  cost_per_kg numeric(12,4) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.simulations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  model_id uuid references public.models (id) on delete set null,
  simulation_type public.simulation_type not null,
  input_json jsonb not null default '{}'::jsonb,
  result_json jsonb not null default '{}'::jsonb,
  status text not null default 'queued',
  created_by uuid not null references public.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.toolpaths (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  model_id uuid references public.models (id) on delete set null,
  machine_type text not null check (machine_type in ('milling', 'turning', 'printing3d')),
  settings jsonb not null default '{}'::jsonb,
  gcode text not null default '',
  created_by uuid not null references public.users (id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  bucket_name text not null,
  object_path text not null,
  file_kind public.file_kind not null,
  metadata jsonb not null default '{}'::jsonb,
  uploaded_by uuid not null references public.users (id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  model_id uuid references public.models (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete cascade,
  author_id uuid not null references public.users (id) on delete restrict,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  model_id uuid references public.models (id) on delete cascade,
  parent_version_id uuid references public.versions (id) on delete set null,
  branch_name text not null default 'main',
  snapshot jsonb not null default '{}'::jsonb,
  created_by uuid not null references public.users (id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  actor_id uuid references public.users (id) on delete set null,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_project_members_project_id on public.project_members (project_id);
create index if not exists idx_tasks_project_id on public.tasks (project_id);
create index if not exists idx_models_project_id on public.models (project_id);
create index if not exists idx_assemblies_project_id on public.assemblies (project_id);
create index if not exists idx_constraints_assembly_id on public.constraints (assembly_id);
create index if not exists idx_simulations_project_id on public.simulations (project_id);
create index if not exists idx_toolpaths_project_id on public.toolpaths (project_id);
create index if not exists idx_versions_project_id on public.versions (project_id);
create index if not exists idx_comments_project_id on public.comments (project_id);

create or replace function public.is_project_member(project_uuid uuid, user_uuid uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.projects p
    left join public.project_members pm on pm.project_id = p.id and pm.user_id = user_uuid
    where p.id = project_uuid and (p.owner_id = user_uuid or pm.user_id is not null)
  );
$$;

create or replace function public.project_role(project_uuid uuid, user_uuid uuid)
returns public.app_role
language sql
stable
as $$
  select coalesce(
    (select 'admin'::public.app_role from public.projects p where p.id = project_uuid and p.owner_id = user_uuid),
    (select pm.role from public.project_members pm where pm.project_id = project_uuid and pm.user_id = user_uuid),
    'viewer'::public.app_role
  );
$$;

alter table public.users enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.models enable row level security;
alter table public.assemblies enable row level security;
alter table public.constraints enable row level security;
alter table public.materials enable row level security;
alter table public.simulations enable row level security;
alter table public.toolpaths enable row level security;
alter table public.files enable row level security;
alter table public.comments enable row level security;
alter table public.versions enable row level security;
alter table public.activity_logs enable row level security;

create policy "users can read own profile"
on public.users
for select
using (auth.uid() = id);

create policy "users can update own profile"
on public.users
for update
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "projects visible to members"
on public.projects
for select
using (public.is_project_member(id, auth.uid()));

create policy "project owner can mutate project"
on public.projects
for all
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

create policy "project members visible"
on public.project_members
for select
using (public.is_project_member(project_id, auth.uid()));

create policy "project admin manages members"
on public.project_members
for all
using (public.project_role(project_id, auth.uid()) = 'admin')
with check (public.project_role(project_id, auth.uid()) = 'admin');

create policy "project resources visible to members"
on public.milestones
for select
using (public.is_project_member(project_id, auth.uid()));
create policy "project resources editable by engineer+"
on public.milestones
for all
using (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'))
with check (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'));

create policy "tasks visible to members"
on public.tasks
for select
using (public.is_project_member(project_id, auth.uid()));
create policy "tasks editable by engineer+"
on public.tasks
for all
using (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'))
with check (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'));

create policy "models visible to members"
on public.models
for select
using (public.is_project_member(project_id, auth.uid()));
create policy "models editable by engineer+"
on public.models
for all
using (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'))
with check (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'));

create policy "assemblies visible to members"
on public.assemblies
for select
using (public.is_project_member(project_id, auth.uid()));
create policy "assemblies editable by engineer+"
on public.assemblies
for all
using (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'))
with check (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'));

create policy "constraints visible to members"
on public.constraints
for select
using (
  exists (
    select 1
    from public.assemblies a
    where a.id = constraints.assembly_id
      and public.is_project_member(a.project_id, auth.uid())
  )
);
create policy "constraints editable by engineer+"
on public.constraints
for all
using (
  exists (
    select 1
    from public.assemblies a
    where a.id = constraints.assembly_id
      and public.project_role(a.project_id, auth.uid()) in ('admin', 'engineer')
  )
)
with check (
  exists (
    select 1
    from public.assemblies a
    where a.id = constraints.assembly_id
      and public.project_role(a.project_id, auth.uid()) in ('admin', 'engineer')
  )
);

create policy "materials readable by authenticated users"
on public.materials
for select
using (auth.role() = 'authenticated');
create policy "materials managed by service role"
on public.materials
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

create policy "simulations visible to members"
on public.simulations
for select
using (public.is_project_member(project_id, auth.uid()));
create policy "simulations editable by engineer+"
on public.simulations
for all
using (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'))
with check (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'));

create policy "toolpaths visible to members"
on public.toolpaths
for select
using (public.is_project_member(project_id, auth.uid()));
create policy "toolpaths editable by engineer+"
on public.toolpaths
for all
using (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'))
with check (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'));

create policy "files visible to members"
on public.files
for select
using (public.is_project_member(project_id, auth.uid()));
create policy "files editable by engineer+"
on public.files
for all
using (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'))
with check (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'));

create policy "comments visible to members"
on public.comments
for select
using (public.is_project_member(project_id, auth.uid()));
create policy "comments insert by members"
on public.comments
for insert
with check (public.is_project_member(project_id, auth.uid()));

create policy "versions visible to members"
on public.versions
for select
using (public.is_project_member(project_id, auth.uid()));
create policy "versions insert by engineer+"
on public.versions
for insert
with check (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'));

create policy "activity logs visible to members"
on public.activity_logs
for select
using (public.is_project_member(project_id, auth.uid()));
create policy "activity logs insert by engineer+"
on public.activity_logs
for insert
with check (public.project_role(project_id, auth.uid()) in ('admin', 'engineer'));

insert into storage.buckets (id, name, public)
values
  ('models', 'models', false),
  ('drawings', 'drawings', false),
  ('exports', 'exports', false),
  ('simulation_results', 'simulation_results', false)
on conflict (id) do nothing;
