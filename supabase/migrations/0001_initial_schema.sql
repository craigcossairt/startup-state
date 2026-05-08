-- Startup State — initial schema
-- Tables: resources, startups, startup_jobs, startup_photos,
--         claim_requests, startup_audit_log
-- Plus enum types, RLS policies, and audit trigger.

-- ---------- enums ----------
do $$ begin
  create type sector_enum as enum (
    'Software','FinTech','BioMedical','Consumer','Manufacturing',
    'Agriculture','Energy','Security','Marketplaces','Other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type stage_enum as enum (
    'Idea','PreSeed','Seed','SeriesA','SeriesB','SeriesC',
    'SeriesDPlus','Bootstrapped'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type employees_enum as enum (
    '1','2-10','11-50','51-200','201-500','501-1K','1K-5K','Undisclosed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type revenue_enum as enum (
    'Pre-revenue','<$1M','$1M-$10M','$10M-$100M','$100M+','Undisclosed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type region_enum as enum (
    'Wasatch Front','Northern Utah','Southern Utah','Rural'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type listing_status_enum as enum ('published','pending','draft');
exception when duplicate_object then null; end $$;

do $$ begin
  create type claim_status_enum as enum ('pending','verified','rejected');
exception when duplicate_object then null; end $$;

-- ---------- tables ----------
create table if not exists resources (
  id bigserial primary key,
  external_id text unique,
  title text not null,
  description text,
  communities text[] default '{}',
  industries text[] default '{}',
  locations text[] default '{}',
  topics text[] default '{}',
  link text,
  email text,
  created_at timestamptz default now()
);

create table if not exists startups (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  name text not null,
  website text,
  linkedin_url text,
  description text,
  full_address text,
  city text,
  region region_enum,
  lat double precision,
  lng double precision,
  sector sector_enum default 'Other',
  stage stage_enum,
  employees_bucket employees_enum default 'Undisclosed',
  revenue_bucket revenue_enum default 'Undisclosed',
  founding_year int,
  is_hiring boolean default false,
  logo_url text,
  status listing_status_enum default 'published',
  claimed_by uuid references auth.users(id) on delete set null,
  claimed_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists startup_jobs (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid references startups(id) on delete cascade,
  title text not null,
  link text,
  posted_at timestamptz default now()
);

create table if not exists startup_photos (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid references startups(id) on delete cascade,
  storage_path text not null,
  caption text,
  position int default 0
);

create table if not exists claim_requests (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid references startups(id) on delete cascade,
  requester_user_id uuid references auth.users(id) on delete set null,
  requester_email text not null,
  requester_domain text not null,
  status claim_status_enum default 'pending',
  created_at timestamptz default now(),
  verified_at timestamptz
);

create table if not exists startup_audit_log (
  id bigserial primary key,
  startup_id uuid references startups(id) on delete set null,
  actor_id uuid references auth.users(id),
  actor_email text,
  before_data jsonb,
  after_data jsonb,
  ip_address text,
  created_at timestamptz default now()
);

-- ---------- triggers ----------
create or replace function fn_startup_audit() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare
  v_email text;
begin
  begin
    select email into v_email from auth.users where id = auth.uid();
  exception when others then v_email := null; end;

  insert into startup_audit_log
    (startup_id, actor_id, actor_email, before_data, after_data)
  values (
    coalesce(new.id, old.id),
    auth.uid(),
    v_email,
    case when tg_op = 'INSERT' then null else to_jsonb(old) end,
    case when tg_op = 'DELETE' then null else to_jsonb(new) end
  );

  return coalesce(new, old);
end $$;

drop trigger if exists trg_startup_audit on startups;
create trigger trg_startup_audit
  after insert or update or delete on startups
  for each row execute function fn_startup_audit();

create or replace function fn_set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_startup_updated_at on startups;
create trigger trg_startup_updated_at
  before update on startups
  for each row execute function fn_set_updated_at();

-- ---------- RLS ----------
alter table resources enable row level security;
alter table startups enable row level security;
alter table startup_jobs enable row level security;
alter table startup_photos enable row level security;
alter table claim_requests enable row level security;
alter table startup_audit_log enable row level security;

-- public read
drop policy if exists resources_public_read on resources;
create policy resources_public_read on resources for select using (true);

drop policy if exists startups_public_read on startups;
create policy startups_public_read on startups for select using (status = 'published');

drop policy if exists jobs_public_read on startup_jobs;
create policy jobs_public_read on startup_jobs for select using (
  exists(select 1 from startups s where s.id = startup_id and s.status = 'published')
);

drop policy if exists photos_public_read on startup_photos;
create policy photos_public_read on startup_photos for select using (
  exists(select 1 from startups s where s.id = startup_id and s.status = 'published')
);

-- claim flow
drop policy if exists claims_insert_anon on claim_requests;
create policy claims_insert_anon on claim_requests for insert with check (true);

drop policy if exists claims_read_own on claim_requests;
create policy claims_read_own on claim_requests for select using (auth.uid() = requester_user_id);

-- claimed startup updates (claimer can update only their claimed startup)
drop policy if exists startups_update_claimed on startups;
create policy startups_update_claimed on startups for update
  using (claimed_by = auth.uid())
  with check (claimed_by = auth.uid());

-- audit log: no anon/authed access; only service role bypasses RLS

-- ---------- indexes ----------
create index if not exists resources_topics_gin on resources using gin (topics);
create index if not exists resources_communities_gin on resources using gin (communities);
create index if not exists resources_industries_gin on resources using gin (industries);
create index if not exists startups_sector_idx on startups (sector);
create index if not exists startups_stage_idx on startups (stage);
create index if not exists startups_region_idx on startups (region);
create index if not exists startups_status_idx on startups (status);
create index if not exists startups_geo_idx on startups (lat, lng);
