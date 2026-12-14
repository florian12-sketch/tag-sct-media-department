-- TAG - SCT Media Department
-- Run this migration in Supabase SQL Editor as the project owner.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  role text not null default 'member' check (role in ('member','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.units (
  id text primary key,
  name text not null,
  name_sw text not null,
  sort_order int not null unique
);

insert into public.units(id,name,name_sw,sort_order) values
('graphics-photography','Graphics Design & Photography','Ubunifu wa Picha na Upigaji Picha',1),
('video-editing-shooting','Video Editing & Shooting','Uhariri na Upigaji Video',2),
('social-content','Social Media & Content Creation','Mitandao ya Kijamii na Uundaji wa Maudhui',3),
('projection-livestream','Projection & Livestream','Maonesho ya Skrini na Matangazo Mubashara',4),
('website-database','Website & Database Management','Usimamizi wa Tovuti na Hifadhidata',5)
on conflict (id) do update set name=excluded.name,name_sw=excluded.name_sw,sort_order=excluded.sort_order;

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  skills text,
  consent_text text not null,
  consented_at timestamptz not null,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.application_units (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  unit_id text not null references public.units(id),
  level text not null check(level in ('Excellent','Better','Medium','Little')),
  unique(application_id,unit_id)
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  resource_type text not null default 'video',
  file_url text,
  storage_path text,
  published boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.schedule_assignments (
  id uuid primary key default gen_random_uuid(),
  service_date date not null,
  member_id uuid not null references public.profiles(id),
  unit_id text references public.units(id),
  duty_title text not null,
  start_time time,
  notes text,
  published boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  category text not null default 'Announcement',
  media_url text,
  published boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  url text not null,
  active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_activity (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles(id),
  action text not null,
  entity_type text,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin'); $$;

-- Prevent users from changing their own role.
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only an administrator can change account roles';
  end if;
  new.updated_at=now();
  return new;
end; $$;

drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger before update on public.profiles
for each row execute function public.protect_profile_role();

-- Create a profile automatically whenever an auth user is created.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  insert into public.profiles(id,full_name,email,phone)
  values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),new.email,new.phone)
  on conflict(id) do update set email=excluded.email, phone=coalesce(excluded.phone,profiles.phone);
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.units enable row level security;
alter table public.applications enable row level security;
alter table public.application_units enable row level security;
alter table public.resources enable row level security;
alter table public.schedule_assignments enable row level security;
alter table public.announcements enable row level security;
alter table public.social_links enable row level security;
alter table public.admin_activity enable row level security;

create policy "Profiles readable by owner or admin" on public.profiles for select to authenticated
using(id=auth.uid() or public.is_admin());
create policy "Users create own profile" on public.profiles for insert to authenticated
with check(id=auth.uid() and role='member');
create policy "Users update own profile" on public.profiles for update to authenticated
using(id=auth.uid() or public.is_admin()) with check(id=auth.uid() or public.is_admin());

create policy "Units visible to everyone" on public.units for select to anon,authenticated using(true);
create policy "Admins manage units" on public.units for all to authenticated using(public.is_admin()) with check(public.is_admin());

create policy "Users view own applications or admin all" on public.applications for select to authenticated
using(user_id=auth.uid() or public.is_admin());
create policy "Users submit own application" on public.applications for insert to authenticated
with check(user_id=auth.uid() and status='pending');
create policy "Users update own pending application or admin" on public.applications for update to authenticated
using((user_id=auth.uid() and status in ('pending','rejected')) or public.is_admin())
with check((user_id=auth.uid() and status='pending') or public.is_admin());
create policy "Admins delete applications" on public.applications for delete to authenticated using(public.is_admin());

create policy "Application units owner or admin read" on public.application_units for select to authenticated
using(exists(select 1 from public.applications a where a.id=application_id and (a.user_id=auth.uid() or public.is_admin())));
create policy "Users add units to own pending application" on public.application_units for insert to authenticated
with check(exists(select 1 from public.applications a where a.id=application_id and a.user_id=auth.uid() and a.status='pending'));
create policy "Users edit own application units or admin" on public.application_units for delete to authenticated
using(exists(select 1 from public.applications a where a.id=application_id and (a.user_id=auth.uid() or public.is_admin())));
create policy "Admins manage application units" on public.application_units for all to authenticated
using(public.is_admin()) with check(public.is_admin());

create policy "Published resources public" on public.resources for select to anon,authenticated using(published=true or public.is_admin());
create policy "Admins manage resources" on public.resources for all to authenticated using(public.is_admin()) with check(public.is_admin());

create policy "Published schedules public" on public.schedule_assignments for select to anon,authenticated using(published=true or public.is_admin());
create policy "Admins manage schedules" on public.schedule_assignments for all to authenticated using(public.is_admin()) with check(public.is_admin());

create policy "Published announcements public" on public.announcements for select to anon,authenticated using(published=true or public.is_admin());
create policy "Admins manage announcements" on public.announcements for all to authenticated using(public.is_admin()) with check(public.is_admin());

create policy "Active social links public" on public.social_links for select to anon,authenticated using(active=true or public.is_admin());
create policy "Admins manage social links" on public.social_links for all to authenticated using(public.is_admin()) with check(public.is_admin());

create policy "Admins read activity" on public.admin_activity for select to authenticated using(public.is_admin());
create policy "Admins add activity" on public.admin_activity for insert to authenticated with check(public.is_admin());

-- Storage buckets for member learning materials and public media.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values
('media-learning','media-learning',false,524288000,array['video/mp4','video/webm','application/pdf','image/jpeg','image/png','application/zip']),
('public-media','public-media',true,524288000,array['video/mp4','video/webm','image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;

create policy "Admins upload learning files" on storage.objects for insert to authenticated
with check(bucket_id='media-learning' and public.is_admin());
create policy "Approved members read learning files" on storage.objects for select to authenticated
using(bucket_id='media-learning' and (public.is_admin() or exists(select 1 from public.applications a where a.user_id=auth.uid() and a.status='approved')));
create policy "Admins update learning files" on storage.objects for update to authenticated
using(bucket_id='media-learning' and public.is_admin()) with check(bucket_id='media-learning' and public.is_admin());
create policy "Admins delete learning files" on storage.objects for delete to authenticated
using(bucket_id='media-learning' and public.is_admin());
create policy "Public media readable" on storage.objects for select to anon,authenticated using(bucket_id='public-media');
create policy "Admins upload public media" on storage.objects for insert to authenticated
with check(bucket_id='public-media' and public.is_admin());
create policy "Admins update public media" on storage.objects for update to authenticated
using(bucket_id='public-media' and public.is_admin()) with check(bucket_id='public-media' and public.is_admin());
create policy "Admins delete public media" on storage.objects for delete to authenticated
using(bucket_id='public-media' and public.is_admin());

-- IMPORTANT: after your first account has been created and email-confirmed,
-- promote that account once from the Supabase SQL Editor:
-- update public.profiles set role='admin' where email='YOUR_ADMIN_EMAIL';
-- Do not expose the service-role key in browser code.
