-- ============================================================================
-- AMITKODE Community App Store — Supabase Postgres Schema + RLS + Storage
-- Total Cost: ₹0 (100% Free Tier compatible)
-- Run this entire file in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- Extensions
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. ENUMS
-- ============================================================================
do $$ begin
  create type public.user_role as enum ('user', 'developer', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.app_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.bug_status as enum ('open', 'fixed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.reaction_type as enum ('like', 'love', 'fire', 'star', 'sparkles');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_type as enum (
    'app_approved',
    'app_rejected',
    'new_version',
    'bug_report',
    'bug_fixed',
    'new_review'
  );
exception when duplicate_object then null; end $$;

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- User profiles (synced automatically from auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  username text unique not null,
  display_name text not null default 'Community Member',
  avatar_url text,
  bio text not null default '',
  role public.user_role not null default 'user',
  is_developer boolean not null default false,
  developer_badge text, -- e.g. 'Verified Creator', 'Core Contributor'
  website_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9_.-]{3,32}$'),
  constraint bio_length check (char_length(bio) <= 400)
);

-- Apps catalog
create table if not exists public.apps (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  developer_name text not null default 'Community Developer',
  slug text unique not null,
  name text not null,
  tagline text not null default '',
  description text not null,
  category text not null,
  tags text[] not null default '{}',
  icon_url text,
  screenshots text[] not null default '{}',
  current_version text not null default '1.0.0',
  package_name text,
  min_android text not null default '8.0',
  apk_url text,
  apk_storage_path text,
  apk_size_bytes bigint not null default 0,
  external_apk_url text, -- Free alternative for APKs > 50MB (e.g. GitHub Releases)
  changelog text not null default 'Initial release.',
  status public.app_status not null default 'pending',
  rejection_reason text,
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  downloads_count bigint not null default 0,
  rating_avg numeric(3, 2) not null default 0.00,
  rating_count integer not null default 0,
  accent_color text not null default '#2EE59D',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  constraint slug_format check (slug ~ '^[a-z0-9-]{2,64}$'),
  constraint apk_size_limit check (apk_size_bytes >= 0 and apk_size_bytes <= 52428800), -- 50MB free tier cap
  constraint name_length check (char_length(name) between 2 and 60),
  constraint tagline_length check (char_length(tagline) <= 120),
  constraint description_length check (char_length(description) between 10 and 5000)
);

-- Version history per app
create table if not exists public.app_versions (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.apps(id) on delete cascade,
  version text not null,
  changelog text not null default '',
  apk_url text,
  apk_storage_path text,
  apk_size_bytes bigint not null default 0,
  external_apk_url text,
  created_at timestamptz not null default now(),
  constraint unique_app_version unique (app_id, version),
  constraint ver_apk_size_limit check (apk_size_bytes >= 0 and apk_size_bytes <= 52428800)
);

-- Ratings & reviews (one review per user per app, editable)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.apps(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  author_name text not null default 'Community Tester',
  rating integer not null check (rating between 1 and 5),
  title text not null default '',
  body text not null,
  helpful_count integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint review_body_length check (char_length(body) between 3 and 2000),
  constraint unique_user_app_review unique (app_id, user_id)
);

-- Reactions per review (or per app review reaction dock)
create table if not exists public.review_reactions (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction public.reaction_type not null,
  created_at timestamptz not null default now(),
  constraint unique_user_review_reaction unique (review_id, user_id, reaction)
);

