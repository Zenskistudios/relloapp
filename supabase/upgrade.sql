-- RELLO upgrade: everything the new app needs, plus posting limits and moderation.
-- Run once, after schema.sql and photos.sql: SQL Editor > New query > paste > Run.
-- It runs as one transaction, so if anything fails nothing is half-changed.
--
-- It only ADDS to the database. No table, column, post, account or photo is
-- removed, and the earlier version of the app keeps working while it is live.
--
-- Do not also run the older safety.sql: this script contains those rules.

begin;

create extension if not exists unaccent with schema extensions;

-- ===========================================================================
-- A schema the Data API does not expose. App roles may call a few helper
-- functions in it; they cannot read its tables.
-- ===========================================================================

create schema private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;

-- When each person did something limited. Kept apart from the rows themselves,
-- so deleting a post does not give the allowance back.
create table private.action_log (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  kind       text not null,
  created_at timestamptz not null default now()
);
create index action_log_idx on private.action_log (user_id, kind, created_at);

-- People who may no longer post, comment, upload or report.
create table private.blocked_users (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  reason     text not null default '',
  blocked_at timestamptz not null default now()
);

-- A copy of anything reported or hidden that is later deleted, so that deleting
-- a post or an account does not erase a complaint. Only you can read it.
create table private.removed_content (
  content_id    uuid primary key,
  kind          text not null,
  author_id     uuid not null,
  author_handle text not null,
  words         text not null,
  file          text,
  hidden_at     timestamptz,
  reports       jsonb not null,
  removed_at    timestamptz not null default now()
);

alter table private.action_log      enable row level security;
alter table private.blocked_users   enable row level security;
alter table private.removed_content enable row level security;
revoke all on private.action_log, private.blocked_users, private.removed_content
  from public, anon, authenticated;

-- ===========================================================================
-- Tables: new columns
-- ===========================================================================

alter table public.profiles add column avatar_path text;
alter table public.profiles add column cover_path text;

alter table public.profiles add constraint profiles_avatar_path_check
  check (avatar_path ~ ('^' || id::text || '/[0-9a-f-]{36}[.](jpg|png|webp|gif)$'));
alter table public.profiles add constraint profiles_cover_path_check
  check (cover_path ~ ('^' || id::text || '/[0-9a-f-]{36}[.](jpg|png|webp|gif)$'));
alter table public.profiles add constraint profiles_handle_reserved check (
  handle not in ('rello', 'admin', 'support', 'moderator', 'official', 'help'));

alter table public.posts add column headline text not null default ''
  check (char_length(headline) <= 100);
alter table public.posts add column media_path text;
alter table public.posts add column media_kind text check (media_kind in ('image', 'video'));
alter table public.posts add column media_alt text not null default ''
  check (char_length(media_alt) <= 200);
alter table public.posts add column edited_at timestamptz;

alter table public.posts add constraint posts_media_path_check check (
  media_path ~ ('^' || author_id::text || '/[0-9a-f-]{36}[.](jpg|png|webp|gif|mp4|webm|mov)$'));
alter table public.posts add constraint posts_media_whole_check
  check ((media_path is null) = (media_kind is null));
alter table public.posts add constraint posts_media_path_key unique (media_path);
-- One file per post, so the old and new apps can never show different ones.
alter table public.posts add constraint posts_one_media_check
  check (image_path is null or media_path is null);

-- Posts may now be up to 1000 characters.
alter table public.posts drop constraint posts_body_check;
alter table public.posts add constraint posts_body_check check (
  char_length(body) <= 1000
  and (body ~ '[^[:space:]]' or image_path is not null or media_path is not null));

-- ===========================================================================
-- Tables: new
-- ===========================================================================

-- Private to each person.
create table public.settings (
  user_id               uuid primary key default auth.uid()
                          references public.profiles (id) on delete cascade,
  default_location      text not null default '' check (char_length(default_location) <= 80),
  show_location         boolean not null default true,
  -- Holds the person's location while they have chosen not to show it.
  hidden_location       text not null default '' check (char_length(hidden_location) <= 80),
  show_reposts          boolean not null default true,
  allow_comments        boolean not null default true,
  notify_likes          boolean not null default true,
  notify_comments       boolean not null default true,
  notify_reposts        boolean not null default true,
  notifications_read_at timestamptz
);

create table public.reposts (
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  post_id    uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index reposts_post_idx on public.reposts (post_id);

create table public.stories (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null default '' check (char_length(body) <= 200),
  category   text not null check (
               category in ('safety', 'traffic', 'power', 'weather', 'notice', 'other')),
  location   text not null default '' check (char_length(location) <= 80),
  media_path text unique,
  media_kind text check (media_kind in ('image', 'video')),
  media_alt  text not null default '' check (char_length(media_alt) <= 200),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  hidden_at  timestamptz,
  constraint stories_media_path_check check (
    media_path ~ ('^' || author_id::text || '/[0-9a-f-]{36}[.](jpg|png|webp|gif|mp4|webm|mov)$')),
  constraint stories_media_whole_check check ((media_path is null) = (media_kind is null)),
  constraint stories_content_check check (body ~ '[^[:space:]]' or media_path is not null)
);
create index stories_live_idx on public.stories (expires_at);
create index stories_author_idx on public.stories (author_id, created_at);

create table public.story_views (
  user_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  story_id uuid not null references public.stories (id) on delete cascade,
  primary key (user_id, story_id)
);
create index story_views_story_idx on public.story_views (story_id);

alter table public.reports alter column post_id drop not null;
alter table public.reports add column story_id uuid references public.stories (id) on delete cascade;
alter table public.reports add column details text not null default ''
  check (char_length(details) <= 500);
-- What the content said when it was reported, in case it is edited afterwards.
alter table public.reports add column snapshot text not null default '';
-- Set from the dashboard once you have dealt with a report.
alter table public.reports add column reviewed_at timestamptz;
alter table public.reports add constraint reports_one_target
  check (num_nonnulls(post_id, story_id) = 1);
alter table public.reports add constraint reports_story_reporter_key unique (story_id, reporter_id);
create index reports_reporter_idx on public.reports (reporter_id, created_at);

create index comments_author_idx on public.comments (author_id);
create index bookmarks_post_idx on public.bookmarks (post_id);
create index reactions_user_idx on public.reactions (user_id);

-- ===========================================================================
-- Private helpers. SECURITY DEFINER ones read what the caller may not, and each
-- gives back only a yes/no or a number.
-- ===========================================================================

create function private.is_blocked()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from private.blocked_users b where b.user_id = (select auth.uid()))
$$;

