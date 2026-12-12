-- RELLO area communities. Run once in the Supabase SQL editor. Safe to run again.
-- A community is an area such as "Ikeja, Lagos". Joining is open to any signed-in person.
-- People can see how many have joined, never who.

create table if not exists public.area_members (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  area text not null check (char_length(area) between 3 and 80 and area ~ '^[^,]+, [^,]+$'),
  created_at timestamptz not null default now(),
  primary key (user_id, area)
);
create index if not exists area_members_area_idx on public.area_members (area);

alter table public.area_members enable row level security;

drop policy if exists "own areas: read" on public.area_members;
create policy "own areas: read" on public.area_members
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "own areas: join" on public.area_members;
create policy "own areas: join" on public.area_members
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "own areas: leave" on public.area_members;
create policy "own areas: leave" on public.area_members
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, delete on public.area_members to authenticated;

-- Numbers only. These read across people, so they are the only part that bypasses RLS.
create or replace function private.area_member_count(p_area text) returns integer
language sql stable security definer set search_path = ''
as $$ select count(*)::integer from public.area_members where area = p_area $$;

create or replace function private.area_counts() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('area', area, 'members', n) order by n desc, area), '[]')
  from (
    select area, count(*)::integer as n from public.area_members group by area order by n desc, area limit 100
  ) t
$$;

revoke all on function private.area_member_count(text) from public;
revoke all on function private.area_counts() from public;
grant execute on function private.area_member_count(text) to anon, authenticated;
grant execute on function private.area_counts() to anon, authenticated;

create or replace function public.app_area(p_area text) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'members', private.area_member_count(p_area),
    'joined', exists (select 1 from public.area_members m where m.area = p_area and m.user_id = (select auth.uid()))
  )
$$;

create or replace function public.app_area_counts() returns jsonb
language sql stable set search_path = ''
as $$ select private.area_counts() $$;

create or replace function public.app_my_areas() returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(area order by created_at), '[]')
  from public.area_members where user_id = (select auth.uid())
$$;

create or replace function public.app_join_area(p_area text) returns void
language plpgsql set search_path = ''
as $$
declare me uuid := private.require_user();
begin
  if p_area is null or p_area !~ '^[^,]+, [^,]+$' or char_length(p_area) > 80 then
    perform private.fail('invalid', 'That is not an area we know.', 'area');
  end if;
  if (select count(*) from public.area_members where user_id = me) >= 20 then
    perform private.fail('limit', 'You can join up to 20 areas. Leave one first.', 'area');
  end if;
  insert into public.area_members (area) values (btrim(p_area)) on conflict do nothing;
end;
$$;

create or replace function public.app_leave_area(p_area text) returns void
language plpgsql set search_path = ''
as $$
declare me uuid := private.require_user();
begin
  delete from public.area_members where user_id = me and area = p_area;
end;
$$;

revoke all on function public.app_area(text), public.app_area_counts(), public.app_my_areas(),
  public.app_join_area(text), public.app_leave_area(text) from public;
grant execute on function public.app_area(text), public.app_area_counts() to anon, authenticated;
grant execute on function public.app_my_areas(), public.app_join_area(text), public.app_leave_area(text) to authenticated;

-- Phone alerts also reach members of the exact area a post is tagged with.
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

  v_state := btrim(regexp_replace(new.location, '^.*,', ''));

  select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]'::jsonb)
    into v_subs
    from (
      select distinct on (endpoint) endpoint, p256dh, auth
      from public.push_subscriptions
      where user_id <> new.author_id
        and (area = v_state
             or user_id in (select user_id from public.area_members where area = new.location))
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
  return new;
end;
$$;
