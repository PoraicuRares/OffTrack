-- OffTrack multiplayer: run once in Supabase → SQL Editor → Run. Safe to run again.
-- Only a city's drawing numbers are stored (never Reels times). Every table has Row Level Security:
-- you write only your own city and read only your friends' cities.

create table if not exists public.cities (
  user_id uuid primary key references auth.users on delete cascade,
  name text not null default 'Prieten' check (char_length(name) between 1 and 24),
  seed text not null default 'demo' check (char_length(seed) between 1 and 64),
  friend_code text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  points int not null default 0 check (points between 0 and 61 * 15),
  buildings_total int not null default 6 check (buildings_total between 6 and 61),
  decisions_progress int not null default 0 check (decisions_progress between 0 and 2),
  streak int not null default 0 check (streak between 0 and 10000),
  updated_at timestamptz not null default now()
);

create table if not exists public.friends (
  user_id uuid not null references auth.users on delete cascade,
  friend_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

alter table public.cities enable row level security;
alter table public.friends enable row level security;

drop policy if exists "own city: read" on public.cities;
drop policy if exists "own city: insert" on public.cities;
drop policy if exists "own city: update" on public.cities;
drop policy if exists "friends' cities: read" on public.cities;
drop policy if exists "own friendships: read" on public.friends;

create policy "own city: read" on public.cities for select to authenticated using (user_id = auth.uid());
create policy "own city: insert" on public.cities for insert to authenticated with check (user_id = auth.uid());
create policy "own city: update" on public.cities for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "friends' cities: read" on public.cities for select to authenticated
  using (user_id in (select friend_id from public.friends where friends.user_id = auth.uid()));
create policy "own friendships: read" on public.friends for select to authenticated using (user_id = auth.uid());

-- The friend code is made by the database, never sent by the app.
revoke all on public.cities, public.friends from anon, authenticated;
grant select on public.cities to authenticated;
grant insert (user_id, name, seed, points, buildings_total, decisions_progress, streak, updated_at) on public.cities to authenticated;
grant update (user_id, name, seed, points, buildings_total, decisions_progress, streak, updated_at) on public.cities to authenticated;
grant select on public.friends to authenticated;

-- Adds the city with this code as a friend, both ways. Returns the friend's name, or null for an unknown code.
create or replace function public.add_friend(code text) returns text
language plpgsql security definer set search_path = public as $$
declare
  other uuid;
  other_name text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select user_id, name into other, other_name from cities where friend_code = upper(trim(code));
  if other is null or other = auth.uid() then return null; end if;
  insert into friends (user_id, friend_id) values (auth.uid(), other), (other, auth.uid()) on conflict do nothing;
  return other_name;
end $$;

-- Ends a friendship, both ways.
create or replace function public.remove_friend(friend uuid) returns void
language sql security definer set search_path = public as $$
  delete from friends
  where (user_id = auth.uid() and friend_id = friend) or (user_id = friend and friend_id = auth.uid());
$$;

revoke all on function public.add_friend(text), public.remove_friend(uuid) from public, anon;
grant execute on function public.add_friend(text), public.remove_friend(uuid) to authenticated;