create function private.allows_comments(author uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((select s.allow_comments from public.settings s where s.user_id = author), true)
$$;

create function private.shows_reposts(person uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((select s.show_reposts from public.settings s where s.user_id = person), true)
$$;

create function private.repost_count(post uuid)
returns bigint language sql stable security definer set search_path = ''
as $$
  select count(*) from public.reposts r
  join public.posts p on p.id = r.post_id and p.hidden_at is null
  where r.post_id = post
$$;

create function private.has_open_report(story uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.reports r
                 where r.story_id = story and r.reviewed_at is null)
$$;

-- Used by triggers below. Only people using the app are limited, not you.
create function private.limit_action()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  me      uuid := auth.uid();
  action  text := tg_argv[0];
  short   int  := tg_argv[1]::int;   -- in 10 minutes
  daily   int  := tg_argv[2]::int;   -- in 24 hours
begin
  if me is null then
    return new;
  end if;

  if private.is_blocked() then
    raise exception using message = 'Your account has been blocked from posting.',
      detail = 'forbidden';
  end if;

  -- One at a time per person, so two requests cannot slip past together.
  perform pg_advisory_xact_lock(hashtextextended(action || ':' || me::text, 0));

  delete from private.action_log
  where user_id = me and created_at <= now() - interval '24 hours';
  -- Copies of removed content are kept for a year, as the privacy page says.
  delete from private.removed_content where removed_at <= now() - interval '12 months';

  if (select count(*) from private.action_log l
      where l.user_id = me and l.kind = action
        and l.created_at > now() - interval '10 minutes') >= short then
    raise exception using
      message = 'You are going too fast. Wait a few minutes and try again.', detail = 'invalid';
  end if;

  if (select count(*) from private.action_log l
      where l.user_id = me and l.kind = action) >= daily then
    raise exception using
      message = 'You have reached today’s limit. Try again tomorrow.', detail = 'invalid';
  end if;

  insert into private.action_log (user_id, kind) values (me, action);
  return new;
end;
$$;

create trigger posts_limit before insert on public.posts
  for each row execute function private.limit_action('post', '3', '10');
create trigger comments_limit before insert on public.comments
  for each row execute function private.limit_action('comment', '15', '100');
create trigger stories_limit before insert on public.stories
  for each row execute function private.limit_action('story', '5', '20');

create function private.mark_edited()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if (new.headline, new.body, new.category, new.location, new.media_path, new.image_path)
     is distinct from
     (old.headline, old.body, old.category, old.location, old.media_path, old.image_path) then
    new.edited_at := now();
  end if;
  return new;
end;
$$;

create trigger posts_edited before update on public.posts
  for each row execute function private.mark_edited();

create function private.guard_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  -- Removing your location stays possible, so that a block cannot expose it.
  if auth.uid() is not null and private.is_blocked()
     and not (new.location = ''
              and to_jsonb(new) - 'location' = to_jsonb(old) - 'location') then
    raise exception using message = 'Your account has been blocked.', detail = 'forbidden';
  end if;
  return new;
end;
$$;

create trigger profiles_guard before update on public.profiles
  for each row execute function private.guard_profile();

-- Fills in the snapshot and stops floods of reports.
create function private.prepare_report()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if new.post_id is not null then
    select concat_ws(' | ', nullif(p.headline, ''), p.body,
                     coalesce(p.media_path, p.image_path))
      into new.snapshot from public.posts p where p.id = new.post_id;
  else
    select concat_ws(' | ', s.body, s.media_path)
      into new.snapshot from public.stories s where s.id = new.story_id;
  end if;
  new.snapshot := coalesce(new.snapshot, '');

  if me is null then
    return new;
  end if;
  if private.is_blocked() then
    raise exception using message = 'Your account has been blocked.', detail = 'forbidden';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('report:' || me::text, 0));
  if (select count(*) from public.reports r
      where r.reporter_id = me and r.created_at > now() - interval '24 hours') >= 20 then
    raise exception using
      message = 'You have made too many reports today. Email us if it is urgent.',
      detail = 'invalid';
  end if;
  return new;
end;
$$;

create trigger reports_prepare before insert on public.reports
  for each row execute function private.prepare_report();

-- ===========================================================================
-- Keeping a record of what is deleted after it was reported or hidden.
-- ===========================================================================

create function private.record_post(p public.posts)
returns void language sql security definer set search_path = ''
as $$
  insert into private.removed_content
    (content_id, kind, author_id, author_handle, words, file, hidden_at, reports)
  select p.id, 'post', p.author_id,
    coalesce((select a.handle from public.profiles a where a.id = p.author_id), ''),
    concat_ws(' | ', nullif(p.headline, ''), p.body),
    coalesce(p.media_path, p.image_path), p.hidden_at,
    coalesce((select jsonb_agg(jsonb_build_object(
                  'reason', r.reason, 'details', r.details, 'at', r.created_at,
                  'words', r.snapshot) order by r.created_at)
              from public.reports r where r.post_id = p.id), '[]')
  where p.hidden_at is not null
     or exists (select 1 from public.reports r
                where r.post_id = p.id
                  and (r.reviewed_at is null or r.reviewed_at < p.edited_at))
  on conflict (content_id) do nothing
$$;

create function private.record_story(s public.stories)
returns void language sql security definer set search_path = ''
as $$
  insert into private.removed_content
    (content_id, kind, author_id, author_handle, words, file, hidden_at, reports)
  select s.id, 'story', s.author_id,
    coalesce((select a.handle from public.profiles a where a.id = s.author_id), ''),
    s.body, s.media_path, s.hidden_at,
    coalesce((select jsonb_agg(jsonb_build_object(
                  'reason', r.reason, 'details', r.details, 'at', r.created_at,
                  'words', r.snapshot) order by r.created_at)
              from public.reports r where r.story_id = s.id), '[]')
  where s.hidden_at is not null
     or exists (select 1 from public.reports r
                where r.story_id = s.id and r.reviewed_at is null)
  on conflict (content_id) do nothing
$$;

create function private.before_post_delete()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  perform private.record_post(old);
  return old;
end;
$$;

create function private.before_story_delete()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  perform private.record_story(old);
  return old;
end;
$$;

-- When an account goes, record its content while the username is still known.
create function private.before_profile_delete()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  perform private.record_post(p) from public.posts p where p.author_id = old.id;
  perform private.record_story(s) from public.stories s where s.author_id = old.id;
  return old;
end;
$$;

create trigger posts_record before delete on public.posts
  for each row execute function private.before_post_delete();
create trigger stories_record before delete on public.stories
  for each row execute function private.before_story_delete();
create trigger profiles_record before delete on public.profiles
  for each row execute function private.before_profile_delete();

-- ===========================================================================
-- New accounts. A username chosen at sign-up is used if it is free; otherwise
-- one is made from the person's name, never from their email address.
-- ===========================================================================

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  full_name text;
  wanted    text;
  base      text;
begin
  full_name := left(btrim(coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    'RELLO member')), 60);

  wanted := lower(btrim(coalesce(new.raw_user_meta_data ->> 'username', '')));
  if wanted ~ '^[a-z0-9_]{3,30}$'
     and wanted not in ('rello', 'admin', 'support', 'moderator', 'official', 'help') then
    insert into public.profiles (id, handle, display_name)
    values (new.id, wanted, full_name)
    on conflict (handle) do nothing;
    if found then
      return new;
    end if;
  end if;

  base := btrim(regexp_replace(lower(full_name), '[^a-z0-9]+', '_', 'g'), '_');
  base := left(coalesce(nullif(base, ''), 'member'), 20);

  insert into public.profiles (id, handle, display_name)
  values (new.id, base || '_' || left(replace(gen_random_uuid()::text, '-', ''), 8), full_name);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create function private.delete_account()
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception using message = 'Sign in to do that.', detail = 'not-signed-in';
  end if;
  -- Otherwise closing the account would be a way round a block.
  if private.is_blocked() then
    raise exception using
      message = 'This account is blocked. Email us to have it removed.', detail = 'forbidden';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

