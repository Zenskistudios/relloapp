-- RELLO safety: posting limits, blocking, reports and moderation tools.
-- Run once, after schema.sql and photos.sql: SQL Editor > New query > paste > Run.
-- It runs as one transaction, so if anything fails nothing is half-created.

begin;

-- ---------------------------------------------------------------------------
-- A schema the app cannot read. It is not exposed through the Data API.
-- Signed-in users need USAGE only so the photo rules can call two functions.
-- ---------------------------------------------------------------------------

create schema private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- When each person posted in the last day. Kept separately from posts, so that
-- deleting a post does not give the allowance back.
create table private.post_log (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index post_log_user_idx on private.post_log (user_id, created_at);

-- People who may no longer post, upload or report.
create table private.blocked_users (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  reason     text not null default '',
  blocked_at timestamptz not null default now()
);

alter table private.post_log      enable row level security;
alter table private.blocked_users enable row level security;
revoke all on private.post_log, private.blocked_users from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Posting limit: 3 posts in 10 minutes, 10 posts in 24 hours.
-- ---------------------------------------------------------------------------

create function private.check_post_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  -- Only people using the app are limited, not you in the dashboard.
  if me is null then
    return new;
  end if;

  if exists (select 1 from private.blocked_users b where b.user_id = me) then
    raise exception 'RELLO_BLOCKED';
  end if;

  -- One post at a time per person, so two requests cannot slip past together.
  perform pg_advisory_xact_lock(hashtextextended('post:' || me::text, 0));

  delete from private.post_log where created_at <= now() - interval '24 hours';

  if (select count(*) from private.post_log l
      where l.user_id = me and l.created_at > now() - interval '10 minutes') >= 3 then
    raise exception 'RELLO_TOO_FAST';
  end if;

  if (select count(*) from private.post_log l where l.user_id = me) >= 10 then
    raise exception 'RELLO_DAILY_LIMIT';
  end if;

  insert into private.post_log (user_id) values (me);
  return new;
end;
$$;

create trigger posts_limit
  before insert on public.posts
  for each row execute function private.check_post_limit();

-- ---------------------------------------------------------------------------
-- Photos: none from blocked people, and no file name that a post already uses,
-- so a post's photo cannot be swapped. Uploads stop at 20 files in 24 hours;
-- that slows ordinary abuse but is not a strict quota.
-- ---------------------------------------------------------------------------

create function private.may_upload(path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
           select 1 from private.blocked_users b where b.user_id = (select auth.uid())
         )
     and not exists (
           select 1 from public.posts p where p.image_path = path
         )
     and (
           select count(*) from storage.objects o
           where o.bucket_id = 'post-photos'
             and o.name like (select auth.uid())::text || '/%'
             and o.created_at > now() - interval '24 hours'
         ) < 20
$$;

drop policy "upload photos to your own folder" on storage.objects;

create policy "upload photos to your own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'post-photos'
    and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}[.]jpg$')
    and private.may_upload(name)
  );

-- The photo of a post you have hidden is kept: only you can delete it.
create function private.photo_is_held(path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.posts p where p.image_path = path and p.hidden_at is not null
  )
$$;

drop policy "delete your own photo files" on storage.objects;

create policy "delete your own photo files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'post-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not private.photo_is_held(name)
  );

-- ---------------------------------------------------------------------------
-- A hidden post cannot be deleted by its author, even by a request that
-- deletes everything at once.
-- ---------------------------------------------------------------------------

drop policy "delete your own posts" on public.posts;

create policy "delete your own posts"
  on public.posts for delete to authenticated
  using ((select auth.uid()) = author_id and hidden_at is null);

-- ---------------------------------------------------------------------------
-- Reports: not on your own post, and 20 in 24 hours.
-- ---------------------------------------------------------------------------

-- Set from the dashboard once you have dealt with a report.
alter table public.reports add column reviewed_at timestamptz;

create index reports_reporter_idx on public.reports (reporter_id, created_at);

drop policy "report visible posts" on public.reports;