-- App-level reaction dock counts / votes
create table if not exists public.app_reactions (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.apps(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction public.reaction_type not null,
  created_at timestamptz not null default now(),
  constraint unique_user_app_reaction unique (app_id, user_id, reaction)
);

-- Helpful votes on reviews
create table if not exists public.review_helpful_votes (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint unique_user_helpful_vote unique (review_id, user_id)
);

-- Bug reports per app
create table if not exists public.bug_reports (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.apps(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  reporter_name text not null default 'Anonymous Tester',
  title text not null,
  description text not null,
  device_info text not null default '',
  app_version text not null default '',
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high', 'critical')),
  status public.bug_status not null default 'open',
  developer_note text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bug_title_len check (char_length(title) between 4 and 140),
  constraint bug_desc_len check (char_length(description) between 10 and 3000)
);

-- Bookmarks / saved apps
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  app_id uuid not null references public.apps(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint unique_user_bookmark unique (user_id, app_id)
);

-- Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  message text not null,
  app_id uuid references public.apps(id) on delete cascade,
  app_slug text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Download events (lightweight rate-limit / spam protection log)
create table if not exists public.download_events (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.apps(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  client_hash text not null default '',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 3. INDEXES
-- ============================================================================
create index if not exists idx_apps_status on public.apps(status);
create index if not exists idx_apps_category on public.apps(category);
create index if not exists idx_apps_featured on public.apps(is_featured) where is_featured = true;
create index if not exists idx_apps_downloads on public.apps(downloads_count desc);
create index if not exists idx_apps_rating on public.apps(rating_avg desc);
create index if not exists idx_apps_created on public.apps(created_at desc);
create index if not exists idx_apps_owner on public.apps(owner_id);
create index if not exists idx_reviews_app on public.reviews(app_id, created_at desc);
create index if not exists idx_bugs_app on public.bug_reports(app_id, status);
create index if not exists idx_bookmarks_user on public.bookmarks(user_id);
create index if not exists idx_notifications_user on public.notifications(user_id, is_read, created_at desc);
create index if not exists idx_download_events_window on public.download_events(app_id, client_hash, created_at desc);

-- ============================================================================
-- 4. HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

-- Updated_at auto-touch
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute procedure public.handle_updated_at();

drop trigger if exists trg_apps_updated on public.apps;
create trigger trg_apps_updated before update on public.apps
  for each row execute procedure public.handle_updated_at();

drop trigger if exists trg_reviews_updated on public.reviews;
create trigger trg_reviews_updated before update on public.reviews
  for each row execute procedure public.handle_updated_at();

drop trigger if exists trg_bugs_updated on public.bug_reports;
create trigger trg_bugs_updated before update on public.bug_reports
  for each row execute procedure public.handle_updated_at();

-- Helper: check if current auth user is an admin
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Auto-create profile on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base_username text;
  final_username text;
begin
  base_username := lower(regexp_replace(
    coalesce(new.raw_user_meta_data->>'user_name', split_part(new.email, '@', 1), 'user'),
    '[^a-z0-9_.-]', '', 'g'
  ));
  if char_length(base_username) < 3 then
    base_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  final_username := left(base_username, 24) || '_' || substr(replace(new.id::text, '-', ''), 1, 5);

  insert into public.profiles (id, email, username, display_name, avatar_url)
  values (
    new.id,
    new.email,
    final_username,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1), 'Community Member'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Recalculate app rating_avg and rating_count when reviews change
create or replace function public.recalc_app_rating()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  target_app uuid;
begin
  target_app := coalesce(new.app_id, old.app_id);
  update public.apps a
  set
    rating_avg = coalesce((select round(avg(r.rating)::numeric, 2) from public.reviews r where r.app_id = target_app), 0),
    rating_count = (select count(*)::integer from public.reviews r where r.app_id = target_app)
  where a.id = target_app;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_recalc_rating on public.reviews;
create trigger trg_recalc_rating
  after insert or update or delete on public.reviews
  for each row execute procedure public.recalc_app_rating();

-- Recalculate helpful_count when votes change
create or replace function public.recalc_review_helpful()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  target_review uuid;
begin
  target_review := coalesce(new.review_id, old.review_id);
  update public.reviews
  set helpful_count = (select count(*)::integer from public.review_helpful_votes v where v.review_id = target_review)
  where id = target_review;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_recalc_helpful on public.review_helpful_votes;
create trigger trg_recalc_helpful
  after insert or delete on public.review_helpful_votes
  for each row execute procedure public.recalc_review_helpful();

-- Atomic download increment with 30-second anti-spam deduplication per client_hash
create or replace function public.increment_download(p_app_id uuid, p_client_hash text default 'anon')
returns bigint language plpgsql security definer set search_path = public as $$
declare
  recent_hits integer;
  new_count bigint;
begin
  if not exists (select 1 from public.apps where id = p_app_id and status = 'approved') then
    raise exception 'App not found or not approved';
  end if;

  select count(*) into recent_hits
  from public.download_events
  where app_id = p_app_id
    and client_hash = left(coalesce(p_client_hash, 'anon'), 64)
    and created_at > now() - interval '30 seconds';

  if recent_hits = 0 then
    insert into public.download_events (app_id, user_id, client_hash)
    values (p_app_id, auth.uid(), left(coalesce(p_client_hash, 'anon'), 64));

    update public.apps
    set downloads_count = downloads_count + 1
    where id = p_app_id
    returning downloads_count into new_count;
  else
    select downloads_count into new_count from public.apps where id = p_app_id;
  end if;

  return new_count;
end;
$$;

-- Trigger: mark user as developer when they publish an app & notify admins? (Owner notified on status change)
create or replace function public.handle_app_status_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.owner_id is not null and old.status is distinct from new.status then
    if new.status = 'approved' then
      new.published_at := coalesce(new.published_at, now());
      update public.profiles
      set is_developer = true,
          developer_badge = coalesce(developer_badge, 'Community Developer')
      where id = new.owner_id;

      insert into public.notifications (user_id, type, title, message, app_id, app_slug)
      values (
        new.owner_id,
        'app_approved',
        'App Approved',
        new.name || ' is now live in the Community App Store.',
        new.id,
        new.slug
      );
    elsif new.status = 'rejected' then
      insert into public.notifications (user_id, type, title, message, app_id, app_slug)
      values (
        new.owner_id,
        'app_rejected',
        'Review Update Required',
        new.name || ' was rejected: ' || coalesce(nullif(new.rejection_reason, ''), 'Please review submission guidelines.'),
        new.id,
        new.slug
      );
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_app_status_change on public.apps;
create trigger trg_app_status_change
  before update on public.apps
  for each row execute procedure public.handle_app_status_change();

-- Trigger: notify bookmarked users when a new version is released
create or replace function public.handle_new_version_notify()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  app_rec record;
begin
  select id, name, slug, status into app_rec from public.apps where id = new.app_id;
  if app_rec.status = 'approved' then
    insert into public.notifications (user_id, type, title, message, app_id, app_slug)
    select b.user_id, 'new_version',
           app_rec.name || ' v' || new.version,
           coalesce(nullif(left(new.changelog, 140), ''), 'A new update is ready to download.'),
           app_rec.id, app_rec.slug
    from public.bookmarks b
    where b.app_id = new.app_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_new_version_notify on public.app_versions;
create trigger trg_new_version_notify
  after insert on public.app_versions
  for each row execute procedure public.handle_new_version_notify();

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.apps enable row level security;
alter table public.app_versions enable row level security;
alter table public.reviews enable row level security;
alter table public.review_reactions enable row level security;
alter table public.app_reactions enable row level security;
alter table public.review_helpful_votes enable row level security;
alter table public.bug_reports enable row level security;
alter table public.bookmarks enable row level security;
alter table public.notifications enable row level security;
alter table public.download_events enable row level security;

-- PROFILES
create policy "Public profiles are readable" on public.profiles
  for select using (true);
create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Users update own profile (not role)" on public.profiles
  for update using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );
create policy "Admins manage all profiles" on public.profiles
  for all using (public.is_admin());

-- APPS
create policy "Public reads approved apps" on public.apps
  for select using (
    status = 'approved'
    or owner_id = auth.uid()
    or public.is_admin()
  );
create policy "Authenticated users submit pending apps" on public.apps
  for insert with check (
    auth.uid() is not null
    and owner_id = auth.uid()
    and (status = 'pending' or public.is_admin())
    and (is_featured = false or public.is_admin())
  );
create policy "Owners edit own apps without self-approving" on public.apps
  for update using (owner_id = auth.uid() or public.is_admin())
  with check (
    public.is_admin()
    or (
      owner_id = auth.uid()
      and status = (select a.status from public.apps a where a.id = id)
      and is_featured = (select a.is_featured from public.apps a where a.id = id)
    )
  );
create policy "Owners delete own apps or admins delete" on public.apps
  for delete using (owner_id = auth.uid() or public.is_admin());

-- APP VERSIONS
create policy "Public reads versions of approved apps" on public.app_versions
  for select using (
    exists (
      select 1 from public.apps a
      where a.id = app_id and (a.status = 'approved' or a.owner_id = auth.uid() or public.is_admin())
    )
  );
create policy "Owners add versions" on public.app_versions
  for insert with check (
    exists (select 1 from public.apps a where a.id = app_id and (a.owner_id = auth.uid() or public.is_admin()))
  );
create policy "Owners delete versions" on public.app_versions
  for delete using (
    exists (select 1 from public.apps a where a.id = app_id and (a.owner_id = auth.uid() or public.is_admin()))
  );

-- REVIEWS
create policy "Public reads reviews" on public.reviews
  for select using (true);
create policy "Auth users create own review" on public.reviews
  for insert with check (auth.uid() is not null and user_id = auth.uid());
create policy "Users edit own review" on public.reviews
  for update using (user_id = auth.uid() or public.is_admin());
create policy "Users delete own review" on public.reviews
  for delete using (user_id = auth.uid() or public.is_admin());

-- REVIEW REACTIONS
create policy "Public reads review reactions" on public.review_reactions for select using (true);
create policy "Auth users manage own review reactions" on public.review_reactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- APP REACTIONS
create policy "Public reads app reactions" on public.app_reactions for select using (true);
create policy "Auth users manage own app reactions" on public.app_reactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- HELPFUL VOTES
create policy "Public reads helpful votes" on public.review_helpful_votes for select using (true);
create policy "Auth users manage own helpful votes" on public.review_helpful_votes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- BUG REPORTS
create policy "App owners, reporters and admins read bugs" on public.bug_reports
  for select using (
    reporter_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.apps a where a.id = app_id and a.owner_id = auth.uid())
  );
create policy "Auth users submit bug reports" on public.bug_reports
  for insert with check (auth.uid() is not null and reporter_id = auth.uid());
create policy "Owners and admins update bug status" on public.bug_reports
  for update using (
    public.is_admin()
    or exists (select 1 from public.apps a where a.id = app_id and a.owner_id = auth.uid())
  );
create policy "Reporters, owners and admins delete bugs" on public.bug_reports
  for delete using (
    reporter_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.apps a where a.id = app_id and a.owner_id = auth.uid())
  );

-- BOOKMARKS
create policy "Users manage own bookmarks" on public.bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- NOTIFICATIONS
create policy "Users read own notifications" on public.notifications
  for select using (auth.uid() = user_id);
create policy "Users mark own notifications read" on public.notifications
  for update using (auth.uid() = user_id);
create policy "Users delete own notifications" on public.notifications
  for delete using (auth.uid() = user_id);

-- DOWNLOAD EVENTS (managed exclusively via increment_download SECURITY DEFINER RPC)
create policy "Admins inspect download events" on public.download_events
  for select using (public.is_admin());

-- ============================================================================
-- 6. STORAGE BUCKETS & POLICIES (Free Tier: 50MB max per file)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('app-icons', 'app-icons', true, 2097152, array['image/png', 'image/jpeg', 'image/webp']),
  ('app-screenshots', 'app-screenshots', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('app-apks', 'app-apks', true, 52428800, array['application/vnd.android.package-archive', 'application/octet-stream', 'application/zip'])
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access for published icons, screenshots, and APKs
create policy "Public read app assets" on storage.objects
  for select using (bucket_id in ('app-icons', 'app-screenshots', 'app-apks'));

-- Authenticated users upload ONLY into their own folder (<user_id>/...)
create policy "Users upload own icons" on storage.objects
  for insert with check (
    bucket_id = 'app-icons'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "Users upload own screenshots" on storage.objects
  for insert with check (
    bucket_id = 'app-screenshots'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "Users upload own apks" on storage.objects
  for insert with check (
    bucket_id = 'app-apks'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users delete own storage files" on storage.objects
  for delete using (
    bucket_id in ('app-icons', 'app-screenshots', 'app-apks')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- 7. HOW TO PROMOTE YOUR FIRST ADMIN
-- ============================================================================
-- After signing in once with your email/Google account, run:
--   update public.profiles set role = 'admin', is_developer = true,
--     developer_badge = 'Store Founder' where email = 'you@example.com';