-- ===========================================================================
-- Files
-- ===========================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array[
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm', 'video/quicktime']);

-- A file that a post, story or profile still shows. It cannot be removed, so it
-- cannot be swapped for another one, and the file of anything you hide is kept.
create function private.file_in_use(path text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.posts p
                 where p.image_path = path or p.media_path = path)
      or exists (select 1 from public.stories s where s.media_path = path)
      or exists (select 1 from public.profiles f
                 where f.avatar_path = path or f.cover_path = path)
$$;

-- New files: only from an existing account that is not blocked, no name already
-- in use, and no more than 20 a day across both buckets.
create function private.may_upload(path text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles me where me.id = (select auth.uid()))
     and not private.is_blocked()
     and not private.file_in_use(path)
     and (select count(*) from storage.objects o
          where o.bucket_id in ('media', 'post-photos')
            and o.name like (select auth.uid())::text || '/%'
            and o.created_at > now() - interval '24 hours') < 20
$$;

-- A sign-in left over from a deleted account can remove nothing.
create function private.may_delete(path text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles me where me.id = (select auth.uid()))
     and not private.file_in_use(path)
$$;

drop policy "upload photos to your own folder" on storage.objects;
create policy "upload photos to your own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'post-photos'
    and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}[.]jpg$')
    and private.may_upload(name));

drop policy "delete your own photo files" on storage.objects;
create policy "delete your own photo files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'post-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.may_delete(name));

create policy "upload media to your own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'media'
    and name ~ ('^' || (select auth.uid())::text
                || '/[0-9a-f-]{36}[.](jpg|png|webp|gif|mp4|webm|mov)$')
    and private.may_upload(name));

create policy "find your own media files"
  on storage.objects for select to authenticated
  using (bucket_id = 'media'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "delete your own media files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.may_delete(name));

-- ===========================================================================
-- Permissions: which tables and columns, then which rows.
-- ===========================================================================

revoke all on public.settings, public.reposts, public.stories, public.story_views
  from anon, authenticated;
grant all on public.settings, public.reposts, public.stories, public.story_views
  to service_role;

grant select, insert, update on public.settings to authenticated;

grant select on public.reposts, public.stories to anon, authenticated;
grant insert (post_id), delete on public.reposts to authenticated;
grant insert (body, category, location, media_path, media_kind, media_alt), delete
  on public.stories to authenticated;

grant select on public.story_views to authenticated;
grant insert (story_id) on public.story_views to authenticated;

grant insert (headline, media_path, media_kind, media_alt) on public.posts to authenticated;
grant update (headline, body, category, location, image_path, media_path, media_kind, media_alt)
  on public.posts to authenticated;

grant update (avatar_path, cover_path) on public.profiles to authenticated;

grant insert (story_id, details) on public.reports to authenticated;
grant select on public.reports to authenticated;

alter table public.settings    enable row level security;
alter table public.reposts     enable row level security;
alter table public.stories     enable row level security;
alter table public.story_views enable row level security;

create policy "your own settings"
  on public.settings for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "see reposts you are allowed to"
  on public.reposts for select
  using (
    (select auth.uid()) = user_id
    -- The posts rules apply inside this, so hidden posts are left out.
    or exists (select 1 from public.posts p
               where p.id = post_id
                 and (p.author_id = (select auth.uid())
                      or private.shows_reposts(reposts.user_id))));

-- You cannot repost your own post.
create policy "repost as yourself"
  on public.reposts for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and not private.is_blocked()
    and exists (select 1 from public.posts p
                where p.id = post_id and p.author_id <> (select auth.uid())));

create policy "undo your own reposts"
  on public.reposts for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "live stories are public"
  on public.stories for select
  using ((hidden_at is null and expires_at > now()) or (select auth.uid()) = author_id);

create policy "add stories as yourself"
  on public.stories for insert to authenticated
  with check ((select auth.uid()) = author_id);

create policy "delete your own stories"
  on public.stories for delete to authenticated
  using ((select auth.uid()) = author_id and hidden_at is null);

create policy "your own story views"
  on public.story_views for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "mark stories you can see"
  on public.story_views for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.stories s where s.id = story_id));

create policy "edit your own posts"
  on public.posts for update to authenticated
  using ((select auth.uid()) = author_id and hidden_at is null)
  with check ((select auth.uid()) = author_id and hidden_at is null
              and not private.is_blocked());

-- A hidden post cannot be deleted by its author.
drop policy "delete your own posts" on public.posts;
create policy "delete your own posts"
  on public.posts for delete to authenticated
  using ((select auth.uid()) = author_id and hidden_at is null);

drop policy "comment as yourself where comments are on" on public.comments;
create policy "comment as yourself where comments are on"
  on public.comments for insert to authenticated
  with check (
    (select auth.uid()) = author_id
    and exists (
      select 1 from public.posts p
      where p.id = post_id
        and (p.author_id = (select auth.uid())
             or (p.comments_enabled and private.allows_comments(p.author_id)))));

