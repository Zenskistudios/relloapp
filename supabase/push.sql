-- RELLO phone alerts (Web Push). Run once, in the Supabase SQL editor, AFTER the
-- two Cloudflare secrets are set (see supabase/PUSH.md). Safe to run again.
--
-- What it does:
--   1. Stores one row per phone that asked for alerts, with the state it wants alerts for.
--   2. Lets a signed-in person add, change and remove only their own phones.
--   3. When a new post is published, sends the post and the matching phones to the
--      RELLO Worker, which encrypts and delivers the notifications.

create extension if not exists pg_net with schema extensions;

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%' and char_length(endpoint) <= 2000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  area text not null check (char_length(area) between 2 and 80),
  created_at timestamptz not null default now()
);

create index if not exists push_subscriptions_area_idx on public.push_subscriptions (area);

alter table public.push_subscriptions enable row level security;

drop policy if exists "own phones: read" on public.push_subscriptions;
create policy "own phones: read" on public.push_subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "own phones: add" on public.push_subscriptions;
create policy "own phones: add" on public.push_subscriptions
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "own phones: change" on public.push_subscriptions;
create policy "own phones: change" on public.push_subscriptions
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own phones: remove" on public.push_subscriptions;
create policy "own phones: remove" on public.push_subscriptions
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- The app calls these two.
create or replace function public.app_push_subscribe(
  p_endpoint text, p_p256dh text, p_auth text, p_area text
) returns void
language sql security invoker set search_path = ''
as $$
  insert into public.push_subscriptions (endpoint, p256dh, auth, area)
  values (p_endpoint, p_p256dh, p_auth, btrim(p_area))
  on conflict (endpoint) do update
    set p256dh = excluded.p256dh, auth = excluded.auth, area = excluded.area;
$$;

create or replace function public.app_push_unsubscribe(p_endpoint text) returns void
language sql security invoker set search_path = ''
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint;
$$;

revoke all on function public.app_push_subscribe(text, text, text, text) from public, anon;
revoke all on function public.app_push_unsubscribe(text) from public, anon;
grant execute on function public.app_push_subscribe(text, text, text, text) to authenticated;
grant execute on function public.app_push_unsubscribe(text) to authenticated;

-- Sending. Runs as the table owner, stays in the private schema, and does nothing at all
-- until the two vault secrets exist (so running this file early is harmless).
create or replace function private.notify_new_post() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
  v_state text;
  v_subs jsonb;
begin
  if new.hidden_at is not null or new.location is null then
    return new;
  end if;

  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'push_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_secret';
  if v_url is null or v_secret is null then
    return new;
  end if;

  -- "Ikeja, Lagos" is in Lagos: the state is the text after the last comma.
  v_state := btrim(regexp_replace(new.location, '^.*,', ''));

  select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]'::jsonb)
    into v_subs
    from (
      select endpoint, p256dh, auth
      from public.push_subscriptions
      where area = v_state and user_id <> new.author_id
      limit 200
    ) s;

  if jsonb_array_length(v_subs) = 0 then
    return new;
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('content-type', 'application/json', 'authorization', 'Bearer ' || v_secret),
    body := jsonb_build_object(
      'post', jsonb_build_object(
        'id', new.id,
        'title', coalesce(nullif(new.headline, ''), 'New post in ' || v_state),
        'body', left(new.body, 140)
      ),
      'subscriptions', v_subs
    ),
    timeout_milliseconds := 5000
  );
  return new;
exception when others then
  -- A problem with alerts must never stop someone from publishing.
  return new;
end;
$$;

revoke all on function private.notify_new_post() from public, anon, authenticated;

drop trigger if exists notify_new_post on public.posts;
create trigger notify_new_post
  after insert on public.posts
  for each row execute function private.notify_new_post();