create policy "report visible posts"
  on public.reports for insert to authenticated
  with check (
    (select auth.uid()) = reporter_id
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.author_id <> (select auth.uid())
    )
  );

create function private.check_report_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    return new;
  end if;

  if exists (select 1 from private.blocked_users b where b.user_id = me) then
    raise exception 'RELLO_BLOCKED';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('report:' || me::text, 0));

  if (select count(*) from public.reports r
      where r.reporter_id = me and r.created_at > now() - interval '24 hours') >= 20 then
    raise exception 'RELLO_REPORT_LIMIT';
  end if;

  return new;
end;
$$;

create trigger reports_limit
  before insert on public.reports
  for each row execute function private.check_report_limit();

-- ---------------------------------------------------------------------------
-- Switch off what the app cannot do yet. These rules allowed someone to write
-- comments, reactions and bookmarks, or rename their profile, without using the
-- app. Grant each one again when its feature is built.
-- ---------------------------------------------------------------------------

revoke insert, delete on public.comments, public.reactions, public.bookmarks
  from authenticated;

revoke update (handle, display_name, bio, location) on public.profiles from authenticated;

-- A helper Supabase may have added. The app never needs to call it.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Your moderation tools. Use them in the SQL Editor; see MODERATION.md.
-- ---------------------------------------------------------------------------

-- Posts with reports you have not dealt with, most reported first.
create view private.report_queue
with (security_invoker = true)
as
  select
    p.id                                                    as post_id,
    count(*)                                                as reports,
    string_agg(r.reason, ' | ' order by r.created_at)       as reasons,
    min(r.created_at)                                       as first_report,
    a.display_name                                          as author,
    a.handle                                                as author_handle,
    p.location                                              as place,
    p.body                                                  as words,
    p.image_path                                            as photo,
    'https://smallbiztoolkitech.com/post/' || p.id          as link
  from public.reports r
  join public.posts p    on p.id = r.post_id
  join public.profiles a on a.id = p.author_id
  where r.reviewed_at is null and p.hidden_at is null
  group by p.id, a.id
  order by count(*) desc, min(r.created_at);

-- Removes a post from RELLO but keeps the record.
create function private.hide_post(post uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  photo text;
begin
  update public.posts set hidden_at = coalesce(hidden_at, now())
  where id = post
  returning image_path into photo;

  if not found then
    return 'No post has that id.';
  end if;

  update public.reports set reviewed_at = now() where post_id = post and reviewed_at is null;

  if photo is null then
    return 'Hidden.';
  end if;
  return 'Hidden. Now delete this file in Storage > post-photos: ' || photo;
end;
$$;

create function private.unhide_post(post uuid)
returns text
language plpgsql
set search_path = ''
as $$
begin
  update public.posts set hidden_at = null where id = post;
  if not found then
    return 'No post has that id.';
  end if;
  return 'The post is visible again.';
end;
$$;

-- The post is fine: clear its reports from the queue.
create function private.keep_post(post uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  cleared integer;
begin
  update public.reports set reviewed_at = now() where post_id = post and reviewed_at is null;
  get diagnostics cleared = row_count;
  return 'Reports cleared: ' || cleared;
end;
$$;

create function private.block_user(who text, why text default '')
returns text
language plpgsql
set search_path = ''
as $$
declare
  person uuid;
begin
  select id into person from public.profiles where handle = who;
  if person is null then
    return 'No one has that username.';
  end if;
  insert into private.blocked_users (user_id, reason) values (person, why)
  on conflict (user_id) do update set reason = excluded.reason;
  return who || ' can no longer post, upload or report. Their old posts are still visible.';
end;
$$;

create function private.unblock_user(who text)
returns text
language plpgsql
set search_path = ''
as $$
begin
  delete from private.blocked_users b
  using public.profiles p
  where p.id = b.user_id and p.handle = who;
  if not found then
    return 'That username is not blocked.';
  end if;
  return who || ' can post again.';
end;
$$;

-- Postgres lets everyone call new functions unless told otherwise.
revoke all on private.report_queue from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.may_upload(text), private.photo_is_held(text)
  to authenticated;

commit;