-- The writer of a post may also remove comments under it.
drop policy "delete your own comments" on public.comments;
create policy "delete your own comments"
  on public.comments for delete to authenticated
  using (
    (select auth.uid()) = author_id
    or exists (select 1 from public.posts p
               where p.id = post_id and p.author_id = (select auth.uid())));

create policy "see your own reports"
  on public.reports for select to authenticated
  using ((select auth.uid()) = reporter_id);

drop policy "report visible posts" on public.reports;
create policy "report other people's content"
  on public.reports for insert to authenticated
  with check (
    (select auth.uid()) = reporter_id
    and (
      exists (select 1 from public.posts p
              where p.id = post_id and p.author_id <> (select auth.uid()))
      or exists (select 1 from public.stories s
                 where s.id = story_id and s.author_id <> (select auth.uid()))));

-- ===========================================================================
-- Shapes the app reads. These run with the caller's own permissions, so the
-- rules above decide what they can see.
-- ===========================================================================

create function private.category_id(label text)
returns text language sql immutable set search_path = ''
as $$
  select case label
    when 'Safety / Crime' then 'safety'  when 'Traffic / Roads' then 'traffic'
    when 'Power / Water' then 'power'    when 'Weather / Flood' then 'weather'
    when 'Community Notice' then 'notice' else 'other' end
$$;

create function private.category_label(id text)
returns text language sql immutable set search_path = ''
as $$
  select case id
    when 'safety' then 'Safety / Crime'  when 'traffic' then 'Traffic / Roads'
    when 'power' then 'Power / Water'    when 'weather' then 'Weather / Flood'
    when 'notice' then 'Community Notice' when 'other' then 'Other' end
$$;

create function private.media(bucket text, path text, kind text, alt text)
returns jsonb language sql immutable set search_path = ''
as $$
  select case when path is null then null else jsonb_build_object(
    'kind', kind, 'src', 'media:' || bucket || '/' || path, 'alt', alt) end
$$;

-- Your own location even while it is hidden from others. (plpgsql, so signed-out
-- visitors never touch the settings table.)
create function private.location_for(f public.profiles)
returns text language plpgsql stable set search_path = ''
as $$
declare
  hidden text;
begin
  if auth.uid() = f.id then
    select s.hidden_location into hidden from public.settings s
    where s.user_id = f.id and not s.show_location;
  end if;
  return coalesce(hidden, f.location);
end;
$$;

create function private.has_bookmark(post uuid)
returns boolean language plpgsql stable set search_path = ''
as $$
begin
  return exists (select 1 from public.bookmarks b
                 where b.post_id = post and b.user_id = auth.uid());
end;
$$;

create function private.has_seen(story uuid)
returns boolean language plpgsql stable set search_path = ''
as $$
begin
  return exists (select 1 from public.story_views v
                 where v.story_id = story and v.user_id = auth.uid());
end;
$$;

create function private.person(f public.profiles)
returns jsonb language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'id', f.id,
    'username', f.handle,
    'displayName', f.display_name,
    'bio', f.bio,
    'location', nullif(private.location_for(f), ''),
    'avatar', private.media('media', f.avatar_path, 'image', ''),
    'cover', private.media('media', f.cover_path, 'image', ''),
    'joinedAt', f.created_at,
    'isSample', false)
$$;

create function private.post(p public.posts)
returns jsonb language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'authorId', p.author_id,
    'headline', p.headline,
    'body', p.body,
    'category', private.category_id(p.category),
    'location', nullif(p.location, ''),
    'media', coalesce(
      private.media('media', p.media_path, p.media_kind, p.media_alt),
      private.media('post-photos', p.image_path, 'image', '')),
    'createdAt', p.created_at,
    'editedAt', p.edited_at,
    'author', (select private.person(f) from public.profiles f where f.id = p.author_id),
    'counts', jsonb_build_object(
      'likes', (select count(*) from public.reactions r
                where r.post_id = p.id and r.kind = 'like'),
      'comments', (select count(*) from public.comments c where c.post_id = p.id),
      'reposts', private.repost_count(p.id)),
    'viewer', jsonb_build_object(
      'liked', exists (select 1 from public.reactions r
                       where r.post_id = p.id and r.kind = 'like'
                         and r.user_id = (select auth.uid())),
      -- A signed-out caller has no permission on bookmarks at all.
      'bookmarked', case when (select auth.uid()) is null then false else
                      private.has_bookmark(p.id) end,
      'reposted', exists (select 1 from public.reposts r
                          where r.post_id = p.id and r.user_id = (select auth.uid())),
      'isAuthor', coalesce(p.author_id = (select auth.uid()), false)),
    'allowsComments', coalesce(p.author_id = (select auth.uid()), false)
                      or (p.comments_enabled and private.allows_comments(p.author_id)))
$$;

create function private.fold(value text)
returns text language sql stable set search_path = ''
as $$ select lower(extensions.unaccent(coalesce(value, ''))) $$;

-- True when every word of the query appears somewhere in the text.
create function private.matches(query text, haystack text)
returns boolean language sql stable set search_path = ''
as $$
  select not exists (
    select 1
    from regexp_split_to_table(private.fold(query), '\s+') as word
    where ltrim(word, '@') <> ''
      and position(ltrim(word, '@') in private.fold(haystack)) = 0)
$$;

create function private.require_user()
returns uuid language plpgsql stable set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception using message = 'Sign in to do that.', detail = 'not-signed-in';
  end if;
  return auth.uid();
end;
$$;

create function private.fail(code text, message text, field text default '')
returns void language plpgsql set search_path = ''
as $$
begin
  raise exception using message = message, detail = code, hint = field;
end;
$$;

-- ===========================================================================
-- What the app calls. All run with the caller's permissions.
-- ===========================================================================

create function public.app_viewer()
returns jsonb language sql stable set search_path = ''
as $$
  select jsonb_build_object('user', private.person(f), 'email', coalesce(auth.jwt() ->> 'email', ''))
  from public.profiles f where f.id = (select auth.uid())
$$;

create function public.app_username_available(p_username text)
returns boolean language sql stable set search_path = ''
as $$
  select p_username not in ('rello', 'admin', 'support', 'moderator', 'official', 'help')
     and not exists (select 1 from public.profiles f
                     where f.handle = p_username
                       and f.id is distinct from (select auth.uid()))
$$;

create function public.app_profile(p_username text)
returns jsonb language sql stable set search_path = ''
as $$
  select private.person(f) || jsonb_build_object(
    'postCount', (select count(*) from public.posts p where p.author_id = f.id),
    'isViewer', coalesce(f.id = (select auth.uid()), false))
  from public.profiles f where f.handle = p_username
$$;

create function public.app_search_people(p_query text)
returns jsonb language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(private.person(x.f) order by (x.f).display_name), '[]')
  from (
    select f from public.profiles f
    where btrim(p_query) <> ''
      and private.matches(left(p_query, 100),
            concat_ws(' ', f.display_name, f.handle, f.location))
    order by f.display_name
    limit 30
  ) x
$$;

create function public.app_posts(
  p_category text default null,
  p_location text default null,
  p_query text default null,
  p_bookmarked_only boolean default false)
returns jsonb language plpgsql stable set search_path = ''
as $$
declare
  result jsonb;
begin
  if p_bookmarked_only and auth.uid() is null then
    return '[]';
  end if;

  select coalesce(jsonb_agg(private.post(x.p) order by (x.p).created_at desc, (x.p).id desc), '[]')
  into result
  from (
    select p from public.posts p
    join public.profiles f on f.id = p.author_id
    where (p_category is null or p.category = private.category_label(p_category))
      and (p_location is null or p.location = p_location
           or right(p.location, char_length(p_location) + 2) = ', ' || p_location)
      and (not p_bookmarked_only or private.has_bookmark(p.id))
      and (coalesce(btrim(p_query), '') = '' or private.matches(left(p_query, 100),
             concat_ws(' ', p.headline, p.body, p.location, f.display_name, f.handle, p.category)))
    order by p.created_at desc, p.id desc
    limit 100
  ) x;
  return result;
end;
$$;

create function public.app_post(p_id uuid)
returns jsonb language sql stable set search_path = ''
as $$ select private.post(p) from public.posts p where p.id = p_id $$;

create function public.app_profile_feed(p_user uuid)
returns jsonb language sql stable set search_path = ''
as $$
  with rows as (
    select p, null::timestamptz as reposted_at, p.created_at as at
    from public.posts p where p.author_id = p_user
    union all
    select p, r.created_at, r.created_at
    from public.reposts r join public.posts p on p.id = r.post_id
    -- The post's author can see a repost in notifications, but it must not
    -- show on a profile whose owner hides reposts.
    where r.user_id = p_user
      and (p_user = (select auth.uid()) or private.shows_reposts(p_user))
  ), newest as (
    select * from rows order by at desc limit 100
  )
  select coalesce(jsonb_agg(
    jsonb_build_object('post', private.post(n.p), 'repostedAt', n.reposted_at)
    order by n.at desc), '[]')
  from newest n
$$;

create function public.app_update_profile(
  p_display_name text, p_username text, p_bio text, p_location text,
  p_avatar_change text, p_avatar_path text,
  p_cover_change text, p_cover_path text)
returns jsonb language plpgsql set search_path = ''
as $$
declare
  me      uuid := private.require_user();
  before  public.profiles;
  after   public.profiles;
  hidden  boolean;
begin
  select * into before from public.profiles where id = me;
  if not public.app_username_available(p_username) then
    perform private.fail('taken', 'That username is taken.', 'username');
  end if;
  select coalesce((select not s.show_location from public.settings s where s.user_id = me), false)
    into hidden;

  begin
    update public.profiles set
      display_name = btrim(p_display_name),
      handle       = p_username,
      bio          = btrim(p_bio),
      location     = case when hidden then '' else coalesce(p_location, '') end,
      avatar_path  = case p_avatar_change when 'new' then p_avatar_path
                       when 'remove' then null else avatar_path end,
      cover_path   = case p_cover_change when 'new' then p_cover_path
                       when 'remove' then null else cover_path end
    where id = me
    returning * into after;
  exception when unique_violation then
    perform private.fail('taken', 'That username is taken.', 'username');
  end;

  if hidden then
    update public.settings set hidden_location = coalesce(p_location, '') where user_id = me;
  end if;

  return jsonb_build_object(
    'user', private.person(after),
    'removed', to_jsonb(array_remove(array[
      case when before.avatar_path is distinct from after.avatar_path
           then 'media/' || before.avatar_path end,
      case when before.cover_path is distinct from after.cover_path
           then 'media/' || before.cover_path end], null)));
end;
$$;

create function public.app_create_post(
  p_headline text, p_body text, p_category text, p_location text,
  p_media_path text default null, p_media_kind text default null, p_media_alt text default '')
returns jsonb language plpgsql set search_path = ''
as $$
declare
  made uuid;
begin
  perform private.require_user();
  if coalesce(p_body, '') !~ '[^[:space:]]' then
    perform private.fail('invalid', 'Write what is happening.', 'body');
  end if;
  insert into public.posts (headline, body, category, location, media_path, media_kind, media_alt)
  values (btrim(p_headline), btrim(p_body), private.category_label(p_category),
          coalesce(p_location, ''), p_media_path, p_media_kind, btrim(coalesce(p_media_alt, '')))
  returning id into made;
  return public.app_post(made);
end;
$$;

create function public.app_update_post(
  p_id uuid, p_headline text, p_body text, p_category text, p_location text,
  p_media_change text, p_media_path text default null,
  p_media_kind text default null, p_media_alt text default '')
returns jsonb language plpgsql set search_path = ''
as $$
declare
  me     uuid := private.require_user();
  before public.posts;
  gone   text[] := '{}';
begin
  select * into before from public.posts where id = p_id;
  if not found then
    perform private.fail('not-found', 'That post no longer exists.');
  end if;
  if before.author_id <> me then
    perform private.fail('forbidden', 'You can only change your own posts.');
  end if;
  if coalesce(p_body, '') !~ '[^[:space:]]' then
    perform private.fail('invalid', 'Write what is happening.', 'body');
  end if;

  update public.posts set
    headline   = btrim(p_headline),
    body       = btrim(p_body),
    category   = private.category_label(p_category),
    location   = coalesce(p_location, ''),
    image_path = case when p_media_change = 'keep' then image_path end,
    media_path = case p_media_change when 'new' then p_media_path
                   when 'keep' then media_path end,
    media_kind = case p_media_change when 'new' then p_media_kind
                   when 'keep' then media_kind end,
    media_alt  = case p_media_change when 'new' then btrim(coalesce(p_media_alt, ''))
                   when 'keep' then media_alt else '' end
  where id = p_id;

  if p_media_change <> 'keep' then
    if before.media_path is not null then gone := gone || ('media/' || before.media_path); end if;
    if before.image_path is not null then gone := gone || ('post-photos/' || before.image_path); end if;
  end if;
  return jsonb_build_object('post', public.app_post(p_id), 'removed', to_jsonb(gone));
end;
$$;

-- Returns the files the app should now delete, as "bucket/path".
create function public.app_delete_post(p_id uuid)
returns jsonb language plpgsql set search_path = ''
as $$
declare
  me   uuid := private.require_user();
  gone public.posts;
begin
  delete from public.posts where id = p_id and author_id = me returning * into gone;
  if not found then
    if exists (select 1 from public.posts where id = p_id) then
      perform private.fail('forbidden', 'You can only change your own posts.');
    end if;
    perform private.fail('not-found', 'That post no longer exists.');
  end if;
  return to_jsonb(array_remove(array[
    'media/' || gone.media_path, 'post-photos/' || gone.image_path], null));
end;
$$;

create function public.app_set_liked(p_post uuid, p_on boolean)
returns void language plpgsql set search_path = ''
as $$
declare me uuid := private.require_user();
begin
  if not exists (select 1 from public.posts where id = p_post) then
    perform private.fail('not-found', 'That post no longer exists.');
  end if;
  if p_on then
    insert into public.reactions (post_id, kind) values (p_post, 'like') on conflict do nothing;
  else
    delete from public.reactions where post_id = p_post and user_id = me and kind = 'like';
  end if;
end;
$$;

create function public.app_set_bookmarked(p_post uuid, p_on boolean)
returns void language plpgsql set search_path = ''
as $$
declare me uuid := private.require_user();
begin
  if not exists (select 1 from public.posts where id = p_post) then
    perform private.fail('not-found', 'That post no longer exists.');
  end if;
  if p_on then
    insert into public.bookmarks (post_id) values (p_post) on conflict do nothing;
  else
    delete from public.bookmarks where post_id = p_post and user_id = me;
  end if;
end;
$$;

create function public.app_set_reposted(p_post uuid, p_on boolean)
returns void language plpgsql set search_path = ''
as $$
declare
  me     uuid := private.require_user();
  author uuid;
begin
  select author_id into author from public.posts where id = p_post;
  if not found then
    perform private.fail('not-found', 'That post no longer exists.');
  end if;
  if p_on then
    if author = me then
      perform private.fail('forbidden', 'You cannot repost your own post.');
    end if;
    insert into public.reposts (post_id) values (p_post) on conflict do nothing;
  else
    delete from public.reposts where post_id = p_post and user_id = me;
  end if;
end;
$$;

create function public.app_comments(p_post uuid)
returns jsonb language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'postId', c.post_id, 'authorId', c.author_id, 'body', c.body,
      'createdAt', c.created_at,
      'author', private.person(f),
      'canDelete', coalesce((select auth.uid()) in (c.author_id, p.author_id), false))
    order by c.created_at, c.id), '[]')
  from public.comments c
  join public.posts p on p.id = c.post_id
  join public.profiles f on f.id = c.author_id
  where c.post_id = p_post
$$;

create function public.app_add_comment(p_post uuid, p_body text)
returns jsonb language plpgsql set search_path = ''
as $$
declare
  me     uuid := private.require_user();
  target public.posts;
  made   public.comments;
  new_id uuid;
begin
  select * into target from public.posts where id = p_post;
  if not found then
    perform private.fail('not-found', 'That post no longer exists.');
  end if;
  if target.author_id <> me
     and not (target.comments_enabled and private.allows_comments(target.author_id)) then
    perform private.fail('forbidden', 'The writer has turned comments off.');
  end if;
  if coalesce(p_body, '') !~ '[^[:space:]]' then
    perform private.fail('invalid', 'Write a comment first.', 'body');
  end if;
  insert into public.comments (post_id, body) values (p_post, btrim(p_body))
  returning * into made;
  return jsonb_build_object('id', made.id, 'postId', made.post_id, 'authorId', made.author_id,
                            'body', made.body, 'createdAt', made.created_at);
end;
$$;

create function public.app_delete_comment(p_id uuid)
returns void language plpgsql set search_path = ''
as $$
begin
  perform private.require_user();
  delete from public.comments where id = p_id;
  if not found then
    if exists (select 1 from public.comments where id = p_id) then
      perform private.fail('forbidden', 'You cannot delete that comment.');
    end if;
    perform private.fail('not-found', 'That comment no longer exists.');
  end if;
end;
$$;

create function public.app_story_groups()
returns jsonb language sql stable set search_path = ''
as $$
  with live as (
    select s.*, case when (select auth.uid()) is null then false else
             private.has_seen(s.id) end as seen
    from public.stories s
    where s.expires_at > now() and s.hidden_at is null
    order by s.created_at desc
    limit 200
  ), grouped as (
    select l.author_id,
      jsonb_agg(jsonb_build_object(
          'id', l.id, 'authorId', l.author_id, 'text', l.body, 'category', l.category,
          'location', nullif(l.location, ''),
          'media', private.media('media', l.media_path, l.media_kind, l.media_alt),
          'createdAt', l.created_at, 'expiresAt', l.expires_at,
          'seen', l.seen,
          'isAuthor', coalesce(l.author_id = (select auth.uid()), false))
        order by l.created_at) as stories,
      max(l.created_at) as latest,
      bool_and(l.seen) as all_seen
    from live l group by l.author_id
  )
  -- Yours first, then the ones you have not watched, newest first.
  select coalesce(jsonb_agg(jsonb_build_object(
      'author', private.person(f), 'stories', g.stories,
      'latestAt', g.latest, 'allSeen', g.all_seen)
    order by
      case when g.author_id = (select auth.uid()) then 0 when g.all_seen then 2 else 1 end,
      g.latest desc), '[]')
  from grouped g join public.profiles f on f.id = g.author_id
$$;

create function public.app_add_story(
  p_text text, p_category text, p_location text,
  p_media_path text default null, p_media_kind text default null, p_media_alt text default '')
returns jsonb language plpgsql set search_path = ''
as $$
declare
  made public.stories;
begin
  perform private.require_user();
  if coalesce(p_text, '') !~ '[^[:space:]]' and p_media_path is null then
    perform private.fail('invalid', 'Add some words, a photo or a video.', 'text');
  end if;
  insert into public.stories (body, category, location, media_path, media_kind, media_alt)
  values (btrim(coalesce(p_text, '')), p_category, coalesce(p_location, ''),
          p_media_path, p_media_kind, btrim(coalesce(p_media_alt, '')))
  returning * into made;
  return jsonb_build_object(
    'id', made.id, 'authorId', made.author_id, 'text', made.body, 'category', made.category,
    'location', nullif(made.location, ''),
    'media', private.media('media', made.media_path, made.media_kind, made.media_alt),
    'createdAt', made.created_at, 'expiresAt', made.expires_at);
end;
$$;

create function public.app_delete_story(p_id uuid)
returns jsonb language plpgsql set search_path = ''
as $$
declare
  me   uuid := private.require_user();
  gone public.stories;
begin
  delete from public.stories where id = p_id and author_id = me returning * into gone;
  if not found then
    if exists (select 1 from public.stories where id = p_id) then
      perform private.fail('forbidden', 'You can only delete your own stories.');
    end if;
    perform private.fail('not-found', 'That story no longer exists.');
  end if;
  return to_jsonb(array_remove(array['media/' || gone.media_path], null));
end;
$$;

-- Removes your finished stories and says which files to delete. A reported one
-- is kept until you have dealt with the report.
create function public.app_clear_expired_stories()
returns jsonb language sql set search_path = ''
as $$
  with gone as (
    delete from public.stories
    where author_id = (select auth.uid()) and expires_at <= now()
      and not private.has_open_report(id)
    returning media_path
  )
  select coalesce(jsonb_agg('media/' || media_path) filter (where media_path is not null), '[]')
  from gone
$$;

create function public.app_mark_story_seen(p_id uuid)
returns void language sql set search_path = ''
as $$
  insert into public.story_views (story_id)
  select s.id from public.stories s where s.id = p_id
  on conflict do nothing
$$;

create function public.app_report(p_type text, p_id uuid, p_reason text, p_details text)
returns void language plpgsql set search_path = ''
as $$
declare
  me     uuid := private.require_user();
  author uuid;
begin
  if p_type = 'post' then
    select author_id into author from public.posts where id = p_id;
  elsif p_type = 'story' then
    select author_id into author from public.stories where id = p_id;
  end if;
  if author is null then
    perform private.fail('not-found', format('That %s no longer exists.',
      case when p_type = 'story' then 'story' else 'post' end));
  end if;
  if author = me then
    perform private.fail('forbidden',
      format('You cannot report your own %s. You can delete it.', p_type));
  end if;
  if p_reason not in ('false-information', 'harm-or-danger', 'hate-or-harassment',
                      'private-information', 'spam-or-scam', 'other') then
    perform private.fail('invalid', 'Choose a reason.', 'reason');
  end if;
  if exists (select 1 from public.reports r
             where r.reporter_id = me and (r.post_id = p_id or r.story_id = p_id)) then
    perform private.fail('taken', format('You have already reported this %s.', p_type));
  end if;
  insert into public.reports (post_id, story_id, reason, details)
  values (case when p_type = 'post' then p_id end, case when p_type = 'story' then p_id end,
          p_reason, btrim(coalesce(p_details, '')));
end;
$$;

create function public.app_my_reports()
returns jsonb language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', r.id, 'reporterId', r.reporter_id,
      'target', jsonb_build_object(
        'type', case when r.post_id is null then 'story' else 'post' end,
        'id', coalesce(r.post_id, r.story_id)),
      'reason', r.reason, 'details', r.details, 'createdAt', r.created_at)
    order by r.created_at desc), '[]')
  from public.reports r where r.reporter_id = (select auth.uid())
$$;

create function public.app_settings()
returns jsonb language plpgsql stable set search_path = ''
as $$
declare
  me uuid := private.require_user();
  s  public.settings;
begin
  select * into s from public.settings where user_id = me;
  return jsonb_build_object(
    'defaultLocation', nullif(s.default_location, ''),
    'privacy', jsonb_build_object(
      'showLocationOnProfile', coalesce(s.show_location, true),
      'showRepostsOnProfile', coalesce(s.show_reposts, true),
      'allowComments', coalesce(s.allow_comments, true)),
    'notifications', jsonb_build_object(
      'likes', coalesce(s.notify_likes, true),
      'comments', coalesce(s.notify_comments, true),
      'reposts', coalesce(s.notify_reposts, true)));
end;
$$;

create function public.app_update_settings(
  p_default_location text,
  p_show_location boolean, p_show_reposts boolean, p_allow_comments boolean,
  p_notify_likes boolean, p_notify_comments boolean, p_notify_reposts boolean)
returns jsonb language plpgsql set search_path = ''
as $$
declare
  me         uuid := private.require_user();
  was_shown  boolean;
  shown_now  text;
begin
  insert into public.settings (user_id) values (me) on conflict do nothing;
  select show_location into was_shown from public.settings where user_id = me for update;

  -- Hiding moves the location somewhere only its owner can read; showing moves it back.
  if was_shown and not p_show_location then
    select location into shown_now from public.profiles where id = me;
    update public.settings set hidden_location = shown_now where user_id = me;
    update public.profiles set location = '' where id = me;
  elsif not was_shown and p_show_location then
    update public.profiles set location =
      (select hidden_location from public.settings where user_id = me) where id = me;
    update public.settings set hidden_location = '' where user_id = me;
  end if;

  update public.settings set
    default_location = coalesce(p_default_location, ''),
    show_location    = p_show_location,
    show_reposts     = p_show_reposts,
    allow_comments   = p_allow_comments,
    notify_likes     = p_notify_likes,
    notify_comments  = p_notify_comments,
    notify_reposts   = p_notify_reposts
  where user_id = me;
  return public.app_settings();
end;
$$;

create function public.app_notifications()
returns jsonb language sql stable set search_path = ''
as $$
  with me as (
    select (select auth.uid()) as id,
      coalesce(s.notify_likes, true) as likes,
      coalesce(s.notify_comments, true) as comments,
      coalesce(s.notify_reposts, true) as reposts,
      s.notifications_read_at as read_at
    from (select 1) one
    left join public.settings s on s.user_id = (select auth.uid())
  ), events as (
    select 'like' as type, r.user_id as actor, r.post_id, r.created_at
    from public.reactions r, me where me.likes and r.kind = 'like'
    union all
    select 'repost', r.user_id, r.post_id, r.created_at
    from public.reposts r, me where me.reposts
    union all
    select 'comment', c.author_id, c.post_id, c.created_at
    from public.comments c, me where me.comments
  ), mine as (
    select e.*, left(coalesce(nullif(p.headline, ''), p.body), 80) as summary
    from events e
    join public.posts p on p.id = e.post_id
    join me on p.author_id = me.id and e.actor <> me.id
    order by e.created_at desc
    limit 100
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', concat_ws(':', m.type, m.actor, m.post_id, extract(epoch from m.created_at)),
      'type', m.type, 'actor', private.person(f), 'postId', m.post_id,
      'postSummary', m.summary, 'createdAt', m.created_at,
      'unread', m.created_at > coalesce((select read_at from me), '-infinity'))
    order by m.created_at desc), '[]')
  from mine m join public.profiles f on f.id = m.actor
$$;

create function public.app_mark_notifications_read()
returns void language plpgsql set search_path = ''
as $$
declare me uuid := private.require_user();
begin
  insert into public.settings (user_id, notifications_read_at) values (me, now())
  on conflict (user_id) do update set notifications_read_at = excluded.notifications_read_at;
end;
$$;

-- The first step of closing an account: removes your posts, stories and profile
-- pictures, and says which files to delete. Files of hidden content stay.
create function public.app_remove_my_content()
returns jsonb language plpgsql set search_path = ''
as $$
declare
  me uuid := private.require_user();
begin
  -- Stop here, before anything is removed.
  if private.is_blocked() then
    perform private.fail('forbidden', 'This account is blocked. Email us to have it removed.');
  end if;
  delete from public.stories where author_id = me;
  delete from public.posts where author_id = me;
  update public.profiles set avatar_path = null, cover_path = null where id = me;
  return (
    select coalesce(jsonb_agg(o.bucket_id || '/' || o.name), '[]')
    from storage.objects o
    where o.bucket_id in ('media', 'post-photos') and o.name like me::text || '/%'
      and not private.file_in_use(o.name));
end;
$$;

create function public.app_delete_account()
returns void language sql set search_path = ''
as $$ select private.delete_account() $$;

-- ===========================================================================
-- Your moderation tools. Use them in the SQL Editor; see MODERATION.md.
-- ===========================================================================

-- Content with reports you have not dealt with, most reported first. A post
-- edited after you cleared its reports comes back.
create view private.report_queue
with (security_invoker = true)
as
  select
    case when r.post_id is null then 'story' else 'post' end       as kind,
    coalesce(r.post_id, r.story_id)                                as content_id,
    count(*)                                                       as reports,
    string_agg(concat_ws(': ', r.reason, nullif(r.details, '')),
               ' | ' order by r.created_at)                        as reasons,
    min(r.created_at)                                              as first_report,
    a.display_name                                                 as author,
    a.handle                                                       as author_handle,
    a.id                                                           as author_id,
    coalesce(p.body, s.body)                                       as words_now,
    (array_agg(r.snapshot order by r.created_at))[1]               as words_when_reported,
    coalesce(p.media_path, p.image_path, s.media_path)             as file
  from public.reports r
  left join public.posts p   on p.id = r.post_id
  left join public.stories s on s.id = r.story_id
  join public.profiles a     on a.id = coalesce(p.author_id, s.author_id)
  where (r.reviewed_at is null or r.reviewed_at < p.edited_at)
    and coalesce(p.hidden_at, s.hidden_at) is null
  group by r.post_id, r.story_id, p.id, s.id, a.id
  order by count(*) desc, min(r.created_at);

-- Removes a post or story from RELLO but keeps the record.
create function private.hide(content uuid)
returns text language plpgsql set search_path = ''
as $$
declare
  file text;
begin
  update public.posts set hidden_at = coalesce(hidden_at, now())
  where id = content returning coalesce(media_path, image_path) into file;
  if not found then
    update public.stories set hidden_at = coalesce(hidden_at, now())
    where id = content returning media_path into file;
    if not found then
      return 'Nothing has that id.';
    end if;
  end if;
  update public.reports set reviewed_at = now()
  where post_id = content or story_id = content;
  if file is null then
    return 'Hidden.';
  end if;
  return 'Hidden. Now delete this file in Storage: ' || file;
end;
$$;

create function private.unhide(content uuid)
returns text language plpgsql set search_path = ''
as $$
begin
  update public.posts set hidden_at = null where id = content;
  if found then return 'The post is visible again.'; end if;
  update public.stories set hidden_at = null where id = content;
  if found then return 'The story is visible again (if it has not expired).'; end if;
  return 'Nothing has that id.';
end;
$$;

-- The content is fine: clear its reports from the queue.
create function private.keep(content uuid)
returns text language plpgsql set search_path = ''
as $$
declare
  cleared integer;
begin
  update public.reports set reviewed_at = now()
  where post_id = content or story_id = content;
  get diagnostics cleared = row_count;
  return 'Reports cleared: ' || cleared;
end;
$$;

-- "who" is a username or an author id (an id still works after a rename).
create function private.block_user(who text, why text default '')
returns text language plpgsql set search_path = ''
as $$
declare
  person uuid;
begin
  select id into person from public.profiles where handle = who or id::text = who;
  if person is null then
    return 'No one has that username or id.';
  end if;
  insert into private.blocked_users (user_id, reason) values (person, why)
  on conflict (user_id) do update set reason = excluded.reason;
  return who || ' can no longer post, comment, upload or report. Old content is still visible.';
end;
$$;

create function private.unblock_user(who text)
returns text language plpgsql set search_path = ''
as $$
begin
  delete from private.blocked_users b
  using public.profiles p
  where p.id = b.user_id and (p.handle = who or p.id::text = who);
  if not found then
    return 'That username is not blocked.';
  end if;
  return who || ' can post again.';
end;
$$;

-- ===========================================================================
-- Postgres lets everyone call new functions unless told otherwise.
-- ===========================================================================

revoke all on private.report_queue from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

-- Helpers the rules and app functions call.
grant execute on function
  private.is_blocked(), private.allows_comments(uuid), private.shows_reposts(uuid),
  private.repost_count(uuid), private.category_id(text), private.category_label(text),
  private.media(text, text, text, text), private.person(public.profiles),
  private.post(public.posts), private.has_bookmark(uuid), private.has_seen(uuid),
  private.fold(text), private.matches(text, text), private.require_user(),
  private.fail(text, text, text), private.location_for(public.profiles)
  to anon, authenticated;
grant execute on function
  private.may_upload(text), private.may_delete(text), private.file_in_use(text),
  private.delete_account(), private.has_open_report(uuid)
  to authenticated;

do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as signature, p.proname as name
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'app\_%'
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.signature);
    execute format('grant execute on function %s to authenticated', f.signature);
    -- Reading public things, which visitors may do without signing in.
    if f.name in ('app_viewer', 'app_username_available', 'app_profile', 'app_search_people',
                  'app_posts', 'app_post', 'app_profile_feed', 'app_comments',
                  'app_story_groups') then
      execute format('grant execute on function %s to anon', f.signature);
    end if;
  end loop;

  -- A helper Supabase may have added. The app never needs to call it.
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end;
$$;

commit;
